const path = require('path');
const multer = require('multer');
const { env } = require('../config/env.config');
const ApiError = require('../utils/ApiError');

const MAX_FILE_SIZE_BYTES = env.MAX_PDF_SIZE_MB * 1024 * 1024;

const storage = multer.memoryStorage();

function pdfFileFilter(req, file, cb) {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExtension = path.extname(file.originalname || '').toLowerCase() === '.pdf';

  if (!isPdfMime || !isPdfExtension) {
    return cb(new ApiError(400, 'Only PDF manuscripts (.pdf, application/pdf) are permitted.'));
  }

  return cb(null, true);
}

const uploadManuscript = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: pdfFileFilter,
});

module.exports = {
  uploadManuscript,
  MAX_FILE_SIZE_BYTES,
};
