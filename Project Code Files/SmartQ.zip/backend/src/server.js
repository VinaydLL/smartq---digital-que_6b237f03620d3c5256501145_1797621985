import http from 'node:http';
import fs from 'node:fs';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { Hospital } from './models/index.js';
import { DemoService } from './services/demoService.js';
import { migrateFromSqlite } from './scripts/migrateFromSqlite.js';
import { wsManager } from './websocket/manager.js';

async function bootstrapDatabase() {
  const hospitalCount = await Hospital.countDocuments();
  if (hospitalCount === 0 && env.MIGRATE_FROM_SQLITE && fs.existsSync(env.SQLITE_DB_PATH)) {
    const migration = await migrateFromSqlite(env.SQLITE_DB_PATH);
    console.log('[SmartQ] Migrated existing queue_vision.db records into MongoDB:', migration.counts);
  }

  if (env.DEMO_MODE) {
    await DemoService.seedInitialDemoData();
    console.log('[SmartQ] MongoDB initialized with demo dataset.');
  }
}

async function startServer() {
  await connectDB(env.MONGODB_URI);
  console.log(`[SmartQ] Connected to MongoDB: ${env.MONGODB_URI}`);

  await bootstrapDatabase();

  const app = createApp();
  const server = http.createServer(app);
  wsManager.attachToServer(server);

  server.listen(env.PORT, env.HOST, () => {
    console.log(`[SmartQ] Express + WebSocket MERN server running on http://${env.HOST}:${env.PORT}`);
  });

  const shutdown = async () => {
    console.log('[SmartQ] Shutting down gracefully...');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[SmartQ] Failed to start server:', err);
  process.exit(1);
});

