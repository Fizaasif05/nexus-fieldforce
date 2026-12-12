import mongoose, { Schema, type InferSchemaType } from "mongoose";

const visitReportSchema = new Schema(
  {
    visitId: { type: Schema.Types.ObjectId, ref: "Visit", required: true, unique: true, index: true },
    agentId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    distributorId: { type: Schema.Types.ObjectId, ref: "Distributor", required: true, index: true },
    outcome: { type: String, default: "" },
    interestLevel: { type: String, default: "" },
    stockStatus: { type: String, default: "" },
    competitorActivity: { type: String, default: "" },
    discussionSummary: { type: String, default: "" },
    ownerFeedback: { type: String, default: "" },
    nextAction: { type: String, default: "" },
    nextActionDate: { type: Date, default: null },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", default: null },
  },
  { timestamps: true },
);

export type VisitReportDoc = InferSchemaType<typeof visitReportSchema> & { _id: mongoose.Types.ObjectId };
export const VisitReport = mongoose.models.VisitReport ?? mongoose.model("VisitReport", visitReportSchema);
