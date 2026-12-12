import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid ObjectId');

export const roleSchema = z.enum(['agent', 'manager', 'distributor']);
export type Role = z.infer<typeof roleSchema>;

export const geoPointSchema = z.object({
  type: z.literal('Point'),
  // GeoJSON order: [lng, lat]
  coordinates: z.tuple([
    z.number().min(-180).max(180),
    z.number().min(-90).max(90),
  ]),
});
export type GeoPoint = z.infer<typeof geoPointSchema>;

export const userBaseSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  phone: z.string().min(5).max(30),
  role: roleSchema,
  distributorId: objectIdSchema.optional().nullable(),
  isActive: z.boolean().default(true),
});
export const userCreateSchema = userBaseSchema.extend({
  // password is only accepted on input; never stored/returned
  password: z.string().min(8).max(128),
});
export const userSchema = userBaseSchema.extend({
  _id: objectIdSchema,
  lastLoginAt: z.string().datetime().nullable().optional(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
});
export type User = z.infer<typeof userSchema>;
export type UserCreateInput = z.infer<typeof userCreateSchema>;

export const distributorSchema = z.object({
  _id: objectIdSchema.optional(),
  name: z.string().min(1).max(150),
  region: z.string().min(1).max(150),
  contact: z.object({
    name: z.string().min(1).max(100).optional(),
    phone: z.string().min(5).max(30).optional(),
    email: z.string().email().optional(),
  }).optional(),
});
export type Distributor = z.infer<typeof distributorSchema>;

export const shopSchema = z.object({
  _id: objectIdSchema.optional(),
  name: z.string().min(1).max(150),
  address: z.string().min(1).max(300),
  location: geoPointSchema,
  distributorId: objectIdSchema,
  contactPerson: z.string().max(100).optional(),
  phone: z.string().min(5).max(30).optional(),
});
export type Shop = z.infer<typeof shopSchema>;

export const routeStopStatusSchema = z.enum(['pending', 'visited', 'skipped']);
export type RouteStopStatus = z.infer<typeof routeStopStatusSchema>;

export const routeStopSchema = z.object({
  shopId: objectIdSchema,
  order: z.number().int().min(0),
  status: routeStopStatusSchema.default('pending'),
});
export type RouteStop = z.infer<typeof routeStopSchema>;

export const routeStatusSchema = z.enum(['planned', 'in_progress', 'completed', 'cancelled']);
export type RouteStatus = z.infer<typeof routeStatusSchema>;

export const routeSchema = z.object({
  _id: objectIdSchema.optional(),
  agentId: objectIdSchema,
  date: z.string().datetime(),
  stops: z.array(routeStopSchema).default([]),
  status: routeStatusSchema.default('planned'),
});
export type Route = z.infer<typeof routeSchema>;

export const visitSchema = z.object({
  _id: objectIdSchema.optional(),
  agentId: objectIdSchema,
  shopId: objectIdSchema,
  routeId: objectIdSchema.optional(),
  checkInAt: z.string().datetime(),
  checkInLocation: geoPointSchema,
  checkOutAt: z.string().datetime().nullable().optional(),
  selfieUrl: z.string().min(1).optional(),
  report: z.string().max(2000).optional(),
  gpsAccuracyMeters: z.number().nonnegative().optional(),
  isMockLocation: z.boolean().default(false),
  deviceInfo: z.string().max(300).optional(),
});
export type Visit = z.infer<typeof visitSchema>;

export const orderItemSchema = z.object({
  sku: z.string().min(1).max(64),
  name: z.string().min(1).max(150),
  qty: z.number().int().positive(),
  unitPrice: z.number().nonnegative(),
});
export type OrderItem = z.infer<typeof orderItemSchema>;

export const orderStatusSchema = z.enum(['placed', 'confirmed', 'cancelled']);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const orderSchema = z.object({
  _id: objectIdSchema.optional(),
  visitId: objectIdSchema.optional(),
  shopId: objectIdSchema,
  agentId: objectIdSchema,
  items: z.array(orderItemSchema).min(1),
  totalAmount: z.number().nonnegative(),
  status: orderStatusSchema.default('placed'),
  placedAt: z.string().datetime().optional(),
});
export type Order = z.infer<typeof orderSchema>;

// Shared API envelope
export const apiSuccessSchema = <T extends z.ZodTypeAny>(data: T) =>
  z.object({ success: z.literal(true), data });

export const apiErrorSchema = z.object({
  success: z.literal(false),
  message: z.string(),
  code: z.string(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
