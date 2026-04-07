const { sql } = require("../config/db");

// POST /api/shares/:asset_id
const recordShare = async (req, res) => {
  try {
    const { asset_id } = req.params;
    const { platform } = req.body; // whatsapp, telegram, instagram, copy_link, other
    const user_id = req.user ? req.user.user_id : null; // Optional user context

    if (!['whatsapp','telegram','instagram','copy_link','other'].includes(platform)) {
      return res.status(400).json({ error: "Invalid platform" });
    }

    const country = (req.headers["cf-ipcountry"] || "UN").toUpperCase();

    // Verify asset exists
    const check = await sql.query`SELECT asset_id FROM Assets WHERE asset_id = ${asset_id}`;
    if (check.recordset.length === 0) {
      return res.status(404).json({ error: "Asset not found" });
    }

    const pool = await sql.connect();
    const transaction = new sql.Transaction(pool);
    await transaction.begin();
    const request = new sql.Request(transaction);

    try {
      request.input("asset_id", sql.UniqueIdentifier, asset_id);
      request.input("user_id", user_id ? sql.UniqueIdentifier : sql.UniqueIdentifier, user_id); // Handle NULL correctly
      request.input("platform", sql.VarChar, platform);
      request.input("country", sql.VarChar, country);

      // 📥 Insert Share
      const insRes = await request.query(`
        INSERT INTO Shares (asset_id, user_id, platform, country)
        OUTPUT INSERTED.share_id
        VALUES (@asset_id, @user_id, @platform, @country)
      `);
      const share_id = insRes.recordset[0].share_id;

      // 📈 Update counters (Asset and Channel total_shares)
      await request.query(`
        UPDATE Assets
        SET shares_count = ISNULL(shares_count, 0) + 1
        WHERE asset_id = @asset_id
      `);

      await request.query(`
        UPDATE Channels
        SET total_shares = total_shares + 1
        WHERE channel_id = (SELECT channel_id FROM Assets WHERE asset_id = @asset_id)
      `);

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
          const earningAmount = 30; // 30 paise per share
          
          const earnReq = new sql.Request(transaction);
          earnReq.input("owner_id", sql.UniqueIdentifier, owner_id);
          earnReq.input("earningAmount", sql.BigInt, earningAmount);
          earnReq.input("share_id", sql.UniqueIdentifier, share_id);
          earnReq.input("actor_id", user_id ? sql.UniqueIdentifier : sql.UniqueIdentifier, user_id);

          // 1. Ensure wallet
          const walletCheck = await earnReq.query(`SELECT 1 FROM Wallets WHERE user_id = @owner_id`);
          if (walletCheck.recordset.length === 0) {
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
            INSERT INTO Transactions (user_id, type, amount_paise, source_share_id, status)
            VALUES (@owner_id, 'earning', @earningAmount, @share_id, 'completed')
          `);

          // 4. Notify
          await earnReq.query(`
            INSERT INTO Notifications (recipient_user_id, actor_user_id, type, entity_type, entity_id)
            VALUES (@owner_id, @actor_id, 'earning', 'transaction', @share_id)
          `);
        }
      }

      await transaction.commit();
      res.json({ message: "Share recorded" });

    } catch (itx) {
      console.error("❌ Share TX Error:", itx);
      await transaction.rollback();
      throw itx;
    }

  } catch (err) {
    console.error("❌ Share Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { recordShare };
