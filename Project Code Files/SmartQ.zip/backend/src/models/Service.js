import mongoose from 'mongoose';
import { configureModelSchema } from './schemaPlugin.js';

const serviceSchema = new mongoose.Schema(
  {
    hospital_id: { type: Number, required: true, index: true },
    name: { type: String, required: true, maxlength: 150 },
    code: { type: String, required: true, maxlength: 10 },
    description: { type: String, default: null, maxlength: 255 },
    avg_service_minutes: { type: Number, default: 4.0 },
    is_active: { type: Boolean, default: true },
    created_at: { type: Date, default: () => new Date() }
  },
  { collection: 'services', versionKey: false }
);

configureModelSchema(serviceSchema, 'services');

export const Service = mongoose.model('Service', serviceSchema);

