import mongoose from 'mongoose';

const counterSequenceSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 }
  },
  {
    collection: 'counter_sequences',
    versionKey: false
  }
);

export const CounterSequence = mongoose.model('CounterSequence', counterSequenceSchema);

export async function getNextSequence(sequenceName) {
  const updated = await CounterSequence.findByIdAndUpdate(
    sequenceName,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return updated.seq;
}

export async function syncSequence(sequenceName, minValue) {
  const target = Number(minValue) || 0;
  const existing = await CounterSequence.findById(sequenceName);
  if (!existing || existing.seq < target) {
    await CounterSequence.findByIdAndUpdate(
      sequenceName,
      { $max: { seq: target } },
      { new: true, upsert: true }
    );
  }
}

