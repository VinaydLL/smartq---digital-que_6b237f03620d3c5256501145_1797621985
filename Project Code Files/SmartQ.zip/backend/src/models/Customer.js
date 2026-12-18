import mongoose from 'mongoose';
import { configureModelSchema } from './schemaPlugin.js';

const customerSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, index: true, maxlength: 150 },
    hashed_password: { type: String, required: true, maxlength: 255 },
    full_name: { type: String, required: true, maxlength: 150 },
    phone: { type: String, default: null, maxlength: 20 },
    is_active: { type: Boolean, default: true },
    created_at: { type: Date, default: () => new Date() }
  },
  { collection: 'customers', versionKey: false }
);

configureModelSchema(customerSchema, 'customers');

export const Customer = mongoose.model('Customer', customerSchema);

