const { sql } = require("../config/db");

// POST /api/admin/recalc-trending
// Recalculates trending_score for assets using a simple heuristic.
const recalcTrending = async (req, res) => {
  try {
    // Fetch assets with counts
    const assets = await sql.query`
      SELECT asset_id, ISNULL(views_count,0) AS views_count, ISNULL(likes_count,0) AS likes_count,
        DATEDIFF(hour, ISNULL(published_at, created_at), GETUTCDATE()) AS hours_since
      FROM Assets
      WHERE deleted_at IS NULL AND status = 'published'
    `;

    const updates = assets.recordset.map(a => {
      const views = parseFloat(a.views_count || 0);
      const likes = parseFloat(a.likes_count || 0);
      const hours = Math.max(1, parseFloat(a.hours_since || 1));

      // heuristic: weight views and likes, favor recency
      const score = Math.log(views + 1) * 0.6 + Math.log(likes + 1) * 0.3 + (1 / Math.sqrt(hours)) * 0.1;
      return { id: a.asset_id, score };
    });

    // perform batched updates
    const tx = await sql.connect();
    const ps = new sql.PreparedStatement(tx);
    ps.input('asset_id', sql.UniqueIdentifier);
    ps.input('score', sql.Float);
    await ps.prepare(`UPDATE Assets SET trending_score = @score WHERE asset_id = @asset_id`);

    for (const u of updates) {
      await ps.execute({ asset_id: u.id, score: u.score });
    }

    await ps.unprepare();

    return res.json({ message: 'Trending recalculated', updated: updates.length });
  } catch (err) {
    console.error('❌ Trending Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { recalcTrending };
