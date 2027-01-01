import crypto from 'node:crypto';
import fs from 'node:fs';

export interface AppConfig {
  port: number;
  appOrigin: string;
  nodeEnv: string;
  dbHost: string;
  dbPort: number;
  dbUser: string;
  dbPassword: string;
  dbName: string;
  dbSslCa?: string;
  jwtSecret: string;
  awsRegion: string;
  s3Bucket: string;
  awsAccessKeyId?: string;
  awsSecretAccessKey?: string;
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT || 4000),
    appOrigin: (process.env.APP_ORIGIN || '').replace(/\/+$/, ''),
    nodeEnv: process.env.NODE_ENV || 'development',
    dbHost: process.env.DB_HOST || '127.0.0.1',
    dbPort: Number(process.env.DB_PORT || 3306),
    dbUser: process.env.DB_USER || '',
    dbPassword: process.env.DB_PASSWORD || '',
    dbName: process.env.DB_NAME || '',
    dbSslCa: process.env.DB_SSL_CA ? fs.readFileSync(process.env.DB_SSL_CA, 'utf8') : undefined,
    jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(48).toString('hex'),
    awsRegion: process.env.AWS_REGION || 'ap-south-1',
    s3Bucket: process.env.S3_BUCKET || '',
    awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID || undefined,
    awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || undefined,
  };
}

export const config = loadConfig();
