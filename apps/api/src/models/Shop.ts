import mongoose, { Schema, type InferSchemaType } from "mongoose";

const shopSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    location: {
      type: { type: String, enum: ["Point"], required: true, default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    distributorId: { type: Schema.Types.ObjectId, ref: "Distributor", required: true, index: true },
    contactPerson: { type: String, trim: true },
    phone: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

shopSchema.index({ location: "2dsphere" });
shopSchema.index({ distributorId: 1, name: 1 });

export type ShopDoc = InferSchemaType<typeof shopSchema> & { _id: mongoose.Types.ObjectId };
export const Shop = mongoose.models.Shop ?? mongoose.model("Shop", shopSchema);
