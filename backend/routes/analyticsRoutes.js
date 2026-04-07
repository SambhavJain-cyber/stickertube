const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { getChannelAnalytics } = require('../controllers/analyticsController');

// GET /api/analytics/channel?days=30 (auth)
router.get('/channel', verifyToken, getChannelAnalytics);

module.exports = router;
