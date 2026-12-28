import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });
dotenv.config();

const dbHost = process.env.DB_HOST === 'localhost' ? '127.0.0.1' : (process.env.DB_HOST || '127.0.0.1');

const dbName = process.env.DB_NAME || 'sankalp_discipline_db';
const dbPort = parseInt(process.env.DB_PORT || '3306', 10);

const pool = mysql.createPool({
  host: dbHost,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: dbName,
  port: dbPort,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  dateStrings: true,
  timezone: '+05:30',
});

pool.on('error', (err) => {
  console.warn(`[MySQL Pool Notice] ${err.message}`);
});

async function ensureLocalDatabase() {
  const safeName = dbName.replace(/`/g, '');
  const conn = await mysql.createConnection({
    host: dbHost,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: dbPort,
  });
  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${safeName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    console.log(`[MySQL] Created missing local database: ${safeName}`);
  } finally {
    await conn.end();
  }
}

export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log(`[MySQL] Connected to database: ${dbName}`);
    connection.release();
    return true;
  } catch (err) {
    if (err?.code === 'ER_BAD_DB_ERROR' && process.env.NODE_ENV !== 'production') {
      try {
        await ensureLocalDatabase();
        const retryConn = await pool.getConnection();
        console.log(`[MySQL] Connected to database: ${dbName}`);
        retryConn.release();
        return true;
      } catch (createErr) {
        console.warn(`[MySQL Notice] Could not create/connect to database: ${createErr.message}`);
        return false;
      }
    }
    console.warn(`[MySQL Notice] Could not connect to MySQL: ${err.message}`);
    return false;
  }
}

export { pool };
export default pool;
