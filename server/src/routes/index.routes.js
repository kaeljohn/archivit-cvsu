const express = require('express');
const mongoose = require('mongoose');
const { env } = require('../config/env.config');
const ApiResponse = require('../utils/ApiResponse');
const authRoutes = require('./auth.routes');
const capstoneRoutes = require('./capstone.routes');
const accessRequestRoutes = require('./accessRequest.routes');
const coordinatorRoutes = require('./coordinator.routes');

const router = express.Router();

router.get('/health', (req, res) => {
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        status: 'ok',
        service: 'archivit-server',
        mode: env.OFFLINE_MODE ? 'offline' : 'online',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString(),
      },
      'ArchivIT API is running.'
    )
  );
});

router.use('/auth', authRoutes);
router.use('/capstones', capstoneRoutes);
router.use('/access-requests', accessRequestRoutes);
router.use('/coordinator', coordinatorRoutes);

module.exports = router;
