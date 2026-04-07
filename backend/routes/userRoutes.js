const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { getProfile, updateProfile } = require('../controllers/userController');

// GET /api/users/profile (auth)
router.get('/profile', verifyToken, getProfile);

// PUT /api/users/profile (auth)
router.put('/profile', verifyToken, updateProfile);

module.exports = router;
