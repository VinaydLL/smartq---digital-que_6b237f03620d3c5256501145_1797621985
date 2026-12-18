import {
  User,
  Customer,
  Role,
  Hospital,
  Service,
  Counter,
  Queue,
  QueueEntry,
  QueueEvent,
  Token,
  ServiceTime,
  UserRole,
  QueueStatus,
  EntryStatus
} from '../models/index.js';
import { hashPassword } from '../middleware/auth.js';

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export class DemoService {
  static async seedInitialDemoData() {
    // 1. Seed Roles
    const roles = [
      { name: UserRole.SUPER_ADMIN, description: 'Complete Administrative Authority' },
      { name: UserRole.HOSPITAL_ADMIN, description: 'Hospital Queue and Facility Administration' },
      { name: UserRole.QUEUE_STAFF, description: 'Counter and Patient Calling Operator' }
    ];
    for (const r of roles) {
      const existingRole = await Role.findOne({ name: r.name });
      if (!existingRole) {
        await Role.create(r);
      }
    }

    // 2. Seed Default Admin User & Demo Customer User
    const adminEmail = 'admin@smartq.gov.in';
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      await User.create({
        email: adminEmail,
        hashed_password: await hashPassword('AdminPassword123!'),
        full_name: 'Dr. Rajesh Sharma (Medical Superintendent)',
        role: UserRole.SUPER_ADMIN,
        is_active: true
      });
    }

    const demoPatientEmail = 'patient@smartq.gov.in';
    const existingPatient = await Customer.findOne({ email: demoPatientEmail });
    if (!existingPatient) {
      await Customer.create({
        email: demoPatientEmail,
        hashed_password: await hashPassword('PatientPassword123!'),
        full_name: 'Ramesh Kumar',
        phone: '+91 9876543210',
        is_active: true
      });
    }

    // 3. Seed Hospital
    let demoHospital = await Hospital.findOne({ code: 'GGH-DELHI' });
    if (!demoHospital) {
      demoHospital = await Hospital.create({
        name: 'Government General Hospital',
        code: 'GGH-DELHI',
        address: 'Near Central Secretariat, Rajpath Marg',
        city: 'New Delhi',
        state: 'Delhi NCT',
        phone: '+91-11-23384500',
        is_active: true
      });
    }

    // 4. Seed Services
    const servicesData = [
      {
        name: 'OPD Registration',
        code: 'A',
        desc: 'Outpatient clinic registration, triage and consultation tokens',
        avg_min: 4.0
      },
      {
        name: 'Laboratory',
        code: 'L',
        desc: 'Diagnostic blood tests, urine collection, pathology analysis',
        avg_min: 6.0
      },
      {
        name: 'Pharmacy',
        code: 'P',
        desc: 'Medicine dispensation, dosage guidance and prescriptions',
        avg_min: 3.0
      },
      {
        name: 'Radiology',
        code: 'R',
        desc: 'X-Ray, Ultrasound, CT Scan diagnostics',
        avg_min: 10.0
      }
    ];

    const servicesMap = {};
    for (const sInfo of servicesData) {
      let svc = await Service.findOne({
        hospital_id: demoHospital.id,
        name: sInfo.name
      });
      if (!svc) {
        svc = await Service.create({
          hospital_id: demoHospital.id,
          name: sInfo.name,
          code: sInfo.code,
          description: sInfo.desc,
          avg_service_minutes: sInfo.avg_min,
          is_active: true
        });
      }
      servicesMap[sInfo.name] = svc;
    }

    // 5. Seed Counters
    const countersData = [
      { num: 1, name: 'Counter 1', svc: 'OPD Registration' },
      { num: 2, name: 'Counter 2', svc: 'OPD Registration' },
      { num: 3, name: 'Counter 3', svc: 'OPD Registration' },
      { num: 4, name: 'Counter 4 (Fast Track)', svc: 'OPD Registration' },
      { num: 5, name: 'Lab Counter 1', svc: 'Laboratory' },
      { num: 6, name: 'Lab Counter 2', svc: 'Laboratory' },
      { num: 7, name: 'Pharmacy Counter 1', svc: 'Pharmacy' },
      { num: 8, name: 'Pharmacy Counter 2', svc: 'Pharmacy' },
      { num: 9, name: 'Radiology Desk 1', svc: 'Radiology' }
    ];

    for (const cInfo of countersData) {
      const svc = servicesMap[cInfo.svc];
      const existingC = await Counter.findOne({
        hospital_id: demoHospital.id,
        counter_number: cInfo.num
      });
      if (!existingC) {
        await Counter.create({
          hospital_id: demoHospital.id,
          service_id: svc ? svc.id : null,
          counter_number: cInfo.num,
          name: cInfo.name,
          is_active: true
        });
      }
    }

    // 6. Seed Historical Service Times
    const existingTimesCount = await ServiceTime.countDocuments();
    if (existingTimesCount === 0) {
      for (const svc of Object.values(servicesMap)) {
        const baseSec = Math.floor(svc.avg_service_minutes * 60);
        for (let i = 0; i < 25; i += 1) {
          const dur = randomInt(Math.max(60, baseSec - 90), baseSec + 120);
          const offsetMs = randomInt(10, 300) * 60 * 1000;
          await ServiceTime.create({
            service_id: svc.id,
            duration_seconds: dur,
            recorded_at: new Date(Date.now() - offsetMs)
          });
        }
      }
    }

    // 7. Seed Queues and realistic entries
    const todayStr = new Date().toISOString().slice(0, 10);
    const nowMs = Date.now();

    for (const [sName, svc] of Object.entries(servicesMap)) {
      let queue = await Queue.findOne({
        hospital_id: demoHospital.id,
        service_id: svc.id
      });
      if (!queue) {
        queue = await Queue.create({
          hospital_id: demoHospital.id,
          service_id: svc.id,
          status: QueueStatus.ACTIVE,
          total_joined_today: 0,
          total_served_today: 0
        });
      }

      const existingTokensCount = await Token.countDocuments({ queue_id: queue.id });
      if (existingTokensCount >= 10) {
        await Token.updateMany(
          { queue_id: queue.id, date: { $ne: todayStr } },
          { $set: { date: todayStr } }
        );
        continue;
      }

      const countToSeed = sName === 'OPD Registration' ? 25 : 12;
      const prefix = svc.code;
      const startSeq = sName === 'OPD Registration' ? 90 : 20;

      for (let i = 0; i < countToSeed; i += 1) {
        const seq = startSeq + i;
        const tokenStr = `${prefix}-${String(seq).padStart(3, '0')}`;

        let status = EntryStatus.WAITING;
        if (i < 3) status = EntryStatus.SERVED;
        else if (i === 3) status = EntryStatus.CALLED;

        let token = await Token.findOne({ token_number: tokenStr });
        if (token) {
          token.date = todayStr;
          token.status = status;
          token.queue_id = queue.id;
          token.service_id = svc.id;
          await token.save();
        } else {
          token = await Token.create({
            token_number: tokenStr,
            queue_id: queue.id,
            service_id: svc.id,
            date: todayStr,
            sequence_number: seq,
            status
          });
        }

        const joinedAt = new Date(nowMs - (countToSeed - i) * 6 * 60 * 1000);
        const calledAt =
          status === EntryStatus.CALLED || status === EntryStatus.SERVED
            ? new Date(nowMs - 4 * 60 * 1000)
            : null;
        const servedAt = status === EntryStatus.SERVED ? new Date(nowMs - 2 * 60 * 1000) : null;
        const position = i >= 3 ? i - 3 : 0;
        const estWait = Math.max(0, (i - 3) * Math.floor(svc.avg_service_minutes));

        let entry = await QueueEntry.findOne({ token_id: token.id });
        if (!entry) {
          entry = await QueueEntry.create({
            queue_id: queue.id,
            token_id: token.id,
            customer_phone: `+91 98765${randomInt(10000, 99999)}`,
            customer_name: `Citizen ${tokenStr}`,
            position,
            status,
            joined_at: joinedAt,
            called_at: calledAt,
            served_at: servedAt,
            estimated_wait_minutes: estWait
          });
        } else {
          entry.position = position;
          entry.status = status;
          entry.joined_at = joinedAt;
          entry.called_at = calledAt;
          entry.served_at = servedAt;
          entry.estimated_wait_minutes = estWait;
          await entry.save();
        }

        if (status === EntryStatus.CALLED) {
          queue.current_serving_token_id = token.id;
          const counter = await Counter.findOne({
            hospital_id: demoHospital.id,
            service_id: svc.id
          }).sort({ id: 1 });
          if (counter) {
            entry.counter_id = counter.id;
            await entry.save();
            counter.current_token_id = token.id;
            await counter.save();
          }
        }
      }

      queue.total_joined_today = countToSeed;
      queue.total_served_today = 3;
      await queue.save();
    }
  }

  static async resetDemoData() {
    await Counter.updateMany({}, { $set: { current_token_id: null } });
    await Queue.updateMany({}, { $set: { current_serving_token_id: null } });
    await QueueEntry.deleteMany({});
    await QueueEvent.deleteMany({});
    await Token.deleteMany({});

    await DemoService.seedInitialDemoData();
  }
}

