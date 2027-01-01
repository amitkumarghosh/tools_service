import type { RowDataPacket } from 'mysql2';
import { pool } from '../db.js';

export interface PublicDocumentRow {
  id: number;
  unique_id: string;
  service_status_id: number | null;
  status_timestamp: string;
  uploaded_at: string;
  filename: string;
  content_type: string | null;
  file_size: number;
  uploaded_by_username: string | null;
}

export interface InternalDocumentRow extends PublicDocumentRow {
  file_url: string;
}

export async function listDocumentsByUniqueId(
  uniqueId: string
): Promise<PublicDocumentRow[]> {
  const [rows] = await pool.query<(PublicDocumentRow & RowDataPacket)[]>(
    `SELECT id, unique_id, service_status_id, status_timestamp, uploaded_at,
            filename, content_type, file_size, uploaded_by_username
     FROM service_documents
     WHERE unique_id = ?
     ORDER BY status_timestamp DESC, id DESC`,
    [uniqueId]
  );
  return rows;
}

export async function findDocumentById(id: number): Promise<InternalDocumentRow | null> {
  const [rows] = await pool.query<(InternalDocumentRow & RowDataPacket)[]>(
    'SELECT * FROM service_documents WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] ?? null;
}
