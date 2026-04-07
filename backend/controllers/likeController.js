const { sql } = require("../config/db");

// POST /api/likes/:asset_id  (auth)
const likeAsset = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { asset_id } = req.params;

    // ensure asset exists
    const assetCheck = await sql.query`SELECT asset_id FROM Assets WHERE asset_id = ${asset_id}`;
    if (assetCheck.recordset.length === 0) return res.status(404).json({ error: "Asset not found" });

    await sql.query`
      INSERT INTO Likes (user_id, asset_id)
      VALUES (${user_id}, ${asset_id})
    `;

    // increment likes_count
    await sql.query`
      UPDATE Assets SET likes_count = ISNULL(likes_count,0) + 1 WHERE asset_id = ${asset_id}
    `;

    // notify asset owner (prevent self-notify)
    try {
      const ownerRes = await sql.query`
        SELECT c.user_id FROM Assets a INNER JOIN Channels c ON a.channel_id = c.channel_id WHERE a.asset_id = ${asset_id}
      `;
      if (ownerRes.recordset.length > 0) {
        const owner_id = ownerRes.recordset[0].user_id;
        if (owner_id && owner_id !== user_id) {
          await sql.query`
            INSERT INTO Notifications (recipient_user_id, actor_user_id, type, entity_type, entity_id)
            VALUES (${owner_id}, ${user_id}, ${'like'}, ${'asset'}, ${asset_id})
          `;
        }
      }
    } catch (nerr) {
      console.error('❌ Like Notification Error:', nerr);
    }

    return res.json({ message: 'Liked' });
  } catch (err) {
    if (err.number === 2627 || err.number === 2601) return res.status(400).json({ error: 'Already liked' });
    console.error('❌ Like Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// DELETE /api/likes/:asset_id (auth)
const unlikeAsset = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { asset_id } = req.params;

    await sql.query`
      DELETE FROM Likes WHERE user_id = ${user_id} AND asset_id = ${asset_id}
    `;

    await sql.query`
      UPDATE Assets SET likes_count = CASE WHEN likes_count > 0 THEN likes_count - 1 ELSE 0 END WHERE asset_id = ${asset_id}
    `;

    return res.json({ message: 'Unliked' });
  } catch (err) {
    console.error('❌ Unlike Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { likeAsset, unlikeAsset };
