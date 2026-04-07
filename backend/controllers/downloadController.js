const { sql } = require("../config/db");

const recordDownload = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { asset_id } = req.params;

    // ✅ Check asset exists
    const check = await sql.query`
      SELECT asset_id FROM Assets WHERE asset_id = ${asset_id}
    `;

    if (check.recordset.length === 0) {
      return res.status(404).json({ error: "Asset not found" });
    }

    const country = (req.headers["cf-ipcountry"] || "UN").toUpperCase();

    const pool = await sql.connect();
    const transaction = new sql.Transaction(pool);
    await transaction.begin();
    const request = new sql.Request(transaction);

    try {
      request.input("asset_id", sql.UniqueIdentifier, asset_id);
      request.input("user_id", sql.UniqueIdentifier, user_id);
      request.input("country", sql.VarChar, country);

      // 📥 Insert Download
      const insRes = await request.query(`
        INSERT INTO Downloads (asset_id, user_id, country)
        OUTPUT INSERTED.download_id
        VALUES (@asset_id, @user_id, @country)
      `);
      const download_id = insRes.recordset[0].download_id;

      // 📈 Update counter
      await request.query(`
        UPDATE Assets
        SET downloads_count = ISNULL(downloads_count, 0) + 1
        WHERE asset_id = @asset_id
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
          const earningAmount = 50; // 50 paise per download
          
          const earnReq = new sql.Request(transaction);
          earnReq.input("owner_id", sql.UniqueIdentifier, owner_id);
          earnReq.input("earningAmount", sql.BigInt, earningAmount);
          earnReq.input("download_id", sql.UniqueIdentifier, download_id);
          earnReq.input("actor_id", sql.UniqueIdentifier, user_id);

          // 1. Ensure wallet exists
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
            INSERT INTO Transactions (user_id, type, amount_paise, source_download_id, status)
            VALUES (@owner_id, 'earning', @earningAmount, @download_id, 'completed')
          `);

          // 4. Notify
          await earnReq.query(`
            INSERT INTO Notifications (recipient_user_id, actor_user_id, type, entity_type, entity_id)
            VALUES (@owner_id, @actor_id, 'earning', 'transaction', @download_id)
          `);
        }
      }

      await transaction.commit();
      res.json({ message: "Download recorded" });

    } catch (itx) {
      console.error("❌ Download TX Error:", itx);
      await transaction.rollback();
      throw itx;
    }

  } catch (err) {
    console.error("❌ Download Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { recordDownload };