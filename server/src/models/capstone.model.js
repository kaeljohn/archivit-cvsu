const mongoose = require('mongoose');
const { DEPARTMENT_LIST } = require('../constants/departments.constants');
const {
  VISIBILITY_MODES,
  VISIBILITY_MODE_LIST,
  PROJECT_STATUSES,
  PROJECT_STATUS_LIST,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_LIST,
} = require('../constants/capstone.constants');

const ACADEMIC_YEAR_REGEX = /^\d{4}-\d{4}$/;

const capstoneSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Capstone title is required'],
      unique: true,
      trim: true,
    },
    abstract: {
      type: String,
      required: [true, 'Abstract is required'],
      minlength: [100, 'Abstract must be at least 100 characters'],
      trim: true,
    },
    authors: {
      type: [String],
      required: [true, 'At least one author is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0 && arr.every((a) => Boolean(a && a.trim())),
        message: 'Authors must be a non-empty list of names',
      },
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    adviser: {
      type: String,
      required: [true, 'Adviser name is required'],
      trim: true,
    },
    department: {
      type: String,
      enum: DEPARTMENT_LIST,
      required: [true, 'Department is required'],
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      match: [ACADEMIC_YEAR_REGEX, 'Academic year must follow YYYY-YYYY format'],
    },
    projectStatus: {
      type: String,
      enum: PROJECT_STATUS_LIST,
      default: PROJECT_STATUSES.PROPOSED,
    },
    tags: {
      type: [String],
      default: [],
      set: (values) =>
        Array.isArray(values)
          ? [...new Set(values.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean))]
          : [],
    },
    visibilityMode: {
      type: String,
      enum: VISIBILITY_MODE_LIST,
      default: VISIBILITY_MODES.REQUEST_ACCESS,
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUS_LIST,
      default: VERIFICATION_STATUSES.PENDING,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    verificationRemarks: {
      type: String,
      trim: true,
      maxlength: [600, 'Verification remarks cannot exceed 600 characters'],
      default: '',
    },
    accessAuditLogs: {
      type: [
        {
          user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
          fullName: { type: String, trim: true },
          email: { type: String, trim: true },
          role: { type: String, trim: true },
          action: {
            type: String,
            enum: ['FULL_STREAM', 'FRONT_MATTER_PREVIEW'],
            required: true,
          },
          accessedAt: { type: Date, default: Date.now },
        },
      ],
      select: false,
      default: [],
    },
    manuscriptStorage: {
      githubFilePath: {
        type: String,
        select: false,
        default: null,
      },
      githubFileSha: {
        type: String,
        select: false,
        default: null,
      },
      fileName: {
        type: String,
        select: false,
        default: null,
      },
    },
    previewPageLimit: {
      type: Number,
      default: 5,
      min: [1, 'Preview page limit must be at least 1'],
      max: [15, 'Preview page limit cannot exceed 15'],
    },
    githubRepoUrl: {
      type: String,
      select: false,
      trim: true,
      default: null,
    },
    approvedViewers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    legalAttestation: {
      coAuthorsAndAdviserConsented: {
        type: Boolean,
        required: [true, 'Co-author and adviser consent is required'],
        validate: {
          validator: (val) => val === true,
          message: 'Co-author and adviser consent must be confirmed',
        },
      },
      privacyPolicyAccepted: {
        type: Boolean,
        required: [true, 'Privacy policy acceptance is required'],
        validate: {
          validator: (val) => val === true,
          message: 'Privacy policy must be accepted',
        },
      },
    },
  },
  {
    timestamps: true,
  }
);

capstoneSchema.index(
  { title: 'text', abstract: 'text', tags: 'text' },
  { weights: { title: 10, tags: 5, abstract: 3 }, name: 'CapstoneTextIndex' }
);
capstoneSchema.index({ department: 1, academicYear: -1, verificationStatus: 1 });

const Capstone = mongoose.model('Capstone', capstoneSchema);

module.exports = Capstone;
module.exports.ACADEMIC_YEAR_REGEX = ACADEMIC_YEAR_REGEX;
