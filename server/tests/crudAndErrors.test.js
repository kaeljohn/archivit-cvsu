const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/user.model');
const Capstone = require('../src/models/capstone.model');
const AccessRequest = require('../src/models/accessRequest.model');
const { signJwtToken } = require('../src/services/token.service');
const { ROLES } = require('../src/constants/roles.constants');
const {
  VERIFICATION_STATUSES,
  VISIBILITY_MODES,
  PROJECT_STATUSES,
} = require('../src/constants/capstone.constants');

const IDS = {
  student: '507f1f77bcf86cd799439111',
  capstone: '507f1f77bcf86cd799439222',
};

function mockAuthUser(userDoc) {
  jest.spyOn(User, 'findById').mockReturnValue({
    select: jest.fn().mockResolvedValue(userDoc),
  });
  const token = signJwtToken(userDoc);
  return `token=${token}`;
}

function buildChain(result) {
  return {
    select: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(result),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
}

describe('CRUD Lifecycle, Empty Results & Error Handling', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('returns 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/v1/unknown-endpoint');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Route not found/i);
  });

  test('returns 400 on invalid Mongo ID parameter', async () => {
    const cookie = mockAuthUser({
      _id: IDS.student,
      role: ROLES.STUDENT,
      isVerified: true,
    });

    const res = await request(app)
      .get('/api/v1/capstones/not-a-valid-id')
      .set('Cookie', cookie);

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('returns 404 when capstone record is missing', async () => {
    const cookie = mockAuthUser({
      _id: IDS.student,
      role: ROLES.STUDENT,
      isVerified: true,
    });

    jest.spyOn(Capstone, 'findById').mockReturnValue(buildChain(null));

    const res = await request(app)
      .get(`/api/v1/capstones/${IDS.capstone}`)
      .set('Cookie', cookie);

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/not found/i);
  });

  test('returns 200 with empty items array when search matches zero records', async () => {
    const cookie = mockAuthUser({
      _id: IDS.student,
      role: ROLES.STUDENT,
      isVerified: true,
    });

    jest.spyOn(Capstone, 'find').mockReturnValue(buildChain([]));
    jest.spyOn(Capstone, 'countDocuments').mockResolvedValue(0);

    const res = await request(app)
      .get('/api/v1/capstones?keyword=nonexistent_query_xyz')
      .set('Cookie', cookie);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.pagination.total).toBe(0);
  });

  test('rejects invalid capstone creation payload with 400', async () => {
    const cookie = mockAuthUser({
      _id: IDS.student,
      role: ROLES.STUDENT,
      isVerified: true,
    });

    const res = await request(app)
      .post('/api/v1/capstones')
      .set('Cookie', cookie)
      .send({
        title: 'Short Abstract Test',
        abstract: 'Too short.',
        adviser: 'Prof. Adviser',
        department: 'INVALID_DEPT',
        academicYear: '2026',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('creates, updates, and deletes a capstone record', async () => {
    const cookie = mockAuthUser({
      _id: IDS.student,
      role: ROLES.STUDENT,
      isVerified: true,
    });

    jest.spyOn(Capstone, 'exists').mockResolvedValue(null);
    jest.spyOn(Capstone.prototype, 'validate').mockResolvedValue(undefined);
    jest.spyOn(Capstone.prototype, 'save').mockResolvedValue(undefined);

    const createRes = await request(app)
      .post('/api/v1/capstones')
      .set('Cookie', cookie)
      .send({
        title: 'Automated CRUD Lifecycle Verification Study',
        abstract:
          'This automated verification test validates creating, retrieving, updating, and deleting capstone records via the ArchivIT Express REST API.',
        authors: ['Juan Dela Cruz'],
        adviser: 'Prof. Railey Acosta',
        department: 'DIT',
        academicYear: '2026-2027',
        projectStatus: PROJECT_STATUSES.PROPOSED,
        visibilityMode: VISIBILITY_MODES.PUBLIC_ARCHIVE,
        coAuthorsAndAdviserConsented: true,
        privacyPolicyAccepted: true,
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.capstone.title).toBe('Automated CRUD Lifecycle Verification Study');

    const mutableDoc = {
      _id: IDS.capstone,
      title: 'Automated CRUD Lifecycle Verification Study',
      abstract:
        'This automated verification test validates creating, retrieving, updating, and deleting capstone records via the ArchivIT Express REST API.',
      authors: ['Juan Dela Cruz'],
      submittedBy: IDS.student,
      adviser: 'Prof. Railey Acosta',
      department: 'DIT',
      academicYear: '2026-2027',
      projectStatus: PROJECT_STATUSES.PROPOSED,
      visibilityMode: VISIBILITY_MODES.PUBLIC_ARCHIVE,
      verificationStatus: VERIFICATION_STATUSES.PENDING,
      validate: jest.fn().mockResolvedValue(undefined),
      save: jest.fn().mockResolvedValue(undefined),
      deleteOne: jest.fn().mockResolvedValue({ deletedCount: 1 }),
      toObject() {
        return { ...this };
      },
    };

    jest.spyOn(Capstone, 'findById').mockReturnValue(buildChain(mutableDoc));

    const updateRes = await request(app)
      .put(`/api/v1/capstones/${IDS.capstone}`)
      .set('Cookie', cookie)
      .send({
        title: 'Automated CRUD Lifecycle Verification Study (Updated)',
        projectStatus: PROJECT_STATUSES.ONGOING,
      });

    expect(updateRes.statusCode).toBe(200);
    expect(mutableDoc.title).toBe('Automated CRUD Lifecycle Verification Study (Updated)');
    expect(mutableDoc.projectStatus).toBe(PROJECT_STATUSES.ONGOING);

    jest.spyOn(AccessRequest, 'deleteMany').mockResolvedValue({ deletedCount: 0 });

    const deleteRes = await request(app)
      .delete(`/api/v1/capstones/${IDS.capstone}`)
      .set('Cookie', cookie);

    expect(deleteRes.statusCode).toBe(200);
    expect(deleteRes.body.data.deletedId).toBe(IDS.capstone);
    expect(mutableDoc.deleteOne).toHaveBeenCalled();
  });
});
