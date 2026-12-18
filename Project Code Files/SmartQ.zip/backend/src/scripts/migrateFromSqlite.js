import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import {
  Role,
  User,
  Hospital,
  Service,
  Counter,
  Queue,
  Token,
  QueueEntry,
  QueueEvent,
  ServiceTime,
  Notification,
  AuditLog,
  syncSequence
} from '../models/index.js';

function parseSqliteDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const str = String(value).trim();
  const iso = str.includes('T') ? str : `${str.replace(' ', 'T')}Z`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function parseBool(value, fallback = true) {
  if (value === undefined || value === null) return fallback;
  return Boolean(Number(value));
}

async function upsertCollection(Model, sequenceName, rows, transformRow) {
  let maxId = 0;
  let migrated = 0;

  for (const row of rows) {
    const doc = transformRow(row);
    if (doc.id > maxId) maxId = doc.id;

    await Model.updateOne(
      { id: doc.id },
      { $setOnInsert: doc },
      { upsert: true }
    );
    migrated += 1;
  }

  if (maxId > 0) {
    await syncSequence(sequenceName, maxId);
  }

  return migrated;
}

export async function migrateFromSqlite(sqlitePath = env.SQLITE_DB_PATH) {
  if (!fs.existsSync(sqlitePath)) {
    return { skipped: true, reason: `SQLite file not found at ${sqlitePath}` };
  }

  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
  const readTable = (tableName) => {
    const exists = sqlite
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
      .get(tableName);
    if (!exists) return [];
    return sqlite.prepare(`SELECT * FROM ${tableName}`).all();
  };

  try {
    const counts = {};

    counts.roles = await upsertCollection(Role, 'roles', readTable('roles'), (r) => ({
      id: r.id,
      name: r.name,
      description: r.description ?? null
    }));

    counts.hospitals = await upsertCollection(Hospital, 'hospitals', readTable('hospitals'), (r) => ({
      id: r.id,
      name: r.name,
      code: r.code,
      address: r.address,
      city: r.city,
      state: r.state,
      phone: r.phone ?? null,
      is_active: parseBool(r.is_active, true),
      created_at: parseSqliteDate(r.created_at) || new Date()
    }));

    counts.services = await upsertCollection(Service, 'services', readTable('services'), (r) => ({
      id: r.id,
      hospital_id: r.hospital_id,
      name: r.name,
      code: r.code,
      description: r.description ?? null,
      avg_service_minutes: Number(r.avg_service_minutes ?? 4.0),
      is_active: parseBool(r.is_active, true),
      created_at: parseSqliteDate(r.created_at) || new Date()
    }));

    counts.users = await upsertCollection(User, 'users', readTable('users'), (r) => ({
      id: r.id,
      email: r.email,
      hashed_password: r.hashed_password,
      full_name: r.full_name,
      role: r.role,
      hospital_id: r.hospital_id ?? null,
      is_active: parseBool(r.is_active, true),
      created_at: parseSqliteDate(r.created_at) || new Date()
    }));

    counts.counters = await upsertCollection(Counter, 'counters', readTable('counters'), (r) => ({
      id: r.id,
      hospital_id: r.hospital_id,
      service_id: r.service_id ?? null,
      counter_number: r.counter_number,
      name: r.name,
      is_active: parseBool(r.is_active, true),
      current_token_id: r.current_token_id ?? null,
      staff_user_id: r.staff_user_id ?? null
    }));

    counts.queues = await upsertCollection(Queue, 'queues', readTable('queues'), (r) => ({
      id: r.id,
      hospital_id: r.hospital_id,
      service_id: r.service_id,
      status: r.status,
      current_serving_token_id: r.current_serving_token_id ?? null,
      total_joined_today: Number(r.total_joined_today ?? 0),
      total_served_today: Number(r.total_served_today ?? 0),
      created_at: parseSqliteDate(r.created_at) || new Date(),
      updated_at: parseSqliteDate(r.updated_at) || new Date()
    }));

    counts.tokens = await upsertCollection(Token, 'tokens', readTable('tokens'), (r) => ({
      id: r.id,
      token_number: r.token_number,
      queue_id: r.queue_id,
      service_id: r.service_id,
      date: r.date,
      sequence_number: Number(r.sequence_number),
      status: r.status
    }));

    counts.queue_entries = await upsertCollection(
      QueueEntry,
      'queue_entries',
      readTable('queue_entries'),
      (r) => ({
        id: r.id,
        queue_id: r.queue_id,
        token_id: r.token_id,
        customer_phone: r.customer_phone ?? null,
        customer_name: r.customer_name || 'Guest Customer',
        position: Number(r.position ?? 1),
        status: r.status,
        joined_at: parseSqliteDate(r.joined_at) || new Date(),
        called_at: parseSqliteDate(r.called_at),
        served_at: parseSqliteDate(r.served_at),
        counter_id: r.counter_id ?? null,
        estimated_wait_minutes: Number(r.estimated_wait_minutes ?? 0)
      })
    );

    counts.queue_events = await upsertCollection(
      QueueEvent,
      'queue_events',
      readTable('queue_events'),
      (r) => ({
        id: r.id,
        queue_id: r.queue_id,
        queue_entry_id: r.queue_entry_id ?? null,
        event_type: r.event_type,
        details_json: r.details_json ?? null,
        created_at: parseSqliteDate(r.created_at) || new Date()
      })
    );

    counts.service_times = await upsertCollection(
      ServiceTime,
      'service_times',
      readTable('service_times'),
      (r) => ({
        id: r.id,
        service_id: r.service_id,
        counter_id: r.counter_id ?? null,
        duration_seconds: Number(r.duration_seconds),
        recorded_at: parseSqliteDate(r.recorded_at) || new Date()
      })
    );

    counts.notifications = await upsertCollection(
      Notification,
      'notifications',
      readTable('notifications'),
      (r) => ({
        id: r.id,
        customer_phone: r.customer_phone ?? null,
        token_number: r.token_number,
        type: r.type,
        message: r.message,
        channel: r.channel || 'BROWSER',
        status: r.status || 'SENT',
        sent_at: parseSqliteDate(r.sent_at) || new Date()
      })
    );

    counts.audit_logs = await upsertCollection(
      AuditLog,
      'audit_logs',
      readTable('audit_logs'),
      (r) => ({
        id: r.id,
        user_id: r.user_id ?? null,
        user_email: r.user_email,
        action: r.action,
        entity_type: r.entity_type,
        entity_id: r.entity_id ?? null,
        details: r.details ?? null,
        timestamp: parseSqliteDate(r.timestamp) || new Date()
      })
    );

    return { skipped: false, counts };
  } finally {
    sqlite.close();
  }
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  path.resolve(fileURLToPath(import.meta.url)).toLowerCase() ===
    path.resolve(process.argv[1]).toLowerCase();
if (isDirectRun) {
  (async () => {
    try {
      console.log(`Connecting to MongoDB at ${env.MONGODB_URI}...`);
      await connectDB(env.MONGODB_URI);
      const result = await migrateFromSqlite(env.SQLITE_DB_PATH);
      console.log('SQLite -> MongoDB migration result:', JSON.stringify(result, null, 2));
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('Migration failed:', err);
      await disconnectDB();
      process.exit(1);
    }
  })();
}
