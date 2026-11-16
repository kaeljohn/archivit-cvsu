const AccessRequest = require('../models/accessRequest.model');
const Capstone = require('../models/capstone.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../constants/roles.constants');
const { ACCESS_REQUEST_STATUSES, VISIBILITY_MODES } = require('../constants/capstone.constants');
const { sendAccessRequestNotification } = require('../services/email.service');

const createAccessRequest = asyncHandler(async (req, res) => {
  const { capstoneId, purpose, acceptedNonPlagiarismAgreement } = req.body;

  if (acceptedNonPlagiarismAgreement !== true) {
    throw new ApiError(400, 'You must accept the non-plagiarism attestation agreement.');
  }

  const capstone = await Capstone.findById(capstoneId).populate('submittedBy', 'email fullName');
  if (!capstone) {
    throw new ApiError(404, 'Target capstone project not found.');
  }

  if (capstone.visibilityMode !== VISIBILITY_MODES.REQUEST_ACCESS) {
    throw new ApiError(400, 'This capstone does not accept manuscript access requests.');
  }

  if (capstone.submittedBy && String(capstone.submittedBy._id) === String(req.user._id)) {
    throw new ApiError(400, 'You are already the submitting author of this capstone.');
  }

  const existingPending = await AccessRequest.findOne({
    capstoneId,
    requester: req.user._id,
    status: ACCESS_REQUEST_STATUSES.PENDING,
  });

  if (existingPending) {
    throw new ApiError(409, 'You already have a pending access request for this manuscript.');
  }

  const accessRequest = await AccessRequest.create({
    capstoneId,
    requester: req.user._id,
    purpose,
    acceptedNonPlagiarismAgreement: true,
  });

  if (capstone.submittedBy?.email) {
    await sendAccessRequestNotification({
      to: capstone.submittedBy.email,
      capstoneTitle: capstone.title,
      requesterName: req.user.fullName,
      purpose,
    });
  }

  return res
    .status(201)
    .json(new ApiResponse(201, { accessRequest }, 'Access request submitted.'));
});

const getMyIncomingRequests = asyncHandler(async (req, res) => {
  const myCapstones = await Capstone.find({ submittedBy: req.user._id }).select('_id');
  const capstoneIds = myCapstones.map((c) => c._id);

  const filter = { capstoneId: { $in: capstoneIds } };
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const requests = await AccessRequest.find(filter)
    .sort({ createdAt: -1 })
    .populate('capstoneId', 'title academicYear department')
    .populate('requester', 'fullName email universityId department');

  return res
    .status(200)
    .json(new ApiResponse(200, { requests }, 'Incoming access requests retrieved.'));
});

const getMySentRequests = asyncHandler(async (req, res) => {
  const requests = await AccessRequest.find({ requester: req.user._id })
    .sort({ createdAt: -1 })
    .populate('capstoneId', 'title academicYear department visibilityMode');

  return res
    .status(200)
    .json(new ApiResponse(200, { requests }, 'Sent access requests retrieved.'));
});

const resolveAccessRequest = asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const { decision } = req.body;

  if (![ACCESS_REQUEST_STATUSES.APPROVED, ACCESS_REQUEST_STATUSES.REJECTED].includes(decision)) {
    throw new ApiError(400, 'Decision must be either Approved or Rejected.');
  }

  const accessRequest = await AccessRequest.findById(requestId);
  if (!accessRequest) {
    throw new ApiError(404, 'Access request not found.');
  }

  const capstone = await Capstone.findById(accessRequest.capstoneId);
  if (!capstone) {
    throw new ApiError(404, 'Associated capstone not found.');
  }

  const isOwner = String(capstone.submittedBy) === String(req.user._id);
  const isStaffApprover =
    req.user.role === ROLES.COORDINATOR || req.user.role === ROLES.FACULTY;

  if (!isOwner && !isStaffApprover) {
    throw new ApiError(403, 'Not authorized to resolve this access request.');
  }

  accessRequest.status = decision;
  accessRequest.reviewedBy = req.user._id;
  accessRequest.respondedAt = new Date();
  await accessRequest.save();

  if (decision === ACCESS_REQUEST_STATUSES.APPROVED) {
    await Capstone.updateOne(
      { _id: capstone._id },
      { $addToSet: { approvedViewers: accessRequest.requester } }
    );
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { accessRequest }, `Access request ${decision.toLowerCase()}.`));
});

module.exports = {
  createAccessRequest,
  getMyIncomingRequests,
  getMySentRequests,
  resolveAccessRequest,
};
