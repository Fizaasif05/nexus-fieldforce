import mongoose, { Schema, type InferSchemaType } from "mongoose";

const distributorSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    region: { type: String, required: true, trim: true },
    contact: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type DistributorDoc = InferSchemaType<typeof distributorSchema> & { _id: mongoose.Types.ObjectId };
export const Distributor =
  mongoose.models.Distributor ?? mongoose.model("Distributor", distributorSchema);
