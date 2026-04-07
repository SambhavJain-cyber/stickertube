const { sql } = require("../config/db");
const crypto = require("crypto");

const guidRegex = /^[0-9a-fA-F-]{36}$/;

const ensureWalletExists = async (pool, user_id) => {
  const r = await pool.request()
    .input('user_id', sql.UniqueIdentifier, user_id)
    .query('SELECT wallet_id, balance_paise FROM Wallets WHERE user_id = @user_id');

  if (r.recordset.length === 0) {
    const ins = await pool.request()
      .input('user_id', sql.UniqueIdentifier, user_id)
      .query("INSERT INTO Wallets (user_id, balance_paise) OUTPUT INSERTED.wallet_id, INSERTED.balance_paise VALUES (@user_id, 0)");
    return ins.recordset[0];
  }

  return r.recordset[0];
};

// POST /api/monetisation/apply
const applyForMonetisation = async (req, res) => {
  try {
    const user_id = req.user.user_id;

    // get user's channel
    const ch = await sql.query`
      SELECT channel_id FROM Channels WHERE user_id = ${user_id} AND deleted_at IS NULL
    `;
    if (ch.recordset.length === 0) return res.status(400).json({ error: 'No channel found for user' });
    const channel_id = ch.recordset[0].channel_id;

    // prevent duplicate application (unique constraint on channel_id)
    const existing = await sql.query`
      SELECT application_id, status FROM Monetisation_Applications WHERE channel_id = ${channel_id}
    `;
    if (existing.recordset.length > 0) {
      return res.status(400).json({ error: 'Application already exists', application: existing.recordset[0] });
    }

    // compute shares_at_apply (count shares of assets in this channel)
    const sharesRes = await sql.query`
      SELECT COUNT(*) AS shares_count FROM Shares s WHERE s.asset_id IN (SELECT asset_id FROM Assets WHERE channel_id = ${channel_id})
    `;
    const shares_at_apply = sharesRes.recordset[0].shares_count || 0;

    // compute followers_at_apply
    const followersRes = await sql.query`
      SELECT COUNT(*) AS followers_count FROM Channel_Follows WHERE channel_id = ${channel_id}
    `;
    const followers_at_apply = followersRes.recordset[0].followers_count || 0;

    const inserted = await sql.query`
      INSERT INTO Monetisation_Applications (channel_id, applied_by_user_id, shares_at_apply, followers_at_apply)
      OUTPUT INSERTED.application_id, INSERTED.status, INSERTED.applied_at
      VALUES (${channel_id}, ${user_id}, ${shares_at_apply}, ${followers_at_apply})
    `;

    return res.json({ message: 'Application submitted', application: inserted.recordset[0] });
  } catch (err) {
    console.error('❌ Apply Monetisation Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// GET /api/monetisation/status
const getApplicationStatus = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const ch = await sql.query`
      SELECT channel_id FROM Channels WHERE user_id = ${user_id} AND deleted_at IS NULL
    `;
    if (ch.recordset.length === 0) return res.json({ status: 'no_channel' });
    const channel_id = ch.recordset[0].channel_id;

    const app = await sql.query`
      SELECT application_id, status, approval_granted_at, applied_at, reviewed_at, review_notes
      FROM Monetisation_Applications WHERE channel_id = ${channel_id}
    `;
    if (app.recordset.length === 0) return res.json({ status: 'not_applied' });
    return res.json(app.recordset[0]);
  } catch (err) {
    console.error('❌ Get Application Status Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// GET /api/monetisation/wallet
const getWallet = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const pool = await sql.connect();
    const wallet = await ensureWalletExists(pool, user_id);
    return res.json({ wallet_id: wallet.wallet_id, balance_paise: wallet.balance_paise });
  } catch (err) {
    console.error('❌ Get Wallet Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// GET /api/monetisation/transactions?limit=20&offset=0
const getTransactions = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const limit = Math.min(100, parseInt(req.query.limit || '20'));
    const offset = Math.max(0, parseInt(req.query.offset || '0'));

    const txs = await sql.query`
      SELECT transaction_id, type, amount_paise, platform_fee_paise, status, created_at
      FROM Transactions
      WHERE user_id = ${user_id}
      ORDER BY created_at DESC
      OFFSET ${offset} ROWS FETCH NEXT ${limit} ROWS ONLY
    `;

    return res.json(txs.recordset);
  } catch (err) {
    console.error('❌ Get Transactions Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

// helper: encrypt account ref using AES-256-CBC with env key
const encryptAccountRef = (plaintext) => {
  const keyHex = process.env.PAYOUT_ENCRYPTION_KEY;
  if (!keyHex) throw new Error('PAYOUT_ENCRYPTION_KEY not set');
  const key = Buffer.from(keyHex, 'hex');
  if (key.length !== 32) throw new Error('PAYOUT_ENCRYPTION_KEY must be 32 bytes hex');
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let enc = cipher.update(plaintext, 'utf8', 'base64');
  enc += cipher.final('base64');
  const payload = iv.toString('base64') + ':' + enc;
  return payload;
};

// POST /api/monetisation/payout
const requestPayout = async (req, res) => {
  const user_id = req.user.user_id;
  try {
    const { amount_paise, method_type, account_ref } = req.body;
    const amount = parseInt(amount_paise, 10);
    if (!Number.isInteger(amount) || amount <= 0) return res.status(400).json({ error: 'Invalid amount_paise' });
    if (!['upi', 'bank_transfer'].includes(method_type)) return res.status(400).json({ error: 'Invalid method_type' });
    if (!account_ref || typeof account_ref !== 'string') return res.status(400).json({ error: 'Invalid account_ref' });

    const pool = await sql.connect();
    const transaction = new sql.Transaction(pool);
    await transaction.begin();
    try {
      const reqTx = new sql.Request(transaction);
      reqTx.input('user_id', sql.UniqueIdentifier, user_id);
      const w = await reqTx.query('SELECT wallet_id, balance_paise FROM Wallets WITH (UPDLOCK) WHERE user_id = @user_id');

      let wallet;
      if (w.recordset.length === 0) {
        const ins = await reqTx.query('INSERT INTO Wallets (user_id, balance_paise) OUTPUT INSERTED.wallet_id, INSERTED.balance_paise VALUES (@user_id, 0)');
        wallet = ins.recordset[0];
      } else {
        wallet = w.recordset[0];
      }

      if (wallet.balance_paise < amount) {
        await transaction.rollback();
        return res.status(400).json({ error: 'Insufficient balance' });
      }

      // deduct
      reqTx.input('amount', sql.BigInt, amount);
      await reqTx.query('UPDATE Wallets SET balance_paise = balance_paise - @amount, updated_at = GETUTCDATE() WHERE user_id = @user_id');

      // create transaction record
      reqTx.input('type', sql.VarChar(20), 'withdrawal');
      const tr = await reqTx.query(`
        INSERT INTO Transactions (user_id, type, amount_paise, platform_fee_paise, status)
        OUTPUT INSERTED.transaction_id, INSERTED.amount_paise
        VALUES (@user_id, @type, @amount, 0, 'pending')
      `);

      // encrypt account ref
      const encrypted = encryptAccountRef(account_ref);
      reqTx.input('enc', sql.NVarChar(sql.MAX), encrypted);
      reqTx.input('method', sql.VarChar(20), method_type);
      await reqTx.query(`
        INSERT INTO Payouts (user_id, amount_paise, method_type, account_ref_encrypted, status)
        VALUES (@user_id, @amount, @method, @enc, 'pending')
      `);

      await transaction.commit();
      return res.json({ message: 'Payout requested', transaction_id: tr.recordset[0].transaction_id, amount_paise: tr.recordset[0].amount_paise });
    } catch (errTx) {
      console.error('❌ Payout TX Error:', errTx);
      try { await transaction.rollback(); } catch (e) {}
      return res.status(500).json({ error: errTx.message });
    }
  } catch (err) {
    console.error('❌ Request Payout Error:', err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  applyForMonetisation,
  getApplicationStatus,
  getWallet,
  getTransactions,
  requestPayout
};
