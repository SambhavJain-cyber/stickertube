const { sql } = require("../config/db");

// FOLLOW
const followChannel = async (req, res) => {
  try {
    const follower_user_id = req.user.user_id;
    const { channel_id } = req.params;

    const check = await sql.query`
      SELECT channel_id FROM Channels WHERE channel_id = ${channel_id}
    `;

    if (check.recordset.length === 0) {
      return res.status(404).json({ error: "Channel not found" });
    }

    await sql.query`
      INSERT INTO Channel_Follows (follower_user_id, channel_id)
      VALUES (${follower_user_id}, ${channel_id})
    `;

    // create notification for channel owner (prevent self-notify)
    try {
      const ownerRes = await sql.query`
        SELECT user_id FROM Channels WHERE channel_id = ${channel_id}
      `;
      if (ownerRes.recordset.length > 0) {
        const owner_id = ownerRes.recordset[0].user_id;
        if (owner_id && owner_id !== follower_user_id) {
          await sql.query`
            INSERT INTO Notifications (recipient_user_id, actor_user_id, type, entity_type, entity_id)
            VALUES (${owner_id}, ${follower_user_id}, ${'follow'}, ${'channel'}, ${channel_id})
          `;
        }
      }
    } catch (nerr) {
      console.error('❌ Follow Notification Error:', nerr);
    }

    res.json({ message: "Followed" });

  } catch (err) {
    if (err.number === 2627 || err.number === 2601) {
      return res.status(400).json({ error: "Already following" });
    }

    console.error("❌ Follow Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// UNFOLLOW
const unfollowChannel = async (req, res) => {
  try {
    const follower_user_id = req.user.user_id;
    const { channel_id } = req.params;

    await sql.query`
      DELETE FROM Channel_Follows
      WHERE follower_user_id = ${follower_user_id} AND channel_id = ${channel_id}
    `;

    res.json({ message: "Unfollowed" });

  } catch (err) {
    console.error("❌ Unfollow Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// COUNT
const getFollowersCount = async (req, res) => {
  try {
    const { channel_id } = req.params;

    const result = await sql.query`
      SELECT COUNT(*) AS followers_count
      FROM Channel_Follows
      WHERE channel_id = ${channel_id}
    `;

    res.json(result.recordset[0]);

  } catch (err) {
    console.error("❌ Followers Error:", err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = { followChannel, unfollowChannel, getFollowersCount };