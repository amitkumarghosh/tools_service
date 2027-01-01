import type { RowDataPacket } from 'mysql2';
import { pool } from '../db.js';

export interface ServiceStatusRow {
  id: number;
  unique_id: string;
  timestamp: string;
  visit_status: string | null;
  service_charges: number;
  spare_charges: number;
  additional_spare_charges: number;
  call_status: string | null;
  reason_pending: string | null;
  pending_amount: number;
  remarks: string | null;
  submitted_by_username: string | null;
}

export async function getStatusHistoryByUniqueId(
  uniqueId: string
): Promise<ServiceStatusRow[]> {
  const [rows] = await pool.query<(ServiceStatusRow & RowDataPacket)[]>(
    'SELECT * FROM service_status WHERE unique_id = ? ORDER BY id DESC',
    [uniqueId]
  );
  return rows;
}
