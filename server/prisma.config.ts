import path from 'node:path';
import dotenv from 'dotenv';
import { defineConfig, env } from 'prisma/config';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

export default defineConfig({
  schema: '../db/prisma/schema.prisma',
  migrations: {
    path: '../db/prisma/migrations',
    seed: 'tsx ../db/prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
