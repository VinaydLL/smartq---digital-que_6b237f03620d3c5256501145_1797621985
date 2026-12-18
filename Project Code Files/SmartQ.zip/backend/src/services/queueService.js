import {
  Queue,
  QueueEntry,
  Token,
  Service,
  Counter,
  Hospital,
  QueueEvent,
  ServiceTime,
  AuditLog,
  EntryStatus,
  QueueStatus,
  EventType
} from '../models/index.js';
import { predictionEngine } from '../prediction/engine.js';
import { wsManager } from '../websocket/manager.js';
import { notificationService } from '../notifications/service.js';
import { ApiError } from '../middleware/errorHandler.js';

export class QueueService {
  static async getOrCreateQueue(hospitalId, serviceId) {
    let queue = await Queue.findOne({ hospital_id: hospitalId, service_id: serviceId });
    if (!queue) {
      queue = await Queue.create({
        hospital_id: hospitalId,
        service_id: serviceId,
        status: QueueStatus.ACTIVE,
        total_joined_today: 0,
        total_served_today: 0
      });
    }
    return queue;
  }

  static async generateNextToken(queueId, service) {
    const todayStr = new Date().toISOString().slice(0, 10);

    const lastToken = await Token.findOne({ service_id: service.id })
      .sort({ sequence_number: -1 })
      .select('sequence_number')
      .lean();

    let nextSeq = (lastToken?.sequence_number || 0) + 1;
    const prefix = (service.code || 'Q').toUpperCase().trim();
    const formatToken = (seq) => `${prefix}-${String(seq).padStart(3, '0')}`;

    let tokenStr = formatToken(nextSeq);
    while (await Token.exists({ token_number: tokenStr })) {
      nextSeq += 1;
      tokenStr = formatToken(nextSeq);
    }

    const token = await Token.create({
      token_number: tokenStr,
      queue_id: queueId,
      service_id: service.id,
      date: todayStr,
      sequence_number: nextSeq,
      status: EntryStatus.WAITING
    });

    return token;
  }

  static async joinQueue({
    hospitalId,
    serviceId,
    customerPhone = null,
    customerName = 'Guest Citizen'
  }) {
    const [service, hospital] = await Promise.all([
      Service.findOne({ id: serviceId }),
      Hospital.findOne({ id: hospitalId })
    ]);

    if (!service || !hospital) {
      throw new ApiError(400, 'Hospital or Service not found');
    }

    const queue = await QueueService.getOrCreateQueue(hospitalId, serviceId);
    if (queue.status === QueueStatus.CLOSED) {
      throw new ApiError(400, 'This queue is currently closed.');
    }

    const token = await QueueService.generateNextToken(queue.id, service);

    const waitingCount = await QueueEntry.countDocuments({
      queue_id: queue.id,
      status: EntryStatus.WAITING
    });

    const position = waitingCount + 1;
    const peopleAhead = waitingCount;

    let activeCountersCount = await Counter.countDocuments({
      hospital_id: hospitalId,
      service_id: serviceId,
      is_active: true
    });
    if (activeCountersCount === 0) {
      activeCountersCount = 1;
    }

    const recentServiceTimes = await ServiceTime.find({ service_id: serviceId })
      .sort({ id: -1 })
      .limit(20)
      .select('duration_seconds')
      .lean();
    const recentTimes = recentServiceTimes.map((st) => st.duration_seconds);

    const prediction = predictionEngine.predictWaitTime({
      tokenNumber: token.token_number,
      peopleAhead,
      baseAvgServiceMinutes: service.avg_service_minutes || 4.0,
      activeCounters: activeCountersCount,
      recentDurationsSeconds: recentTimes,
      recentServesLastHour: queue.total_served_today
    });

    const entry = await QueueEntry.create({
      queue_id: queue.id,
      token_id: token.id,
      customer_phone: customerPhone || null,
      customer_name: customerName || 'Guest Citizen',
      position,
      status: EntryStatus.WAITING,
      estimated_wait_minutes: prediction.estimated_wait_minutes,
      joined_at: new Date()
    });

    queue.total_joined_today += 1;
    await queue.save();

    await QueueEvent.create({
      queue_id: queue.id,
      queue_entry_id: entry.id,
      event_type: EventType.QUEUE_JOINED,
      details_json: JSON.stringify({
        token: token.token_number,
        position,
        people_ahead: peopleAhead,
        wait_minutes: prediction.estimated_wait_minutes
      })
    });

    await notificationService.dispatchTurnAlerts({
      tokenNumber: token.token_number,
      phoneNumber: customerPhone,
      position
    });

    let nowServingToken = null;
    if (queue.current_serving_token_id) {
      const currTok = await Token.findOne({ id: queue.current_serving_token_id }).lean();
      if (currTok) nowServingToken = currTok.token_number;
    }

    await wsManager.broadcastQueueEvent(queue.id, EventType.QUEUE_JOINED, {
      token: token.token_number,
      queue_id: queue.id,
      service_id: service.id,
      service_name: service.name,
      waiting_count: waitingCount + 1,
      estimated_wait_minutes: prediction.estimated_wait_minutes,
      now_serving: nowServingToken
    });

    return {
      token: token.token_number,
      queue_id: queue.id,
      service_id: service.id,
      service_name: service.name,
      hospital_id: hospital.id,
      hospital_name: hospital.name,
      position,
      people_ahead: peopleAhead,
      estimated_wait_minutes: prediction.estimated_wait_minutes,
      confidence: prediction.confidence,
      active_counters: activeCountersCount,
      now_serving: nowServingToken,
      status: entry.status,
      joined_at: entry.joined_at
    };
  }

  static async callNext({
    queueId,
    counterId = null,
    adminUserEmail = 'admin@smartq.gov.in'
  }) {
    const queue = await Queue.findOne({ id: queueId });
    if (!queue) {
      throw new ApiError(400, 'Queue not found');
    }

    const nextEntry = await QueueEntry.findOne({
      queue_id: queueId,
      status: EntryStatus.WAITING
    }).sort({ id: 1 });

    if (!nextEntry) {
      return { message: 'No customers waiting in this queue', called_token: null };
    }

    const [token, service] = await Promise.all([
      Token.findOne({ id: nextEntry.token_id }),
      Service.findOne({ id: queue.service_id })
    ]);

    let counter = null;
    if (counterId) {
      counter = await Counter.findOne({ id: counterId });
    }
    if (!counter) {
      counter = await Counter.findOne({
        hospital_id: queue.hospital_id,
        service_id: queue.service_id,
        is_active: true
      }).sort({ id: 1 });
    }

    const nowTime = new Date();
    nextEntry.status = EntryStatus.CALLED;
    nextEntry.called_at = nowTime;
    if (counter) {
      nextEntry.counter_id = counter.id;
      counter.current_token_id = token.id;
      await counter.save();
    }
    await nextEntry.save();

    token.status = EntryStatus.CALLED;
    await token.save();

    queue.current_serving_token_id = token.id;
    await queue.save();

    await QueueService._recalculateQueuePositionsAndPredictions(queue, service);

    const counterLabel = counter ? counter.name : 'Counter 1';
    await QueueEvent.create({
      queue_id: queue.id,
      queue_entry_id: nextEntry.id,
      event_type: EventType.TOKEN_CALLED,
      details_json: JSON.stringify({
        token: token.token_number,
        counter: counterLabel,
        called_by: adminUserEmail
      })
    });

    await AuditLog.create({
      user_email: adminUserEmail,
      action: 'CALL_NEXT',
      entity_type: 'QUEUE',
      entity_id: String(queueId),
      details: `Called token ${token.token_number} to ${counterLabel}`
    });

    await notificationService.dispatchTurnAlerts({
      tokenNumber: token.token_number,
      phoneNumber: nextEntry.customer_phone,
      position: 0,
      counterName: counterLabel
    });

    await wsManager.broadcastQueueEvent(queue.id, EventType.TOKEN_CALLED, {
      called_token: token.token_number,
      counter_name: counterLabel,
      queue_id: queue.id,
      status: 'CALLED'
    });

    return {
      message: `Successfully called ${token.token_number}`,
      called_token: token.token_number,
      counter_name: counterLabel,
      entry_id: nextEntry.id
    };
  }

  static async serveEntry({ entryId, adminUserEmail = 'admin@smartq.gov.in' }) {
    const entry = await QueueEntry.findOne({ id: entryId });
    if (!entry) {
      throw new ApiError(400, 'Queue entry not found');
    }

    const [token, queue] = await Promise.all([
      Token.findOne({ id: entry.token_id }),
      Queue.findOne({ id: entry.queue_id })
    ]);
    const service = await Service.findOne({ id: queue.service_id });

    const nowTime = new Date();
    entry.status = EntryStatus.SERVED;
    entry.served_at = nowTime;
    await entry.save();

    token.status = EntryStatus.SERVED;
    await token.save();

    const startTime = entry.called_at || entry.joined_at;
    let durationSec = startTime
      ? Math.floor((nowTime.getTime() - new Date(startTime).getTime()) / 1000)
      : Math.floor((service?.avg_service_minutes || 4.0) * 60);
    durationSec = Math.max(30, durationSec);

    await ServiceTime.create({
      service_id: service.id,
      counter_id: entry.counter_id,
      duration_seconds: durationSec,
      recorded_at: nowTime
    });

    if (entry.counter_id) {
      const counter = await Counter.findOne({ id: entry.counter_id });
      if (counter && counter.current_token_id === token.id) {
        counter.current_token_id = null;
        await counter.save();
      }
    }

    if (queue.current_serving_token_id === token.id) {
      queue.current_serving_token_id = null;
    }
    queue.total_served_today += 1;
    await queue.save();

    await QueueService._recalculateQueuePositionsAndPredictions(queue, service);

    await QueueEvent.create({
      queue_id: queue.id,
      queue_entry_id: entry.id,
      event_type: EventType.TOKEN_SERVED,
      details_json: JSON.stringify({
        token: token.token_number,
        duration_seconds: durationSec
      })
    });

    await AuditLog.create({
      user_email: adminUserEmail,
      action: 'MARK_SERVED',
      entity_type: 'QUEUE_ENTRY',
      entity_id: String(entryId),
      details: `Token ${token.token_number} served in ${durationSec}s`
    });

    await wsManager.broadcastQueueEvent(queue.id, EventType.TOKEN_SERVED, {
      token: token.token_number,
      queue_id: queue.id,
      status: 'SERVED'
    });

    return {
      message: `Token ${token.token_number} marked as served`,
      duration_seconds: durationSec
    };
  }

  static async skipEntry({ entryId, adminUserEmail = 'admin@smartq.gov.in' }) {
    const entry = await QueueEntry.findOne({ id: entryId });
    if (!entry) {
      throw new ApiError(400, 'Queue entry not found');
    }

    const [token, queue] = await Promise.all([
      Token.findOne({ id: entry.token_id }),
      Queue.findOne({ id: entry.queue_id })
    ]);
    const service = await Service.findOne({ id: queue.service_id });

    entry.status = EntryStatus.SKIPPED;
    await entry.save();

    token.status = EntryStatus.SKIPPED;
    await token.save();

    if (entry.counter_id) {
      const counter = await Counter.findOne({ id: entry.counter_id });
      if (counter && counter.current_token_id === token.id) {
        counter.current_token_id = null;
        await counter.save();
      }
    }

    if (queue.current_serving_token_id === token.id) {
      queue.current_serving_token_id = null;
      await queue.save();
    }

    await QueueService._recalculateQueuePositionsAndPredictions(queue, service);

    await QueueEvent.create({
      queue_id: queue.id,
      queue_entry_id: entry.id,
      event_type: EventType.TOKEN_SKIPPED,
      details_json: JSON.stringify({ token: token.token_number })
    });

    await AuditLog.create({
      user_email: adminUserEmail,
      action: 'SKIP',
      entity_type: 'QUEUE_ENTRY',
      entity_id: String(entryId),
      details: `Token ${token.token_number} skipped`
    });

    await wsManager.broadcastQueueEvent(queue.id, EventType.TOKEN_SKIPPED, {
      token: token.token_number,
      queue_id: queue.id,
      status: 'SKIPPED'
    });

    return { message: `Token ${token.token_number} skipped` };
  }

  static async recallEntry({ entryId, adminUserEmail = 'admin@smartq.gov.in' }) {
    const entry = await QueueEntry.findOne({ id: entryId });
    if (!entry) {
      throw new ApiError(400, 'Queue entry not found');
    }

    const [token, queue] = await Promise.all([
      Token.findOne({ id: entry.token_id }),
      Queue.findOne({ id: entry.queue_id })
    ]);

    entry.status = EntryStatus.CALLED;
    await entry.save();

    token.status = EntryStatus.CALLED;
    await token.save();

    queue.current_serving_token_id = token.id;
    await queue.save();

    await QueueEvent.create({
      queue_id: queue.id,
      queue_entry_id: entry.id,
      event_type: EventType.TOKEN_RECALLED,
      details_json: JSON.stringify({ token: token.token_number })
    });

    await AuditLog.create({
      user_email: adminUserEmail,
      action: 'RECALL',
      entity_type: 'QUEUE_ENTRY',
      entity_id: String(entryId),
      details: `Token ${token.token_number} recalled`
    });

    await wsManager.broadcastQueueEvent(queue.id, EventType.TOKEN_RECALLED, {
      token: token.token_number,
      queue_id: queue.id,
      status: 'CALLED'
    });

    return { message: `Token ${token.token_number} recalled successfully` };
  }

  static async leaveQueue(tokenNumber) {
    const token = await Token.findOne({ token_number: tokenNumber });
    if (!token) {
      throw new ApiError(400, 'Token not found');
    }

    const entry = await QueueEntry.findOne({ token_id: token.id });
    if (!entry || entry.status !== EntryStatus.WAITING) {
      throw new ApiError(400, 'Token is not in waiting state or not found');
    }

    const queue = await Queue.findOne({ id: entry.queue_id });
    const service = await Service.findOne({ id: queue.service_id });

    entry.status = EntryStatus.CANCELLED;
    await entry.save();

    token.status = EntryStatus.CANCELLED;
    await token.save();

    await QueueService._recalculateQueuePositionsAndPredictions(queue, service);

    await QueueEvent.create({
      queue_id: queue.id,
      queue_entry_id: entry.id,
      event_type: EventType.CUSTOMER_LEFT,
      details_json: JSON.stringify({ token: tokenNumber, reason: 'Self leave' })
    });

    await wsManager.broadcastQueueEvent(queue.id, EventType.WAIT_TIME_UPDATED, {
      queue_id: queue.id,
      reason: 'Queue position adjusted'
    });

    return { message: `Successfully left queue for token ${tokenNumber}` };
  }

  static async pauseResumeQueue({ queueId, action, adminUserEmail = 'admin@smartq.gov.in' }) {
    const queue = await Queue.findOne({ id: queueId });
    if (!queue) {
      throw new ApiError(404, 'Queue not found');
    }

    let eventType;
    if (action === 'PAUSE') {
      queue.status = QueueStatus.PAUSED;
      eventType = EventType.QUEUE_PAUSED;
    } else {
      queue.status = QueueStatus.ACTIVE;
      eventType = EventType.QUEUE_RESUMED;
    }
    await queue.save();

    await QueueEvent.create({
      queue_id: queue.id,
      event_type: eventType,
      details_json: JSON.stringify({ updated_by: adminUserEmail })
    });

    await AuditLog.create({
      user_email: adminUserEmail,
      action,
      entity_type: 'QUEUE',
      entity_id: String(queueId),
      details: `Queue ${queueId} status changed to ${queue.status}`
    });

    await wsManager.broadcastQueueEvent(queue.id, eventType, {
      queue_id: queue.id,
      status: queue.status
    });

    return { queue_id: queue.id, status: queue.status };
  }

  static async _recalculateQueuePositionsAndPredictions(queue, service) {
    const waitingEntries = await QueueEntry.find({
      queue_id: queue.id,
      status: EntryStatus.WAITING
    }).sort({ id: 1 });

    let activeCountersCount = await Counter.countDocuments({
      hospital_id: queue.hospital_id,
      service_id: queue.service_id,
      is_active: true
    });
    if (activeCountersCount === 0) {
      activeCountersCount = 1;
    }

    const recentServiceTimes = await ServiceTime.find({ service_id: service.id })
      .sort({ id: -1 })
      .limit(20)
      .select('duration_seconds')
      .lean();
    const recentTimes = recentServiceTimes.map((st) => st.duration_seconds);

    const tokenIds = waitingEntries.map((e) => e.token_id);
    const tokens = await Token.find({ id: { $in: tokenIds } }).lean();
    const tokenMap = new Map(tokens.map((t) => [t.id, t]));

    for (let idx = 0; idx < waitingEntries.length; idx += 1) {
      const entry = waitingEntries[idx];
      const newPosition = idx + 1;
      const peopleAhead = idx;
      const token = tokenMap.get(entry.token_id);
      if (!token) continue;

      const prediction = predictionEngine.predictWaitTime({
        tokenNumber: token.token_number,
        peopleAhead,
        baseAvgServiceMinutes: service.avg_service_minutes || 4.0,
        activeCounters: activeCountersCount,
        recentDurationsSeconds: recentTimes,
        recentServesLastHour: queue.total_served_today
      });

      entry.position = newPosition;
      entry.estimated_wait_minutes = prediction.estimated_wait_minutes;
      await entry.save();

      await notificationService.dispatchTurnAlerts({
        tokenNumber: token.token_number,
        phoneNumber: entry.customer_phone,
        position: newPosition
      });
    }
  }
}

