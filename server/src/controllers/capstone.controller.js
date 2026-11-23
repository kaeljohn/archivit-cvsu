const { PDFDocument } = require('pdf-lib');
const Capstone = require('../models/capstone.model');
const AccessRequest = require('../models/accessRequest.model');
const User = require('../models/user.model');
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

const isAuthor = (capstone, user) => {
  if (!user || !capstone || !capstone.submittedBy) return false;
  const ownerId = capstone.submittedBy._id || capstone.submittedBy;
  return String(ownerId) === String(user._id);
};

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

const parsePreviewPageLimit = (val) => {
  if (val === undefined || val === null || val === '') return undefined;
  const parsed = Number.parseInt(val, 10);
  if (Number.isNaN(parsed)) return undefined;
  return Math.min(15, Math.max(1, parsed));
};

/**
 * Slices a PDF buffer down to the first `maxPages` pages (front page through abstract)
 * so restricted manuscripts never expose full-text chapters over the wire.
 */
async function slicePdfPreview(pdfBuffer, maxPages = 5) {
  const sourceDoc = await PDFDocument.load(pdfBuffer);
  const totalPages = sourceDoc.getPageCount();
  const limit = Math.min(totalPages, Math.max(1, maxPages));
  if (limit >= totalPages) {
    return pdfBuffer;
  }

  const previewDoc = await PDFDocument.create();
  const indices = Array.from({ length: limit }, (_, idx) => idx);
  const copiedPages = await previewDoc.copyPages(sourceDoc, indices);
  for (const page of copiedPages) {
    previewDoc.addPage(page);
  }
  const bytes = await previewDoc.save();
  return Buffer.from(bytes);
}

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getActionCounts = asyncHandler(async (req, res) => {
  const myCapstones = await Capstone.find({ submittedBy: req.user._id }).select('_id').lean();
  const myIds = myCapstones.map((c) => c._id);

  const incomingRequests =
    myIds.length > 0
      ? await AccessRequest.countDocuments({
          capstoneId: { $in: myIds },
          status: 'Pending',
        })
      : 0;

  let pendingCapstones = 0;
  let fallbackRequests = 0;

  if (isStaff(req.user)) {
    [pendingCapstones, fallbackRequests] = await Promise.all([
      Capstone.countDocuments({ verificationStatus: VERIFICATION_STATUSES.PENDING }),
      AccessRequest.countDocuments({ status: 'Pending' }),
    ]);
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        incomingRequests,
        pendingCapstones,
        fallbackRequests,
      },
      'Action counts retrieved.'
    )
  );
});

const checkTitleHint = asyncHandler(async (req, res) => {
  const rawTitle = String(req.query.title || '').trim();
  const excludeId = req.query.excludeId;

  if (rawTitle.length < 5) {
    return res.status(200).json(new ApiResponse(200, { matches: [] }, 'Title too short.'));
  }

  const words = rawTitle
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4)
    .slice(0, 5);

  const filter = {
    verificationStatus: { $ne: VERIFICATION_STATUSES.REJECTED },
  };
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  if (words.length > 0) {
    filter.$or = words.map((w) => ({ title: new RegExp(escapeRegex(w), 'i') }));
  } else {
    filter.title = new RegExp(escapeRegex(rawTitle), 'i');
  }

  const candidates = await Capstone.find(filter)
    .select('_id title department academicYear verificationStatus')
    .limit(20)
    .lean();

  const lowerDraft = rawTitle.toLowerCase();
  const draftTokens = new Set(words);
  const scored = candidates
    .map((item) => {
      const lowerTitle = String(item.title || '').toLowerCase();
      const isExact = lowerTitle === lowerDraft;
      const overlap =
        draftTokens.size > 0
          ? [...draftTokens].filter((t) => lowerTitle.includes(t)).length / draftTokens.size
          : lowerTitle.includes(lowerDraft)
            ? 1
            : 0;
      return { ...item, overlapScore: isExact ? 1 : overlap, isExact };
    })
    .filter((item) => item.isExact || item.overlapScore >= 0.5)
    .sort((a, b) => b.overlapScore - a.overlapScore)
    .slice(0, 3);

  return res.status(200).json(new ApiResponse(200, { matches: scored }, 'Title check completed.'));
});

const getSavedCapstones = asyncHandler(async (req, res) => {
  const savedIds = Array.isArray(req.user.savedCapstones) ? req.user.savedCapstones : [];
  if (savedIds.length === 0) {
    return res.status(200).json(new ApiResponse(200, { items: [] }, 'Saved reading list retrieved.'));
  }

  const filter = { _id: { $in: savedIds } };
  if (!isStaff(req.user)) {
    filter.$or = [
      { verificationStatus: VERIFICATION_STATUSES.VERIFIED },
      { submittedBy: req.user._id },
    ];
  }

  const items = await Capstone.find(filter)
    .sort({ createdAt: -1 })
    .populate('submittedBy', 'fullName department');

  return res
    .status(200)
    .json(new ApiResponse(200, { items }, 'Saved reading list retrieved.'));
});

const toggleSavedCapstone = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const capstone = await Capstone.findById(id).select('_id verificationStatus submittedBy');

  if (!capstone) {
    throw new ApiError(404, 'Capstone project not found.');
  }

  if (
    capstone.verificationStatus !== VERIFICATION_STATUSES.VERIFIED &&
    !isAuthor(capstone, req.user) &&
    !isStaff(req.user)
  ) {
    throw new ApiError(403, 'You cannot bookmark an unverified capstone.');
  }

  const existingIds = Array.isArray(req.user.savedCapstones)
    ? req.user.savedCapstones.map(String)
    : [];
  const alreadySaved = existingIds.includes(String(id));

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    alreadySaved ? { $pull: { savedCapstones: id } } : { $addToSet: { savedCapstones: id } },
    { new: true }
  ).select('savedCapstones');

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        saved: !alreadySaved,
        savedCapstones: (updatedUser?.savedCapstones || []).map(String),
      },
      alreadySaved ? 'Removed from reading list.' : 'Saved to reading list.'
    )
  );
});

const getArchiveAnalytics = asyncHandler(async (req, res) => {
  const verifiedMatch = { verificationStatus: VERIFICATION_STATUSES.VERIFIED };

  const [deptAgg, yearAgg, statusAgg, tagAgg, pendingCount, recentVerified] = await Promise.all([
    Capstone.aggregate([
      { $match: verifiedMatch },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $project: { _id: 0, department: '$_id', count: 1 } },
    ]),
    Capstone.aggregate([
      { $match: verifiedMatch },
      { $group: { _id: '$academicYear', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, academicYear: '$_id', count: 1 } },
    ]),
    Capstone.aggregate([
      { $match: verifiedMatch },
      { $group: { _id: '$projectStatus', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Capstone.aggregate([
      { $match: verifiedMatch },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 20 },
      { $project: { _id: 0, tag: '$_id', count: 1 } },
    ]),
    Capstone.countDocuments({ verificationStatus: VERIFICATION_STATUSES.PENDING }),
    Capstone.find(verifiedMatch)
      .sort({ createdAt: -1 })
      .limit(5)
      .select('_id title department academicYear projectStatus visibilityMode tags createdAt')
      .lean(),
  ]);

  const statusMap = {};
  let verifiedTotal = 0;
  for (const row of statusAgg) {
    statusMap[row.status] = row.count;
    verifiedTotal += row.count;
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        totals: {
          verified: verifiedTotal,
          pending: pendingCount,
          proposed: statusMap.Proposed || 0,
          ongoing: statusMap.Ongoing || 0,
          completed: statusMap.Completed || 0,
        },
        byDepartment: deptAgg,
        byAcademicYear: yearAgg,
        byStatus: statusAgg,
        topTags: tagAgg,
        recentVerified,
      },
      'Archive analytics retrieved.'
    )
  );
});

const listCapstones = asyncHandler(async (req, res) => {
  const {
    keyword,
    department,
    academicYear,
    projectStatus,
    verificationStatus,
    tags,
    mine,
    sort = 'newest',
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

  const SORT_MAP = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    title_asc: { title: 1 },
    year_desc: { academicYear: -1, createdAt: -1 },
  };
  const sortClause =
    keyword && (!req.query.sort || sort === 'newest')
      ? { score: { $meta: 'textScore' }, createdAt: -1 }
      : SORT_MAP[sort] || SORT_MAP.newest;

  const [items, total] = await Promise.all([
    Capstone.find(filter)
      .sort(sortClause)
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
    .select('+githubRepoUrl +manuscriptStorage.fileName +accessAuditLogs')
    .populate('submittedBy', 'fullName email department universityId')
    .populate('verifiedBy', 'fullName role');

  if (!capstone) {
    throw new ApiError(404, 'Capstone project not found.');
  }

  const viewerIsOwnerOrStaff = isAuthor(capstone, req.user) || isStaff(req.user);

  if (capstone.verificationStatus !== VERIFICATION_STATUSES.VERIFIED && !viewerIsOwnerOrStaff) {
    throw new ApiError(403, 'This capstone is not publicly available in the verified archive.');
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

  if (!viewerIsOwnerOrStaff) {
    delete serialized.accessAuditLogs;
  } else if (Array.isArray(serialized.accessAuditLogs)) {
    serialized.accessAuditLogs = [...serialized.accessAuditLogs].reverse().slice(0, 15);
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
    previewPageLimit,
    githubRepoUrl,
    coAuthorsAndAdviserConsented,
    privacyPolicyAccepted,
  } = req.body;

  const parsedPreviewLimit = parsePreviewPageLimit(previewPageLimit);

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
    ...(parsedPreviewLimit !== undefined ? { previewPageLimit: parsedPreviewLimit } : {}),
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
  const parsedPreviewLimit = parsePreviewPageLimit(req.body.previewPageLimit);
  if (parsedPreviewLimit !== undefined) {
    capstone.previewPageLimit = parsedPreviewLimit;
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

  const wantsPreview = req.query.preview === 'true';
  const hasFullAccess = canAccessManuscript(capstone, req.user);
  const canPreviewFrontMatter =
    wantsPreview &&
    req.user &&
    req.user.isVerified &&
    (hasFullAccess || capstone.verificationStatus === VERIFICATION_STATUSES.VERIFIED);

  if (!hasFullAccess && !canPreviewFrontMatter) {
    throw new ApiError(403, 'You are not authorized to view this manuscript.');
  }

  let pdfBuffer = await fetchManuscriptBuffer(capstone.manuscriptStorage || {});
  if (wantsPreview) {
    pdfBuffer = await slicePdfPreview(pdfBuffer, capstone.previewPageLimit || 5);
  }
  const fileName = capstone.manuscriptStorage?.fileName || 'manuscript.pdf';

  if (req.user && typeof Capstone.updateOne === 'function') {
    const auditAction =
      wantsPreview && !hasFullAccess ? 'FRONT_MATTER_PREVIEW' : 'FULL_STREAM';
    Promise.resolve(
      Capstone.updateOne(
        { _id: capstone._id },
        {
          $push: {
            accessAuditLogs: {
              $each: [
                {
                  user: req.user._id,
                  fullName: req.user.fullName || 'Verified User',
                  email: req.user.email || '',
                  role: req.user.role || 'Student',
                  action: auditAction,
                  accessedAt: new Date(),
                },
              ],
              $slice: -50,
            },
          },
        }
      )
    ).catch(() => {});
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.send(pdfBuffer);
});

module.exports = {
  getActionCounts,
  checkTitleHint,
  getSavedCapstones,
  toggleSavedCapstone,
  getArchiveAnalytics,
  listCapstones,
  getCapstoneById,
  createCapstone,
  updateCapstone,
  deleteCapstone,
  streamManuscript,
  canAccessManuscript,
  slicePdfPreview,
};
