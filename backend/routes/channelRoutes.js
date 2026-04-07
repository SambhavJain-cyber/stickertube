const express = require('express');
const router = express.Router();
const { sql } = require('../config/db');
const { v4: uuidv4 } = require('uuid');

const verifyToken = require('../middleware/authMiddleware');
const {
  createChannel,
  getMyChannel,
  getChannelById,
  updateChannel,
  checkHandleAvailability,
  deleteChannel
} = require('../controllers/channelController');

// Create channel (authenticated)
router.post('/', verifyToken, createChannel);

// Check handle availability (authenticated)
router.get('/check-handle/:handle', verifyToken, checkHandleAvailability);

// Get my channel (authenticated)
router.get('/me', verifyToken, getMyChannel);

// Get channels the current user follows
router.get('/following', verifyToken, async (req, res) => {
  try {
    const { user_id } = req.user;
    const result = await sql.query`
      SELECT c.channel_id, c.channel_name, c.handle, c.bio, c.banner_url, c.subscribers_count, c.created_at
      FROM Channels c
      INNER JOIN Channel_Follows cf ON cf.channel_id = c.channel_id
      WHERE cf.follower_user_id = ${user_id}
        AND c.deleted_at IS NULL
      ORDER BY cf.created_at DESC
    `;
    res.json(result.recordset);
  } catch (err) {
    console.error('❌ Following Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get channel by handle (must come before /:id)
router.get('/by-handle/:handle', async (req, res) => {
  try {
    const { handle } = req.params;
    const result = await sql.query`
      SELECT * FROM Channels
      WHERE handle = ${handle} AND deleted_at IS NULL
    `;
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Channel not found' });
    }
    res.json(result.recordset[0]);
  } catch (err) {
    console.error('❌ By-Handle Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Follow / Unfollow ──────────────────────────────────────────────────────

// POST /channels/:id/follow
router.post('/:id/follow', verifyToken, async (req, res) => {
  try {
    const { id: channel_id } = req.params;
    const { user_id } = req.user;
    const follow_id = uuidv4();

    // Check if already following
    const exists = await sql.query`
      SELECT 1 FROM Channel_Follows WHERE follower_user_id = ${user_id} AND channel_id = ${channel_id}
    `;
    if (exists.recordset.length > 0) {
      return res.json({ success: true, already: true });
    }

    await sql.query`
      INSERT INTO Channel_Follows (follow_id, follower_user_id, channel_id, created_at)
      VALUES (${follow_id}, ${user_id}, ${channel_id}, GETDATE())
    `;
    // Try to update counter (may not exist)
    try {
      await sql.query`
        UPDATE Channels SET subscribers_count = ISNULL(subscribers_count, 0) + 1
        WHERE channel_id = ${channel_id}
      `;
    } catch { /* no counter column */ }
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Follow Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /channels/:id/follow
router.delete('/:id/follow', verifyToken, async (req, res) => {
  try {
    const { id: channel_id } = req.params;
    const { user_id } = req.user;
    await sql.query`
      DELETE FROM Channel_Follows
      WHERE follower_user_id = ${user_id} AND channel_id = ${channel_id}
    `;
    try {
      await sql.query`
        UPDATE Channels
        SET subscribers_count = CASE WHEN ISNULL(subscribers_count,0) > 0 THEN subscribers_count - 1 ELSE 0 END
        WHERE channel_id = ${channel_id}
      `;
    } catch { /* no counter column */ }
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Unfollow Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /channels/:id/follow-status
router.get('/:id/follow-status', verifyToken, async (req, res) => {
  try {
    const { id: channel_id } = req.params;
    const { user_id } = req.user;
    const result = await sql.query`
      SELECT 1 FROM Channel_Follows
      WHERE follower_user_id = ${user_id} AND channel_id = ${channel_id}
    `;
    res.json({ is_following: result.recordset.length > 0 });
  } catch (err) {
    console.error('❌ Follow Status Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Channel CRUD ───────────────────────────────────────────────────────────

// Get channel by id (public)
router.get('/:id', getChannelById);

// Get channel stats (public)
router.get('/:id/stats', async (req, res) => {
  try {
    const { id } = req.params;
    const guidRegex = /^[0-9a-fA-F-]{36}$/;
    if (!guidRegex.test(id)) {
      return res.status(400).json({ error: 'Invalid channel id' });
    }

    let followers_count = 0;
    try {
      const f = await sql.query`SELECT COUNT(*) AS cnt FROM Channel_Follows WHERE channel_id = ${id}`;
      followers_count = f.recordset[0]?.cnt || 0;
    } catch { /* table might not exist */ }

    const ch = await sql.query`
      SELECT
        ISNULL(subscribers_count, 0) AS subscribers_count,
        ISNULL(total_views, 0) AS total_views,
        ISNULL(total_downloads, 0) AS total_downloads,
        ISNULL(total_shares, 0) AS total_shares
      FROM Channels
      WHERE channel_id = ${id} AND deleted_at IS NULL
    `;

    if (ch.recordset.length === 0) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const data = ch.recordset[0];
    res.json({
      followers_count: followers_count || data.subscribers_count,
      total_views: data.total_views,
      total_downloads: data.total_downloads,
      total_shares: data.total_shares,
    });
  } catch (err) {
    console.error('❌ Channel Stats Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get channel published assets (public)
router.get('/:id/assets', async (req, res) => {
  try {
    const { id } = req.params;
    const guidRegex = /^[0-9a-fA-F-]{36}$/;
    if (!guidRegex.test(id)) {
      return res.status(400).json({ error: 'Invalid channel id' });
    }

    const result = await sql.query`
      SELECT
        asset_id, title, file_url, thumbnail_url, format,
        status, views_count, likes_count, downloads_count, saves_count, shares_count,
        published_at, created_at
      FROM Assets
      WHERE channel_id = ${id}
        AND status = 'published'
        AND deleted_at IS NULL
      ORDER BY published_at DESC
    `;

    res.json(result.recordset);
  } catch (err) {
    console.error('❌ Channel Assets Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Get channel packs (public)
router.get('/:id/packs', async (req, res) => {
  try {
    const { id } = req.params;
    const guidRegex = /^[0-9a-fA-F-]{36}$/;
    if (!guidRegex.test(id)) {
      return res.status(400).json({ error: 'Invalid channel id' });
    }

    const result = await sql.query`
      SELECT
        p.pack_id, p.channel_id, p.title, p.description,
        p.pack_type, p.price_paise, p.cover_url, p.status, p.created_at,
        c.handle AS channel_handle, c.channel_name,
        (SELECT COUNT(*) FROM Pack_Assets pa WHERE pa.pack_id = p.pack_id) AS sticker_count
      FROM Packs p
      INNER JOIN Channels c ON p.channel_id = c.channel_id
      WHERE p.channel_id = ${id}
        AND p.status = 'published'
      ORDER BY p.created_at DESC
    `;
    res.json(result.recordset);
  } catch (err) {
    // Table may not exist yet
    console.error('❌ Channel Packs Error:', err);
    res.json([]);
  }
});

// PATCH /channels/:id — update channel (authenticated)
router.patch('/:id', verifyToken, async (req, res) => {
  try {
    const { id: channel_id } = req.params;
    const { user_id } = req.user;
    const { channel_name, handle, bio, banner_url, avatar_url } = req.body;

    // Ownership check
    const owns = await sql.query`
      SELECT 1 FROM Channels WHERE channel_id = ${channel_id} AND user_id = ${user_id} AND deleted_at IS NULL
    `;
    if (owns.recordset.length === 0) {
      return res.status(403).json({ error: 'Not your channel' });
    }

    // If handle is being changed, check it isn't taken by someone else
    if (handle) {
      const handleExists = await sql.query`
        SELECT 1 FROM Channels WHERE handle = ${handle} AND channel_id != ${channel_id} AND deleted_at IS NULL
      `;
      if (handleExists.recordset.length > 0) {
        return res.status(400).json({ error: 'Handle already taken' });
      }
    }

    await sql.query`
      UPDATE Channels
      SET channel_name = COALESCE(${channel_name ?? null}, channel_name),
          handle       = COALESCE(${handle ?? null}, handle),
          bio          = COALESCE(${bio ?? null}, bio),
          banner_url   = COALESCE(${banner_url ?? null}, banner_url),
          avatar_url   = COALESCE(${avatar_url ?? null}, avatar_url),
          updated_at   = GETDATE()
      WHERE channel_id = ${channel_id}
    `;

    // Return the full updated channel so the frontend can re-sync
    const updated = await sql.query`
      SELECT channel_id, handle, channel_name, bio, avatar_url, banner_url, created_at
      FROM Channels
      WHERE channel_id = ${channel_id} AND deleted_at IS NULL
    `;

    res.json({ message: 'Channel updated ✨', channel: updated.recordset[0] });
  } catch (err) {
    if (err.number === 2627 || err.number === 2601) {
      return res.status(400).json({ error: 'Handle already taken' });
    }
    console.error('❌ Channel PATCH Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// DELETE /channels/:id — soft delete (authenticated)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id: channel_id } = req.params;
    const { user_id } = req.user;

    const owns = await sql.query`
      SELECT 1 FROM Channels WHERE channel_id = ${channel_id} AND user_id = ${user_id} AND deleted_at IS NULL
    `;
    if (owns.recordset.length === 0) {
      return res.status(403).json({ error: 'Not your channel' });
    }

    await sql.query`
      UPDATE Channels SET deleted_at = GETDATE() WHERE channel_id = ${channel_id}
    `;
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Channel DELETE Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Legacy PUT/DELETE without id (keep for backward compat)
router.put('/', verifyToken, updateChannel);
router.delete('/', verifyToken, deleteChannel);

module.exports = router;
