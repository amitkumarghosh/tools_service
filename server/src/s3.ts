import crypto from 'node:crypto';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { config } from './config.js';

const INLINE_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export const s3Client = new S3Client({
  region: config.awsRegion,
  ...(config.awsAccessKeyId && config.awsSecretAccessKey
    ? {
        credentials: {
          accessKeyId: config.awsAccessKeyId,
          secretAccessKey: config.awsSecretAccessKey,
        },
      }
    : {}),
});

export function buildS3Key(uniqueId: string, filename: string): string {
  const safe = filename.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-100) || 'file';
  return `documents/${uniqueId}/${crypto.randomUUID()}-${safe}`;
}

export function buildS3Url(key: string): string {
  const encodedKey = key.split('/').map(encodeURIComponent).join('/');
  return `https://${config.s3Bucket}.s3.${config.awsRegion}.amazonaws.com/${encodedKey}`;
}

export function extractKeyFromUrl(fileUrl: string): string {
  const parsed = new URL(fileUrl);
  const rawPath = parsed.pathname.replace(/^\/+/, '');
  return decodeURIComponent(rawPath);
}

export async function uploadToS3(
  key: string,
  body: Buffer,
  contentType: string
): Promise<void> {
  await s3Client.send(
    new PutObjectCommand({
      Bucket: config.s3Bucket,
      Key: key,
      Body: body,
      ContentType: contentType || 'application/octet-stream',
    })
  );
}

export async function deleteFromS3(key: string): Promise<void> {
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: config.s3Bucket,
      Key: key,
    })
  );
}

export async function signDownloadUrl(
  key: string,
  filename: string,
  contentType: string | null,
  inlineRequested: boolean
): Promise<string> {
  const allowInline =
    inlineRequested && !!contentType && INLINE_IMAGE_TYPES.has(contentType.toLowerCase());
  const dispositionType = allowInline ? 'inline' : 'attachment';
  const safeHeaderFilename = filename.replace(/["\\\r\n]/g, '_');

  const cmd = new GetObjectCommand({
    Bucket: config.s3Bucket,
    Key: key,
    ResponseContentDisposition: `${dispositionType}; filename="${safeHeaderFilename}"`,
    ...(contentType ? { ResponseContentType: contentType } : {}),
  });

  return getSignedUrl(s3Client, cmd, { expiresIn: 60 });
}
