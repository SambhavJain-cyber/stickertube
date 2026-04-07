const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { saveAsset, getSavedAssets } = require('../controllers/saveController');

// POST /api/saves/:asset_id (auth)
router.post('/:asset_id', verifyToken, saveAsset);

// GET /api/saves (auth)
router.get('/', verifyToken, getSavedAssets);

module.exports = router;
