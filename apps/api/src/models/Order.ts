import mongoose, { Schema, type InferSchemaType } from "mongoose";

const orderItemSchema = new Schema(
  {
    sku: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    visitId: { type: Schema.Types.ObjectId, ref: "Visit", default: null },
    shopId: { type: Schema.Types.ObjectId, ref: "Shop", required: true, index: true },
    agentId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    distributorId: { type: Schema.Types.ObjectId, ref: "Distributor", required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["placed", "confirmed", "cancelled"], default: "placed" },
    placedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true },
);

orderSchema.index({ distributorId: 1, placedAt: -1 });

export type OrderDoc = InferSchemaType<typeof orderSchema> & { _id: mongoose.Types.ObjectId };
export const Order = mongoose.models.Order ?? mongoose.model("Order", orderSchema);
