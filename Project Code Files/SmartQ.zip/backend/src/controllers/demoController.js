import { Hospital, Service, Queue, QueueEntry, EventType } from '../models/index.js';
import { QueueService } from '../services/queueService.js';
import { DemoService } from '../services/demoService.js';
import { wsManager } from '../websocket/manager.js';
import { ApiError } from '../middleware/errorHandler.js';

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export async function simulateCustomerJoin(req, res) {
  let hospital = await Hospital.findOne({ code: 'GGH-DELHI' }).lean();
  if (!hospital) {
    hospital = await Hospital.findOne().sort({ id: 1 }).lean();
  }
  if (!hospital) {
    throw new ApiError(400, 'No hospital available for simulation');
  }

  let serviceId = req.query.service_id ? Number(req.query.service_id) : null;
  if (!serviceId) {
    let svc = await Service.findOne({
      hospital_id: hospital.id,
      name: 'OPD Registration'
    }).lean();
    if (!svc) {
      svc = await Service.findOne({ hospital_id: hospital.id }).sort({ id: 1 }).lean();
    }
    serviceId = svc.id;
  }

  const firstNames = ['Aarav', 'Pooja', 'Vikram', 'Sneha', 'Rahul', 'Ananya', 'Rohan', 'Meera', 'Aditya', 'Neha'];
  const lastNames = ['Kumar', 'Patel', 'Verma', 'Sharma', 'Singh', 'Reddy', 'Gupta', 'Das', 'Joshi', 'Iyer'];
  const name = `${randomChoice(firstNames)} ${randomChoice(lastNames)}`;
  const phone = `+91 ${randomInt(70000, 99999)}${randomInt(10000, 99999)}`;

  const result = await QueueService.joinQueue({
    hospitalId: hospital.id,
    serviceId,
    customerPhone: phone,
    customerName: name
  });

  res.json({ message: 'Simulated citizen joined successfully', data: result });
}

export async function simulateCallNext(req, res) {
  let queueId = req.query.queue_id ? Number(req.query.queue_id) : null;
  if (!queueId) {
    const q = await Queue.findOne().sort({ id: 1 }).lean();
    if (!q) {
      throw new ApiError(400, 'No active queues found');
    }
    queueId = q.id;
  }

  const result = await QueueService.callNext({
    queueId,
    adminUserEmail: 'demo-operator@smartq.gov.in'
  });

  res.json(result);
}

export async function simulateServeCurrent(req, res) {
  let q;
  if (!req.query.queue_id) {
    q = await Queue.findOne().sort({ id: 1 }).lean();
    if (!q) {
      throw new ApiError(400, 'No active queues found');
    }
  } else {
    q = await Queue.findOne({ id: Number(req.query.queue_id) }).lean();
  }

  if (!q || !q.current_serving_token_id) {
    return res.json({ message: 'No token currently being served in this queue.' });
  }

  const entry = await QueueEntry.findOne({
    queue_id: q.id,
    token_id: q.current_serving_token_id
  }).lean();

  if (!entry) {
    return res.json({ message: 'Serving entry not found' });
  }

  const result = await QueueService.serveEntry({
    entryId: entry.id,
    adminUserEmail: 'demo-operator@smartq.gov.in'
  });

  return res.json(result);
}

export async function resetDemoDatabase(_req, res) {
  await DemoService.resetDemoData();
  try {
    const queues = await Queue.find().select('id').lean();
    for (const q of queues) {
      await wsManager.broadcastQueueEvent(q.id, EventType.QUEUE_RESET, {
        message: 'Demo data reset to clean initial state'
      });
    }
  } catch {
    // non-fatal websocket broadcast error
  }

  res.json({ message: 'Demo data refreshed successfully' });
}

