import 'dotenv/config';
import { z } from 'zod';

const emptyToUndefined = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGO_URI: z.string().min(1),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:8081'),
  // JWT secrets are required for auth flows (Phase 2+). Not logged. Defaults only for local skeleton boot.
  JWT_ACCESS_SECRET: z.string().min(1).default('dev-access-secret-replace-me'),
  JWT_REFRESH_SECRET: z.string().min(1).default('dev-refresh-secret-replace-me'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECURE: z
    .string()
    .default('false')
    .transform((v) => v === 'true'),
  COOKIE_SAMESITE: z.enum(['strict', 'lax', 'none']).default('strict'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  UPLOAD_DIR: z.string().default('uploads'),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(5),
  BYPASS_GEOFENCE: z
    .string()
    .default('false')
    .transform((v) => v === 'true'),
  SEED_MANAGER_EMAIL: z.preprocess(emptyToUndefined, z.string().email().optional()),
  SEED_MANAGER_PASSWORD: z.preprocess(emptyToUndefined, z.string().min(8).optional()),
  SEED_MANAGER_NAME: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SEED_DISTRIBUTOR_EMAIL: z.preprocess(emptyToUndefined, z.string().email().optional()),
  SEED_DISTRIBUTOR_PASSWORD: z.preprocess(emptyToUndefined, z.string().min(8).optional()),
  SEED_DISTRIBUTOR_NAME: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  // Do not print env values. Only print validation issues.
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  if (process.env.NODE_ENV === 'test') {
    throw new Error('Invalid environment configuration');
  }
  process.exit(1);
}

const data = parsed.data;

export const env = {
  ...data,
  corsOrigins: data.CORS_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};

export type Env = typeof env;
