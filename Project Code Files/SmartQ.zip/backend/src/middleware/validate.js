import { ApiError } from './errorHandler.js';

export function requireFields(body, fields) {
  const missing = fields.filter((field) => {
    const val = body?.[field];
    return val === undefined || val === null || val === '';
  });

  if (missing.length > 0) {
    throw new ApiError(400, `Missing required field(s): ${missing.join(', ')}`);
  }
}

export function parsePositiveInt(value, fieldName = 'id') {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ApiError(400, `Invalid ${fieldName}: must be a positive integer`);
  }
  return num;
}

