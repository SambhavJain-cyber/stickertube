const { sql } = require("../config/db");

// GET /api/feed?sort=trending|views|likes|recent&limit=20&offset=0
const getFeed = async (req, res) => {
  try {
    const sort = req.query.sort || "trending";
    const limit = Math.min(100, parseInt(req.query.limit || "20"));
    const offset = Math.max(0, parseInt(req.query.offset || "0"));

    // 🎯 SAFE ORDER BY (NO sql.raw)
    let orderBy = "a.trending_score DESC, a.published_at DESC";

    if (sort === "views") {
      orderBy = "a.views_count DESC";
    } else if (sort === "likes") {
      orderBy = "a.likes_count DESC";
    } else if (sort === "recent") {
      orderBy = "a.published_at DESC, a.created_at DESC";
    }

    const query = `
      SELECT
        a.asset_id, a.title, a.thumbnail_url, a.file_url, a.format,
        a.views_count, a.likes_count, a.trending_score,
        a.published_at,
        c.channel_id, c.handle as channel_handle, c.avatar_url as channel_avatar_url,
        cat.name as category_name
      FROM Assets a
      INNER JOIN Channels c ON a.channel_id = c.channel_id
      LEFT JOIN Channel_Categories cat ON a.category_id = cat.category_id
      WHERE a.deleted_at IS NULL AND a.status = 'published'
      ORDER BY ${orderBy}
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `;

    const request = new sql.Request();
    request.input("offset", sql.Int, offset);
    request.input("limit", sql.Int, limit);

    const result = await request.query(query);

    return res.json(result.recordset);

  } catch (err) {
    console.error("❌ Feed Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { getFeed };