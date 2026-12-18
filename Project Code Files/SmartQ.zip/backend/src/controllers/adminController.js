import {
  User,
  Hospital,
  Service,
  Counter,
  Queue,
  QueueEntry,
  Token,
  AuditLog,
  EntryStatus,
  UserRole
} from '../models/index.js';
import { QueueService } from '../services/queueService.js';
import { AnalyticsService } from '../services/analyticsService.js';
import { hashPassword } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import { parsePositiveInt, requireFields } from '../middleware/validate.js';

export async function getAdminDashboardStats(_req, res) {
  const stats = await AnalyticsService.getDashboardSummary();
  res.json(stats);
}

export async function getAllAdminQueues(_req, res) {
  const queues = await Queue.find().sort({ id: 1 }).lean();
  const results = [];

  for (const q of queues) {
    const service = await Service.findOne({ id: q.service_id }).lean();
    if (!service) continue;

    const waitingCount = await QueueEntry.countDocuments({
      queue_id: q.id,
      status: EntryStatus.WAITING
    });

    let servingTokenStr = null;
    if (q.current_serving_token_id) {
      const stok = await Token.findOne({ id: q.current_serving_token_id }).lean();
      if (stok) servingTokenStr = stok.token_number;
    }

    const activeCntrs = await Counter.countDocuments({
      hospital_id: q.hospital_id,
      service_id: q.service_id,
      is_active: true
    });

    const avgWait = Math.round((waitingCount * service.avg_service_minutes) / Math.max(1, activeCntrs));

    results.push({
      id: q.id,
      hospital_id: q.hospital_id,
      service_id: service.id,
      service_name: service.name,
      service_code: service.code,
      status: q.status,
      waiting_count: waitingCount,
      serving_token: servingTokenStr,
      avg_wait_minutes: avgWait,
      active_counters: activeCntrs,
      total_joined_today: q.total_joined_today,
      total_served_today: q.total_served_today
    });
  }

  res.json(results);
}

export async function getQueueDetail(req, res) {
  const queueId = parsePositiveInt(req.params.queue_id, 'queue_id');
  const queue = await Queue.findOne({ id: queueId }).lean();
  if (!queue) {
    throw new ApiError(404, 'Queue not found');
  }

  const [service, hospital] = await Promise.all([
    Service.findOne({ id: queue.service_id }).lean(),
    Hospital.findOne({ id: queue.hospital_id }).lean()
  ]);

  let currentServingItem = null;
  if (queue.current_serving_token_id) {
    const servingEntry = await QueueEntry.findOne({
      queue_id: queue.id,
      token_id: queue.current_serving_token_id
    }).lean();

    if (servingEntry) {
      const t = await Token.findOne({ id: servingEntry.token_id }).lean();
      let cName = null;
      if (servingEntry.counter_id) {
        const cnt = await Counter.findOne({ id: servingEntry.counter_id }).lean();
        if (cnt) cName = cnt.name;
      }
      currentServingItem = {
        id: servingEntry.id,
        token_number: t?.token_number || 'N/A',
        customer_name: servingEntry.customer_name,
        customer_phone: servingEntry.customer_phone ?? null,
        position: servingEntry.position,
        status: servingEntry.status,
        joined_at: servingEntry.joined_at,
        called_at: servingEntry.called_at,
        served_at: servingEntry.served_at,
        estimated_wait_minutes: servingEntry.estimated_wait_minutes,
        counter_name: cName
      };
    }
  }

  const waitingDb = await QueueEntry.find({
    queue_id: queue.id,
    status: EntryStatus.WAITING
  })
    .sort({ id: 1 })
    .lean();

  const servedDb = await QueueEntry.find({
    queue_id: queue.id,
    status: EntryStatus.SERVED
  })
    .sort({ served_at: -1 })
    .limit(10)
    .lean();

  const allTokenIds = [
    ...waitingDb.map((e) => e.token_id),
    ...servedDb.map((e) => e.token_id)
  ];
  const tokens = await Token.find({ id: { $in: allTokenIds } }).lean();
  const tokenMap = new Map(tokens.map((t) => [t.id, t.token_number]));

  const mapEntry = (e) => ({
    id: e.id,
    token_number: tokenMap.get(e.token_id) || 'N/A',
    customer_name: e.customer_name,
    customer_phone: e.customer_phone ?? null,
    position: e.position,
    status: e.status,
    joined_at: e.joined_at,
    called_at: e.called_at,
    served_at: e.served_at,
    estimated_wait_minutes: e.estimated_wait_minutes,
    counter_name: null
  });

  const waitingItems = waitingDb.map(mapEntry);
  const servedItems = servedDb.map(mapEntry);

  const countersDb = await Counter.find({
    hospital_id: queue.hospital_id,
    service_id: queue.service_id
  })
    .sort({ counter_number: 1 })
    .lean();

  const counterItems = [];
  for (const c of countersDb) {
    let curTokStr = null;
    if (c.current_token_id) {
      const ctok = await Token.findOne({ id: c.current_token_id }).lean();
      if (ctok) curTokStr = ctok.token_number;
    }
    counterItems.push({
      id: c.id,
      hospital_id: c.hospital_id,
      service_id: c.service_id,
      counter_number: c.counter_number,
      name: c.name,
      is_active: c.is_active,
      service_name: service.name,
      current_token_number: curTokStr,
      staff_user_name: null
    });
  }

  const activeCntNum = counterItems.filter((c) => c.is_active).length;
  const avgW = Math.round(
    (waitingItems.length * (service.avg_service_minutes || 4.0)) / Math.max(1, activeCntNum)
  );

  res.json({
    id: queue.id,
    service_id: service.id,
    service_name: service.name,
    hospital_name: hospital.name,
    status: queue.status,
    current_serving: currentServingItem,
    waiting_entries: waitingItems,
    served_entries: servedItems,
    skipped_entries: [],
    active_counters: counterItems,
    avg_wait_minutes: avgW
  });
}

export async function callNextCustomer(req, res) {
  const queueId = parsePositiveInt(req.params.queue_id, 'queue_id');
  const counterId = req.query.counter_id ? Number(req.query.counter_id) : null;

  const result = await QueueService.callNext({
    queueId,
    counterId,
    adminUserEmail: req.user.email
  });

  res.json(result);
}

export async function markCustomerServed(req, res) {
  const entryId = parsePositiveInt(req.params.entry_id, 'entry_id');
  const result = await QueueService.serveEntry({
    entryId,
    adminUserEmail: req.user.email
  });
  res.json(result);
}

export async function markCustomerSkipped(req, res) {
  const entryId = parsePositiveInt(req.params.entry_id, 'entry_id');
  const result = await QueueService.skipEntry({
    entryId,
    adminUserEmail: req.user.email
  });
  res.json(result);
}

export async function recallCustomer(req, res) {
  const entryId = parsePositiveInt(req.params.entry_id, 'entry_id');
  const result = await QueueService.recallEntry({
    entryId,
    adminUserEmail: req.user.email
  });
  res.json(result);
}

export async function pauseQueue(req, res) {
  const queueId = parsePositiveInt(req.params.queue_id, 'queue_id');
  const result = await QueueService.pauseResumeQueue({
    queueId,
    action: 'PAUSE',
    adminUserEmail: req.user.email
  });
  res.json(result);
}

export async function resumeQueue(req, res) {
  const queueId = parsePositiveInt(req.params.queue_id, 'queue_id');
  const result = await QueueService.pauseResumeQueue({
    queueId,
    action: 'RESUME',
    adminUserEmail: req.user.email
  });
  res.json(result);
}

export async function listCounters(req, res) {
  const filter = {};
  if (req.query.hospital_id) {
    filter.hospital_id = Number(req.query.hospital_id);
  }

  const counters = await Counter.find(filter).sort({ counter_number: 1 }).lean();
  const results = [];

  for (const c of counters) {
    let svcName = null;
    if (c.service_id) {
      const s = await Service.findOne({ id: c.service_id }).lean();
      if (s) svcName = s.name;
    }

    let tokStr = null;
    if (c.current_token_id) {
      const t = await Token.findOne({ id: c.current_token_id }).lean();
      if (t) tokStr = t.token_number;
    }

    results.push({
      id: c.id,
      hospital_id: c.hospital_id,
      service_id: c.service_id ?? null,
      counter_number: c.counter_number,
      name: c.name,
      is_active: c.is_active,
      service_name: svcName,
      current_token_number: tokStr,
      staff_user_name: null
    });
  }

  res.json(results);
}

export async function createCounter(req, res) {
  requireFields(req.body, ['hospital_id', 'counter_number', 'name']);
  const {
    hospital_id,
    service_id = null,
    counter_number,
    name,
    is_active = true,
    staff_user_id = null
  } = req.body;

  const c = await Counter.create({
    hospital_id: Number(hospital_id),
    service_id: service_id !== null && service_id !== undefined ? Number(service_id) : null,
    counter_number: Number(counter_number),
    name,
    is_active: Boolean(is_active),
    staff_user_id: staff_user_id !== null && staff_user_id !== undefined ? Number(staff_user_id) : null
  });

  await AuditLog.create({
    user_email: req.user.email,
    action: 'CREATE_COUNTER',
    entity_type: 'COUNTER',
    entity_id: String(c.counter_number),
    details: `Created counter ${c.name}`
  });

  res.json({
    id: c.id,
    hospital_id: c.hospital_id,
    service_id: c.service_id ?? null,
    counter_number: c.counter_number,
    name: c.name,
    is_active: c.is_active,
    service_name: null,
    current_token_number: null,
    staff_user_name: null
  });
}

export async function updateCounter(req, res) {
  const counterId = parsePositiveInt(req.params.counter_id, 'counter_id');
  const c = await Counter.findOne({ id: counterId });
  if (!c) {
    throw new ApiError(404, 'Counter not found');
  }

  const allowed = ['name', 'service_id', 'is_active', 'counter_number', 'staff_user_id'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      c[key] = req.body[key];
    }
  }
  await c.save();

  await AuditLog.create({
    user_email: req.user.email,
    action: 'UPDATE_COUNTER',
    entity_type: 'COUNTER',
    entity_id: String(c.id),
    details: `Updated counter ${c.name} (active: ${c.is_active})`
  });

  res.json({
    id: c.id,
    hospital_id: c.hospital_id,
    service_id: c.service_id ?? null,
    counter_number: c.counter_number,
    name: c.name,
    is_active: c.is_active,
    service_name: null,
    current_token_number: null,
    staff_user_name: null
  });
}

export async function listStaffMembers(_req, res) {
  const users = await User.find()
    .select('-hashed_password')
    .sort({ id: -1 })
    .lean();

  res.json(
    users.map((u) => ({
      id: u.id,
      email: u.email,
      full_name: u.full_name,
      role: u.role,
      hospital_id: u.hospital_id ?? null,
      is_active: u.is_active,
      created_at: u.created_at
    }))
  );
}

export async function createStaffMember(req, res) {
  requireFields(req.body, ['email', 'password', 'full_name']);
  const {
    email,
    password,
    full_name,
    role = UserRole.QUEUE_STAFF,
    hospital_id = null
  } = req.body;

  const existing = await User.findOne({ email: String(email).trim() });
  if (existing) {
    throw new ApiError(400, 'User with this email already exists');
  }

  const u = await User.create({
    email: String(email).trim(),
    hashed_password: await hashPassword(password),
    full_name,
    role,
    hospital_id: hospital_id !== null && hospital_id !== undefined ? Number(hospital_id) : null,
    is_active: true
  });

  await AuditLog.create({
    user_email: req.user.email,
    action: 'CREATE_STAFF',
    entity_type: 'USER',
    entity_id: u.email,
    details: `Added staff member ${u.full_name} with role ${u.role}`
  });

  res.json({
    id: u.id,
    email: u.email,
    full_name: u.full_name,
    role: u.role,
    hospital_id: u.hospital_id ?? null,
    is_active: u.is_active,
    created_at: u.created_at
  });
}

export async function updateStaffMember(req, res) {
  const userId = parsePositiveInt(req.params.user_id, 'user_id');
  const u = await User.findOne({ id: userId });
  if (!u) {
    throw new ApiError(404, 'Staff member not found');
  }

  if (req.body.password) {
    u.hashed_password = await hashPassword(req.body.password);
  }
  for (const key of ['full_name', 'role', 'is_active']) {
    if (req.body[key] !== undefined) {
      u[key] = req.body[key];
    }
  }
  await u.save();

  await AuditLog.create({
    user_email: req.user.email,
    action: 'UPDATE_STAFF',
    entity_type: 'USER',
    entity_id: String(u.id),
    details: `Updated staff member ${u.email}`
  });

  res.json({
    id: u.id,
    email: u.email,
    full_name: u.full_name,
    role: u.role,
    hospital_id: u.hospital_id ?? null,
    is_active: u.is_active,
    created_at: u.created_at
  });
}

export async function getAnalytics(req, res) {
  const period = req.query.period ? String(req.query.period) : 'today';
  const data = await AnalyticsService.getDetailedAnalytics(period);
  res.json(data);
}

export async function getAuditLogs(req, res) {
  const limit = req.query.limit ? Math.min(200, Math.max(1, Number(req.query.limit))) : 50;
  const logs = await AuditLog.find().sort({ id: -1 }).limit(limit).lean();
  res.json(
    logs.map((l) => ({
      id: l.id,
      user_email: l.user_email,
      action: l.action,
      entity_type: l.entity_type,
      entity_id: l.entity_id ?? null,
      details: l.details ?? null,
      timestamp: l.timestamp
    }))
  );
}

