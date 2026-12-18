import mongoose from 'mongoose';
import { EntryStatus } from './enums.js';
import { configureModelSchema } from './schemaPlugin.js';

const tokenSchema = new mongoose.Schema(
  {
    token_number: { type: String, required: true, unique: true, index: true, maxlength: 20 },
    queue_id: { type: Number, required: true, index: true },
    service_id: { type: Number, required: true, index: true },
    date: { type: String, required: true, maxlength: 10 },
    sequence_number: { type: Number, required: true },
    status: { type: String, default: EntryStatus.WAITING, required: true, maxlength: 30 }
  },
  { collection: 'tokens', versionKey: false }
);

configureModelSchema(tokenSchema, 'tokens');

export const Token = mongoose.model('Token', tokenSchema);

