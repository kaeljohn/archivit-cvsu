const { env } = require('../config/env.config');
const { getOctokitClient } = require('../config/octokit.config');
const ApiError = require('../utils/ApiError');

/**
 * Generates the canonical vault path inside the private GitHub repository.
 */
function buildVaultPath(academicYear, capstoneId, originalName = 'manuscript.pdf') {
  const safeYear = String(academicYear || 'undated').replace(/[^0-9-]/g, '');
  const safeName = String(originalName)
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, '-');
  return `manuscripts/${safeYear}/${capstoneId}-${safeName}`;
}

/**
 * Uploads or updates a PDF buffer in the private GitHub vault repository.
 * @param {{ fileBuffer: Buffer, academicYear: string, capstoneId: string, originalName?: string, existingSha?: string|null }} params
 */
async function uploadManuscriptToVault({
  fileBuffer,
  academicYear,
  capstoneId,
  originalName,
  existingSha = null,
}) {
  if (!env.GITHUB_VAULT_OWNER || !env.GITHUB_VAULT_REPO) {
    throw new ApiError(500, 'GitHub vault owner/repository is not configured.');
  }

  const octokit = await getOctokitClient();
  const filePath = buildVaultPath(academicYear, capstoneId, originalName);
  const contentBase64 = fileBuffer.toString('base64');

  const payload = {
    owner: env.GITHUB_VAULT_OWNER,
    repo: env.GITHUB_VAULT_REPO,
    path: filePath,
    branch: env.GITHUB_VAULT_BRANCH,
    message: `Archive manuscript for capstone ${capstoneId}`,
    content: contentBase64,
  };

  if (existingSha) {
    payload.sha = existingSha;
  }

  const response = await octokit.repos.createOrUpdateFileContents(payload);
  return {
    githubFilePath: response.data.content.path,
    githubFileSha: response.data.content.sha,
    fileName: originalName || 'manuscript.pdf',
  };
}

/**
 * Deletes an archived PDF file from the private GitHub vault.
 */
async function deleteManuscriptFromVault({ githubFilePath, githubFileSha }) {
  if (!githubFilePath || !githubFileSha) {
    return;
  }
  const octokit = await getOctokitClient();
  await octokit.repos.deleteFile({
    owner: env.GITHUB_VAULT_OWNER,
    repo: env.GITHUB_VAULT_REPO,
    path: githubFilePath,
    sha: githubFileSha,
    branch: env.GITHUB_VAULT_BRANCH,
    message: `Remove manuscript ${githubFilePath}`,
  });
}

/**
 * Fetches raw PDF bytes from the private GitHub vault for authorized streaming.
 * Uses Git Blobs API to handle files up to GitHub's blob limit cleanly.
 * @returns {Promise<Buffer>}
 */
async function fetchManuscriptBuffer({ githubFilePath, githubFileSha }) {
  if (!githubFilePath && !githubFileSha) {
    throw new ApiError(404, 'No manuscript file is attached to this capstone.');
  }

  const octokit = await getOctokitClient();

  if (githubFileSha) {
    const { data } = await octokit.git.getBlob({
      owner: env.GITHUB_VAULT_OWNER,
      repo: env.GITHUB_VAULT_REPO,
      file_sha: githubFileSha,
    });
    return Buffer.from(data.content, 'base64');
  }

  const { data } = await octokit.repos.getContent({
    owner: env.GITHUB_VAULT_OWNER,
    repo: env.GITHUB_VAULT_REPO,
    path: githubFilePath,
    ref: env.GITHUB_VAULT_BRANCH,
  });

  if (!data || !data.content) {
    throw new ApiError(404, 'Manuscript could not be retrieved from the vault.');
  }

  return Buffer.from(data.content, 'base64');
}

module.exports = {
  buildVaultPath,
  uploadManuscriptToVault,
  deleteManuscriptFromVault,
  fetchManuscriptBuffer,
};
