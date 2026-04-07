const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const {
  applyForMonetisation,
  getApplicationStatus,
  getWallet,
  getTransactions,
  requestPayout
} = require('../controllers/monetisationController');

// POST /api/monetisation/apply (auth)
router.post('/apply', verifyToken, applyForMonetisation);

// GET /api/monetisation/application (auth)
router.get('/application', verifyToken, getApplicationStatus);

// GET /api/monetisation/wallet (auth)
router.get('/wallet', verifyToken, getWallet);

// GET /api/monetisation/transactions (auth)
router.get('/transactions', verifyToken, getTransactions);

// POST /api/monetisation/payout (auth)
router.post('/payout', verifyToken, requestPayout);

module.exports = router;
