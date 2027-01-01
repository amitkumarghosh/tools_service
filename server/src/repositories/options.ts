import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../db.js';

export const OPTION_CATEGORIES = [
  'shop_name',
  'machine',
  'warranty_status',
  'commitment_given',
  'visit_status',
  'call_status',
] as const;

export type OptionCategory = (typeof OPTION_CATEGORIES)[number];

export interface DropdownOptionRow {
  id: number;
  category: OptionCategory;
  name: string;
  active: boolean;
  is_closing: boolean;
}

interface RawDropdownOptionRow extends RowDataPacket {
  id: number;
  category: OptionCategory;
  name: string;
  active: number | boolean;
  is_closing: number | boolean;
}

function toOption(row: RawDropdownOptionRow): DropdownOptionRow {
  return {
    id: row.id,
    category: row.category,
    name: row.name,
    active: Boolean(row.active),
    is_closing: Boolean(row.is_closing),
  };
}

export async function listOptions(
  category: OptionCategory,
  activeOnly: boolean
): Promise<DropdownOptionRow[]> {
  const sql = activeOnly
    ? 'SELECT * FROM dropdown_options WHERE category = ? AND active = 1 ORDER BY id ASC'
    : 'SELECT * FROM dropdown_options WHERE category = ? ORDER BY id ASC';
  const [rows] = await pool.query<RawDropdownOptionRow[]>(sql, [category]);
  return rows.map(toOption);
}

export async function findOptionById(id: number): Promise<DropdownOptionRow | null> {
  const [rows] = await pool.query<RawDropdownOptionRow[]>(
    'SELECT * FROM dropdown_options WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] ? toOption(rows[0]) : null;
}

export async function findOptionByCategoryAndName(
  category: OptionCategory,
  name: string
): Promise<DropdownOptionRow | null> {
  const [rows] = await pool.query<RawDropdownOptionRow[]>(
    'SELECT * FROM dropdown_options WHERE category = ? AND name = ? LIMIT 1',
    [category, name]
  );
  return rows[0] ? toOption(rows[0]) : null;
}

export async function createOption(
  category: OptionCategory,
  name: string
): Promise<DropdownOptionRow> {
  const [res] = await pool.query<ResultSetHeader>(
    'INSERT INTO dropdown_options (category, name, active, is_closing) VALUES (?, ?, 1, 0)',
    [category, name]
  );
  const created = await findOptionById(res.insertId);
  if (!created) throw new Error('Failed to load created option');
  return created;
}

export async function updateOption(
  id: number,
  updates: { name?: string; active?: boolean; is_closing?: boolean }
): Promise<DropdownOptionRow | null> {
  const sets: string[] = [];
  const vals: unknown[] = [];
  if (updates.name !== undefined) {
    sets.push('name = ?');
    vals.push(updates.name);
  }
  if (updates.active !== undefined) {
    sets.push('active = ?');
    vals.push(updates.active ? 1 : 0);
  }
  if (updates.is_closing !== undefined) {
    sets.push('is_closing = ?');
    vals.push(updates.is_closing ? 1 : 0);
  }
  if (sets.length > 0) {
    vals.push(id);
    await pool.query(`UPDATE dropdown_options SET ${sets.join(', ')} WHERE id = ?`, vals);
  }
  return findOptionById(id);
}

export async function deleteOption(id: number): Promise<void> {
  await pool.query('DELETE FROM dropdown_options WHERE id = ?', [id]);
}
