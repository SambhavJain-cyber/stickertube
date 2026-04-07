const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { 
  getPendingApplications, 
  approveApplication, 
  rejectApplication,
  getPlatformStats 
} = require('../controllers/adminController');

// Middleware to verify admin status (simplified)
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Admin access required' });
  }
};

// GET /api/admin/monetisation/pending (auth + admin)
router.get('/monetisation/pending', verifyToken, isAdmin, getPendingApplications);

// POST /api/admin/monetisation/approve/:id (auth + admin)
router.post('/monetisation/approve/:id', verifyToken, isAdmin, approveApplication);

// POST /api/admin/monetisation/reject/:id (auth + admin)
router.post('/monetisation/reject/:id', verifyToken, isAdmin, rejectApplication);

// GET /api/admin/stats (auth + admin)
router.get('/stats', verifyToken, isAdmin, getPlatformStats);

module.exports = router;
