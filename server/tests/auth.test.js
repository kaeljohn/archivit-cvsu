const request = require('supertest');
const app = require('../src/app');
const { CVSU_EMAIL_REGEX } = require('../src/models/user.model');
const { authorizeRoles } = require('../src/middlewares/rbac.middleware');
const { requireVerifiedEmail } = require('../src/middlewares/auth.middleware');
const { ROLES } = require('../src/constants/roles.constants');

describe('CvSU Domain Validation, RBAC Middleware & API Health', () => {
  test('CVSU_EMAIL_REGEX accepts valid @cvsu.edu.ph addresses and rejects external domains', () => {
    expect(CVSU_EMAIL_REGEX.test('juan.delacruz@cvsu.edu.ph')).toBe(true);
    expect(CVSU_EMAIL_REGEX.test('faculty_2026@cvsu.edu.ph')).toBe(true);

    expect(CVSU_EMAIL_REGEX.test('student@gmail.com')).toBe(false);
    expect(CVSU_EMAIL_REGEX.test('student@cvsu.edu.ph.evil.com')).toBe(false);
    expect(CVSU_EMAIL_REGEX.test('user@sub.cvsu.edu.ph')).toBe(false);
  });

  test('authorizeRoles allows permitted role and blocks unauthorized role with 403', () => {
    const guard = authorizeRoles(ROLES.FACULTY, ROLES.COORDINATOR);

    const nextAllowed = jest.fn();
    guard({ user: { role: ROLES.COORDINATOR } }, {}, nextAllowed);
    expect(nextAllowed).toHaveBeenCalledWith();

    const nextBlocked = jest.fn();
    guard({ user: { role: ROLES.STUDENT } }, {}, nextBlocked);
    const err = nextBlocked.mock.calls[0][0];
    expect(err.statusCode).toBe(403);
  });

  test('requireVerifiedEmail blocks unverified users with 403', () => {
    const nextUnverified = jest.fn();
    requireVerifiedEmail({ user: { isVerified: false } }, {}, nextUnverified);
    expect(nextUnverified.mock.calls[0][0].statusCode).toBe(403);

    const nextVerified = jest.fn();
    requireVerifiedEmail({ user: { isVerified: true } }, {}, nextVerified);
    expect(nextVerified).toHaveBeenCalledWith();
  });

  test('GET /api/v1/health returns 200 OK', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('archivit-server');
  });

  test('Protected route returns 401 when JWT cookie is absent', async () => {
    const res = await request(app).get('/api/v1/capstones');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('Registration validation rejects non-@cvsu.edu.ph emails before database hit', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Test Student',
      universityId: '202499999',
      email: 'test@gmail.com',
      password: 'Password123',
      department: 'DIT',
      acceptedTerms: true,
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('Login validation rejects non-@cvsu.edu.ph emails and malformed IDs with 400', async () => {
    const externalEmailRes = await request(app).post('/api/v1/auth/login').send({
      identifier: 'student@gmail.com',
      password: 'Password123',
    });
    expect(externalEmailRes.statusCode).toBe(400);
    expect(externalEmailRes.body.success).toBe(false);

    const shortIdRes = await request(app).post('/api/v1/auth/login').send({
      identifier: '12',
      password: 'Password123',
    });
    expect(shortIdRes.statusCode).toBe(400);
    expect(shortIdRes.body.success).toBe(false);
  });
});
