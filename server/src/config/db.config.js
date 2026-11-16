const mongoose = require('mongoose');
const { env } = require('./env.config');

let listenersAttached = false;

/**
 * Connects to MongoDB Atlas / local MongoDB via Mongoose.
 * @returns {Promise<typeof mongoose>}
 */
async function connectDB() {
  if (!env.MONGO_URI) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  if (!listenersAttached) {
    mongoose.connection.on('connected', () => {
      console.log('[MongoDB] Connected successfully');
    });

    mongoose.connection.on('error', (err) => {
      console.error('[MongoDB] Connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] Disconnected');
    });

    listenersAttached = true;
  }

  return mongoose.connect(env.MONGO_URI);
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
};
