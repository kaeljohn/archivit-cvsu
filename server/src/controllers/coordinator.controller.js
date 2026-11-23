const Capstone = require('../models/capstone.model');
const AccessRequest = require('../models/accessRequest.model');
const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES, ROLE_LIST } = require('../constants/roles.constants');
const {
  VERIFICATION_STATUSES,
  ACCESS_REQUEST_STATUSES,
} = require('../constants/capstone.constants');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getPendingCapstones = asyncHandler(async (req, res) => {
  const { department, page = 1, limit = 20 } = req.query;
  const filter = { verificationStatus: VERIFICATION_STATUSES.PENDING };
  if (department) {
    filter.department = department;
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));

  const [items, total] = await Promise.all([
    Capstone.find(filter)
      .sort({ createdAt: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('submittedBy', 'fullName email universityId department'),
    Capstone.countDocuments(filter),
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, { items, total }, 'Pending capstones retrieved.'));
});

const verifyCapstone = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { verificationStatus, remarks = '' } = req.body;

  if (![VERIFICATION_STATUSES.VERIFIED, VERIFICATION_STATUSES.REJECTED].includes(verificationStatus)) {
    throw new ApiError(400, 'verificationStatus must be Verified or Rejected.');
  }

  const capstone = await Capstone.findById(id);
  if (!capstone) {
    throw new ApiError(404, 'Capstone not found.');
  }

  capstone.verificationStatus = verificationStatus;
  capstone.verifiedBy = req.user._id;
  capstone.verifiedAt = new Date();
  capstone.verificationRemarks = String(remarks || '').trim().slice(0, 600);
  await capstone.save();

  return res
    .status(200)
    .json(new ApiResponse(200, { capstone }, `Capstone marked as ${verificationStatus}.`));
});

const batchVerifyCapstones = asyncHandler(async (req, res) => {
  const { ids = [], verificationStatus, remarks = '' } = req.body;

  if (!Array.isArray(ids) || ids.length === 0) {
    throw new ApiError(400, 'At least one capstone ID is required.');
  }

  if (![VERIFICATION_STATUSES.VERIFIED, VERIFICATION_STATUSES.REJECTED].includes(verificationStatus)) {
    throw new ApiError(400, 'verificationStatus must be Verified or Rejected.');
  }

  const trimmedRemarks = String(remarks || '').trim().slice(0, 600);
  const result = await Capstone.updateMany(
    { _id: { $in: ids } },
    {
      $set: {
        verificationStatus,
        verifiedBy: req.user._id,
        verifiedAt: new Date(),
        verificationRemarks: trimmedRemarks,
      },
    }
  );

  return res.status(200).json(
    new ApiResponse(
      200,
      { modifiedCount: result.modifiedCount ?? ids.length },
      `${ids.length} capstone(s) marked as ${verificationStatus}.`
    )
  );
});

const getAccessAuditLogs = asyncHandler(async (req, res) => {
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));

  const logs = await Capstone.aggregate([
    { $match: { 'accessAuditLogs.0': { $exists: true } } },
    { $unwind: '$accessAuditLogs' },
    { $sort: { 'accessAuditLogs.accessedAt': -1 } },
    { $limit: limitNum },
    {
      $project: {
        _id: 0,
        capstoneId: '$_id',
        capstoneTitle: '$title',
        department: '$department',
        academicYear: '$academicYear',
        user: '$accessAuditLogs.user',
        fullName: '$accessAuditLogs.fullName',
        email: '$accessAuditLogs.email',
        role: '$accessAuditLogs.role',
        action: '$accessAuditLogs.action',
        accessedAt: '$accessAuditLogs.accessedAt',
      },
    },
  ]);

  return res.status(200).json(new ApiResponse(200, { logs }, 'Access audit logs retrieved.'));
});

const getFallbackRequests = asyncHandler(async (req, res) => {
  const filter = { status: ACCESS_REQUEST_STATUSES.PENDING };

  if (req.query.academicYear) {
    const matchingCapstones = await Capstone.find({
      academicYear: String(req.query.academicYear).trim(),
    }).select('_id');
    filter.capstoneId = { $in: matchingCapstones.map((c) => c._id) };
  }

  const requests = await AccessRequest.find(filter)
    .sort({ createdAt: 1 })
    .populate('capstoneId', 'title academicYear department submittedBy')
    .populate('requester', 'fullName email universityId department');

  return res
    .status(200)
    .json(new ApiResponse(200, { requests }, 'Pending fallback access requests retrieved.'));
});

const getUsers = asyncHandler(async (req, res) => {
  const { search = '', role, isVerified, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (role && ROLE_LIST.includes(role)) {
    filter.role = role;
  }

  if (isVerified === 'true') {
    filter.isVerified = true;
  } else if (isVerified === 'false') {
    filter.isVerified = false;
  }

  const trimmedSearch = String(search).trim();
  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), 'i');
    filter.$or = [{ fullName: regex }, { email: regex }, { universityId: regex }];
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));

  const [items, total] = await Promise.all([
    User.find(filter)
      .select('_id fullName universityId email department role isVerified createdAt')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(filter),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        items,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
      'Users retrieved.'
    )
  );
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;

  if (!ROLE_LIST.includes(role)) {
    throw new ApiError(400, `Invalid role. Allowed roles: ${ROLE_LIST.join(', ')}.`);
  }

  if (req.user && String(userId) === String(req.user._id) && role !== ROLES.COORDINATOR) {
    throw new ApiError(400, 'Coordinators cannot demote their own active account.');
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { role },
    { new: true, runValidators: true }
  ).select('-passwordHash');

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return res.status(200).json(new ApiResponse(200, { user }, 'User role updated.'));
});

const verifyUserAccount = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const user = await User.findByIdAndUpdate(
    userId,
    {
      isVerified: true,
      verificationTokenHash: null,
      verificationTokenExpires: null,
    },
    { new: true }
  ).select('-passwordHash');

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return res.status(200).json(new ApiResponse(200, { user }, 'User email verified by Coordinator.'));
});

module.exports = {
  getPendingCapstones,
  verifyCapstone,
  batchVerifyCapstones,
  getFallbackRequests,
  getAccessAuditLogs,
  getUsers,
  updateUserRole,
  verifyUserAccount,
};
