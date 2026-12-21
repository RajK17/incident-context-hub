import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, lowercase: true, trim: true },
    displayName: { type: String, required: true },
    teamId: { type: ObjectId, ref: 'Team', default: null },
    ownerUserId: { type: ObjectId, ref: 'User', default: null },
    runbookUrl: { type: String, default: '' },
    tier: { type: Number, enum: [1, 2, 3], default: 3 },
    dependsOn: { type: [{ type: ObjectId, ref: 'Service' }], index: true },
    environment: { type: String, default: 'production' },
    tags: [String],
  },
  { timestamps: true },
);

export const Service = mongoose.model('Service', serviceSchema);
