import { sql } from 'drizzle-orm';
import { db } from '../../db/client/index.js';

export async function isDatabaseUp(): Promise<boolean> {
  try {
    await db.execute(sql`select 1`);
    return true;
  } catch {
    return false;
  }
}
