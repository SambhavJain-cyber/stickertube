const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');

const { signup, login, getMe } = require('../controllers/authController');

// POST /api/auth/signup
router.post('/signup', signup);

// POST /api/auth/login
router.post('/login', login);

// GET /api/auth/me (protected)
router.get('/me', verifyToken, getMe);

module.exports = router;
