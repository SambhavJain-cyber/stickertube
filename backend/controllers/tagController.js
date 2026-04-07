const { sql } = require("../config/db");

// POST /api/tags
const createTag = async (req, res) => {
  try {
    const { tag_name } = req.body;
    if (!tag_name || typeof tag_name !== "string") {
      return res.status(400).json({ error: "tag_name is required" });
    }

    const normalized = tag_name.toLowerCase().trim();

    // Check if exists
    const existing = await sql.query`
      SELECT tag_id FROM Tags WHERE tag_name = ${normalized}
    `;

    if (existing.recordset.length > 0) {
      return res.status(400).json({ error: "Tag already exists" });
    }

    const result = await sql.query`
      INSERT INTO Tags (tag_name, usage_count)
      OUTPUT INSERTED.tag_id, INSERTED.tag_name
      VALUES (${normalized}, 0)
    `;

    res.json({ message: "Tag created", tag: result.recordset[0] });
  } catch (err) {
    console.error("❌ Create Tag Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/tags
const listTags = async (req, res) => {
  try {
    const result = await sql.query`
      SELECT tag_id, tag_name, usage_count
      FROM Tags
      ORDER BY usage_count DESC, tag_name ASC
    `;
    res.json(result.recordset);
  } catch (err) {
    console.error("❌ List Tags Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// POST /api/assets/:id/tags
const attachTagsToAsset = async (req, res) => {
  const transaction = new sql.Transaction();
  try {
    const { id } = req.params; // asset_id
    const { tags } = req.body; // array of tag strings or IDs? Let's assume tag names for ease of use

    if (!Array.isArray(tags) || tags.length === 0) {
      return res.status(400).json({ error: "tags array is required" });
    }

    // Verify asset exists
    const assetCheck = await sql.query`SELECT asset_id FROM Assets WHERE asset_id = ${id}`;
    if (assetCheck.recordset.length === 0) {
      return res.status(404).json({ error: "Asset not found" });
    }

    await transaction.begin();
    const request = new sql.Request(transaction);

    for (const tagName of tags) {
      const normalized = tagName.toLowerCase().trim();

      // 1. Get or create tag
      let tagId;
      const tagRes = await request.query(`
        SELECT tag_id FROM Tags WHERE tag_name = '${normalized.replace(/'/g, "''")}'
      `);

      if (tagRes.recordset.length === 0) {
        const insRes = await request.query(`
          INSERT INTO Tags (tag_name, usage_count)
          OUTPUT INSERTED.tag_id
          VALUES ('${normalized.replace(/'/g, "''")}', 0)
        `);
        tagId = insRes.recordset[0].tag_id;
      } else {
        tagId = tagRes.recordset[0].tag_id;
      }

      // 2. Attach to asset (if not already attached)
      const linkCheck = await request.query(`
        SELECT 1 FROM Asset_Tags WHERE asset_id = '${id}' AND tag_id = '${tagId}'
      `);

      if (linkCheck.recordset.length === 0) {
        await request.query(`
          INSERT INTO Asset_Tags (asset_id, tag_id)
          VALUES ('${id}', '${tagId}')
        `);

        // 3. Update usage_count
        await request.query(`
          UPDATE Tags SET usage_count = usage_count + 1 WHERE tag_id = '${tagId}'
        `);
      }
    }

    await transaction.commit();
    res.json({ message: "Tags attached successfully" });
  } catch (err) {
    console.error("❌ Attach Tags Error:", err);
    if (transaction.isOpen) await transaction.rollback();
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/tags/:tag/assets
const getAssetsByTag = async (req, res) => {
  try {
    const { tag } = req.params;
    const limit = Math.min(100, parseInt(req.query.limit || "20"));
    const offset = Math.max(0, parseInt(req.query.offset || "0"));

    const result = await sql.query`
      SELECT a.asset_id, a.title, a.thumbnail_url, a.format, a.views_count, a.likes_count
      FROM Assets a
      INNER JOIN Asset_Tags at ON a.asset_id = at.asset_id
      INNER JOIN Tags t ON at.tag_id = t.tag_id
      WHERE t.tag_name = ${tag} AND a.deleted_at IS NULL AND a.status = 'published'
      ORDER BY a.published_at DESC
      OFFSET ${offset} ROWS FETCH NEXT ${limit} ROWS ONLY
    `;

    res.json(result.recordset);
  } catch (err) {
    console.error("❌ Get Assets By Tag Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = {
  createTag,
  listTags,
  attachTagsToAsset,
  getAssetsByTag
};
