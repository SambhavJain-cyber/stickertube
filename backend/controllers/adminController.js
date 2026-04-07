const { sql } = require("../config/db");
const { recalcTrending: trendingLogic } = require("./trendingController"); // Reusing high-level logic if possible

// POST /api/admin/recalc-trending
const recalcTrending = async (req, res) => {
  // Re-use logic from trendingController but properly handled as admin action
  return trendingLogic(req, res);
};

// GET /api/admin/monetisation-applications
const getApplications = async (req, res) => {
  try {
    const { status = 'pending' } = req.query;
    const apps = await sql.query`
      SELECT ma.*, c.channel_name, c.handle, u.email, u.display_name
      FROM Monetisation_Applications ma
      INNER JOIN Channels c ON ma.channel_id = c.channel_id
      INNER JOIN Users u ON ma.applied_by_user_id = u.user_id
      WHERE ma.status = ${status}
      ORDER BY ma.applied_at ASC
    `;
    res.json(apps.recordset);
  } catch (err) {
    console.error("❌ Admin Get Applications Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// PATCH /api/admin/monetisation/:id
const updateMonetisationStatus = async (req, res) => {
  const transaction = new sql.Transaction();
  try {
    const { id } = req.params; // application_id
    const { status, review_notes } = req.body;
    const admin_user_id = req.user.user_id;

    if (!['approved', 'rejected', 'under_review'].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    await transaction.begin();
    const request = new sql.Request(transaction);

    // 1. Update Application
    const updateRes = await request.query(`
      UPDATE Monetisation_Applications
      SET status = '${status}',
          review_notes = '${(review_notes || "").replace(/'/g, "''")}',
          reviewed_by = '${admin_user_id}',
          reviewed_at = GETUTCDATE(),
          approval_granted_at = ${status === 'approved' ? 'GETUTCDATE()' : 'NULL'}
      OUTPUT INSERTED.channel_id
      WHERE application_id = '${id}'
    `);

    if (updateRes.recordset.length === 0) {
      await transaction.rollback();
      return res.status(404).json({ error: "Application not found" });
    }

    const channel_id = updateRes.recordset[0].channel_id;

    // 2. If approved, update Channel
    if (status === 'approved') {
      await request.query(`
        UPDATE Channels
        SET is_monetized = 1,
            channel_status = 'active'
        WHERE channel_id = '${channel_id}'
      `);
    }

    await transaction.commit();
    res.json({ message: `Monetisation application ${status}` });
  } catch (err) {
    console.error("❌ Admin Update Application Error:", err);
    if (transaction.isOpen) await transaction.rollback();
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = {
  recalcTrending,
  getApplications,
  updateMonetisationStatus
};
