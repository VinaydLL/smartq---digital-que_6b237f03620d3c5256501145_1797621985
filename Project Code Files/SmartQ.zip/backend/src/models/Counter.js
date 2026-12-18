import mongoose from 'mongoose';
import { configureModelSchema } from './schemaPlugin.js';

const counterSchema = new mongoose.Schema(
  {
    hospital_id: { type: Number, required: true, index: true },
    service_id: { type: Number, default: null, index: true },
    counter_number: { type: Number, required: true },
    name: { type: String, required: true, maxlength: 50 },
    is_active: { type: Boolean, default: true },
    current_token_id: { type: Number, default: null },
    staff_user_id: { type: Number, default: null }
  },
  { collection: 'counters', versionKey: false }
);

configureModelSchema(counterSchema, 'counters');

export const Counter = mongoose.model('Counter', counterSchema);

