import {
  Token,
  QueueEntry,
  Queue,
  Service,
  Hospital,
  Counter,
  EntryStatus
} from '../models/index.js';
import { QueueService } from '../services/queueService.js';
import { predictionEngine } from '../prediction/engine.js';
import { ApiError } from '../middleware/errorHandler.js';
import { requireFields } from '../middleware/validate.js';

export async function customerJoinQueue(req, res) {
  requireFields(req.body, ['hospital_id', 'service_id']);
  const { hospital_id, service_id, customer_phone = null, customer_name = 'Guest Citizen' } = req.body;

  const result = await QueueService.joinQueue({
    hospitalId: Number(hospital_id),
    serviceId: Number(service_id),
    customerPhone: customer_phone,
    customerName: customer_name || 'Guest Citizen'
  });

  res.json(result);
}

export async function getCustomerTokenDetails(req, res) {
  const tokenNumber = String(req.params.token_number || '').trim().toUpperCase();
  const token = await Token.findOne({ token_number: tokenNumber }).lean();

  if (!token) {
    throw new ApiError(404, `Token '${tokenNumber}' not found. Please check your token number.`);
  }

  const entry = await QueueEntry.findOne({ token_id: token.id }).lean();
  if (!entry) {
    throw new ApiError(404, 'Queue entry details not found');
  }

  const [queue, service] = await Promise.all([
    Queue.findOne({ id: entry.queue_id }).lean(),
    Service.findOne({ id: token.service_id }).lean()
  ]);
  const hospital = await Hospital.findOne({ id: service.hospital_id }).lean();

  let peopleAhead = 0;
  let position = 0;

  if (entry.status === EntryStatus.WAITING) {
    peopleAhead = await QueueEntry.countDocuments({
      queue_id: queue.id,
      status: EntryStatus.WAITING,
      id: { $lt: entry.id }
    });
    position = peopleAhead + 1;
  }

  const activeCounters =
    (await Counter.countDocuments({
      hospital_id: hospital.id,
      service_id: service.id,
      is_active: true
    })) || 1;

  let nowServingToken = null;
  if (queue.current_serving_token_id) {
    const servingTok = await Token.findOne({ id: queue.current_serving_token_id }).lean();
    if (servingTok) nowServingToken = servingTok.token_number;
  }

  let counterName = null;
  if (entry.counter_id) {
    const c = await Counter.findOne({ id: entry.counter_id }).lean();
    if (c) counterName = c.name;
  }

  const progressTrail = [];
  if (nowServingToken) {
    progressTrail.push(nowServingToken);
  }

  if (entry.status === EntryStatus.WAITING) {
    const waitingAheadEntries = await QueueEntry.find({
      queue_id: queue.id,
      status: EntryStatus.WAITING,
      id: { $lt: entry.id }
    })
      .sort({ id: 1 })
      .limit(4)
      .lean();

    const aheadTokenIds = waitingAheadEntries.map((w) => w.token_id);
    const aheadTokens = await Token.find({ id: { $in: aheadTokenIds } }).lean();
    const tokenById = new Map(aheadTokens.map((t) => [t.id, t.token_number]));

    for (const w of waitingAheadEntries) {
      const tNum = tokenById.get(w.token_id);
      if (tNum && !progressTrail.includes(tNum)) {
        progressTrail.push(tNum);
      }
    }
  }

  if (!progressTrail.includes(token.token_number)) {
    progressTrail.push(token.token_number);
  }

  const prediction = predictionEngine.predictWaitTime({
    tokenNumber: token.token_number,
    peopleAhead,
    baseAvgServiceMinutes: service.avg_service_minutes || 4.0,
    activeCounters
  });

  res.json({
    token: token.token_number,
    queue_id: queue.id,
    status: entry.status,
    position,
    people_ahead: peopleAhead,
    estimated_wait_minutes:
      entry.status === EntryStatus.WAITING ? prediction.estimated_wait_minutes : 0,
    confidence: prediction.confidence,
    active_counters: activeCounters,
    now_serving: nowServingToken,
    service_name: service.name,
    hospital_name: hospital.name,
    counter_name: counterName,
    queue_progress: progressTrail,
    joined_at: entry.joined_at,
    called_at: entry.called_at,
    served_at: entry.served_at,
    last_updated: new Date()
  });
}

export async function leaveQueue(req, res) {
  const tokenNumber = String(req.params.token_number || '').trim().toUpperCase();
  const result = await QueueService.leaveQueue(tokenNumber);
  res.json(result);
}

export async function getCustomerTokenHistory(req, res) {
  const tokensParam = req.query.tokens ? String(req.query.tokens) : '';
  const phone = req.query.phone ? String(req.query.phone) : null;

  const tokenList = tokensParam
    ? tokensParam
        .split(',')
        .map((t) => t.trim().toUpperCase())
        .filter(Boolean)
    : [];

  let query = {};
  if (tokenList.length > 0) {
    const matchedTokens = await Token.find({ token_number: { $in: tokenList } })
      .select('id')
      .lean();
    query = { token_id: { $in: matchedTokens.map((t) => t.id) } };
  } else if (phone) {
    query = { customer_phone: phone };
  }

  const entries = await QueueEntry.find(query).sort({ id: -1 }).limit(20).lean();
  const results = [];

  for (const e of entries) {
    const [t, q] = await Promise.all([
      Token.findOne({ id: e.token_id }).lean(),
      Queue.findOne({ id: e.queue_id }).lean()
    ]);
    const [s, h] = q
      ? await Promise.all([
          Service.findOne({ id: q.service_id }).lean(),
          Hospital.findOne({ id: q.hospital_id }).lean()
        ])
      : [null, null];

    results.push({
      token: t?.token_number || 'N/A',
      hospital: h?.name || 'Government Hospital',
      service: s?.name || 'Service',
      joined_at: e.joined_at,
      status: e.status,
      estimated_wait_minutes: e.estimated_wait_minutes
    });
  }

  res.json(results);
}

