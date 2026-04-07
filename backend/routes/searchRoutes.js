const express = require('express');
const router = express.Router();
const { searchAssets, searchChannels } = require('../controllers/searchController');

// GET /api/search/assets?q=...
router.get('/assets', searchAssets);

// GET /api/search/channels?q=...
router.get('/channels', searchChannels);

module.exports = router;
