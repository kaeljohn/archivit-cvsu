const fs = require('fs/promises');
const path = require('path');
const mongoose = require('mongoose');
const { env } = require('../config/env.config');
const { getOctokitClient } = require('../config/octokit.config');
const { resolveLocalVaultPath } = require('../services/githubVault.service');
const User = require('../models/user.model');
const Capstone = require('../models/capstone.model');
const AccessRequest = require('../models/accessRequest.model');

const COLLECTIONS_TO_SYNC = ['users', 'capstones', 'accessrequests'];

async function downloadGithubBlob({ githubFilePath, githubFileSha }) {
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

  return Buffer.from(data.content, 'base64');
}

async function syncToOffline() {
  if (!env.MONGO_URI) {
    throw new Error('MONGO_URI is required to sync data from the cloud database.');
  }

  console.log('[OfflineSync] Connecting to cloud MongoDB and local MongoDB...');
  const [cloudConn, localConn] = await Promise.all([
    mongoose.createConnection(env.MONGO_URI, { serverSelectionTimeoutMS: 8000 }).asPromise(),
    mongoose.createConnection(env.MONGO_URI_LOCAL, { serverSelectionTimeoutMS: 5000 }).asPromise(),
  ]);

  try {
    for (const collectionName of COLLECTIONS_TO_SYNC) {
      const docs = await cloudConn.db.collection(collectionName).find({}).toArray();
      const targetCol = localConn.db.collection(collectionName);

      for (const doc of docs) {
        await targetCol.replaceOne({ _id: doc._id }, doc, { upsert: true });
      }
      console.log(`[OfflineSync] Synced ${docs.length} document(s) into local "${collectionName}".`);
    }

    const canDownloadVault = Boolean(env.GITHUB_PAT && env.GITHUB_VAULT_OWNER);
    if (canDownloadVault) {
      const capstones = await cloudConn.db.collection('capstones').find({}).toArray();
      let downloadedCount = 0;

      for (const cap of capstones) {
        const storage = cap.manuscriptStorage;
        if (!storage || !storage.githubFilePath) {
          continue;
        }

        try {
          const pdfBuffer = await downloadGithubBlob(storage);
          const localPath = resolveLocalVaultPath(storage.githubFilePath);
          await fs.mkdir(path.dirname(localPath), { recursive: true });
          await fs.writeFile(localPath, pdfBuffer);
          downloadedCount += 1;
        } catch (err) {
          console.warn(
            `[OfflineSync] Could not download PDF for "${cap.title}" (${storage.githubFilePath}): ${err.message}`
          );
        }
      }
      console.log(`[OfflineSync] Downloaded ${downloadedCount} manuscript PDF(s) to local vault.`);
    } else {
      console.log('[OfflineSync] Skipping GitHub PDF download (GITHUB_PAT / GITHUB_VAULT_OWNER not set).');
    }
  } finally {
    await Promise.all([cloudConn.close(), localConn.close()]);
  }

  // Ensure Mongoose indexes (unique constraints, CapstoneTextIndex) exist on local DB
  await mongoose.connect(env.MONGO_URI_LOCAL);
  try {
    await Promise.all([User.syncIndexes(), Capstone.syncIndexes(), AccessRequest.syncIndexes()]);
    console.log('[OfflineSync] Verified local MongoDB indexes.');
  } finally {
    await mongoose.connection.close();
  }
}

if (require.main === module) {
  syncToOffline()
    .then(() => {
      console.log('[OfflineSync] Complete. Local offline database and vault are ready.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[OfflineSync] Failed:', err.message);
      process.exit(1);
    });
}

module.exports = { syncToOffline };
