import { z } from "zod";
import { objectIdSchema } from "@nexus/shared-types";

const orderItemInputSchema = z.object({
  sku: z.string().min(1).max(64),
  name: z.string().min(1).max(150),
  qty: z.number().int().positive(),
  unitPrice: z.number().nonnegative(),
});

export const createOrderSchema = z.object({
  shopId: objectIdSchema,
  visitId: objectIdSchema.optional(),
  items: z.array(orderItemInputSchema).min(1),
});
