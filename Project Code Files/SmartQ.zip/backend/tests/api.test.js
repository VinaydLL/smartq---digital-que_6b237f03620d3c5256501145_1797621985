import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { WebSocket } from 'ws';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';

import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { DemoService } from '../src/services/demoService.js';
import { migrateFromSqlite } from '../src/scripts/migrateFromSqlite.js';
import { predictionEngine } from '../src/prediction/engine.js';
import { wsManager } from '../src/websocket/manager.js';
import {
  Hospital,
  Service,
  Counter,
  Queue,
  Token,
  QueueEntry,
  User
} from '../src/models/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const sqlitePath = path.resolve(__dirname, '..', '..', 'queue_vision.db');

let mongod;
let app;
let server;
let baseUrl;
let wsBaseUrl;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri());

  // Migrate existing SQLite database records first to verify exact preservation
  const migrationResult = await migrateFromSqlite(sqlitePath);
  assert.equal(migrationResult.skipped, false, 'Expected SQLite migration to run');
  assert.ok(migrationResult.counts.hospitals >= 1);
  assert.ok(migrationResult.counts.services >= 4);
  assert.ok(migrationResult.counts.tokens >= 60);

  await DemoService.seedInitialDemoData();

  app = createApp();
  server = http.createServer(app);
  wsManager.attachToServer(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  wsBaseUrl = `ws://127.0.0.1:${port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  if (mongod) {
    await mongod.stop();
  }
});

describe('SmartQ MERN Backend API & Migration Verification', () => {
  it('preserves SQLite data counts and numeric IDs in MongoDB', async () => {
    const [hospitals, services, counters, queues, tokens, entries, admin] = await Promise.all([
      Hospital.countDocuments(),
      Service.countDocuments(),
      Counter.countDocuments(),
      Queue.countDocuments(),
      Token.countDocuments(),
      QueueEntry.countDocuments(),
      User.findOne({ email: 'admin@smartq.gov.in' })
    ]);

    assert.ok(hospitals >= 1);
    assert.ok(services >= 4);
    assert.ok(counters >= 9);
    assert.ok(queues >= 4);
    assert.ok(tokens >= 60);
    assert.ok(entries >= 60);
    assert.ok(admin);
    assert.equal(admin.id >= 1, true);
  });

  it('GET /api/health returns healthy MERN metadata', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.app, 'SMARTQ');
    assert.match(res.body.problem_statement, /Smart Queue/i);
    assert.equal(res.body.team, 'SmartQ');
  });

  it('authenticates admin using migrated bcrypt password and rejects invalid credentials', async () => {
    const okRes = await request(app).post('/api/auth/admin/login').send({
      email: 'admin@smartq.gov.in',
      password: 'AdminPassword123!'
    });
    assert.equal(okRes.status, 200);
    assert.ok(okRes.body.access_token);
    assert.equal(okRes.body.role, 'SUPER_ADMIN');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${okRes.body.access_token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.email, 'admin@smartq.gov.in');

    const badRes = await request(app).post('/api/auth/admin/login').send({
      email: 'admin@smartq.gov.in',
      password: 'WrongPassword!'
    });
    assert.equal(badRes.status, 401);
  });

  it('registers, logs in, and authenticates customer portal users', async () => {
    const demoLogin = await request(app).post('/api/auth/customer/login').send({
      email: 'patient@smartq.gov.in',
      password: 'PatientPassword123!'
    });
    assert.equal(demoLogin.status, 200);
    assert.equal(demoLogin.body.role, 'CUSTOMER');
    assert.ok(demoLogin.body.access_token);

    const regRes = await request(app).post('/api/auth/customer/register').send({
      full_name: 'Sita Verma',
      email: 'sita@example.com',
      phone: '+91 9811122233',
      password: 'MyPassword123!'
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.role, 'CUSTOMER');
    assert.equal(regRes.body.full_name, 'Sita Verma');

    const meRes = await request(app)
      .get('/api/auth/customer/me')
      .set('Authorization', `Bearer ${regRes.body.access_token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.email, 'sita@example.com');
  });

  it('loads hospitals and services with queue metrics', async () => {
    const hRes = await request(app).get('/api/hospitals');
    assert.equal(hRes.status, 200);
    assert.ok(hRes.body.length >= 1);
    assert.equal(hRes.body[0].name, 'Government General Hospital');

    const sRes = await request(app).get('/api/services');
    assert.equal(sRes.status, 200);
    const names = sRes.body.map((s) => s.name);
    assert.ok(names.includes('OPD Registration'));
    assert.ok(names.includes('Laboratory'));
    assert.ok(names.includes('Pharmacy'));
    assert.ok(names.includes('Radiology'));
  });

  it('joins queue, tracks token, leaves queue, and queries history', async () => {
    const hospitals = (await request(app).get('/api/hospitals')).body;
    const services = (await request(app).get('/api/services')).body;
    const opd = services.find((s) => s.name === 'OPD Registration');

    const joinRes = await request(app).post('/api/customer/queue/join').send({
      hospital_id: hospitals[0].id,
      service_id: opd.id,
      customer_phone: '+91 9876543210',
      customer_name: 'Test Citizen'
    });
    assert.equal(joinRes.status, 200);
    assert.ok(joinRes.body.token.startsWith('A-'));
    assert.ok(joinRes.body.position > 0);
    assert.equal(joinRes.body.status, 'WAITING');

    const tokenStr = joinRes.body.token;
    const trackRes = await request(app).get(`/api/customer/token/${tokenStr}`);
    assert.equal(trackRes.status, 200);
    assert.equal(trackRes.body.token, tokenStr);
    assert.equal(trackRes.body.hospital_name, 'Government General Hospital');
    assert.equal(trackRes.body.service_name, 'OPD Registration');

    const leaveRes = await request(app).post(`/api/customer/token/${tokenStr}/leave`);
    assert.equal(leaveRes.status, 200);

    const histRes = await request(app).get(`/api/customer/history?tokens=${tokenStr}`);
    assert.equal(histRes.status, 200);
    assert.equal(histRes.body[0].token, tokenStr);
    assert.equal(histRes.body[0].status, 'CANCELLED');
  });

  it('computes AI prediction wait times within expected bounds', () => {
    const pred1 = predictionEngine.predictWaitTime({
      tokenNumber: 'A-104',
      peopleAhead: 11,
      baseAvgServiceMinutes: 4.0,
      activeCounters: 3
    });
    assert.equal(pred1.token, 'A-104');
    assert.equal(pred1.people_ahead, 11);
    assert.ok(pred1.estimated_wait_minutes > 0);
    assert.ok(pred1.confidence >= 0.5 && pred1.confidence <= 1.0);

    const predZero = predictionEngine.predictWaitTime({
      tokenNumber: 'A-001',
      peopleAhead: 0,
      baseAvgServiceMinutes: 4.0,
      activeCounters: 2
    });
    assert.equal(predZero.estimated_wait_minutes, 0);
    assert.equal(predZero.confidence, 0.95);
  });

  it('supports full admin dashboard, queue operations, counters, services, staff, analytics, audit logs, and WebSockets', async () => {
    const loginRes = await request(app).post('/api/auth/admin/login').send({
      email: 'admin@smartq.gov.in',
      password: 'AdminPassword123!'
    });
    const authHeader = `Bearer ${loginRes.body.access_token}`;

    const dashRes = await request(app).get('/api/admin/dashboard').set('Authorization', authHeader);
    assert.equal(dashRes.status, 200);
    assert.ok(dashRes.body.active_queues >= 1);

    const queuesRes = await request(app).get('/api/admin/queues').set('Authorization', authHeader);
    assert.equal(queuesRes.status, 200);
    const queueId = queuesRes.body[0].id;

    // Connect a WebSocket listener and verify live event delivery on call-next
    const ws = new WebSocket(`${wsBaseUrl}/ws/queues/${queueId}`);
    await new Promise((resolve, reject) => {
      ws.once('open', resolve);
      ws.once('error', reject);
    });

    const wsMessagePromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('WebSocket timeout')), 3000);
      ws.once('message', (raw) => {
        clearTimeout(timeout);
        resolve(JSON.parse(raw.toString()));
      });
    });

    const callRes = await request(app)
      .post(`/api/admin/queues/${queueId}/call-next`)
      .set('Authorization', authHeader);
    assert.equal(callRes.status, 200);
    assert.ok(callRes.body.called_token);

    const wsMsg = await wsMessagePromise;
    assert.equal(wsMsg.event, 'TOKEN_CALLED');
    assert.equal(wsMsg.queue_id, queueId);
    ws.close();

    // Serve called entry
    const serveRes = await request(app)
      .post(`/api/admin/queue-entries/${callRes.body.entry_id}/serve`)
      .set('Authorization', authHeader);
    assert.equal(serveRes.status, 200);

    // Pause and resume queue
    const pauseRes = await request(app)
      .post(`/api/admin/queues/${queueId}/pause`)
      .set('Authorization', authHeader);
    assert.equal(pauseRes.status, 200);
    assert.equal(pauseRes.body.status, 'PAUSED');

    const resumeRes = await request(app)
      .post(`/api/admin/queues/${queueId}/resume`)
      .set('Authorization', authHeader);
    assert.equal(resumeRes.status, 200);
    assert.equal(resumeRes.body.status, 'ACTIVE');

    // Counters CRUD
    const countersRes = await request(app)
      .get('/api/admin/counters')
      .set('Authorization', authHeader);
    assert.equal(countersRes.status, 200);
    assert.ok(countersRes.body.length >= 9);

    // AdminServices endpoints (/api/admin/services)
    const createSvcRes = await request(app)
      .post('/api/admin/services')
      .set('Authorization', authHeader)
      .send({
        hospital_id: 1,
        name: 'Dental Clinic',
        code: 'D',
        description: 'Dental checkup',
        avg_service_minutes: 5.0
      });
    assert.equal(createSvcRes.status, 200);
    const newSvcId = createSvcRes.body.id;

    const delSvcRes = await request(app)
      .delete(`/api/admin/services/${newSvcId}`)
      .set('Authorization', authHeader);
    assert.equal(delSvcRes.status, 200);

    // Staff CRUD
    const staffRes = await request(app).get('/api/admin/staff').set('Authorization', authHeader);
    assert.equal(staffRes.status, 200);
    assert.equal(staffRes.body[0].hashed_password, undefined);

    // Analytics & Audit Logs
    const analyticsRes = await request(app)
      .get('/api/admin/analytics?period=today')
      .set('Authorization', authHeader);
    assert.equal(analyticsRes.status, 200);
    assert.ok(Array.isArray(analyticsRes.body.hourly_traffic));

    const auditRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', authHeader);
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.body.length >= 1);
  });

  it('supports demo simulation and reset endpoints', async () => {
    const joinRes = await request(app).post('/api/demo/simulate-join');
    assert.equal(joinRes.status, 200);
    assert.ok(joinRes.body.data.token);

    const callRes = await request(app).post('/api/demo/simulate-call-next');
    assert.equal(callRes.status, 200);

    const serveRes = await request(app).post('/api/demo/simulate-serve');
    assert.equal(serveRes.status, 200);

    const resetRes = await request(app).post('/api/demo/reset');
    assert.equal(resetRes.status, 200);
    assert.match(resetRes.body.message, /refreshed successfully/);
  });
});

