import { Service, Queue, QueueEntry, Counter, EntryStatus, QueueStatus } from '../models/index.js';
import { ApiError } from '../middleware/errorHandler.js';
import { parsePositiveInt, requireFields } from '../middleware/validate.js';

export async function listServices(req, res) {
  const filter = { is_active: true };
  if (req.query.hospital_id) {
    filter.hospital_id = Number(req.query.hospital_id);
  }

  const services = await Service.find(filter).sort({ id: 1 }).lean();
  const results = [];

  for (const s of services) {
    const activeCntrs = await Counter.countDocuments({
      service_id: s.id,
      is_active: true
    });

    const q = await Queue.findOne({ service_id: s.id }).lean();
    let waitingCount = 0;
    if (q) {
      waitingCount = await QueueEntry.countDocuments({
        queue_id: q.id,
        status: EntryStatus.WAITING
      });
    }

    const estWait = Math.round((waitingCount * s.avg_service_minutes) / Math.max(1, activeCntrs));

    results.push({
      id: s.id,
      hospital_id: s.hospital_id,
      name: s.name,
      code: s.code,
      description: s.description ?? null,
      avg_service_minutes: s.avg_service_minutes,
      is_active: s.is_active,
      created_at: s.created_at,
      active_counters_count: activeCntrs,
      current_waiting: waitingCount,
      estimated_wait_minutes: estWait
    });
  }

  res.json(results);
}

export async function createService(req, res) {
  requireFields(req.body, ['hospital_id', 'name', 'code']);
  const {
    hospital_id,
    name,
    code,
    description = null,
    avg_service_minutes = 4.0,
    is_active = true
  } = req.body;

  const s = await Service.create({
    hospital_id: Number(hospital_id),
    name,
    code,
    description,
    avg_service_minutes: Number(avg_service_minutes),
    is_active
  });

  await Queue.create({
    hospital_id: s.hospital_id,
    service_id: s.id,
    status: QueueStatus.ACTIVE
  });

  res.json({
    id: s.id,
    hospital_id: s.hospital_id,
    name: s.name,
    code: s.code,
    description: s.description ?? null,
    avg_service_minutes: s.avg_service_minutes,
    is_active: s.is_active,
    created_at: s.created_at,
    active_counters_count: 0,
    current_waiting: 0,
    estimated_wait_minutes: 0
  });
}

export async function updateService(req, res) {
  const serviceId = parsePositiveInt(req.params.service_id, 'service_id');
  const s = await Service.findOne({ id: serviceId });
  if (!s) {
    throw new ApiError(404, 'Service not found');
  }

  const allowedFields = ['name', 'code', 'description', 'avg_service_minutes', 'is_active'];
  for (const key of allowedFields) {
    if (req.body[key] !== undefined) {
      s[key] = req.body[key];
    }
  }
  await s.save();

  const activeCntrs = await Counter.countDocuments({ service_id: s.id, is_active: true });
  res.json({
    id: s.id,
    hospital_id: s.hospital_id,
    name: s.name,
    code: s.code,
    description: s.description ?? null,
    avg_service_minutes: s.avg_service_minutes,
    is_active: s.is_active,
    created_at: s.created_at,
    active_counters_count: activeCntrs,
    current_waiting: 0,
    estimated_wait_minutes: 0
  });
}

export async function deleteService(req, res) {
  const serviceId = parsePositiveInt(req.params.service_id, 'service_id');
  const s = await Service.findOne({ id: serviceId });
  if (!s) {
    throw new ApiError(404, 'Service not found');
  }

  s.is_active = false;
  await s.save();

  res.json({ message: `Service ${s.name} disabled successfully` });
}

