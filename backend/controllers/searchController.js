const { sql } = require("../config/db");

// GET /api/search/channels?q=...
// Unified search: matches channel names/handles AND sticker titles,
// then groups results by channel with packs + matching stickers.
const searchChannels = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q) return res.status(400).json({ error: "q is required" });

    const like = `%${q}%`;

    // ── 1) Channels matching name / handle ──────────────────────────────
    const channelHitRes = await sql.query`
      SELECT DISTINCT
        c.channel_id, c.channel_name, c.handle, c.bio,
        c.avatar_url, c.banner_url, c.subscribers_count, c.created_at
      FROM Channels c
      WHERE c.deleted_at IS NULL
        AND (
          c.channel_name LIKE ${like}
          OR c.handle    LIKE ${like}
        )
    `;

    // ── 2) Assets matching title → pull their owning channels ───────────
    const assetHitRes = await sql.query`
      SELECT DISTINCT
        c.channel_id, c.channel_name, c.handle, c.bio,
        c.avatar_url, c.banner_url, c.subscribers_count, c.created_at
      FROM Assets a
      INNER JOIN Channels c ON a.channel_id = c.channel_id
      WHERE a.deleted_at IS NULL
        AND a.status = 'published'
        AND c.deleted_at IS NULL
        AND a.title LIKE ${like}
    `;

    // ── 3) Merge unique channels (channel name hits first) ──────────────
    const channelMap = new Map();
    for (const ch of [...channelHitRes.recordset, ...assetHitRes.recordset]) {
      if (!channelMap.has(ch.channel_id)) channelMap.set(ch.channel_id, ch);
    }
    const channels = [...channelMap.values()].slice(0, 8);

    // ── 4) Enrich each channel with packs + query-sorted stickers ───────
    const enriched = await Promise.all(
      channels.map(async (ch) => {
        let packs = [];
        let stickers = [];

        try {
          const packsRes = await sql.query`
            SELECT TOP 12
              p.pack_id, p.title, p.description,
              p.pack_type, p.price_paise, p.cover_url, p.status, p.created_at,
              c2.handle AS channel_handle, c2.channel_name,
              (SELECT COUNT(*) FROM Pack_Assets pa WHERE pa.pack_id = p.pack_id) AS sticker_count
            FROM Packs p
            INNER JOIN Channels c2 ON p.channel_id = c2.channel_id
            WHERE p.channel_id = ${ch.channel_id}
              AND p.status = 'published'
            ORDER BY p.created_at DESC
          `;
          packs = packsRes.recordset;
        } catch { packs = []; }

        try {
          // Matching stickers surface first, then all other recent stickers
          const assetsRes = await sql.query`
            SELECT TOP 30
              asset_id, title, file_url, thumbnail_url, format,
              views_count, likes_count, downloads_count,
              CASE WHEN title LIKE ${like} THEN 0 ELSE 1 END AS sort_order
            FROM Assets
            WHERE channel_id = ${ch.channel_id}
              AND status = 'published'
              AND deleted_at IS NULL
            ORDER BY sort_order ASC, published_at DESC
          `;
          stickers = assetsRes.recordset;
        } catch { stickers = []; }

        return { ...ch, packs, stickers };
      })
    );

    res.json(enriched);
  } catch (err) {
    console.error("❌ searchChannels Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/search/assets?q=...&tags=tag1,tag2
const searchAssets = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    const tags = (req.query.tags || "")
      .split(",")
      .map(t => t.trim())
      .filter(Boolean);

    const limit = Math.min(100, parseInt(req.query.limit || "20"));
    const offset = Math.max(0, parseInt(req.query.offset || "0"));

    if (!q && tags.length === 0) {
      return res.status(400).json({ error: "q or tags required" });
    }

    let query = `
      SELECT a.asset_id, a.title, a.thumbnail_url, a.format,
             a.views_count, a.likes_count
      FROM Assets a
    `;

    if (tags.length > 0) {
      query += `
        INNER JOIN Asset_Tags at ON a.asset_id = at.asset_id
        INNER JOIN Tags t ON at.tag_id = t.tag_id
      `;
    }

    query += `
      WHERE a.deleted_at IS NULL 
      AND a.status = 'published'
    `;

    if (q) {
      query += ` AND a.title LIKE @q `;
    }

    if (tags.length > 0) {
      query += `
        AND t.tag_name IN (${tags.map((_, i) => `@tag${i}`).join(",")})
      `;
    }

    query += `
      GROUP BY a.asset_id, a.title, a.thumbnail_url, a.format,
               a.views_count, a.likes_count
    `;

    if (tags.length > 0) {
      query += `
        HAVING COUNT(DISTINCT t.tag_name) = ${tags.length}
      `;
    }

    query += `
      ORDER BY MAX(a.published_at) DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `;

    const request = new sql.Request();

    if (q) request.input("q", sql.VarChar, `%${q}%`);
    request.input("offset", sql.Int, offset);
    request.input("limit", sql.Int, limit);

    tags.forEach((tag, i) => {
      request.input(`tag${i}`, sql.VarChar, tag);
    });

    const result = await request.query(query);

    res.json(result.recordset);

  } catch (err) {
    console.error("❌ Search Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { searchAssets, searchChannels };