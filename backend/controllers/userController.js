const { sql } = require("../config/db");

const getUsers = async (req, res) => {
  try {
    const result = await sql.query(`
      SELECT TOP 10 user_id, email, display_name, country
      FROM Users
    `);
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Query Error:", err);
    res.status(500).json({ error: err.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const { user_id } = req.user;
    const result = await sql.query`
      SELECT user_id, email, display_name, country, phone_number
      FROM Users
      WHERE user_id = ${user_id}
    `;
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(result.recordset[0]);
  } catch (err) {
    console.error("❌ Get Profile Error:", err);
    res.status(500).json({ error: err.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { display_name, phone_number } = req.body;

    console.log('!!! RUNNING REFACTORED updateProfile (NO OUTPUT) !!!');
    console.log('👉 updateProfile hit for user:', user_id, 'body:', req.body);

    if (!display_name) {
      return res.status(400).json({ error: "Display Name is required" });
    }

    // 1. Update record (NO OUTPUT)
    await sql.query`
      UPDATE Users
      SET display_name = ${display_name},
          phone_number = ${phone_number || null},
          updated_at = GETUTCDATE()
      WHERE user_id = ${user_id}
    `;

    // 2. Fetch updated record
    const result = await sql.query`
      SELECT user_id, display_name, phone_number FROM Users WHERE user_id = ${user_id}
    `;

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({
      message: "Profile updated successfully ✨",
      user: result.recordset[0]
    });
  } catch (err) {
    console.error("❌ Update Profile Error:", err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getUsers, getProfile, updateProfile };