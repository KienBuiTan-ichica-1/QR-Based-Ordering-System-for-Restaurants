import knex, { type Knex } from 'knex';
import { getActiveDatabaseUrl } from '../config/env';

let dbInstance: Knex | null = null;

export function getDb(): Knex {
  if (!dbInstance) {
    dbInstance = knex({
      client: 'pg',
      connection: getActiveDatabaseUrl(),
      pool: { min: 1, max: 10 },
    });
  }
  return dbInstance;
}

export async function closeDb(): Promise<void> {
  if (dbInstance) {
    await dbInstance.destroy();
    dbInstance = null;
  }
}
