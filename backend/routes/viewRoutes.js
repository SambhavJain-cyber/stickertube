const express = require('express');
const router = express.Router();
const { recordView } = require('../controllers/viewController');

// POST /api/views/:asset_id
router.post('/:asset_id', recordView);

module.exports = router;
