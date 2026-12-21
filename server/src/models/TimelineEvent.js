import mongoose from 'mongoose';
import { TIMELINE_TYPES } from './constants.js';

const timelineEventSchema = new mongoose.Schema({
  incidentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', required: true },
  type: { type: String, enum: TIMELINE_TYPES, required: true },
  actorType: { type: String, enum: ['system', 'user'], required: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  message: { type: String, required: true },
  meta: { type: Object, default: {} },
  at: { type: Date, default: Date.now },
});

timelineEventSchema.index({ incidentId: 1, at: 1 });

// Append-only: history can be added to but never rewritten through the model.
function rejectChange() {
  throw new Error('Timeline events are append-only');
}
timelineEventSchema.pre(
  [
    'updateOne',
    'updateMany',
    'findOneAndUpdate',
    'replaceOne',
    'deleteOne',
    'deleteMany',
    'findOneAndDelete',
  ],
  rejectChange,
);
timelineEventSchema.pre('save', function rejectResave() {
  if (!this.isNew) rejectChange();
});

export const TimelineEvent = mongoose.model('TimelineEvent', timelineEventSchema);
