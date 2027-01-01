import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../db.js';

export type UserRole = 'Admin' | 'Service_user';
export type PasswordAlgo = 'sha256' | 'bcrypt';

export interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  password_algo: PasswordAlgo;
  token_version: number;
  full_name: string;
  role: UserRole;
  email: string | null;
  phone: string | null;
  active: number | boolean;
  created_at: string | null;
}

export interface PublicUser {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  email: string | null;
  phone: string | null;
  active: boolean;
  created_at: string | null;
}

export function toPublicUser(row: Omit<UserRow, 'password_hash' | 'password_algo' | 'token_version'>): PublicUser {
  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    role: row.role,
    email: row.email,
    phone: row.phone,
    active: Boolean(row.active),
    created_at: row.created_at,
  };
}

export async function findUserById(id: number): Promise<UserRow | null> {
  const [rows] = await pool.query<(UserRow & RowDataPacket)[]>(
    'SELECT * FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] ?? null;
}

export async function findUserByUsername(username: string): Promise<UserRow | null> {
  const [rows] = await pool.query<(UserRow & RowDataPacket)[]>(
    'SELECT * FROM users WHERE username = ? LIMIT 1',
    [username]
  );
  return rows[0] ?? null;
}

export async function upgradeUserPasswordHash(id: number, bcryptHash: string): Promise<void> {
  await pool.query(
    "UPDATE users SET password_hash = ?, password_algo = 'bcrypt' WHERE id = ?",
    [bcryptHash, id]
  );
}

export async function updateUserPasswordAndBumpVersion(
  id: number,
  bcryptHash: string
): Promise<number> {
  await pool.query(
    "UPDATE users SET password_hash = ?, password_algo = 'bcrypt', token_version = token_version + 1 WHERE id = ?",
    [bcryptHash, id]
  );
  const updated = await findUserById(id);
  return updated?.token_version ?? 0;
}

export async function listActiveTechnicians(): Promise<PublicUser[]> {
  const [rows] = await pool.query<(UserRow & RowDataPacket)[]>(
    `SELECT id, username, full_name, role, email, phone, active, created_at
     FROM users
     WHERE role = 'Service_user' AND active = 1
     ORDER BY full_name ASC`
  );
  return rows.map(toPublicUser);
}

export async function listAllUsers(): Promise<PublicUser[]> {
  const [rows] = await pool.query<(UserRow & RowDataPacket)[]>(
    `SELECT id, username, full_name, role, email, phone, active, created_at
     FROM users
     ORDER BY role ASC, full_name ASC`
  );
  return rows.map(toPublicUser);
}

export async function createUser(input: {
  full_name: string;
  username: string;
  role: UserRole;
  email: string | null;
  phone: string | null;
  password_hash: string;
}): Promise<PublicUser> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO users (username, password_hash, password_algo, token_version, full_name, role, email, phone, active, created_at)
     VALUES (?, ?, 'bcrypt', 0, ?, ?, ?, ?, 1, NOW(6))`,
    [
      input.username,
      input.password_hash,
      input.full_name,
      input.role,
      input.email,
      input.phone,
    ]
  );
  const user = await findUserById(result.insertId);
  if (!user) throw new Error('Failed to load created user');
  return toPublicUser(user);
}

export async function setUserActive(username: string, active: boolean): Promise<PublicUser | null> {
  await pool.query(
    'UPDATE users SET active = ?, token_version = token_version + 1 WHERE username = ?',
    [active ? 1 : 0, username]
  );
  const user = await findUserByUsername(username);
  return user ? toPublicUser(user) : null;
}
