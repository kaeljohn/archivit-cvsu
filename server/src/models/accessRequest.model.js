const mongoose = require('mongoose');
const {
  ACCESS_REQUEST_STATUSES,
  ACCESS_REQUEST_STATUS_LIST,
} = require('../constants/capstone.constants');

const accessRequestSchema = new mongoose.Schema(
  {
    capstoneId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Capstone',
      required: true,
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    purpose: {
      type: String,
      required: [true, 'Purpose of manuscript request is required'],
      minlength: [15, 'Purpose must be at least 15 characters'],
      maxlength: [500, 'Purpose must not exceed 500 characters'],
      trim: true,
    },
    acceptedNonPlagiarismAgreement: {
      type: Boolean,
      required: [true, 'Non-plagiarism attestation is required'],
      validate: {
        validator: (val) => val === true,
        message: 'Non-plagiarism agreement must be accepted',
      },
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ACCESS_REQUEST_STATUS_LIST,
      default: ACCESS_REQUEST_STATUSES.PENDING,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

accessRequestSchema.index({ capstoneId: 1, requester: 1 });

const AccessRequest = mongoose.model('AccessRequest', accessRequestSchema);

module.exports = AccessRequest;
