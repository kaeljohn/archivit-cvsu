const request = require('supertest');
const { PDFDocument } = require('pdf-lib');
const { canAccessManuscript, slicePdfPreview } = require('../src/controllers/capstone.controller');
const { ROLES } = require('../src/constants/roles.constants');
const { VISIBILITY_MODES, VERIFICATION_STATUSES } = require('../src/constants/capstone.constants');

describe('Capstone 3-Tier Visibility & Governance Rules', () => {
  const authorId = '507f1f77bcf86cd799439011';
  const peerStudentId = '507f1f77bcf86cd799439022';
  const approvedStudentId = '507f1f77bcf86cd799439033';
  const facultyId = '507f1f77bcf86cd799439044';
  const coordinatorId = '507f1f77bcf86cd799439055';

  const makeUser = (_id, role = ROLES.STUDENT, isVerified = true) => ({
    _id,
    role,
    isVerified,
  });

  const makeCapstone = (overrides = {}) => ({
    submittedBy: authorId,
    visibilityMode: VISIBILITY_MODES.REQUEST_ACCESS,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    approvedViewers: [approvedStudentId],
    ...overrides,
  });

  test('blocks unverified users regardless of visibilityMode', () => {
    const cap = makeCapstone({ visibilityMode: VISIBILITY_MODES.PUBLIC_ARCHIVE });
    expect(canAccessManuscript(cap, makeUser(peerStudentId, ROLES.STUDENT, false))).toBe(false);
  });

  test('PUBLIC_ARCHIVE allows any verified user once capstone is Verified', () => {
    const cap = makeCapstone({ visibilityMode: VISIBILITY_MODES.PUBLIC_ARCHIVE });
    expect(canAccessManuscript(cap, makeUser(peerStudentId))).toBe(true);

    const pendingCap = makeCapstone({
      visibilityMode: VISIBILITY_MODES.PUBLIC_ARCHIVE,
      verificationStatus: VERIFICATION_STATUSES.PENDING,
    });
    expect(canAccessManuscript(pendingCap, makeUser(peerStudentId))).toBe(false);
    expect(canAccessManuscript(pendingCap, makeUser(authorId))).toBe(true);
    expect(canAccessManuscript(pendingCap, makeUser(coordinatorId, ROLES.COORDINATOR))).toBe(true);
  });

  test('REQUEST_ACCESS allows only author, approvedViewers, Faculty, and Coordinator', () => {
    const cap = makeCapstone({ visibilityMode: VISIBILITY_MODES.REQUEST_ACCESS });
    expect(canAccessManuscript(cap, makeUser(peerStudentId))).toBe(false);
    expect(canAccessManuscript(cap, makeUser(approvedStudentId))).toBe(true);
    expect(canAccessManuscript(cap, makeUser(authorId))).toBe(true);
    expect(canAccessManuscript(cap, makeUser(facultyId, ROLES.FACULTY))).toBe(true);
    expect(canAccessManuscript(cap, makeUser(coordinatorId, ROLES.COORDINATOR))).toBe(true);
  });

  test('ABSTRACT_ONLY restricts manuscript access to author, Faculty, and Coordinator', () => {
    const cap = makeCapstone({ visibilityMode: VISIBILITY_MODES.ABSTRACT_ONLY });
    expect(canAccessManuscript(cap, makeUser(peerStudentId))).toBe(false);
    expect(canAccessManuscript(cap, makeUser(approvedStudentId))).toBe(false);
    expect(canAccessManuscript(cap, makeUser(authorId))).toBe(true);
    expect(canAccessManuscript(cap, makeUser(facultyId, ROLES.FACULTY))).toBe(true);
    expect(canAccessManuscript(cap, makeUser(coordinatorId, ROLES.COORDINATOR))).toBe(true);
  });
});

describe('Route Guards & Validation Smoke Checks', () => {
  const app = require('../src/app');

  test('POST /api/v1/auth/resend-otp rejects non-CvSU email with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/resend-otp')
      .send({ email: 'notcvsu@gmail.com' });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/v1/coordinator/pending-capstones rejects unauthenticated request with 401', async () => {
    const res = await request(app).get('/api/v1/coordinator/pending-capstones');
    expect(res.statusCode).toBe(401);
  });

  test('POST /api/v1/access-requests rejects unauthenticated request with 401', async () => {
    const res = await request(app).post('/api/v1/access-requests').send({});
    expect(res.statusCode).toBe(401);
  });
});

describe('PDF Front-Matter Preview Truncation', () => {
  test('slicePdfPreview truncates a multi-page PDF to the configured preview page limit', async () => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < 8; i += 1) {
      doc.addPage();
    }
    const fullBuffer = Buffer.from(await doc.save());

    const previewBuffer = await slicePdfPreview(fullBuffer, 4);
    const parsedPreview = await PDFDocument.load(previewBuffer);

    expect(parsedPreview.getPageCount()).toBe(4);
  });
});
