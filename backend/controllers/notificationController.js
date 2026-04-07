const { sql } = require("../config/db");

const guidRegex = /^[0-9a-fA-F-]{36}$/;

// GET /api/notifications
const getNotifications = async (req, res) => {
  try {
    const user_id = req.user.user_id;

    let limit = parseInt(req.query.limit || "20");
    let offset = parseInt(req.query.offset || "0");

    if (isNaN(limit)) limit = 20;
    if (isNaN(offset)) offset = 0;

    limit = Math.min(100, limit);
    offset = Math.max(0, offset);

    const request = new sql.Request();
    request.input("user_id", sql.UniqueIdentifier, user_id);
    request.input("offset", sql.Int, offset);
    request.input("limit", sql.Int, limit);

    const result = await request.query(`
      SELECT notification_id, type, entity_type, entity_id, actor_user_id, is_read, created_at
      FROM Notifications
      WHERE recipient_user_id = @user_id
      ORDER BY created_at DESC, notification_id DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `);

    return res.json(result.recordset);

  } catch (err) {
    console.error("❌ Notifications Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// PATCH /api/notifications/:id/read
const markRead = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { id } = req.params;

    if (!guidRegex.test(id)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const result = await sql.query`
      UPDATE Notifications
      SET is_read = 1
      OUTPUT INSERTED.notification_id
      WHERE notification_id = ${id} AND recipient_user_id = ${user_id}
    `;

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: "Notification not found" });
    }

    return res.json({ message: "Marked read" });

  } catch (err) {
    console.error("❌ Mark Read Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// PATCH /api/notifications/read-all
const markAllRead = async (req, res) => {
  try {
    const user_id = req.user.user_id;

    const result = await sql.query`
      UPDATE Notifications
      SET is_read = 1
      OUTPUT INSERTED.notification_id
      WHERE recipient_user_id = ${user_id} AND is_read = 0
    `;

    return res.json({
      message: "All marked read",
      updated_count: result.recordset.length
    });

  } catch (err) {
    console.error("❌ Mark All Read Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/notifications/unread-count
const getUnreadCount = async (req, res) => {
  try {
    const user_id = req.user.user_id;

    const result = await sql.query`
      SELECT COUNT(*) AS unread_count
      FROM Notifications
      WHERE recipient_user_id = ${user_id} AND is_read = 0
    `;

    return res.json(result.recordset[0]);

  } catch (err) {
    console.error("❌ Unread Count Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = {
  getNotifications,
  markRead,
  markAllRead,
  getUnreadCount
};