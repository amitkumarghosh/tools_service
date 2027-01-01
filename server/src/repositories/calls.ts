import type { RowDataPacket } from 'mysql2';
import { pool } from '../db.js';

export type JobStatus = 'UNASSIGNED' | 'PENDING' | 'CLOSED';

export interface CallRow {
  id: number;
  unique_id: string;
  timestamp: string;
  customer_mobile: string;
  shop_name: string;
  customer_address: string | null;
  machine: string | null;
  warranty_status: string | null;
  commitment_given: string | null;
  call_received_by: string | null;
  created_by_username: string | null;
  job_status: JobStatus;
  allocated_to_username: string | null;
  allocation_date: string | null;
}

export interface CallWithLatest extends CallRow {
  latest_visit_status: string | null;
  latest_call_status: string | null;
  latest_service_charges: number | null;
  latest_spare_charges: number | null;
  latest_additional_spare_charges: number | null;
  latest_pending_amount: number | null;
  latest_reason_pending: string | null;
  latest_remarks: string | null;
  latest_update_timestamp: string | null;
  history_count: number;
}

export interface CallStats {
  total: number;
  unassigned: number;
  pending: number;
  closed: number;
}

export function escapeLikeLiteral(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export async function createCallWithSequence(input: {
  customer_mobile: string;
  shop_name: string;
  customer_address: string | null;
  machine: string;
  warranty_status: string | null;
  commitment_given: string | null;
  call_received_by: string | null;
  created_by_username: string;
}): Promise<{ unique_id: string }> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      `INSERT INTO call_sequences (seq_date, last_seq) VALUES (CURDATE(), LAST_INSERT_ID(1))
         ON DUPLICATE KEY UPDATE last_seq = LAST_INSERT_ID(last_seq + 1)`
    );
    const [seqRows] = await conn.query<({ n: number; d: string } & RowDataPacket)[]>(
      `SELECT LAST_INSERT_ID() AS n, DATE_FORMAT(CURDATE(), '%d-%m-%Y') AS d`
    );
    const r = seqRows[0];
    const uniqueId = `COM-${r.d}-${String(r.n).padStart(2, '0')}`;

    await conn.query(
      `INSERT INTO calls (
        unique_id, \`timestamp\`, customer_mobile, shop_name, customer_address,
        machine, warranty_status, commitment_given, call_received_by,
        created_by_username, job_status
      ) VALUES (?, NOW(), ?, ?, ?, ?, ?, ?, ?, ?, 'UNASSIGNED')`,
      [
        uniqueId,
        input.customer_mobile,
        input.shop_name,
        input.customer_address,
        input.machine,
        input.warranty_status,
        input.commitment_given,
        input.call_received_by,
        input.created_by_username,
      ]
    );

    await conn.commit();
    return { unique_id: uniqueId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function listCalls(params: {
  scope: 'mine' | 'all';
  currentUsername: string;
  statuses?: JobStatus[];
  technician?: string;
  q?: string;
}): Promise<CallWithLatest[]> {
  const where: string[] = [];
  const values: unknown[] = [];

  if (params.scope === 'mine') {
    where.push('c.allocated_to_username = ?');
    values.push(params.currentUsername);
  }

  if (params.statuses && params.statuses.length > 0) {
    const placeholders = params.statuses.map(() => '?').join(', ');
    where.push(`c.job_status IN (${placeholders})`);
    values.push(...params.statuses);
  }

  if (params.technician && params.technician !== 'All') {
    where.push('c.allocated_to_username = ?');
    values.push(params.technician);
  }

  if (params.q && params.q.trim() !== '') {
    const escaped = `%${escapeLikeLiteral(params.q.trim())}%`;
    where.push(
      "(c.shop_name LIKE ? ESCAPE '\\\\' OR c.customer_mobile LIKE ? ESCAPE '\\\\' OR c.unique_id LIKE ? ESCAPE '\\\\')"
    );
    values.push(escaped, escaped, escaped);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  const [rows] = await pool.query<(CallWithLatest & RowDataPacket)[]>(
    `SELECT c.*, s.visit_status AS latest_visit_status, s.call_status AS latest_call_status,
       s.service_charges AS latest_service_charges, s.spare_charges AS latest_spare_charges,
       s.additional_spare_charges AS latest_additional_spare_charges,
       s.pending_amount AS latest_pending_amount, s.reason_pending AS latest_reason_pending,
       s.remarks AS latest_remarks, s.\`timestamp\` AS latest_update_timestamp,
       (SELECT COUNT(*) FROM service_status h WHERE h.unique_id = c.unique_id) AS history_count
     FROM calls c
     LEFT JOIN service_status s ON s.id =
       (SELECT MAX(id) FROM service_status x WHERE x.unique_id = c.unique_id)
     ${whereSql}
     ORDER BY c.id DESC`,
    values
  );

  return rows;
}

export async function getCallStats(): Promise<CallStats> {
  const [rows] = await pool.query<(CallStats & RowDataPacket)[]>(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(job_status = 'UNASSIGNED'), 0) AS unassigned,
       COALESCE(SUM(job_status = 'PENDING'), 0) AS pending,
       COALESCE(SUM(job_status = 'CLOSED'), 0) AS closed
     FROM calls`
  );
  const row = rows[0];
  return {
    total: Number(row?.total ?? 0),
    unassigned: Number(row?.unassigned ?? 0),
    pending: Number(row?.pending ?? 0),
    closed: Number(row?.closed ?? 0),
  };
}

export async function findCallByUniqueId(uniqueId: string): Promise<CallRow | null> {
  const [rows] = await pool.query<(CallRow & RowDataPacket)[]>(
    'SELECT * FROM calls WHERE unique_id = ? LIMIT 1',
    [uniqueId]
  );
  return rows[0] ?? null;
}

export async function allocateCallToTechnician(
  uniqueId: string,
  username: string
): Promise<CallRow | null> {
  await pool.query(
    `UPDATE calls
     SET allocated_to_username = ?, allocation_date = NOW(), job_status = 'PENDING'
     WHERE unique_id = ?`,
    [username, uniqueId]
  );
  return findCallByUniqueId(uniqueId);
}
