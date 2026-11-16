const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const corsMiddleware = require('./config/cors.config');
const apiV1Router = require('./routes/index.routes');
const ApiError = require('./utils/ApiError');
const errorHandler = require('./middlewares/error.middleware');

const app = express();

app.use(helmet());
app.use(corsMiddleware);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

app.use('/api/v1', apiV1Router);

app.use((req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
});

app.use(errorHandler);

module.exports = app;
