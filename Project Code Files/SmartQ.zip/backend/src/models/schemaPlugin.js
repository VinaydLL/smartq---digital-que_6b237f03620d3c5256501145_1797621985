import { getNextSequence } from './CounterSequence.js';

/**
 * Configures auto-incrementing numeric `id` field (preserving SQLite/FastAPI API contracts)
 * and strips internal Mongo `_id` and `__v` in JSON serialization.
 */
export function configureModelSchema(schema, sequenceName) {
  schema.add({
    id: { type: Number, unique: true, index: true }
  });

  schema.pre('save', async function () {
    if (this.id === undefined || this.id === null) {
      this.id = await getNextSequence(sequenceName);
    }
  });

  const transform = (_doc, ret) => {
    delete ret._id;
    delete ret.__v;
    return ret;
  };

  schema.set('toJSON', { virtuals: false, transform });
  schema.set('toObject', { virtuals: false, transform });
}

