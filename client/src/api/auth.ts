import { apiFetch } from './http';

export type UserRole = 'Admin' | 'Service_user';

export interface User {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  email: string | null;
  phone: string | null;
  active: boolean;
  created_at: string | null;
}

export async function login(username: string, password: string): Promise<{ user: User }> {
  return apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function logout(): Promise<void> {
  return apiFetch('/auth/logout', { method: 'POST' });
}

export async function getMe(): Promise<{ user: User }> {
  return apiFetch('/auth/me');
}

export async function resetPasswordPublic(payload: {
  username: string;
  current_password: string;
  new_password: string;
  confirm_password: string;
}): Promise<{ message: string }> {
  return apiFetch('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function changePassword(payload: {
  current_password: string;
  new_password: string;
  confirm_password: string;
}): Promise<{ message: string }> {
  return apiFetch('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
