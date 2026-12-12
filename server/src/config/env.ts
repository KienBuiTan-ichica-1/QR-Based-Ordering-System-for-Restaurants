import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgres://qr_user:qr_password@localhost:5432/qr_order_dev'),
  TEST_DATABASE_URL: z
    .string()
    .min(1)
    .default('postgres://qr_user:qr_password@localhost:5432/qr_order_test'),
  SESSION_IDLE_HOURS: z.coerce.number().positive().default(8),
  LOGIN_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  LOGIN_LOCK_MINUTES: z.coerce.number().positive().default(5),
  ORDER_RATE_LIMIT_PER_MIN: z.coerce.number().int().positive().default(5),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export function getActiveDatabaseUrl(): string {
  return env.NODE_ENV === 'test' ? env.TEST_DATABASE_URL : env.DATABASE_URL;
}
