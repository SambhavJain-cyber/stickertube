const express = require('express');
const router = express.Router();
const { sql } = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const verifyToken = require('../middleware/authMiddleware');

// Helper: get channel for current user
const getMyChannelId = async (user_id) => {
  const result = await sql.query`
    SELECT channel_id FROM Channels WHERE user_id = ${user_id} AND deleted_at IS NULL
  `;
  return result.recordset[0]?.channel_id || null;
};

// GET /packs — get all public published packs (featured or filtered)
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    let query = `
      SELECT
        p.pack_id, p.title, p.description, p.pack_type, p.price_paise,
        p.cover_url, p.status, p.created_at,
        c.channel_name, c.handle as channel_handle,
        cat.name as category_name,
        (SELECT COUNT(*) FROM Pack_Assets pa WHERE pa.pack_id = p.pack_id) AS sticker_count
      FROM Packs p
      INNER JOIN Channels c ON p.channel_id = c.channel_id
      LEFT JOIN Channel_Categories cat ON p.category_id = cat.category_id
      WHERE p.status = 'published'
    `;

    if (category && category !== 'All') {
      query += ` AND cat.name = @category`;
    }

    query += ` ORDER BY p.created_at DESC`;

    const request = new sql.Request();
    if (category && category !== 'All') {
      request.input('category', sql.VarChar, category);
    }

    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error('❌ Public Packs Error:', err);
    res.json([]);
  }
});

// POST /packs — create a pack
router.post('/', verifyToken, async (req, res) => {
  try {
    const { channel_id, pack_type, title, description, price_paise, cover_url, category_id } = req.body;
    const pack_id = uuidv4();
    await sql.query`
      INSERT INTO Packs (pack_id, channel_id, pack_type, title, description, price_paise, cover_url, category_id, status, created_at, updated_at)
      VALUES (${pack_id}, ${channel_id}, ${pack_type || 'free'}, ${title}, ${description || null}, ${price_paise || 0}, ${cover_url || null}, ${category_id || null}, 'published', GETDATE(), GETDATE())
    `;
    res.json({ pack_id });
  } catch (err) {
    console.error('❌ Pack Create Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /packs/my — get packs for current user's channel
router.get('/my', verifyToken, async (req, res) => {
  try {
    const channel_id = await getMyChannelId(req.user.user_id);
    if (!channel_id) return res.json([]);
    const result = await sql.query`
      SELECT
        p.pack_id, p.title, p.description, p.pack_type, p.price_paise,
        p.cover_url, p.status, p.created_at,
        (SELECT COUNT(*) FROM Pack_Assets pa WHERE pa.pack_id = p.pack_id) AS sticker_count
      FROM Packs p
      WHERE p.channel_id = ${channel_id}
      ORDER BY p.created_at DESC
    `;
    res.json(result.recordset);
  } catch (err) {
    console.error('❌ My Packs Error:', err);
    res.json([]);
  }
});

// GET /packs/:id — single pack metadata with channel handle
router.get('/:id', async (req, res) => {
  try {
    const { id: pack_id } = req.params;
    const result = await sql.query`
      SELECT
        p.pack_id, p.channel_id, p.title, p.description, p.pack_type,
        p.price_paise, p.cover_url, p.status, p.created_at,
        c.channel_name, c.handle AS channel_handle,
        (SELECT COUNT(*) FROM Pack_Assets pa WHERE pa.pack_id = p.pack_id) AS sticker_count
      FROM Packs p
      INNER JOIN Channels c ON p.channel_id = c.channel_id
      WHERE p.pack_id = ${pack_id}
    `;
    if (!result.recordset[0]) return res.status(404).json({ error: 'Pack not found' });
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('❌ Pack GET /:id Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /packs/:id/assets — all stickers inside a pack ordered by sort_order
router.get('/:id/assets', async (req, res) => {
  try {
    const { id: pack_id } = req.params;
    const result = await sql.query`
      SELECT
        a.asset_id, a.title, a.file_url, a.thumbnail_url,
        a.format, a.width_px, a.height_px, a.file_size_bytes,
        a.likes_count, a.views_count, a.downloads_count,
        a.channel_id, a.created_at,
        c.handle AS channel_handle,
        c.avatar_url AS channel_avatar_url,
        pa.sort_order
      FROM Pack_Assets pa
      INNER JOIN Assets a ON pa.asset_id = a.asset_id
      INNER JOIN Channels c ON a.channel_id = c.channel_id
      WHERE pa.pack_id = ${pack_id}
        AND a.status = 'published'
      ORDER BY pa.sort_order ASC
    `;
    res.json(result.recordset);
  } catch (err) {
    console.error('❌ Pack Assets Error:', err);
    res.json([]);
  }
});

// PATCH /packs/:id — update pack metadata or status
router.patch('/:id', verifyToken, async (req, res) => {
  try {
    const { id: pack_id } = req.params;
    const { title, description, status, price_paise, cover_url, category_id } = req.body;
    await sql.query`
      UPDATE Packs
      SET title = COALESCE(${title}, title),
          description = COALESCE(${description}, description),
          status = COALESCE(${status}, status),
          price_paise = COALESCE(${price_paise}, price_paise),
          cover_url = COALESCE(${cover_url}, cover_url),
          category_id = COALESCE(${category_id}, category_id),
          updated_at = GETDATE()
      WHERE pack_id = ${pack_id}
    `;
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Pack PATCH Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /packs/:id — hard delete (removes from DB)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id: pack_id } = req.params;
    
    // 1. Remove associated assets from Pack_Assets first due to foreign key
    await sql.query`DELETE FROM Pack_Assets WHERE pack_id = ${pack_id}`;
    
    // 2. Remove associated purchase records
    await sql.query`DELETE FROM Purchases WHERE pack_id = ${pack_id}`;
    
    // 3. Finally delete the pack record
    await sql.query`DELETE FROM Packs WHERE pack_id = ${pack_id}`;
    
    res.json({ success: true, message: 'Pack deleted permanently' });
  } catch (err) {
    console.error('❌ Pack DELETE Error:', err);
    res.status(500).json({ error: 'Failed to delete pack. It might have active purchases.' });
  }
});

// POST /packs/:id/assets — link an asset to a pack
router.post('/:id/assets', verifyToken, async (req, res) => {
  try {
    const { id: pack_id } = req.params;
    const { asset_id, sort_order } = req.body;
    await sql.query`
      INSERT INTO Pack_Assets (pack_id, asset_id, sort_order, created_at)
      VALUES (${pack_id}, ${asset_id}, ${sort_order || 0}, GETDATE())
    `;
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Pack Asset Error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
