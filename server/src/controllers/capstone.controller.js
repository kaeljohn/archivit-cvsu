const Capstone = require('../models/capstone.model');
const AccessRequest = require('../models/accessRequest.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../constants/roles.constants');
const { VISIBILITY_MODES, VERIFICATION_STATUSES } = require('../constants/capstone.constants');
const {
  uploadManuscriptToVault,
  deleteManuscriptFromVault,
  fetchManuscriptBuffer,
} = require('../services/githubVault.service');

const isStaff = (user) =>
  user && (user.role === ROLES.FACULTY || user.role === ROLES.COORDINATOR);

const isAuthor = (capstone, user) =>
  Boolean(user && capstone && String(capstone.submittedBy) === String(user._id));

const isApprovedViewer = (capstone, user) =>
  Boolean(
    user &&
      capstone &&
      Array.isArray(capstone.approvedViewers) &&
      capstone.approvedViewers.some((id) => String(id) === String(user._id))
  );

/**
 * Evaluates whether a verified user is authorized to stream the PDF manuscript.
 */
function canAccessManuscript(capstone, user) {
  if (!capstone || !user || !user.isVerified) {
    return false;
  }

  if (isAuthor(capstone, user) || isStaff(user)) {
    return true;
  }

  if (capstone.verificationStatus !== VERIFICATION_STATUSES.VERIFIED) {
    return false;
  }

  if (capstone.visibilityMode === VISIBILITY_MODES.PUBLIC_ARCHIVE) {
    return true;
  }

  if (capstone.visibilityMode === VISIBILITY_MODES.REQUEST_ACCESS) {
    return isApprovedViewer(capstone, user);
  }

  return false;
}

const parseListField = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed;
      } catch (_) {
        // Fallback to comma-split
      }
    }
    return trimmed
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const parseBoolean = (val) => val === true || val === 'true';

const listCapstones = asyncHandler(async (req, res) => {
  const {
    keyword,
    department,
    academicYear,
    projectStatus,
    verificationStatus,
    tags,
    mine,
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};
  if (department) filter.department = department;
  if (academicYear) filter.academicYear = academicYear;
  if (projectStatus) filter.projectStatus = projectStatus;

  if (mine === 'true') {
    filter.submittedBy = req.user._id;
    if (verificationStatus) filter.verificationStatus = verificationStatus;
  } else if (isStaff(req.user)) {
    if (verificationStatus) filter.verificationStatus = verificationStatus;
  } else {
    filter.verificationStatus = VERIFICATION_STATUSES.VERIFIED;
  }

  if (tags) {
    const tagList = parseListField(tags).map((t) => t.toLowerCase());
    if (tagList.length > 0) {
      filter.tags = { $in: tagList };
    }
  }

  if (keyword && String(keyword).trim()) {
    filter.$text = { $search: String(keyword).trim() };
  }

  const pageNum = Math.max(1, Number.parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Capstone.find(filter)
      .sort(keyword ? { score: { $meta: 'textScore' }, createdAt: -1 } : { createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('submittedBy', 'fullName department'),
    Capstone.countDocuments(filter),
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
      'Capstones retrieved successfully.'
    )
  );
});

const getCapstoneById = asyncHandler(async (req, res) => {
  const capstone = await Capstone.findById(req.params.id)
    .select('+githubRepoUrl +manuscriptStorage.fileName')
    .populate('submittedBy', 'fullName email department universityId')
    .populate('verifiedBy', 'fullName role');

  if (!capstone) {
    throw new ApiError(404, 'Capstone project not found.');
  }

  const canViewManuscript = canAccessManuscript(capstone, req.user);
  const pendingReq = await AccessRequest.findOne({
    capstoneId: capstone._id,
    requester: req.user._id,
    status: 'Pending',
  }).select('_id status');

  const serialized = capstone.toObject();
  const hasManuscript = Boolean(serialized.manuscriptStorage && serialized.manuscriptStorage.fileName);
  delete serialized.manuscriptStorage;

  if (!canViewManuscript) {
    delete serialized.githubRepoUrl;
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        capstone: serialized,
        access: {
          canViewManuscript,
          hasManuscript,
          hasPendingRequest: Boolean(pendingReq),
        },
      },
      'Capstone details retrieved.'
    )
  );
});

const createCapstone = asyncHandler(async (req, res) => {
  const {
    title,
    abstract,
    authors,
    adviser,
    department,
    academicYear,
    projectStatus,
    tags,
    visibilityMode,
    githubRepoUrl,
    coAuthorsAndAdviserConsented,
    privacyPolicyAccepted,
  } = req.body;

  const capstone = new Capstone({
    title,
    abstract,
    authors: parseListField(authors),
    submittedBy: req.user._id,
    adviser,
    department,
    academicYear,
    projectStatus,
    tags: parseListField(tags),
    visibilityMode,
    githubRepoUrl: githubRepoUrl || null,
    legalAttestation: {
      coAuthorsAndAdviserConsented: parseBoolean(coAuthorsAndAdviserConsented),
      privacyPolicyAccepted: parseBoolean(privacyPolicyAccepted),
    },
  });

  await capstone.validate();

  const existingTitle = await Capstone.exists({ title: capstone.title });
  if (existingTitle) {
    throw new ApiError(409, 'A capstone with that title already exists.');
  }

  if (req.file) {
    const uploaded = await uploadManuscriptToVault({
      fileBuffer: req.file.buffer,
      academicYear: capstone.academicYear,
      capstoneId: capstone._id.toString(),
      originalName: req.file.originalname,
    });
    capstone.manuscriptStorage = uploaded;
  }

  await capstone.save();

  const responseDoc = capstone.toObject();
  delete responseDoc.manuscriptStorage;
  delete responseDoc.githubRepoUrl;

  return res
    .status(201)
    .json(new ApiResponse(201, { capstone: responseDoc }, 'Capstone submitted for verification.'));
});

const updateCapstone = asyncHandler(async (req, res) => {
  const capstone = await Capstone.findById(req.params.id).select(
    '+manuscriptStorage.githubFilePath +manuscriptStorage.githubFileSha +manuscriptStorage.fileName +githubRepoUrl'
  );

  if (!capstone) {
    throw new ApiError(404, 'Capstone project not found.');
  }

  if (!isAuthor(capstone, req.user) && req.user.role !== ROLES.COORDINATOR) {
    throw new ApiError(403, 'Only the submitting author or a Coordinator may edit this capstone.');
  }

  const editableFields = [
    'title',
    'abstract',
    'adviser',
    'department',
    'academicYear',
    'projectStatus',
    'visibilityMode',
    'githubRepoUrl',
  ];

  for (const field of editableFields) {
    if (req.body[field] !== undefined) {
      capstone[field] = req.body[field];
    }
  }

  if (req.body.authors !== undefined) {
    capstone.authors = parseListField(req.body.authors);
  }
  if (req.body.tags !== undefined) {
    capstone.tags = parseListField(req.body.tags);
  }

  await capstone.validate();

  if (req.file) {
    const uploaded = await uploadManuscriptToVault({
      fileBuffer: req.file.buffer,
      academicYear: capstone.academicYear,
      capstoneId: capstone._id.toString(),
      originalName: req.file.originalname,
      existingSha: capstone.manuscriptStorage?.githubFileSha || null,
    });
    capstone.manuscriptStorage = uploaded;
  }

  await capstone.save();

  const responseDoc = capstone.toObject();
  delete responseDoc.manuscriptStorage;
  delete responseDoc.githubRepoUrl;

  return res.status(200).json(new ApiResponse(200, { capstone: responseDoc }, 'Capstone updated.'));
});

const deleteCapstone = asyncHandler(async (req, res) => {
  const capstone = await Capstone.findById(req.params.id).select(
    '+manuscriptStorage.githubFilePath +manuscriptStorage.githubFileSha'
  );

  if (!capstone) {
    throw new ApiError(404, 'Capstone project not found.');
  }

  if (!isAuthor(capstone, req.user) && req.user.role !== ROLES.COORDINATOR) {
    throw new ApiError(403, 'Only the submitting author or a Coordinator may delete this capstone.');
  }

  if (capstone.manuscriptStorage?.githubFilePath && capstone.manuscriptStorage?.githubFileSha) {
    await deleteManuscriptFromVault({
      githubFilePath: capstone.manuscriptStorage.githubFilePath,
      githubFileSha: capstone.manuscriptStorage.githubFileSha,
    });
  }

  await AccessRequest.deleteMany({ capstoneId: capstone._id });
  await capstone.deleteOne();

  return res
    .status(200)
    .json(new ApiResponse(200, { deletedId: req.params.id }, 'Capstone deleted successfully.'));
});

const streamManuscript = asyncHandler(async (req, res) => {
  const capstone = await Capstone.findById(req.params.id).select(
    '+manuscriptStorage.githubFilePath +manuscriptStorage.githubFileSha +manuscriptStorage.fileName'
  );

  if (!capstone) {
    throw new ApiError(404, 'Capstone project not found.');
  }

  if (!canAccessManuscript(capstone, req.user)) {
    throw new ApiError(403, 'You are not authorized to view this manuscript.');
  }

  const pdfBuffer = await fetchManuscriptBuffer(capstone.manuscriptStorage || {});
  const fileName = capstone.manuscriptStorage?.fileName || 'manuscript.pdf';

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.send(pdfBuffer);
});

module.exports = {
  listCapstones,
  getCapstoneById,
  createCapstone,
  updateCapstone,
  deleteCapstone,
  streamManuscript,
  canAccessManuscript,
};
