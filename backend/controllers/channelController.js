const { sql } = require("../config/db");

// 🎯 CREATE CHANNEL (1 user = 1 channel)
const createChannel = async (req, res) => {
  try {
    const { handle, channel_name, bio, banner_url } = req.body;
    const user_id = req.user.user_id;

    // validation
    if (!handle || !channel_name) {
      return res.status(400).json({ error: "handle and channel_name required" });
    }

    const handleRegex = /^[a-zA-Z0-9_]{3,30}$/;
    if (!handleRegex.test(handle)) {
      return res.status(400).json({ error: "Invalid handle format" });
    }

    // check if channel already exists
    const existing = await sql.query`
      SELECT channel_id 
      FROM Channels 
      WHERE user_id = ${user_id} AND deleted_at IS NULL
    `;

    if (existing.recordset.length > 0) {
      return res.status(400).json({ error: "You already have a channel" });
    }

    // insert channel
    const result = await sql.query`
      INSERT INTO Channels (user_id, handle, channel_name, bio, banner_url)
      OUTPUT INSERTED.channel_id, INSERTED.handle, INSERTED.channel_name, INSERTED.bio, INSERTED.banner_url, INSERTED.created_at
      VALUES (${user_id}, ${handle}, ${channel_name}, ${bio || null}, ${banner_url || null})
    `;

    res.json({
      message: "Channel created 🚀",
      channel: result.recordset[0]
    });

  } catch (err) {
    // unique constraint (handle or user)
    if (err.number === 2627 || err.number === 2601) {
      return res.status(400).json({ error: "Handle already taken or channel exists" });
    }

    console.error("❌ Channel Error:", err);
    res.status(500).json({ error: err.message });
  }
};


// 🎯 GET MY CHANNEL (ONLY ONE)
const getMyChannel = async (req, res) => {
  try {
    const user_id = req.user.user_id;

    const result = await sql.query`
      SELECT channel_id, handle, channel_name, bio, avatar_url, banner_url, created_at
      FROM Channels
      WHERE user_id = ${user_id} AND deleted_at IS NULL
    `;

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: "Channel not found" });
    }

    res.json(result.recordset[0]);

  } catch (err) {
    console.error("❌ Get My Channel Error:", err);
    res.status(500).json({ error: err.message });
  }
};


// 🎯 GET CHANNEL BY ID (PUBLIC)
const getChannelById = async (req, res) => {
  try {
    const { id } = req.params;

    // UUID validation
    const guidRegex = /^[0-9a-fA-F-]{36}$/;
    if (!guidRegex.test(id)) {
      return res.status(400).json({ error: "Invalid channel id" });
    }

    const result = await sql.query`
      SELECT channel_id, handle, channel_name, bio, avatar_url, banner_url, created_at
      FROM Channels
      WHERE channel_id = ${id} AND deleted_at IS NULL
    `;

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: "Channel not found" });
    }

    res.json(result.recordset[0]);

  } catch (err) {
    console.error("❌ Get Channel Error:", err);
    res.status(500).json({ error: err.message });
  }
};


// 🎯 UPDATE CHANNEL (ONLY OWNER)
const updateChannel = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { handle, channel_name, bio, banner_url, avatar_url } = req.body;

    // If handle is being changed, check if it's already taken by someone else
    if (handle) {
      const handleExists = await sql.query`
        SELECT 1 FROM Channels WHERE handle = ${handle} AND user_id != ${user_id} AND deleted_at IS NULL
      `;
      if (handleExists.recordset.length > 0) {
        return res.status(400).json({ error: "Handle already taken" });
      }
    }

    // 1. Update the record
    console.log('👉 updateChannel saving:', { handle, channel_name, bio, banner_url, avatar_url, user_id });
    
    // We use explicit values instead of COALESCE if they are defined in req.body
    const updateResult = await sql.query`
      UPDATE Channels
      SET 
        handle = ${handle || null},
        channel_name = ${channel_name || null},
        bio = ${bio || null},
        banner_url = ${banner_url || null},
        avatar_url = ${avatar_url || null},
        updated_at = GETUTCDATE()
      WHERE user_id = ${user_id} AND deleted_at IS NULL
    `;

    console.log('   Rows affected:', updateResult.rowsAffected);

    // 2. Fetch the updated record
    const result = await sql.query`
      SELECT channel_id, handle, channel_name, bio, banner_url, avatar_url
      FROM Channels
      WHERE user_id = ${user_id} AND deleted_at IS NULL
    `;

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: "Channel not found" });
    }

    res.json({
      message: "Channel updated ✨",
      channel: result.recordset[0]
    });

  } catch (err) {
    if (err.number === 2627 || err.number === 2601) {
      return res.status(400).json({ error: "Handle already taken" });
    }
    console.error("❌ Update Channel Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// 🎯 CHECK HANDLE AVAILABILITY
const checkHandleAvailability = async (req, res) => {
  try {
    const { handle } = req.params;
    const current_user_id = req.user?.user_id;

    console.log('👉 checkHandleAvailability:', { handle, current_user_id });

    if (!handle) return res.json({ available: false });

    const result = await sql.query`
      SELECT user_id FROM Channels 
      WHERE handle = ${handle} AND deleted_at IS NULL
    `;

    console.log('   Result from DB:', result.recordset);

    if (result.recordset.length === 0) {
      return res.json({ available: true });
    }

    // It's available if it belongs to the current user
    const owner_id = result.recordset[0].user_id;
    const available = owner_id === current_user_id;
    console.log('   Owner check:', { owner_id, current_user_id, available });
    res.json({ available });
  } catch (err) {
    console.error("❌ Check Handle Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// 🎯 DELETE CHANNEL (SOFT DELETE)
const deleteChannel = async (req, res) => {
  try {
    const user_id = req.user.user_id;

    await sql.query`
      UPDATE Channels
      SET deleted_at = GETUTCDATE()
      WHERE user_id = ${user_id} AND deleted_at IS NULL
    `;

    res.json({ message: "Channel deleted 🗑️" });

  } catch (err) {
    console.error("❌ Delete Channel Error:", err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createChannel,
  getMyChannel,
  getChannelById,
  updateChannel,
  checkHandleAvailability,
  deleteChannel
};
