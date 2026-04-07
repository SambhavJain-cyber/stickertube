const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { sql } = require("../config/db");

const recordView = async (req, res) => {
  try {
    const { asset_id } = req.params;

    const guidRegex = /^[0-9a-fA-F-]{36}$/;
    if (!guidRegex.test(asset_id)) {
      return res.status(400).json({ error: "Invalid asset id" });
    }

    // 🌍 Get IP
    const ip =
      req.headers["x-forwarded-for"]?.split(",")[0].trim() ||
      req.socket?.remoteAddress ||
      req.ip ||
      "0.0.0.0";

    const ip_hash = crypto.createHash("sha256").update(ip).digest("hex");

    // 🌎 Country
    let country =
      (req.headers["cf-ipcountry"] ||
        req.headers["x-country"] ||
        "").toUpperCase();

    if (!/^[A-Z]{2}$/.test(country)) country = "UN";

    // 🔐 Optional auth
    let user_id = null;
    try {
      const token = req.headers.authorization?.split(" ")[1];
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        user_id = decoded.user_id;
      }
    } catch {}

    // ✅ Check asset exists
    const assetCheck = await sql.query`
      SELECT asset_id FROM Assets WHERE asset_id = ${asset_id}
    `;
    if (assetCheck.recordset.length === 0) {
      return res.status(404).json({ error: "Asset not found" });
    }

    // 🚀 TRANSACTION (SAFE VERSION)
    const pool = await sql.connect();
    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    const request = new sql.Request(transaction);

    // 🔐 Bind parameters (IMPORTANT)
    request.input("asset_id", sql.UniqueIdentifier, asset_id);
    request.input("ip_hash", sql.VarChar, ip_hash);
    request.input("user_id", sql.UniqueIdentifier, user_id);
    request.input("country", sql.VarChar, country);

    // 🔍 Check duplicate
    const duplicate = await request.query(`
      SELECT 1 FROM Views
      WHERE asset_id = @asset_id
      AND ip_hash = @ip_hash
      AND created_at > DATEADD(MINUTE, -10, GETUTCDATE())
    `);

    if (duplicate.recordset.length > 0) {
      await transaction.rollback();
      return res.json({ success: true, counted: false });
    }

    // 📥 Insert view (and credit if monetized)
    const viewResult = await request.query(`
      INSERT INTO Views (asset_id, user_id, ip_hash, country)
      OUTPUT INSERTED.view_id
      VALUES (@asset_id, @user_id, @ip_hash, @country)
    `);
    const view_id = viewResult.recordset[0].view_id;

    // 💰 EARNINGS LOGIC
    const earningCheck = await request.query(`
      SELECT c.user_id, c.is_monetized, ma.status AS app_status
      FROM Assets a
      INNER JOIN Channels c ON a.channel_id = c.channel_id
      LEFT JOIN Monetisation_Applications ma ON c.channel_id = ma.channel_id
      WHERE a.asset_id = @asset_id
    `);

    if (earningCheck.recordset.length > 0) {
      const { user_id: owner_id, is_monetized, app_status } = earningCheck.recordset[0];
      if (is_monetized === true && app_status === 'approved') {
        const earningAmount = 10; // 10 paise per view
        
        // Use a new request for the sub-operation or reuse but with clear inputs
        const earnReq = new sql.Request(transaction);
        earnReq.input("owner_id", sql.UniqueIdentifier, owner_id);
        earnReq.input("earningAmount", sql.BigInt, earningAmount);
        earnReq.input("view_id", sql.UniqueIdentifier, view_id);
        earnReq.input("actor_id", sql.UniqueIdentifier, user_id);

        // 1. Ensure wallet exists
        const walletResult = await earnReq.query(`SELECT balance_paise FROM Wallets WHERE user_id = @owner_id`);
        if (walletResult.recordset.length === 0) {
           await earnReq.query(`INSERT INTO Wallets (user_id, balance_paise) VALUES (@owner_id, 0)`);
        }

        // 2. Credit wallet
        await earnReq.query(`
          UPDATE Wallets 
          SET balance_paise = balance_paise + @earningAmount, 
              updated_at = GETUTCDATE() 
          WHERE user_id = @owner_id
        `);

        // 3. Insert transaction
        await earnReq.query(`
          INSERT INTO Transactions (user_id, type, amount_paise, source_view_id, status)
          VALUES (@owner_id, 'earning', @earningAmount, @view_id, 'completed')
        `);

        // 4. Notify
        await earnReq.query(`
          INSERT INTO Notifications (recipient_user_id, actor_user_id, type, entity_type, entity_id)
          VALUES (@owner_id, @actor_id, 'earning', 'transaction', @view_id)
        `);
      }
    }

    // 📈 Update counter
    await request.query(`
      UPDATE Assets
      SET views_count = ISNULL(views_count, 0) + 1
      WHERE asset_id = @asset_id
    `);

    await transaction.commit();

    return res.json({ success: true, counted: true });

  } catch (err) {
    console.error("❌ View Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { recordView };