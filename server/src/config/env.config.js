const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const isOfflineFlag =
  process.env.OFFLINE_MODE === 'true' || process.argv.includes('--offline');

const env = Object.freeze({
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parsePositiveInt(process.env.PORT, 5000),
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  OFFLINE_MODE: isOfflineFlag,
  MONGO_URI: process.env.MONGO_URI || '',
  MONGO_URI_LOCAL:
    process.env.MONGO_URI_LOCAL || 'mongodb://127.0.0.1:27017/archivit_cvsu',
  LOCAL_VAULT_DIR:
    process.env.LOCAL_VAULT_DIR || path.resolve(__dirname, '../../storage/vault'),
  JWT_SECRET: process.env.JWT_SECRET || 'dev-insecure-jwt-secret-change-in-env',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  GITHUB_PAT: process.env.GITHUB_PAT || '',
  GITHUB_VAULT_OWNER: process.env.GITHUB_VAULT_OWNER || '',
  GITHUB_VAULT_REPO: process.env.GITHUB_VAULT_REPO || 'archivit-manuscript-vault',
  GITHUB_VAULT_BRANCH: process.env.GITHUB_VAULT_BRANCH || 'main',
  MAX_PDF_SIZE_MB: parsePositiveInt(process.env.MAX_PDF_SIZE_MB, 15),
  SMTP_HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
  SMTP_PORT: parsePositiveInt(process.env.SMTP_PORT, 587),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
});

/**
 * Validates required runtime secrets when booting the live HTTP server.
 * @returns {string[]} List of missing variable names
 */
function validateRuntimeEnv() {
  const required = env.OFFLINE_MODE ? ['JWT_SECRET'] : ['MONGO_URI', 'JWT_SECRET'];
  return required.filter((key) => !process.env[key]);
}

module.exports = {
  env,
  validateRuntimeEnv,
};
