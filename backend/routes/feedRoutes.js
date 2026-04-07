const express = require('express');
const router = express.Router();
const { sql } = require('../config/db');

// GET /api/feed — published assets from DB, ordered by trending_score DESC
router.get('/', async (req, res) => {
  try {
    const result = await sql.query`
      SELECT 
        a.asset_id,
        a.title,
        a.file_url,
        a.thumbnail_url,
        a.format,
        a.status,
        a.views_count,
        a.likes_count,
        a.downloads_count,
        a.saves_count,
        a.shares_count,
        a.trending_score,
        a.published_at,
        a.created_at,
        a.channel_id,
        c.handle AS channel_handle,
        c.channel_name,
        c.avatar_url AS channel_avatar_url,
        cat.name AS category_name
      FROM Assets a
      INNER JOIN Channels c ON a.channel_id = c.channel_id
      INNER JOIN Channel_Categories cat ON a.category_id = cat.category_id
      WHERE a.status = 'published'
        AND a.deleted_at IS NULL
        AND c.deleted_at IS NULL
      ORDER BY NEWID()
      OFFSET 0 ROWS FETCH NEXT 100 ROWS ONLY
    `;

    return res.json(result.recordset);
  } catch (err) {
    console.error('❌ Feed Error:', err);
    return res.status(500).json({ error: 'Failed to load feed' });
  }
});

module.exports = router;
