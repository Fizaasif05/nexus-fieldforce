import { z } from "zod";
import { roleSchema, objectIdSchema } from "@nexus/shared-types";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const registerUserSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  phone: z.string().min(5).max(30),
  password: z.string().min(8).max(128),
  role: roleSchema,
  distributorId: objectIdSchema.optional().nullable(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterUserInput = z.infer<typeof registerUserSchema>;
