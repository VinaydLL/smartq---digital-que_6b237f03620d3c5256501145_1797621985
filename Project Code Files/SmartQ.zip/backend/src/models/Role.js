import mongoose from 'mongoose';
import { configureModelSchema } from './schemaPlugin.js';

const roleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, maxlength: 50 },
    description: { type: String, default: null, maxlength: 255 }
  },
  { collection: 'roles', versionKey: false }
);

configureModelSchema(roleSchema, 'roles');

export const Role = mongoose.model('Role', roleSchema);

