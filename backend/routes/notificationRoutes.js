const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const { sql } = require('../config/db');
const { getNotifications, markAsRead } = require('../controllers/notificationController');

// GET /api/notifications (auth) — 30 most recent
router.get('/', verifyToken, async (req, res) => {
  try {
    const { user_id } = req.user;
    const result = await sql.query`
      SELECT TOP 30
        notification_id, type, message, is_read, created_at, reference_id
      FROM Notifications
      WHERE recipient_user_id = ${user_id}
      ORDER BY created_at DESC
    `;
    res.json(result.recordset);
  } catch (err) {
    // Fall back to controller if column names differ
    try {
      return getNotifications(req, res);
    } catch {
      res.json([]);
    }
  }
});

// PATCH /api/notifications/read-all — mark all as read
router.patch('/read-all', verifyToken, async (req, res) => {
  try {
    const { user_id } = req.user;
    await sql.query`
      UPDATE Notifications
      SET is_read = 1
      WHERE recipient_user_id = ${user_id} AND is_read = 0
    `;
    res.json({ success: true });
  } catch (err) {
    console.error('❌ Read-all Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/notifications/:id/read (auth)
router.put('/:id/read', verifyToken, markAsRead);

module.exports = router;
