const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { recordDownload } = require('../controllers/downloadController');

// POST /api/downloads/:asset_id (auth)
router.post('/:asset_id', verifyToken, recordDownload);

module.exports = router;
