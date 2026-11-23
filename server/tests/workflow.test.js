const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/user.model');
const Capstone = require('../src/models/capstone.model');
const AccessRequest = require('../src/models/accessRequest.model');
const emailService = require('../src/services/email.service');
const { signJwtToken } = require('../src/services/token.service');
const { ROLES } = require('../src/constants/roles.constants');
const {
  VERIFICATION_STATUSES,
  VISIBILITY_MODES,
  ACCESS_REQUEST_STATUSES,
} = require('../src/constants/capstone.constants');

const IDS = {
  student: '507f1f77bcf86cd799439101',
  author: '507f1f77bcf86cd799439102',
  faculty: '507f1f77bcf86cd799439103',
  coordinator: '507f1f77bcf86cd799439104',
  capstone: '507f1f77bcf86cd799439201',
  accessReq: '507f1f77bcf86cd799439301',
};

function mockAuthUser(userDoc) {
  jest.spyOn(User, 'findById').mockReturnValue({
    select: jest.fn().mockResolvedValue(userDoc),
  });
  const token = signJwtToken(userDoc);
  return `token=${token}`;
}

function buildChain(result) {
  const chain = {
    select: jest.fn().mockReturnThis(),
    populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(result),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return chain;
}

describe('Workflow, RBAC & Governance Integration Tests', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Capstone Detail Visibility Guard (getCapstoneById)', () => {
    const pendingCapstone = {
      _id: IDS.capstone,
      title: 'Pending CvSU Study',
      verificationStatus: VERIFICATION_STATUSES.PENDING,
      visibilityMode: VISIBILITY_MODES.PUBLIC_ARCHIVE,
      submittedBy: { _id: IDS.author, fullName: 'Author One' },
      manuscriptStorage: { fileName: 'draft.pdf' },
      toObject() {
        return { ...this };
      },
    };

    test('blocks unrelated verified student from viewing a Pending capstone by ID', async () => {
      const cookie = mockAuthUser({
        _id: IDS.student,
        role: ROLES.STUDENT,
        isVerified: true,
      });

      jest.spyOn(Capstone, 'findById').mockReturnValue(buildChain(pendingCapstone));

      const res = await request(app)
        .get(`/api/v1/capstones/${IDS.capstone}`)
        .set('Cookie', cookie);

      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
    });

    test('allows submitting author to view their own Pending capstone with populated submittedBy', async () => {
      const cookie = mockAuthUser({
        _id: IDS.author,
        role: ROLES.STUDENT,
        isVerified: true,
      });

      jest.spyOn(Capstone, 'findById').mockReturnValue(buildChain(pendingCapstone));
      jest.spyOn(AccessRequest, 'findOne').mockReturnValue(buildChain(null));

      const res = await request(app)
        .get(`/api/v1/capstones/${IDS.capstone}`)
        .set('Cookie', cookie);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.access.canViewManuscript).toBe(true);
      expect(res.body.data.access.hasManuscript).toBe(true);
    });
  });

  describe('Access Request Workflow (/api/v1/access-requests)', () => {
    test('rejects duplicate pending request with 409', async () => {
      const cookie = mockAuthUser({
        _id: IDS.student,
        role: ROLES.STUDENT,
        isVerified: true,
        fullName: 'Peer Student',
      });

      jest.spyOn(Capstone, 'findById').mockReturnValue(
        buildChain({
          _id: IDS.capstone,
          title: 'RFID Lab Inventory',
          visibilityMode: VISIBILITY_MODES.REQUEST_ACCESS,
          submittedBy: { _id: IDS.author, email: 'author@cvsu.edu.ph', fullName: 'Author' },
        })
      );
      jest.spyOn(AccessRequest, 'findOne').mockResolvedValue({ _id: IDS.accessReq });

      const res = await request(app)
        .post('/api/v1/access-requests')
        .set('Cookie', cookie)
        .send({
          capstoneId: IDS.capstone,
          purpose: 'Reviewing hardware schematic methodology for our DIT thesis.',
          acceptedNonPlagiarismAgreement: true,
        });

      expect(res.statusCode).toBe(409);
    });

    test('forbids unrelated student from approving/rejecting another author request', async () => {
      const cookie = mockAuthUser({
        _id: IDS.student,
        role: ROLES.STUDENT,
        isVerified: true,
      });

      jest.spyOn(AccessRequest, 'findById').mockResolvedValue({
        _id: IDS.accessReq,
        capstoneId: IDS.capstone,
        requester: '507f1f77bcf86cd799439199',
        status: ACCESS_REQUEST_STATUSES.PENDING,
      });
      jest.spyOn(Capstone, 'findById').mockResolvedValue({
        _id: IDS.capstone,
        submittedBy: IDS.author,
      });

      const res = await request(app)
        .patch(`/api/v1/access-requests/${IDS.accessReq}`)
        .set('Cookie', cookie)
        .send({ decision: ACCESS_REQUEST_STATUSES.APPROVED });

      expect(res.statusCode).toBe(403);
    });

    test('approving request adds requester to approvedViewers', async () => {
      const cookie = mockAuthUser({
        _id: IDS.author,
        role: ROLES.STUDENT,
        isVerified: true,
      });

      const saveMock = jest.fn().mockResolvedValue(true);
      jest.spyOn(AccessRequest, 'findById').mockResolvedValue({
        _id: IDS.accessReq,
        capstoneId: IDS.capstone,
        requester: IDS.student,
        status: ACCESS_REQUEST_STATUSES.PENDING,
        save: saveMock,
      });
      jest.spyOn(Capstone, 'findById').mockResolvedValue({
        _id: IDS.capstone,
        submittedBy: IDS.author,
      });
      const updateSpy = jest
        .spyOn(Capstone, 'updateOne')
        .mockResolvedValue({ modifiedCount: 1 });
      jest.spyOn(emailService, 'sendAccessRequestNotification').mockResolvedValue({ mocked: true });

      const res = await request(app)
        .patch(`/api/v1/access-requests/${IDS.accessReq}`)
        .set('Cookie', cookie)
        .send({ decision: ACCESS_REQUEST_STATUSES.APPROVED });

      expect(res.statusCode).toBe(200);
      expect(saveMock).toHaveBeenCalled();
      expect(updateSpy).toHaveBeenCalledWith(
        { _id: IDS.capstone },
        { $addToSet: { approvedViewers: IDS.student } }
      );
    });
  });

  describe('Coordinator User Management & RBAC (/api/v1/coordinator/users)', () => {
    test('blocks Faculty from listing or mutating user roles with 403', async () => {
      const cookie = mockAuthUser({
        _id: IDS.faculty,
        role: ROLES.FACULTY,
        isVerified: true,
      });

      const listRes = await request(app)
        .get('/api/v1/coordinator/users')
        .set('Cookie', cookie);
      expect(listRes.statusCode).toBe(403);

      const patchRes = await request(app)
        .patch(`/api/v1/coordinator/users/${IDS.student}/role`)
        .set('Cookie', cookie)
        .send({ role: ROLES.FACULTY });
      expect(patchRes.statusCode).toBe(403);
    });

    test('allows Coordinator to list users and blocks self-demotion', async () => {
      const cookie = mockAuthUser({
        _id: IDS.coordinator,
        role: ROLES.COORDINATOR,
        isVerified: true,
      });

      jest.spyOn(User, 'find').mockReturnValue(
        buildChain([
          {
            _id: IDS.student,
            fullName: 'Juan Dela Cruz',
            email: 'juan@cvsu.edu.ph',
            universityId: '202400111',
            department: 'DIT',
            role: ROLES.STUDENT,
            isVerified: true,
          },
        ])
      );
      jest.spyOn(User, 'countDocuments').mockResolvedValue(1);

      const listRes = await request(app)
        .get('/api/v1/coordinator/users?search=juan')
        .set('Cookie', cookie);

      expect(listRes.statusCode).toBe(200);
      expect(listRes.body.data.items).toHaveLength(1);
      expect(listRes.body.data.pagination.total).toBe(1);

      const selfDemoteRes = await request(app)
        .patch(`/api/v1/coordinator/users/${IDS.coordinator}/role`)
        .set('Cookie', cookie)
        .send({ role: ROLES.STUDENT });

      expect(selfDemoteRes.statusCode).toBe(400);
      expect(selfDemoteRes.body.message).toMatch(/cannot demote/i);
    });
  });

  describe('Proposal Similarity Endpoint (/api/v1/capstones/check-similarity)', () => {
    test('scores draft against non-Rejected corpus', async () => {
      const cookie = mockAuthUser({
        _id: IDS.student,
        role: ROLES.STUDENT,
        isVerified: true,
      });

      const findSpy = jest.spyOn(Capstone, 'find').mockReturnValue(
        buildChain([
          {
            _id: IDS.capstone,
            title: 'Smart Campus IoT Energy Monitoring for CvSU Buildings',
            abstract:
              'Internet of Things energy monitoring system using ESP32 nodes and MQTT telemetry.',
            tags: ['iot', 'esp32'],
            department: 'DCE',
            academicYear: '2025-2026',
            projectStatus: 'Completed',
          },
        ])
      );

      const res = await request(app)
        .post('/api/v1/capstones/check-similarity')
        .set('Cookie', cookie)
        .send({
          draftTitle: 'Smart Campus IoT Energy Monitoring System',
          draftAbstract:
            'An Internet of Things energy monitoring architecture using ESP32 sensors and MQTT telemetry across campus classrooms.',
        });

      expect(res.statusCode).toBe(200);
      expect(findSpy).toHaveBeenCalledWith({ verificationStatus: { $ne: 'Rejected' } });
      expect(res.body.data.highestScore).toBeGreaterThan(25);
      expect(res.body.data.matches.length).toBeGreaterThan(0);
      expect(Array.isArray(res.body.data.matches[0].matchedKeywords)).toBe(true);
    });
  });

  describe('Analytics, Verification Remarks & Audit Trail', () => {
    test('GET /api/v1/capstones/analytics returns aggregated counts for verified users', async () => {
      const cookie = mockAuthUser({
        _id: IDS.student,
        role: ROLES.STUDENT,
        isVerified: true,
      });

      jest
        .spyOn(Capstone, 'aggregate')
        .mockResolvedValueOnce([{ department: 'DIT', count: 2 }])
        .mockResolvedValueOnce([{ academicYear: '2025-2026', count: 2 }])
        .mockResolvedValueOnce([{ status: 'Completed', count: 2 }])
        .mockResolvedValueOnce([{ tag: 'iot', count: 2 }]);
      jest.spyOn(Capstone, 'countDocuments').mockResolvedValue(1);
      jest.spyOn(Capstone, 'find').mockReturnValue(buildChain([]));

      const res = await request(app)
        .get('/api/v1/capstones/analytics')
        .set('Cookie', cookie);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.totals.verified).toBe(2);
      expect(res.body.data.totals.pending).toBe(1);
      expect(res.body.data.byDepartment).toEqual([{ department: 'DIT', count: 2 }]);
      expect(res.body.data.topTags).toEqual([{ tag: 'iot', count: 2 }]);
    });

    test('PATCH /api/v1/coordinator/capstones/:id/verify saves verification remarks', async () => {
      const cookie = mockAuthUser({
        _id: IDS.coordinator,
        role: ROLES.COORDINATOR,
        isVerified: true,
      });

      const capstoneDoc = {
        _id: IDS.capstone,
        verificationStatus: VERIFICATION_STATUSES.PENDING,
        verificationRemarks: '',
        save: jest.fn().mockResolvedValue(true),
      };
      jest.spyOn(Capstone, 'findById').mockResolvedValue(capstoneDoc);

      const res = await request(app)
        .patch(`/api/v1/coordinator/capstones/${IDS.capstone}/verify`)
        .set('Cookie', cookie)
        .send({
          verificationStatus: VERIFICATION_STATUSES.REJECTED,
          remarks: 'Please attach Chapter 1 approval signatures in PDF.',
        });

      expect(res.statusCode).toBe(200);
      expect(capstoneDoc.verificationStatus).toBe(VERIFICATION_STATUSES.REJECTED);
      expect(capstoneDoc.verificationRemarks).toBe(
        'Please attach Chapter 1 approval signatures in PDF.'
      );
      expect(capstoneDoc.save).toHaveBeenCalled();
    });

    test('GET /api/v1/coordinator/audit-logs rejects Students and serves Faculty/Coordinator', async () => {
      const studentCookie = mockAuthUser({
        _id: IDS.student,
        role: ROLES.STUDENT,
        isVerified: true,
      });
      const denied = await request(app)
        .get('/api/v1/coordinator/audit-logs')
        .set('Cookie', studentCookie);
      expect(denied.statusCode).toBe(403);

      const staffCookie = mockAuthUser({
        _id: IDS.faculty,
        role: ROLES.FACULTY,
        isVerified: true,
      });
      jest.spyOn(Capstone, 'aggregate').mockResolvedValue([
        {
          capstoneId: IDS.capstone,
          capstoneTitle: 'Smart Campus IoT',
          fullName: 'Peer Student',
          action: 'FULL_STREAM',
        },
      ]);

      const allowed = await request(app)
        .get('/api/v1/coordinator/audit-logs')
        .set('Cookie', staffCookie);
      expect(allowed.statusCode).toBe(200);
      expect(allowed.body.data.logs).toHaveLength(1);
    });
  });

  describe('UX Enhancements (Bookmarks, Title Hint, Action Counts, Batch Verify, Manual Verify)', () => {
    test('POST /api/v1/capstones/:id/bookmark toggles reading list bookmark', async () => {
      const cookie = mockAuthUser({
        _id: IDS.student,
        role: ROLES.STUDENT,
        isVerified: true,
        savedCapstones: [],
      });

      jest.spyOn(Capstone, 'findById').mockReturnValue(
        buildChain({
          _id: IDS.capstone,
          verificationStatus: VERIFICATION_STATUSES.VERIFIED,
          submittedBy: IDS.author,
        })
      );
      jest.spyOn(User, 'findByIdAndUpdate').mockReturnValue(
        buildChain({ savedCapstones: [IDS.capstone] })
      );

      const res = await request(app)
        .post(`/api/v1/capstones/${IDS.capstone}/bookmark`)
        .set('Cookie', cookie);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.saved).toBe(true);
      expect(res.body.data.savedCapstones).toEqual([IDS.capstone]);
    });

    test('GET /api/v1/capstones/title-check returns overlapping title hints', async () => {
      const cookie = mockAuthUser({
        _id: IDS.student,
        role: ROLES.STUDENT,
        isVerified: true,
      });

      jest.spyOn(Capstone, 'find').mockReturnValue(
        buildChain([
          {
            _id: IDS.capstone,
            title: 'Smart Campus IoT Energy Monitoring for CvSU Buildings',
            department: 'DCE',
            academicYear: '2025-2026',
            verificationStatus: 'Verified',
          },
        ])
      );

      const res = await request(app)
        .get('/api/v1/capstones/title-check?title=Smart+Campus+IoT+Energy+Monitoring')
        .set('Cookie', cookie);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.matches).toHaveLength(1);
    });

    test('GET /api/v1/capstones/action-counts returns staff pending counts', async () => {
      const cookie = mockAuthUser({
        _id: IDS.coordinator,
        role: ROLES.COORDINATOR,
        isVerified: true,
      });

      jest.spyOn(Capstone, 'find').mockReturnValue(buildChain([{ _id: IDS.capstone }]));
      jest.spyOn(AccessRequest, 'countDocuments').mockResolvedValueOnce(2).mockResolvedValueOnce(4);
      jest.spyOn(Capstone, 'countDocuments').mockResolvedValue(3);

      const res = await request(app)
        .get('/api/v1/capstones/action-counts')
        .set('Cookie', cookie);

      expect(res.statusCode).toBe(200);
      expect(res.body.data).toEqual({
        incomingRequests: 2,
        pendingCapstones: 3,
        fallbackRequests: 4,
      });
    });

    test('PATCH /api/v1/coordinator/capstones/batch-verify updates selected IDs', async () => {
      const cookie = mockAuthUser({
        _id: IDS.coordinator,
        role: ROLES.COORDINATOR,
        isVerified: true,
      });

      const updateManySpy = jest
        .spyOn(Capstone, 'updateMany')
        .mockResolvedValue({ modifiedCount: 2 });

      const res = await request(app)
        .patch('/api/v1/coordinator/capstones/batch-verify')
        .set('Cookie', cookie)
        .send({
          ids: [IDS.capstone, '507f1f77bcf86cd799439202'],
          verificationStatus: VERIFICATION_STATUSES.VERIFIED,
        });

      expect(res.statusCode).toBe(200);
      expect(updateManySpy).toHaveBeenCalled();
      expect(res.body.data.modifiedCount).toBe(2);
    });

    test('PATCH /api/v1/coordinator/users/:userId/verify is Coordinator-only and verifies user', async () => {
      const facultyCookie = mockAuthUser({
        _id: IDS.faculty,
        role: ROLES.FACULTY,
        isVerified: true,
      });
      const denied = await request(app)
        .patch(`/api/v1/coordinator/users/${IDS.student}/verify`)
        .set('Cookie', facultyCookie);
      expect(denied.statusCode).toBe(403);

      const coordCookie = mockAuthUser({
        _id: IDS.coordinator,
        role: ROLES.COORDINATOR,
        isVerified: true,
      });
      jest.spyOn(User, 'findByIdAndUpdate').mockReturnValue(
        buildChain({
          _id: IDS.student,
          fullName: 'Peer Student',
          isVerified: true,
        })
      );

      const allowed = await request(app)
        .patch(`/api/v1/coordinator/users/${IDS.student}/verify`)
        .set('Cookie', coordCookie);
      expect(allowed.statusCode).toBe(200);
      expect(allowed.body.data.user.isVerified).toBe(true);
    });
  });
});
