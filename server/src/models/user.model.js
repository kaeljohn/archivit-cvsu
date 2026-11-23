const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { DEPARTMENT_LIST } = require('../constants/departments.constants');
const { ROLES, ROLE_LIST } = require('../constants/roles.constants');

const CVSU_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@cvsu\.edu\.ph$/;

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    universityId: {
      type: String,
      required: [true, 'University ID is required'],
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'CvSU email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [CVSU_EMAIL_REGEX, 'Email must belong to @cvsu.edu.ph'],
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    department: {
      type: String,
      enum: DEPARTMENT_LIST,
      required: [true, 'Department is required'],
    },
    role: {
      type: String,
      enum: ROLE_LIST,
      default: ROLES.STUDENT,
    },
    acceptedTermsAt: {
      type: Date,
      required: [true, 'RA 10173 & Terms acceptance timestamp is required'],
    },
    verificationTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    verificationTokenExpires: {
      type: Date,
      select: false,
      default: null,
    },
    savedCapstones: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Capstone',
      },
    ],
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function hashPasswordIfModified() {
  if (!this.isModified('passwordHash')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
module.exports.CVSU_EMAIL_REGEX = CVSU_EMAIL_REGEX;
