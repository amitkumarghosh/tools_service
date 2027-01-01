import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../db.js';
import { AppError } from '../middleware/errors.js';
import { decodeOriginalName } from '../middleware/upload.js';
import { findCallByUniqueId, type JobStatus } from '../repositories/calls.js';
import type { PublicUser } from '../repositories/users.js';
import { buildS3Key, buildS3Url, deleteFromS3, uploadToS3 } from '../s3.js';

export interface StatusUpdateInput {
  visit_status?: string | null;
  service_charges?: number;
  spare_charges?: number;
  additional_spare_charges?: number;
  call_status?: string | null;
  reason_pending?: string | null;
  pending_amount?: number;
  remarks?: string | null;
}

export interface StatusUpdateResult {
  id: number;
  timestamp: string;
  job_status: JobStatus;
  saved_documents: number;
}

export async function submitStatusUpdate(
  uniqueId: string,
  caller: PublicUser,
  input: StatusUpdateInput,
  files: Express.Multer.File[]
): Promise<StatusUpdateResult> {
  const call = await findCallByUniqueId(uniqueId);
  if (!call) {
    throw new AppError(404, 'NOT_FOUND', 'Call not found.');
  }

  if (caller.role !== 'Admin' && call.allocated_to_username !== caller.username) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'You are not authorized to update this call.'
    );
  }

  const nonEmptyFiles = files.filter((f) => f.size > 0);
  const uploaded: Array<{
    key: string;
    url: string;
    filename: string;
    contentType: string;
    size: number;
  }> = [];

  try {
    for (const file of nonEmptyFiles) {
      const filename = decodeOriginalName(file.originalname);
      const key = buildS3Key(uniqueId, filename);
      const contentType = file.mimetype || 'application/octet-stream';
      await uploadToS3(key, file.buffer, contentType);
      uploaded.push({
        key,
        url: buildS3Url(key),
        filename,
        contentType,
        size: file.size,
      });
    }
  } catch (err) {
    await Promise.allSettled(uploaded.map((u) => deleteFromS3(u.key)));
    throw err;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const callStatus = input.call_status ? input.call_status.trim() || null : null;
    const visitStatus = input.visit_status ? input.visit_status.trim() || null : null;

    let closing = false;
    if (callStatus) {
      const [optRows] = await conn.query<({ is_closing: number | boolean } & RowDataPacket)[]>(
        "SELECT is_closing FROM dropdown_options WHERE category = 'call_status' AND name = ? LIMIT 1",
        [callStatus]
      );
      const opt = optRows[0];
      closing = opt
        ? Boolean(opt.is_closing)
        : callStatus.trim().toUpperCase() === 'CLOSED';
    }
    const newJobStatus: JobStatus = closing ? 'CLOSED' : 'PENDING';

    const [statusRes] = await conn.query<ResultSetHeader>(
      `INSERT INTO service_status (
        unique_id, \`timestamp\`, visit_status, service_charges, spare_charges,
        additional_spare_charges, call_status, reason_pending, pending_amount,
        remarks, submitted_by_username
      ) VALUES (?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uniqueId,
        visitStatus,
        Number(input.service_charges ?? 0),
        Number(input.spare_charges ?? 0),
        Number(input.additional_spare_charges ?? 0),
        callStatus,
        input.reason_pending ? input.reason_pending.trim() || null : null,
        Number(input.pending_amount ?? 0),
        input.remarks ? input.remarks.trim() || null : null,
        caller.username,
      ]
    );

    const statusId = statusRes.insertId;
    const [tsRows] = await conn.query<({ timestamp: string } & RowDataPacket)[]>(
      'SELECT `timestamp` FROM service_status WHERE id = ? LIMIT 1',
      [statusId]
    );
    const statusTimestamp = tsRows[0]?.timestamp ?? new Date().toISOString();

    for (const doc of uploaded) {
      await conn.query(
        `INSERT INTO service_documents (
          unique_id, service_status_id, status_timestamp, uploaded_at,
          filename, content_type, file_size, file_url, uploaded_by_username
        ) VALUES (?, ?, ?, NOW(), ?, ?, ?, ?, ?)`,
        [
          uniqueId,
          statusId,
          statusTimestamp,
          doc.filename,
          doc.contentType,
          doc.size,
          doc.url,
          caller.username,
        ]
      );
    }

    await conn.query('UPDATE calls SET job_status = ? WHERE unique_id = ?', [
      newJobStatus,
      uniqueId,
    ]);

    await conn.commit();

    return {
      id: statusId,
      timestamp: statusTimestamp,
      job_status: newJobStatus,
      saved_documents: uploaded.length,
    };
  } catch (err) {
    await conn.rollback();
    await Promise.allSettled(uploaded.map((u) => deleteFromS3(u.key)));
    throw err;
  } finally {
    conn.release();
  }
}
