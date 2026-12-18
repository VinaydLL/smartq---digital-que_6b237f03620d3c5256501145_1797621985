import mongoose from 'mongoose';
import { configureModelSchema } from './schemaPlugin.js';

const notificationSchema = new mongoose.Schema(
  {
    customer_phone: { type: String, default: null, maxlength: 20 },
    token_number: { type: String, required: true, maxlength: 20 },
    type: { type: String, required: true, maxlength: 50 },
    message: { type: String, required: true },
    channel: { type: String, default: 'BROWSER', maxlength: 20 },
    status: { type: String, default: 'SENT', maxlength: 20 },
    sent_at: { type: Date, default: () => new Date() }
  },
  { collection: 'notifications', versionKey: false }
);

configureModelSchema(notificationSchema, 'notifications');

export const Notification = mongoose.model('Notification', notificationSchema);

