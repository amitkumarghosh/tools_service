import type { User, UserRole } from './auth';
import { apiFetch } from './http';

export async function fetchTechnicians(): Promise<{ technicians: User[] }> {
  return apiFetch('/technicians');
}

export async function fetchUsers(): Promise<{ users: User[] }> {
  return apiFetch('/users');
}

export async function createUser(payload: {
  full_name: string;
  username: string;
  role: UserRole;
  email?: string;
  phone?: string;
  password: string;
}): Promise<{ user: User }> {
  return apiFetch('/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function setUserActive(
  username: string,
  active: boolean
): Promise<{ user: User }> {
  return apiFetch(`/users/${encodeURIComponent(username)}/active`, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  });
}

export async function adminResetUserPassword(
  username: string,
  password: string
): Promise<{ message: string }> {
  return apiFetch(`/users/${encodeURIComponent(username)}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}
