import { z } from "zod";
import { objectIdSchema } from "@nexus/shared-types";

export const checkInSchema = z.object({
  shopId: objectIdSchema,
  routeId: objectIdSchema.optional(),
  location: z.object({
    type: z.literal("Point"),
    coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]), // [lng, lat]
  }),
  gpsAccuracyMeters: z.number().nonnegative().max(500).optional(),
  isMockLocation: z.boolean().optional().default(false),
  deviceInfo: z.string().max(300).optional(),
});

export const visitReportSchema = z.object({
  report: z.string().max(2000).optional(),
  outcome: z.string().max(120).optional(),
  interestLevel: z.string().max(20).optional(),
  stockStatus: z.string().max(120).optional(),
  competitorActivity: z.string().max(120).optional(),
  discussionSummary: z.string().max(2000).optional(),
  ownerFeedback: z.string().max(2000).optional(),
  nextAction: z.string().max(500).optional(),
  nextActionDate: z.string().datetime().optional(),
  checkOutAt: z.string().datetime().optional(),
}).refine((v) => !!(v.report || v.discussionSummary || v.outcome || v.ownerFeedback || v.nextAction || v.stockStatus || v.competitorActivity || v.interestLevel), {
  message: "At least one report field is required",
});

export const visitIdParamsSchema = z.object({
  id: objectIdSchema,
});
