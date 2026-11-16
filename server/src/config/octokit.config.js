const { env } = require('./env.config');

let cachedClient = null;

/**
 * Lazily initializes the @octokit/rest client using dynamic ESM import
 * so the CommonJS Express server and Jest suite remain fully compatible.
 * @returns {Promise<import('@octokit/rest').Octokit>}
 */
async function getOctokitClient() {
  if (cachedClient) {
    return cachedClient;
  }

  if (!env.GITHUB_PAT) {
    throw new Error('GITHUB_PAT is not configured for the private manuscript vault.');
  }

  const { Octokit } = await import('@octokit/rest');
  cachedClient = new Octokit({ auth: env.GITHUB_PAT });
  return cachedClient;
}

function resetOctokitClient() {
  cachedClient = null;
}

module.exports = {
  getOctokitClient,
  resetOctokitClient,
};
