const { sql } = require('../config/db');

// GET /api/analytics/channel?days=30
const getChannelAnalytics = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const days = Math.min(365, Math.max(1, parseInt(req.query.days || '30')));

    // Get channel
    const ch = await sql.query`
      SELECT channel_id FROM Channels WHERE user_id = ${user_id} AND deleted_at IS NULL
    `;
    if (ch.recordset.length === 0) {
      return res.status(404).json({ error: 'No channel found' });
    }
    const channel_id = ch.recordset[0].channel_id;

    // Try creator_analytics first
    const analytics = await sql.query`
      SELECT 
        CONVERT(VARCHAR(10), snapshot_date, 120) AS date,
        views, downloads, likes, shares, new_followers, earnings_paise
      FROM Creator_Analytics
      WHERE channel_id = ${channel_id}
        AND snapshot_date >= DATEADD(DAY, -${days}, GETUTCDATE())
      ORDER BY snapshot_date ASC
    `;

    let daily = analytics.recordset;
    let summary = {};

    if (daily.length > 0) {
      // Use precomputed data
      summary = {
        total_views: daily.reduce((s, d) => s + (d.views || 0), 0),
        total_downloads: daily.reduce((s, d) => s + (d.downloads || 0), 0),
        total_likes: daily.reduce((s, d) => s + (d.likes || 0), 0),
        total_shares: daily.reduce((s, d) => s + (d.shares || 0), 0),
        followers: daily.reduce((s, d) => s + (d.new_followers || 0), 0),
        earnings_paise: daily.reduce((s, d) => s + (d.earnings_paise || 0), 0),
      };
    } else {
      // Fallback: on-demand aggregation from Assets table
      const fallback = await sql.query`
        SELECT 
          ISNULL(SUM(views_count), 0) AS total_views,
          ISNULL(SUM(downloads_count), 0) AS total_downloads,
          ISNULL(SUM(likes_count), 0) AS total_likes,
          ISNULL(SUM(shares_count), 0) AS total_shares,
          ISNULL(SUM(saves_count), 0) AS total_saves,
          COUNT(*) AS assets_count
        FROM Assets
        WHERE channel_id = ${channel_id}
          AND status = 'published'
      `;

      const row = fallback.recordset[0];

      // Get follower count
      const followersRes = await sql.query`
        SELECT COUNT(*) AS cnt FROM Channel_Follows WHERE channel_id = ${channel_id}
      `;
      const followerCount = followersRes.recordset[0]?.cnt || 0;

      // Get wallet earnings
      let earningsPaise = 0;
      try {
        const walletRes = await sql.query`
          SELECT ISNULL(SUM(amount_paise), 0) AS total 
          FROM Transactions 
          WHERE user_id = ${user_id} AND type = 'earning'
        `;
        earningsPaise = walletRes.recordset[0]?.total || 0;
      } catch (e) { /* table might not exist yet */ }

      summary = {
        total_views: row.total_views,
        total_downloads: row.total_downloads,
        total_likes: row.total_likes,
        total_shares: row.total_shares,
        followers: followerCount,
        earnings_paise: earningsPaise,
        assets_published: row.assets_count,
      };

      // Generate synthetic daily data for chart display
      daily = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        daily.push({
          date: d.toISOString().split('T')[0],
          views: Math.floor(row.total_views / days),
          downloads: Math.floor(row.total_downloads / days),
          likes: Math.floor(row.total_likes / days),
          shares: Math.floor(row.total_shares / days),
          new_followers: 0,
          earnings_paise: Math.floor(earningsPaise / days),
        });
      }
    }

    // Add assets_published to summary if not already
    if (!summary.assets_published) {
      const assetCount = await sql.query`
        SELECT COUNT(*) AS cnt FROM Assets WHERE channel_id = ${channel_id} AND status = 'published'
      `;
      summary.assets_published = assetCount.recordset[0]?.cnt || 0;
    }

    return res.json({ summary, daily });
  } catch (err) {
    console.error('❌ Analytics Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { getChannelAnalytics };
