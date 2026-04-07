const { sql } = require("../config/db");

// GET /api/channels/:id/assets?limit=20&offset=0
const getChannelAssets = async (req, res) => {
  try {
    const { id } = req.params;
    const limit = Math.min(100, parseInt(req.query.limit || "20"));
    const offset = Math.max(0, parseInt(req.query.offset || "0"));

    const guidRegex = /^[0-9a-fA-F-]{36}$/;
    if (!guidRegex.test(id)) return res.status(400).json({ error: "Invalid channel id" });

    const result = await sql.query`
      SELECT a.asset_id, a.title, a.thumbnail_url, a.format, a.views_count, a.likes_count, a.published_at
      FROM Assets a
      WHERE a.channel_id = ${id} AND a.deleted_at IS NULL AND a.status = 'published'
      ORDER BY a.published_at DESC, a.created_at DESC
      OFFSET ${offset} ROWS FETCH NEXT ${limit} ROWS ONLY
    `;

    return res.json(result.recordset);
  } catch (err) {
    console.error("❌ Channel Assets Error:", err);
    return res.status(500).json({ error: err.message });
  }
};

// GET /api/channels/:id/stats
const getChannelStats = async (req, res) => {
  try {
    const { id } = req.params;
    const guidRegex = /^[0-9a-fA-F-]{36}$/;
    if (!guidRegex.test(id)) return res.status(400).json({ error: "Invalid channel id" });

    const stats = await sql.query`
      SELECT
        (SELECT COUNT(*) FROM Channel_Follows f WHERE f.channel_id = ${id}) AS followers_count,
        (SELECT ISNULL(SUM(a.views_count),0) FROM Assets a WHERE a.channel_id = ${id} AND a.deleted_at IS NULL) AS total_views
    `;

    return res.json(stats.recordset[0]);
  } catch (err) {
    console.error("❌ Channel Stats Error:", err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { getChannelAssets, getChannelStats };
