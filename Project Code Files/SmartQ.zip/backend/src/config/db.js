import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '..', '..');

let embeddedMongo = null;

function isLocalMongoUri(uri) {
  return /^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/i.test(uri);
}

export async function connectDB(uri = env.MONGODB_URI) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2500 });
    return mongoose.connection;
  } catch (err) {
    if (env.NODE_ENV === 'test' || !isLocalMongoUri(uri)) {
      throw err;
    }

    // No external mongod running on localhost: start persistent embedded MongoDB automatically
    console.warn(
      `[SmartQ] External MongoDB not reachable at ${uri}. Starting local embedded MongoDB...`
    );

    const dbPath = path.join(backendDir, '.mongodb-data');
    fs.mkdirSync(dbPath, { recursive: true });

    try {
      embeddedMongo = await MongoMemoryServer.create({
        instance: {
          dbName: 'smartq',
          dbPath,
          storageEngine: 'wiredTiger'
        }
      });
    } catch {
      // Fallback to ephemeral embedded MongoDB if wiredTiger lock/dir fails
      embeddedMongo = await MongoMemoryServer.create({
        instance: { dbName: 'smartq' }
      });
    }

    const embeddedUri = embeddedMongo.getUri('smartq');
    await mongoose.connect(embeddedUri);
    console.log(`[SmartQ] Embedded MongoDB started at ${embeddedUri}`);
    return mongoose.connection;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (embeddedMongo) {
    await embeddedMongo.stop();
    embeddedMongo = null;
  }
}
