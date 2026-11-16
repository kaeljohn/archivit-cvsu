const cors = require('cors');
const { env } = require('./env.config');

const allowedOrigins = env.CLIENT_URL.split(',').map((origin) => origin.trim());

const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (curl/Postman/server health checks) and whitelisted origins
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

module.exports = cors(corsOptions);
