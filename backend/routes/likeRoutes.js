const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { likeAsset, unlikeAsset } = require('../controllers/likeController');

// POST /api/likes/:asset_id (auth)
router.post('/:asset_id', verifyToken, likeAsset);

// DELETE /api/likes/:asset_id (auth)
router.delete('/:asset_id', verifyToken, unlikeAsset);

module.exports = router;
