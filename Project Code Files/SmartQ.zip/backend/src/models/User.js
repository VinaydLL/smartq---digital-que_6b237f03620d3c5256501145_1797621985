import mongoose from 'mongoose';
import { UserRole } from './enums.js';
import { configureModelSchema } from './schemaPlugin.js';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, index: true, maxlength: 150 },
    hashed_password: { type: String, required: true, maxlength: 255 },
    full_name: { type: String, required: true, maxlength: 150 },
    role: { type: String, default: UserRole.QUEUE_STAFF, required: true, maxlength: 50 },
    hospital_id: { type: Number, default: null, index: true },
    is_active: { type: Boolean, default: true },
    created_at: { type: Date, default: () => new Date() }
  },
  { collection: 'users', versionKey: false }
);

configureModelSchema(userSchema, 'users');

export const User = mongoose.model('User', userSchema);

