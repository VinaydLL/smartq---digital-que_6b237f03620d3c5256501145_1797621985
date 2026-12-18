import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '..', '..');
const rootDir = path.resolve(backendDir, '..');

// Load root .env first, then allow backend/.env to override if present
dotenv.config({ path: path.join(rootDir, '.env') });
dotenv.config({ path: path.join(backendDir, '.env'), override: true });

function parseBool(value, defaultValue = false) {
  if (value === undefined || value === null || value === '') return defaultValue;
  return ['true', '1', 'yes', 'on'].includes(String(value).trim().toLowerCase());
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 8000),
  HOST: process.env.HOST || '0.0.0.0',

  APP_NAME: process.env.APP_NAME || 'SMARTQ',
  APP_VERSION: process.env.APP_VERSION || '2.0.0-mern',
  PROBLEM_STATEMENT: process.env.PROBLEM_STATEMENT || 'AI-Powered Smart Queue Prediction & Management',
  TEAM_NAME: process.env.TEAM_NAME || 'SmartQ',

  API_V1_PREFIX: process.env.API_V1_PREFIX || '/api',
  SECRET_KEY: process.env.SECRET_KEY || 'smartq-super-secret-production-key',
  ACCESS_TOKEN_EXPIRE_MINUTES: Number(process.env.ACCESS_TOKEN_EXPIRE_MINUTES || 60 * 24),

  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smartq',
  SQLITE_DB_PATH: process.env.SQLITE_DB_PATH || path.join(rootDir, 'queue_vision.db'),
  MIGRATE_FROM_SQLITE: parseBool(process.env.MIGRATE_FROM_SQLITE, true),
  DEMO_MODE: parseBool(process.env.DEMO_MODE, true),

  CORS_ORIGINS: process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
    : ['*'],

  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || '',
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || '',
  TWILIO_FROM_NUMBER: process.env.TWILIO_FROM_NUMBER || ''
};

