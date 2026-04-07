const { sql } = require("../config/db");

// POST /api/saves/:asset_id  (auth)
const saveAsset = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { asset_id } = req.params;

    await sql.query`
      INSERT INTO Saves (user_id, asset_id)
      VALUES (${user_id}, ${asset_id})
    `;

    return res.json({ message: "Saved" });
  } catch (err) {
    if (err.number === 2627 || err.number === 2601) {
      return res.status(400).json({ error: "Already saved" });
    }
    console.error("❌ Save Error:", err);
    return res.status(500).json({ error: err.message });
  }
};

// GET /api/saves (auth)
const getSavedAssets = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const result = await sql.query`
      SELECT 
        s.asset_id, a.title, a.thumbnail_url, a.file_url, a.format, a.published_at,
        c.handle AS channel_handle, c.channel_name, c.avatar_url AS channel_avatar_url,
        c.channel_id
      FROM Saves s
      INNER JOIN Assets a ON s.asset_id = a.asset_id
      LEFT JOIN Channels c ON a.channel_id = c.channel_id
      WHERE s.user_id = ${user_id}
      ORDER BY s.created_at DESC
    `;

    return res.json(result.recordset);
  } catch (err) {
    console.error("❌ Get Saves Error:", err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { saveAsset, getSavedAssets };
