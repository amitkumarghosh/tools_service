import mysql from 'mysql2/promise';
import { config } from './config.js';

const isLocal = config.dbHost === '127.0.0.1' || config.dbHost === 'localhost';

export const pool = mysql.createPool({
  host: config.dbHost,
  port: config.dbPort,
  user: config.dbUser,
  password: config.dbPassword,
  database: config.dbName,
  connectionLimit: 5,
  enableKeepAlive: true,
  dateStrings: true,
  decimalNumbers: true,
  ssl: config.dbSslCa ? { ca: config.dbSslCa } : isLocal ? undefined : {},
  allowPublicKeyRetrieval: isLocal,
});

pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+05:30'");
});

export type DbPool = typeof pool;
export type DbConnection = mysql.PoolConnection;
