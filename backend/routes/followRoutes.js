const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { followChannel, unfollowChannel, getFollowers } = require('../controllers/followController');

// POST /api/follow/:channel_id (auth)
router.post('/:channel_id', verifyToken, followChannel);

// DELETE /api/follow/:channel_id (auth)
router.delete('/:channel_id', verifyToken, unfollowChannel);

// GET /api/follow/:channel_id/followers
router.get('/:channel_id/followers', getFollowers);

module.exports = router;
