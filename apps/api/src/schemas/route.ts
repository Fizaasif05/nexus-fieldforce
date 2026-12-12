import { z } from 'zod';
import { objectIdSchema } from '@nexus/shared-types';

const routeStopObjectSchema = z.object({
  shopId: objectIdSchema,
  order: z.number().int().min(0).optional(),
});

const routeStopInputSchema = z.union([
  routeStopObjectSchema.transform((s) => ({ shopId: s.shopId, order: s.order ?? 0 })),
  objectIdSchema.transform((shopId: string) => ({ shopId, order: 0 })),
]);

const dateInputSchema = z
  .string()
  .refine(
    (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) || !Number.isNaN(Date.parse(v)),
    'Invalid date format (use YYYY-MM-DD or ISO datetime)',
  );

const objectId = objectIdSchema;

export const createRouteSchema = z.object({
  agentId: objectIdSchema,
  date: dateInputSchema,
  stops: z.array(routeStopInputSchema).default([]),
  distributorId: objectIdSchema.optional(),
});

export const routeDateQuerySchema = z.object({
  date: dateInputSchema.optional(),
});

export const routeIdParamsSchema = z.object({
  id: objectId,
});
