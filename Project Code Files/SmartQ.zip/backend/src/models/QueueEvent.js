import mongoose from 'mongoose';
import { configureModelSchema } from './schemaPlugin.js';

const queueEventSchema = new mongoose.Schema(
  {
    queue_id: { type: Number, required: true, index: true },
    queue_entry_id: { type: Number, default: null },
    event_type: { type: String, required: true, maxlength: 50 },
    details_json: { type: String, default: null },
    created_at: { type: Date, default: () => new Date() }
  },
  { collection: 'queue_events', versionKey: false }
);

configureModelSchema(queueEventSchema, 'queue_events');

export const QueueEvent = mongoose.model('QueueEvent', queueEventSchema);

