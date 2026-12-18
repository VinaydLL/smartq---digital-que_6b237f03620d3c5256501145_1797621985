import mongoose from 'mongoose';
import { configureModelSchema } from './schemaPlugin.js';

const auditLogSchema = new mongoose.Schema(
  {
    user_id: { type: Number, default: null },
    user_email: { type: String, required: true, maxlength: 150 },
    action: { type: String, required: true, maxlength: 100 },
    entity_type: { type: String, required: true, maxlength: 50 },
    entity_id: { type: String, default: null, maxlength: 50 },
    details: { type: String, default: null },
    timestamp: { type: Date, default: () => new Date() }
  },
  { collection: 'audit_logs', versionKey: false }
);

configureModelSchema(auditLogSchema, 'audit_logs');

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);

