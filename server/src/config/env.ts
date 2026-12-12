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

  // --- Phần B: AI (B-08, B-10) ---
  // gia = AI giả (miễn phí, để phát triển và test) | claude = gọi Claude thật.
  // Giá trị khác (vd 'openai' trong .env cũ) → dùng AI giả và ghi cảnh báo, không làm server dừng.
  AI_PROVIDER: z.string().default('gia'),
  // Key CHỈ nằm ở server (N3). Bỏ trống thì SDK tự đọc biến ANTHROPIC_API_KEY.
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(10000), // F8
  // Chế độ AI giả để thử tình huống xấu: binh-thuong | du-lieu-bay | loi | cham
  AI_GIA_CHE_DO: z.enum(['binh-thuong', 'du-lieu-bay', 'loi', 'cham']).default('binh-thuong'),
  AI_RATE_LIMIT_PER_24H: z.coerce.number().int().positive().default(20), // F9: lượt / thiết bị / 24 giờ
  AI_LUOT_MOI_IP: z.coerce.number().int().positive().default(60), // chặn xoá cookie để lấy lượt mới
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
