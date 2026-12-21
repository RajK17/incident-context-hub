import mongoose from 'mongoose';
import { SEVERITIES } from './constants.js';

const alertSchema = new mongoose.Schema(
  {
    // Not required: an alert with an externalId is saved before its incident exists.
    incidentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', default: null },
    serviceName: { type: String, required: true },
    alertName: { type: String, required: true },
    severity: { type: String, enum: SEVERITIES, required: true },
    fingerprint: { type: String, required: true },
    externalId: String,
    labels: { type: Object, default: {} },
    summary: { type: String, default: '' },
    receivedAt: { type: Date, required: true },
    rawPayload: { type: String, maxlength: 4000 },
  },
  { minimize: false },
);

alertSchema.index({ incidentId: 1, receivedAt: -1 });
alertSchema.index(
  { externalId: 1 },
  { unique: true, partialFilterExpression: { externalId: { $type: 'string' } } },
);

export const Alert = mongoose.model('Alert', alertSchema);
