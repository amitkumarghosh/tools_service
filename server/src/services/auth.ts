import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { AppError } from '../middleware/errors.js';
import { signAuthToken } from '../middleware/auth.js';
import {
  findUserById,
  findUserByUsername,
  toPublicUser,
  updateUserPasswordAndBumpVersion,
  upgradeUserPasswordHash,
  type PublicUser,
  type UserRow,
} from '../repositories/users.js';

export async function verifyPassword(user: UserRow, password: string): Promise<boolean> {
  if (user.password_algo === 'bcrypt') {
    return bcrypt.compare(password, user.password_hash);
  }
  const sha = crypto.createHash('sha256').update(password, 'utf8').digest('hex');
  const a = Buffer.from(sha, 'utf8');
  const b = Buffer.from(user.password_hash, 'utf8');
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (ok) {
    const newHash = await bcrypt.hash(password, 12);
    await upgradeUserPasswordHash(user.id, newHash);
  }
  return ok;
}

export async function loginUser(
  rawUsername: string,
  password: string
): Promise<{ user: PublicUser; token: string }> {
  const username = rawUsername.trim();
  if (!username || !password) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid username or password, or account is inactive.'
    );
  }

  const user = await findUserByUsername(username);
  if (!user || user.username !== username || !user.active) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid username or password, or account is inactive.'
    );
  }

  const ok = await verifyPassword(user, password);
  if (!ok) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid username or password, or account is inactive.'
    );
  }

  const token = signAuthToken(user.id, user.token_version);
  return { user: toPublicUser(user), token };
}

export async function resetPasswordPublic(input: {
  username?: string;
  current_password?: string;
  new_password?: string;
  confirm_password?: string;
}): Promise<string> {
  const username = (input.username ?? '').trim();
  const currentPassword = input.current_password ?? '';
  const newPassword = input.new_password ?? '';
  const confirmPassword = input.confirm_password ?? '';

  if (!username || !currentPassword || !newPassword || !confirmPassword) {
    throw new AppError(400, 'MISSING_FIELDS', 'Please fill in all password reset fields.');
  }
  if (newPassword.length < 8) {
    throw new AppError(400, 'PASSWORD_TOO_SHORT', 'New password must be at least 8 characters.');
  }
  if (newPassword !== confirmPassword) {
    throw new AppError(400, 'PASSWORD_MISMATCH', 'New password and confirmation do not match.');
  }

  const user = await findUserByUsername(username);
  if (!user || user.username !== username || !user.active) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Username or current password is incorrect.');
  }

  const ok = await verifyPassword(user, currentPassword);
  if (!ok) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Username or current password is incorrect.');
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  await updateUserPasswordAndBumpVersion(user.id, newHash);
  return 'Password updated successfully. Please sign in with the new password.';
}

export async function changePasswordLoggedIn(
  userId: number,
  input: {
    current_password?: string;
    new_password?: string;
    confirm_password?: string;
  }
): Promise<{ message: string; token: string }> {
  const currentPassword = input.current_password ?? '';
  const newPassword = input.new_password ?? '';
  const confirmPassword = input.confirm_password ?? '';

  if (!currentPassword || !newPassword || !confirmPassword) {
    throw new AppError(400, 'MISSING_FIELDS', 'Please fill in all fields.');
  }
  if (newPassword.length < 8) {
    throw new AppError(400, 'PASSWORD_TOO_SHORT', 'New password must be at least 8 characters.');
  }
  if (newPassword !== confirmPassword) {
    throw new AppError(400, 'PASSWORD_MISMATCH', 'New password and confirmation do not match.');
  }

  const user = await findUserById(userId);
  if (!user || !user.active) {
    throw new AppError(401, 'UNAUTHORIZED', 'Session is no longer valid.');
  }

  const ok = await verifyPassword(user, currentPassword);
  if (!ok) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Current password is incorrect.');
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  const newVersion = await updateUserPasswordAndBumpVersion(user.id, newHash);
  const token = signAuthToken(user.id, newVersion);
  return { message: 'Password updated successfully.', token };
}
