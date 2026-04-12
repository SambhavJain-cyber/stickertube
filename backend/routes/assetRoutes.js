const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { createAsset, getMyAssets, getShareFile } = require('../controllers/assetController');
const { sql } = require('../config/db');

// POST /api/assets — create asset (authenticated)
router.post('/', verifyToken, createAsset);

// GET /api/assets/my — get current user's assets (authenticated)
router.get('/my', verifyToken, getMyAssets);

// GET /api/assets/share-file/:id — Public route for sharing (with conversion)
router.get('/share-file/:id', getShareFile);

// PATCH /api/assets/:id — update asset status/metadata (authenticated)
router.patch('/:id', verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { id } = req.params;
    const { status, title } = req.body;

    // Verify ownership
    const check = await sql.query`
      SELECT a.asset_id FROM Assets a 
      INNER JOIN Channels c ON a.channel_id = c.channel_id 
      WHERE a.asset_id = ${id} AND c.user_id = ${user_id}
    `;
    if (check.recordset.length === 0) {
      return res.status(403).json({ error: 'Not your asset' });
    }

    const updates = [];
    const params = {};
    if (status) { updates.push('status = @status'); params.status = status; }
    if (title) { updates.push('title = @title'); params.title = title; }
    
    if (status === 'published') {
      updates.push('published_at = GETUTCDATE()');
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    const pool = await sql.connect();
    const request = pool.request();
    request.input('id', sql.UniqueIdentifier, id);
    if (params.status) request.input('status', sql.VarChar, params.status);
    if (params.title) request.input('title', sql.NVarChar, params.title);

    await request.query(`UPDATE Assets SET ${updates.join(', ')} WHERE asset_id = @id`);
    
    res.json({ message: 'Asset updated' });
  } catch (err) {
    console.error('❌ Patch Asset Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/assets/:id — soft delete (authenticated)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { id } = req.params;

    const check = await sql.query`
      SELECT a.asset_id FROM Assets a 
      INNER JOIN Channels c ON a.channel_id = c.channel_id 
      WHERE a.asset_id = ${id} AND c.user_id = ${user_id}
    `;
    if (check.recordset.length === 0) {
      return res.status(403).json({ error: 'Not your asset' });
    }

    // Hard Delete: Delete all dependent records first
    await sql.query`DELETE FROM Likes WHERE asset_id = ${id}`;
    await sql.query`DELETE FROM Saves WHERE asset_id = ${id}`;
    await sql.query`DELETE FROM Views WHERE asset_id = ${id}`;
    await sql.query`DELETE FROM Downloads WHERE asset_id = ${id}`;
    await sql.query`DELETE FROM Shares WHERE asset_id = ${id}`;
    await sql.query`DELETE FROM Pack_Assets WHERE asset_id = ${id}`;
    await sql.query`DELETE FROM Asset_Tags WHERE asset_id = ${id}`;
    
    // Finally delete the asset
    await sql.query`DELETE FROM Assets WHERE asset_id = ${id}`;
    
    res.json({ message: 'Asset deleted permanently from database' });
  } catch (err) {
    console.error('❌ Delete Asset Error:', err);
    res.status(500).json({ error: 'Failed to hard delete asset. It may be referenced in protected records.' });
  }
});

module.exports = router;
