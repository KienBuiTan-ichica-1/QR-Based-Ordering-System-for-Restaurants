import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import type { Knex } from 'knex';

const dbDir =
  typeof __dirname !== 'undefined'
    ? __dirname
    : fs.existsSync(path.resolve(process.cwd(), 'migrations'))
      ? process.cwd()
      : path.resolve(process.cwd(), 'db');

dotenv.config({ path: path.resolve(dbDir, '../.env') });

const commonConfig: Omit<Knex.Config, 'connection'> = {
  client: 'pg',
  migrations: {
    directory: path.resolve(dbDir, 'migrations'),
    extension: 'ts',
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: path.resolve(dbDir, 'seeds'),
    extension: 'ts',
  },
};

const config: Record<string, Knex.Config> = {
  development: {
    ...commonConfig,
    connection:
      process.env.DATABASE_URL ||
      'postgres://qr_user:qr_password@localhost:5432/qr_order_dev',
  },
  test: {
    ...commonConfig,
    connection:
      process.env.TEST_DATABASE_URL ||
      'postgres://qr_user:qr_password@localhost:5432/qr_order_test',
  },
  production: {
    ...commonConfig,
    connection: process.env.DATABASE_URL,
  },
};

export default config;
