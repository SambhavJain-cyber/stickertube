const { sql } = require("../config/db");

// GET /api/categories
const getCategories = async (req, res) => {
  try {
    const pool = await sql.connect(); 
    const result = await pool.request().query(`
      SELECT category_id, name, slug 
      FROM Channel_Categories 
      ORDER BY sort_order ASC
    `);
    res.json(result.recordset || []);
  } catch (err) {
    console.error("❌ Get Categories Error:", err);
    res.status(500).json({ error: "Failed to fetch categories", details: err.message });
  }
};

module.exports = { getCategories };
