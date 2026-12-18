import mongoose from 'mongoose';
import { configureModelSchema } from './schemaPlugin.js';

const hospitalSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, index: true, maxlength: 200 },
    code: { type: String, required: true, unique: true, maxlength: 50 },
    address: { type: String, required: true, maxlength: 255 },
    city: { type: String, required: true, maxlength: 100 },
    state: { type: String, required: true, maxlength: 100 },
    phone: { type: String, default: null, maxlength: 20 },
    is_active: { type: Boolean, default: true },
    created_at: { type: Date, default: () => new Date() }
  },
  { collection: 'hospitals', versionKey: false }
);

configureModelSchema(hospitalSchema, 'hospitals');

export const Hospital = mongoose.model('Hospital', hospitalSchema);

