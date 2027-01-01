import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import { escapeLikeLiteral } from './repositories/calls.js';
import * as usersRepo from './repositories/users.js';
import * as callsRepo from './repositories/calls.js';
import * as statusRepo from './repositories/status.js';
import * as optionsRepo from './repositories/options.js';

vi.mock('./db.js', () => ({
  pool: {
    query: vi.fn(),
    getConnection: vi.fn(),
    on: vi.fn(),
  },
}));

vi.mock('./s3.js', () => ({
  buildS3Key: vi.fn((id: string, name: string) => `documents/${id}/uuid-${name}`),
  buildS3Url: vi.fn((key: string) => `https://bucket.s3.ap-south-1.amazonaws.com/${key}`),
  extractKeyFromUrl: vi.fn((url: string) => new URL(url).pathname.replace(/^\/+/, '')),
  uploadToS3: vi.fn(),
  deleteFromS3: vi.fn(),
  signDownloadUrl: vi.fn(async () => 'https://signed.example.com/file'),
}));

describe('Service Manager API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('escapes SQL LIKE wildcards literally', () => {
    expect(escapeLikeLiteral('100% (test)_a\\b')).toBe('100\\% (test)\\_a\\\\b');
  });

  it('upgrades sha256 password to bcrypt on first login and rejects wrong case username', async () => {
    const shaHash = crypto.createHash('sha256').update('secret123', 'utf8').digest('hex');
    const techUser: usersRepo.UserRow = {
      id: 2,
      username: 'rabi.tech',
      password_hash: shaHash,
      password_algo: 'sha256',
      token_version: 0,
      full_name: 'Rabi Tech',
      role: 'Service_user',
      email: 'rabi@example.com',
      phone: '9999999999',
      active: 1,
      created_at: '2027-01-01 00:00:00',
    };

    const findByUsername = vi
      .spyOn(usersRepo, 'findUserByUsername')
      .mockResolvedValue(techUser);
    const upgradeSpy = vi
      .spyOn(usersRepo, 'upgradeUserPasswordHash')
      .mockResolvedValue(undefined);

    // Wrong case fails
    const badCase = await request(app)
      .post('/api/auth/login')
      .send({ username: 'Rabi.Tech', password: 'secret123' });
    expect(badCase.status).toBe(401);

    // Exact case succeeds and upgrades hash
    const ok = await request(app)
      .post('/api/auth/login')
      .send({ username: ' rabi.tech ', password: 'secret123' });
    expect(ok.status).toBe(200);
    expect(ok.body.user.username).toBe('rabi.tech');
    expect(ok.body.user.password_hash).toBeUndefined();
    expect(ok.headers['set-cookie']).toBeDefined();
    expect(findByUsername).toHaveBeenCalled();
    expect(upgradeSpy).toHaveBeenCalledWith(2, expect.stringMatching(/^\$2[aby]\$/));
  });

  it('enforces role and ownership checks for technicians', async () => {
    const bcryptHash = await bcrypt.hash('password123', 4);
    const techUser: usersRepo.UserRow = {
      id: 2,
      username: 'rabi.tech',
      password_hash: bcryptHash,
      password_algo: 'bcrypt',
      token_version: 1,
      full_name: 'Rabi Tech',
      role: 'Service_user',
      email: null,
      phone: null,
      active: 1,
      created_at: null,
    };

    vi.spyOn(usersRepo, 'findUserByUsername').mockResolvedValue(techUser);
    vi.spyOn(usersRepo, 'findUserById').mockResolvedValue(techUser);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'rabi.tech', password: 'password123' });
    const cookie = loginRes.headers['set-cookie'];

    // Admin-only routes return 403
    const statsRes = await request(app).get('/api/calls/stats').set('Cookie', cookie);
    expect(statsRes.status).toBe(403);

    const usersRes = await request(app).get('/api/users').set('Cookie', cookie);
    expect(usersRes.status).toBe(403);

    const allScopeRes = await request(app)
      .get('/api/calls?scope=all')
      .set('Cookie', cookie);
    expect(allScopeRes.status).toBe(403);

    // Another technician's call history returns 403
    vi.spyOn(callsRepo, 'findCallByUniqueId').mockResolvedValue({
      id: 10,
      unique_id: 'COM-01-01-2027-01',
      timestamp: '2027-01-01 10:00:00',
      customer_mobile: '9876543210',
      shop_name: 'Test Shop',
      customer_address: null,
      machine: 'Lathe',
      warranty_status: null,
      commitment_given: null,
      call_received_by: 'Admin',
      created_by_username: 'admin',
      job_status: 'PENDING',
      allocated_to_username: 'other.tech',
      allocation_date: '2027-01-01 10:05:00',
    });

    const histRes = await request(app)
      .get('/api/calls/COM-01-01-2027-01/history')
      .set('Cookie', cookie);
    expect(histRes.status).toBe(403);
  });

  it('prevents deactivating the admin user', async () => {
    const bcryptHash = await bcrypt.hash('adminpass123', 4);
    const adminUser: usersRepo.UserRow = {
      id: 1,
      username: 'admin',
      password_hash: bcryptHash,
      password_algo: 'bcrypt',
      token_version: 0,
      full_name: 'Administrator',
      role: 'Admin',
      email: null,
      phone: null,
      active: 1,
      created_at: null,
    };

    vi.spyOn(usersRepo, 'findUserByUsername').mockResolvedValue(adminUser);
    vi.spyOn(usersRepo, 'findUserById').mockResolvedValue(adminUser);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'adminpass123' });
    const cookie = loginRes.headers['set-cookie'];

    const res = await request(app)
      .patch('/api/users/admin/active')
      .set('Cookie', cookie)
      .send({ active: false });
    expect(res.status).toBe(403);
  });

  it('returns active options for technician and blocks inactive options', async () => {
    const bcryptHash = await bcrypt.hash('password123', 4);
    const techUser: usersRepo.UserRow = {
      id: 2,
      username: 'rabi.tech',
      password_hash: bcryptHash,
      password_algo: 'bcrypt',
      token_version: 0,
      full_name: 'Rabi Tech',
      role: 'Service_user',
      email: null,
      phone: null,
      active: 1,
      created_at: null,
    };

    vi.spyOn(usersRepo, 'findUserByUsername').mockResolvedValue(techUser);
    vi.spyOn(usersRepo, 'findUserById').mockResolvedValue(techUser);
    vi.spyOn(optionsRepo, 'listOptions').mockResolvedValue([
      { id: 1, category: 'machine', name: 'Drill', active: true, is_closing: false },
    ]);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'rabi.tech', password: 'password123' });
    const cookie = loginRes.headers['set-cookie'];

    const activeRes = await request(app)
      .get('/api/options?category=machine&active=1')
      .set('Cookie', cookie);
    expect(activeRes.status).toBe(200);
    expect(activeRes.body.options).toHaveLength(1);

    const inactiveRes = await request(app)
      .get('/api/options?category=machine')
      .set('Cookie', cookie);
    expect(inactiveRes.status).toBe(403);
  });
});
