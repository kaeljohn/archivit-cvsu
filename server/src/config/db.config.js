const mongoose = require('mongoose');
const { env } = require('./env.config');

let listenersAttached = false;

/**
 * Resolves the target MongoDB connection URI based on OFFLINE_MODE.
 * @returns {string}
 */
function getActiveMongoUri() {
  return env.OFFLINE_MODE ? env.MONGO_URI_LOCAL : env.MONGO_URI;
}

/**
 * Connects to MongoDB Atlas / local MongoDB via Mongoose.
 * @returns {Promise<typeof mongoose>}
 */
async function connectDB() {
  const targetUri = getActiveMongoUri();
  if (!targetUri) {
    throw new Error(
      env.OFFLINE_MODE
        ? 'MONGO_URI_LOCAL is not defined in environment variables.'
        : 'MONGO_URI is not defined in environment variables.'
    );
  }

  if (!listenersAttached) {
    mongoose.connection.on('connected', () => {
      console.log(
        `[MongoDB] Connected successfully (${env.OFFLINE_MODE ? `offline local: ${env.MONGO_URI_LOCAL}` : 'cloud/configured URI'})`
      );
    });

    mongoose.connection.on('error', (err) => {
      console.error('[MongoDB] Connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] Disconnected');
    });

    listenersAttached = true;
  }

  return mongoose.connect(targetUri);
}

/**
 * Gracefully closes the active Mongoose connection.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

module.exports = {
  connectDB,
  disconnectDB,
  getActiveMongoUri,
};
