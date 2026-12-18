import mongoose from 'mongoose';
import { QueueStatus } from './enums.js';
import { configureModelSchema } from './schemaPlugin.js';

const queueSchema = new mongoose.Schema(
  {
    hospital_id: { type: Number, required: true, index: true },
    service_id: { type: Number, required: true, index: true },
    status: { type: String, default: QueueStatus.ACTIVE, required: true, maxlength: 30 },
    current_serving_token_id: { type: Number, default: null },
    total_joined_today: { type: Number, default: 0 },
    total_served_today: { type: Number, default: 0 },
    created_at: { type: Date, default: () => new Date() },
    updated_at: { type: Date, default: () => new Date() }
  },
  { collection: 'queues', versionKey: false }
);

queueSchema.pre('save', function () {
  this.updated_at = new Date();
});

configureModelSchema(queueSchema, 'queues');

export const Queue = mongoose.model('Queue', queueSchema);

