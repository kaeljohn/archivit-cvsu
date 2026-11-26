const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const request = require('supertest');

describe('Offline Presentation Mode', () => {
  const originalEnv = { ...process.env };
  let tempVaultDir;

  beforeEach(async () => {
    jest.resetModules();
    tempVaultDir = await fs.mkdtemp(path.join(os.tmpdir(), 'archivit-offline-vault-'));
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      OFFLINE_MODE: 'true',
      MONGO_URI: '',
      MONGO_URI_LOCAL: 'mongodb://127.0.0.1:27017/archivit_cvsu_test',
      LOCAL_VAULT_DIR: tempVaultDir,
      JWT_SECRET: 'test-offline-secret',
      SMTP_USER: 'configured@gmail.com',
      SMTP_PASS: 'configured-pass',
    };
  });

  afterEach(async () => {
    process.env = { ...originalEnv };
    if (tempVaultDir) {
      await fs.rm(tempVaultDir, { recursive: true, force: true });
    }
  });

  test('env.config & db.config resolve local MongoDB URI and validate without cloud MONGO_URI', () => {
    const { env, validateRuntimeEnv } = require('../src/config/env.config');
    const { getActiveMongoUri } = require('../src/config/db.config');

    expect(env.OFFLINE_MODE).toBe(true);
    expect(validateRuntimeEnv()).toEqual([]);
    expect(getActiveMongoUri()).toBe('mongodb://127.0.0.1:27017/archivit_cvsu_test');
  });

  test('local offline vault uploads, fetches, deletes PDFs, and blocks path traversal', async () => {
    const {
      uploadManuscriptToVault,
      fetchManuscriptBuffer,
      deleteManuscriptFromVault,
      resolveLocalVaultPath,
    } = require('../src/services/githubVault.service');

    const sampleBuffer = Buffer.from('%PDF-1.4\n%Offline Test Manuscript\n%%EOF');
    const uploaded = await uploadManuscriptToVault({
      fileBuffer: sampleBuffer,
      academicYear: '2025-2026',
      capstoneId: 'cap-offline-001',
      originalName: 'Capstone Manuscript.pdf',
    });

    expect(uploaded.githubFilePath).toBe('manuscripts/2025-2026/cap-offline-001-capstone-manuscript.pdf');
    expect(uploaded.githubFileSha).toMatch(/^[a-f0-9]{40}$/);
    expect(uploaded.fileName).toBe('Capstone Manuscript.pdf');

    const fetched = await fetchManuscriptBuffer(uploaded);
    expect(fetched.equals(sampleBuffer)).toBe(true);

    await deleteManuscriptFromVault(uploaded);
    await expect(fetchManuscriptBuffer(uploaded)).rejects.toThrow(/could not be found/i);

    expect(() => resolveLocalVaultPath('../../outside.pdf')).toThrow(/Invalid local manuscript vault path/i);
  });

  test('email.service skips SMTP dispatch in OFFLINE_MODE even when SMTP credentials are set', async () => {
    const { sendVerificationOtpEmail, sendAccessRequestNotification } = require('../src/services/email.service');

    const otpRes = await sendVerificationOtpEmail({
      to: 'student@cvsu.edu.ph',
      fullName: 'Juan Dela Cruz',
      otp: '123456',
    });
    expect(otpRes).toEqual({ mocked: true, offline: true });

    const reqRes = await sendAccessRequestNotification({
      to: 'author@cvsu.edu.ph',
      capstoneTitle: 'Offline Study',
      requesterName: 'Peer Student',
      purpose: 'Academic literature review',
    });
    expect(reqRes).toEqual({ mocked: true, offline: true });
  });

  test('GET /api/v1/health reports offline mode status', async () => {
    const app = require('../src/app');
    const res = await request(app).get('/api/v1/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.data.mode).toBe('offline');
    expect(res.body.data.service).toBe('archivit-server');
  });
});
