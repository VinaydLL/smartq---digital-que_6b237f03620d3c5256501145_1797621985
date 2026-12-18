import { Hospital, Service, Queue, QueueEntry, Counter, EntryStatus } from '../models/index.js';
import { ApiError } from '../middleware/errorHandler.js';
import { requireFields } from '../middleware/validate.js';

export async function listHospitals(_req, res) {
  const hospitals = await Hospital.find({ is_active: true }).sort({ id: 1 }).lean();
  const results = [];

  for (const h of hospitals) {
    const services = await Service.find({ hospital_id: h.id, is_active: true }).sort({ id: 1 }).lean();
    const servicesSummary = [];
    let totalWaitingHospital = 0;

    for (const s of services) {
      const q = await Queue.findOne({ hospital_id: h.id, service_id: s.id }).lean();
      let waitingCnt = 0;
      if (q) {
        waitingCnt = await QueueEntry.countDocuments({
          queue_id: q.id,
          status: EntryStatus.WAITING
        });
      }

      const activeCntrs = await Counter.countDocuments({
        hospital_id: h.id,
        service_id: s.id,
        is_active: true
      });

      const estWait = Math.round((waitingCnt * s.avg_service_minutes) / Math.max(1, activeCntrs));
      totalWaitingHospital += waitingCnt;

      servicesSummary.push({
        id: s.id,
        name: s.name,
        code: s.code,
        avg_service_minutes: s.avg_service_minutes,
        current_waiting: waitingCnt,
        estimated_wait_minutes: estWait,
        active_counters: activeCntrs,
        is_active: s.is_active
      });
    }

    results.push({
      id: h.id,
      name: h.name,
      code: h.code,
      address: h.address,
      city: h.city,
      state: h.state,
      phone: h.phone ?? null,
      is_active: h.is_active,
      created_at: h.created_at,
      active_services_count: services.length,
      total_waiting: totalWaitingHospital,
      services: servicesSummary
    });
  }

  res.json(results);
}

export async function createHospital(req, res) {
  requireFields(req.body, ['name', 'code', 'address', 'city', 'state']);
  const { name, code, address, city, state, phone = null, is_active = true } = req.body;

  const existing = await Hospital.findOne({ code });
  if (existing) {
    throw new ApiError(400, 'Hospital code already exists');
  }

  const h = await Hospital.create({
    name,
    code,
    address,
    city,
    state,
    phone,
    is_active
  });

  res.json({
    id: h.id,
    name: h.name,
    code: h.code,
    address: h.address,
    city: h.city,
    state: h.state,
    phone: h.phone ?? null,
    is_active: h.is_active,
    created_at: h.created_at,
    active_services_count: 0,
    total_waiting: 0,
    services: []
  });
}

