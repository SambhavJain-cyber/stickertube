const express = require('express');
const router = express.Router();
const { recordShare } = require('../controllers/shareController');

// Optional auth middleware — shares can be anonymous
const optionalAuth = (req, res, next) => {
  const jwt = require('jsonwebtoken');
  try {
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
    }
  } catch (e) {
    // Ignore — anonymous share
  }
  next();
};

// POST /api/shares/:asset_id (optional auth)
router.post('/:asset_id', optionalAuth, recordShare);

module.exports = router;
