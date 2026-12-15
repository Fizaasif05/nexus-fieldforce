import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const leaveSchema = new Schema(
  {
    agentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    distributorId: { type: Schema.Types.ObjectId, ref: 'Distributor', required: true, index: true },
    type: { type: String, enum: ['casual', 'sick', 'annual', 'unpaid'], required: true },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

leaveSchema.index({ distributorId: 1, status: 1, startDate: -1 });
leaveSchema.index({ agentId: 1, startDate: -1 });

export type LeaveDoc = InferSchemaType<typeof leaveSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Leave = mongoose.models.Leave ?? mongoose.model('Leave', leaveSchema);
