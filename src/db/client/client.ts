import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import { env } from '../../config/env/index.js';
import * as schema from '../schema/index.js';

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  connectionLimit: env.DB_CONNECTION_LIMIT,
  waitForConnections: true,
  enableKeepAlive: true,
  timezone: 'Z',
  // Never allow multiple statements in one query (reduces SQL injection impact).
  multipleStatements: false,
  ...(env.DB_SSL ? { ssl: { rejectUnauthorized: true } } : {}),
});

// Store every date in UTC, so database defaults (CURRENT_TIMESTAMP) match dates written by the app.
pool.pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

export const db = drizzle(pool, { schema, mode: 'default' });
