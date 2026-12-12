import mongoose, { Schema, type InferSchemaType } from "mongoose";

const stopSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true },
    order: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["pending", "visited", "skipped"], default: "pending" },
  },
  { _id: false },
);

const routeSchema = new Schema(
  {
    agentId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: Date, required: true, index: true },
    stops: { type: [stopSchema], default: [] },
    status: { type: String, enum: ["planned", "in_progress", "completed", "cancelled"], default: "planned" },
    distributorId: { type: Schema.Types.ObjectId, ref: "Distributor", required: true, index: true },
  },
  { timestamps: true },
);

routeSchema.index({ agentId: 1, date: 1 }, { unique: true });

export type RouteDoc = InferSchemaType<typeof routeSchema> & { _id: mongoose.Types.ObjectId };
export const Route = mongoose.models.Route ?? mongoose.model("Route", routeSchema);
