import mongoose from 'mongoose';
import { INCIDENT_STATUSES, SEVERITIES } from './constants.js';

const { ObjectId } = mongoose.Schema.Types;

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    serviceId: { type: ObjectId, ref: 'Service', default: null },
    serviceName: { type: String, required: true },
    fingerprint: { type: String, required: true },
    severity: { type: String, enum: SEVERITIES, required: true },
    severityRank: { type: Number, min: 1, max: 4, required: true },
    unmapped: { type: Boolean, default: false },
    status: { type: String, enum: INCIDENT_STATUSES, default: 'open' },
    isActive: { type: Boolean, default: true },
    alertCount: { type: Number, default: 0 },
    firstAlertAt: Date,
    lastAlertAt: Date,
    acknowledgedAt: Date,
    acknowledgedBy: { type: ObjectId, ref: 'User' },
    resolvedAt: Date,
    resolvedBy: { type: ObjectId, ref: 'User' },
    assigneeUserId: { type: ObjectId, ref: 'User', default: null },
    escalationLevel: { type: Number, default: 0 },
    nextEscalationAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// At most one active incident per fingerprint; resolved ones are outside the index.
incidentSchema.index(
  { fingerprint: 1 },
  { unique: true, partialFilterExpression: { isActive: true } },
);
incidentSchema.index({ status: 1, nextEscalationAt: 1 });
incidentSchema.index({ serviceId: 1, createdAt: -1 });
incidentSchema.index({ severity: 1, status: 1 });

export const Incident = mongoose.model('Incident', incidentSchema);
