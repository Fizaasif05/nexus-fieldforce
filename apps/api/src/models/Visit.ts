import mongoose, { Schema, type InferSchemaType } from "mongoose";

const visitSchema = new Schema(
  {
    agentId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    routeId: { type: Schema.Types.ObjectId, ref: "Route", default: null },
    distributorId: { type: Schema.Types.ObjectId, ref: "Distributor", required: true, index: true },
    checkInAt: { type: Date, required: true, default: () => new Date() },
    checkInLocation: {
      type: { type: String, enum: ["Point"], required: true, default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    checkOutAt: { type: Date, default: null },
    selfieUrl: { type: String },
    report: { type: String },
    gpsAccuracyMeters: { type: Number },
    isMockLocation: { type: Boolean, default: false },
    deviceInfo: { type: String },
  },
  { timestamps: true },
);

visitSchema.index({ agentId: 1, checkInAt: -1 });
visitSchema.index({ shopId: 1, checkInAt: -1 });

export type VisitDoc = InferSchemaType<typeof visitSchema> & { _id: mongoose.Types.ObjectId };
export const Visit = mongoose.models.Visit ?? mongoose.model("Visit", visitSchema);
