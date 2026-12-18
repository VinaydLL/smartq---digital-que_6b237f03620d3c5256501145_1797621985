import mongoose from 'mongoose';
import { EntryStatus } from './enums.js';
import { configureModelSchema } from './schemaPlugin.js';

const queueEntrySchema = new mongoose.Schema(
  {
    queue_id: { type: Number, required: true, index: true },
    token_id: { type: Number, required: true, unique: true, index: true },
    customer_phone: { type: String, default: null, maxlength: 20 },
    customer_name: { type: String, default: 'Guest Customer', maxlength: 100 },
    position: { type: Number, default: 1 },
    status: { type: String, default: EntryStatus.WAITING, required: true, index: true, maxlength: 30 },
    joined_at: { type: Date, default: () => new Date() },
    called_at: { type: Date, default: null },
    served_at: { type: Date, default: null },
    counter_id: { type: Number, default: null },
    estimated_wait_minutes: { type: Number, default: 0 }
  },
  { collection: 'queue_entries', versionKey: false }
);

configureModelSchema(queueEntrySchema, 'queue_entries');

export const QueueEntry = mongoose.model('QueueEntry', queueEntrySchema);

