import mongoose from 'mongoose';
import { configureModelSchema } from './schemaPlugin.js';

const serviceTimeSchema = new mongoose.Schema(
  {
    service_id: { type: Number, required: true, index: true },
    counter_id: { type: Number, default: null },
    duration_seconds: { type: Number, required: true },
    recorded_at: { type: Date, default: () => new Date() }
  },
  { collection: 'service_times', versionKey: false }
);

configureModelSchema(serviceTimeSchema, 'service_times');

export const ServiceTime = mongoose.model('ServiceTime', serviceTimeSchema);

