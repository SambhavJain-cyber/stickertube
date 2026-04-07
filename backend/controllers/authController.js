const { sql } = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// SIGNUP
const signup = async (req, res) => {
  console.log('👉 authController.signup hit', req.method, req.url);
  try {
    const { email, password, display_name, country } = req.body;

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 1. Insert user
    await sql.query`
      INSERT INTO Users (email, password_hash, display_name, country)
      VALUES (${email}, ${hashedPassword}, ${display_name}, ${country})
    `;

    // 2. Fetch user_id
    const userResult = await sql.query`
      SELECT user_id FROM Users WHERE email = ${email}
    `;
    const user_id = userResult.recordset[0].user_id;

    const token = jwt.sign(
      { user_id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ message: "User created ✅", token });
  } catch (err) {
    if (err.message.includes('UQ_Users_Email')) {
      return res.status(400).json({ error: "Email already exists" });
    }
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

// LOGIN
const login = async (req, res) => {
  console.log('👉 authController.login hit', req.method, req.url);
  try {
    const { email, password } = req.body;

    const result = await sql.query`
      SELECT * FROM Users WHERE email = ${email}
    `;

    if (result.recordset.length === 0) {
      return res.status(400).json({ error: "User not found" });
    }

    const user = result.recordset[0];

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(400).json({ error: "Invalid password" });
    }

    const token = jwt.sign(
      { user_id: user.user_id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/auth/me (protected)
const getMe = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const result = await sql.query`
      SELECT user_id, email, display_name, country, account_status, created_at
      FROM Users
      WHERE user_id = ${user_id}
    `;
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ user: result.recordset[0] });
  } catch (err) {
    console.error('❌ getMe Error:', err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = { signup, login, getMe };