import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const attendanceSchema = new Schema(
  {
    agentId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    distributorId: { type: Schema.Types.ObjectId, ref: 'Distributor', required: true, index: true },
    date: { type: String, required: true, index: true },
    timeIn: { type: Date, required: true },
    timeOut: { type: Date, default: null },
  },
  { timestamps: true },
);

attendanceSchema.index({ agentId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ distributorId: 1, date: -1 });

export type AttendanceDoc = InferSchemaType<typeof attendanceSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Attendance =
  mongoose.models.Attendance ?? mongoose.model('Attendance', attendanceSchema);
