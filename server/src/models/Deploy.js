import mongoose from 'mongoose';
import { DEPLOY_STATUSES } from './constants.js';

const deploySchema = new mongoose.Schema({
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  serviceName: { type: String, required: true },
  version: { type: String, required: true },
  commitSha: { type: String, required: true },
  author: { type: String, required: true },
  deployedAt: { type: Date, required: true },
  status: { type: String, enum: DEPLOY_STATUSES, default: 'success' },
});

deploySchema.index({ serviceId: 1, deployedAt: -1 });
deploySchema.index({ serviceName: 1, commitSha: 1 }, { unique: true });

export const Deploy = mongoose.model('Deploy', deploySchema);
