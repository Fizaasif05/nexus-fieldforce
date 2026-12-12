import { z } from "zod";
import { objectIdSchema } from "@nexus/shared-types";

export const createShopSchema = z.object({
  name: z.string().min(1).max(150),
  address: z.string().min(1).max(300),
  location: z.object({
    type: z.literal("Point"),
    coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
  }),
  distributorId: objectIdSchema.optional(),
  contactPerson: z.string().max(100).optional(),
  phone: z.string().min(5).max(30).optional(),
});

export const nearbyShopsQuerySchema = z.object({
  lng: z.coerce.number().min(-180).max(180),
  lat: z.coerce.number().min(-90).max(90),
  radiusMeters: z.coerce.number().positive().max(5000).default(100),
});
