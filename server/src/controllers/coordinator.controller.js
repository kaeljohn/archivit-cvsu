const Capstone = require('../models/capstone.model');
const AccessRequest = require('../models/accessRequest.model');
const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { ROLE_LIST } = require('../constants/roles.constants');
const {
  VERIFICATION_STATUSES,
  ACCESS_REQUEST_STATUSES,
} = require('../constants/capstone.constants');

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
  const { verificationStatus } = req.body;

  if (![VERIFICATION_STATUSES.VERIFIED, VERIFICATION_STATUSES.REJECTED].includes(verificationStatus)) {
    throw new ApiError(400, 'verificationStatus must be Verified or Rejected.');
  }

  const capstone = await Capstone.findById(id);
  if (!capstone) {
    throw new ApiError(404, 'Capstone not found.');
  }

  capstone.verificationStatus = verificationStatus;
  capstone.verifiedBy = req.user._id;
  await capstone.save();

  return res
    .status(200)
    .json(new ApiResponse(200, { capstone }, `Capstone marked as ${verificationStatus}.`));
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

const updateUserRole = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;

  if (!ROLE_LIST.includes(role)) {
    throw new ApiError(400, `Invalid role. Allowed roles: ${ROLE_LIST.join(', ')}.`);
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

module.exports = {
  getPendingCapstones,
  verifyCapstone,
  getFallbackRequests,
  updateUserRole,
};
