const express = require('express');
const router = express.Router();
const { getTags, getTrendingTags } = require('../controllers/tagController');

// GET /api/tags
router.get('/', getTags);

// GET /api/tags/trending
router.get('/trending', getTrendingTags);

module.exports = router;
