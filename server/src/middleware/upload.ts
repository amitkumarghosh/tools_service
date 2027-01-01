import multer from 'multer';

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB per file
    files: 5, // 5 files per request
  },
});

export function decodeOriginalName(originalname: string): string {
  return Buffer.from(originalname, 'latin1').toString('utf8');
}
