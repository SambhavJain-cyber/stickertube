const { sql } = require("../config/db");
const { convertGifToMp4 } = require("../utils/converter");

// 🎯 CREATE ASSET
const createAsset = async (req, res) => {
  try {
    const user_id = req.user.user_id;

    let {
      channel_id,
      category_id,
      title,
      file_url,
      thumbnail_url,
      format,
      width_px,
      height_px,
      duration_ms,
      file_size_bytes,
    } = req.body;

    // If upload route attached an uploadResult, prefer that (integration)
    if (!file_url && req.uploadResult) {
      file_url = req.uploadResult.file_url;
      thumbnail_url = req.uploadResult.thumbnail_url || thumbnail_url;
      format = req.uploadResult.format || format;
      file_size_bytes = req.uploadResult.size || file_size_bytes;
    }

    // 🔍 validation
    if (category_id == 1 || category_id === '1') {
      const catDb = await sql.query`SELECT TOP 1 category_id FROM Channel_Categories`;
      if (catDb.recordset.length > 0) {
        category_id = catDb.recordset[0].category_id;
      }
    }

    if (
      !channel_id ||
      !category_id ||
      !title ||
      !file_url ||
      !thumbnail_url ||
      !format ||
      width_px === undefined ||
      height_px === undefined ||
      file_size_bytes === undefined
    ) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // normalize
    const normalizedFormat = format.toLowerCase().trim();
    const allowedFormats = ["gif", "webp", "apng", "mp4", "png", "jpg", "jpeg"];

    if (!allowedFormats.includes(normalizedFormat)) {
      return res.status(400).json({ error: "Invalid format" });
    }

    // numeric validation
    const width = parseInt(width_px);
    const height = parseInt(height_px);
    const size = parseInt(file_size_bytes);
    const duration = duration_ms ? parseInt(duration_ms) : null;

    if (!Number.isInteger(width) || !Number.isInteger(height) || !Number.isInteger(size)) {
      return res.status(400).json({ error: "Invalid numeric values" });
    }

    if (duration_ms && !Number.isInteger(duration)) {
      return res.status(400).json({ error: "Invalid duration_ms" });
    }

    // 🔐 verify channel ownership
    const channelCheck = await sql.query`
      SELECT channel_id FROM Channels
      WHERE channel_id = ${channel_id} AND user_id = ${user_id}
    `;

    if (channelCheck.recordset.length === 0) {
      return res.status(403).json({ error: "Unauthorized channel access" });
    }

    // 📦 insert asset
    const result = await sql.query`
      INSERT INTO Assets (
        channel_id, category_id, title, file_url, thumbnail_url,
        format, status, processing_error, width_px, height_px,
        duration_ms, file_size_bytes, published_at
      )
      OUTPUT INSERTED.asset_id
      VALUES (
        ${channel_id}, ${category_id}, ${title}, ${file_url}, ${thumbnail_url},
        ${normalizedFormat}, ${"published"}, ${null}, ${width}, ${height},
        ${duration}, ${size}, GETUTCDATE()
      )
    `;

    res.json({
      message: "Asset created 🚀",
      asset_id: result.recordset[0].asset_id
    });

  } catch (err) {
    console.error("❌ Asset Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// 🎯 GET MY ASSETS (REST UPGRADE)
const getMyAssets = async (req, res) => {
  try {
    const user_id = req.user.user_id;

    const result = await sql.query`
      SELECT 
        a.asset_id,
        a.title,
        a.file_url,
        a.thumbnail_url,
        a.format,
        a.status,
        a.created_at,
        c.handle AS channel_handle
      FROM Assets a
      INNER JOIN Channels c ON a.channel_id = c.channel_id
      WHERE c.user_id = ${user_id}
      ORDER BY a.created_at DESC
    `;

    res.json(result.recordset);

  } catch (err) {
    console.error("❌ Get Assets Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// 🎯 GET SHARE FILE (CONVERT GIF TO MP4)
const getShareFile = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await sql.query`
      SELECT file_url, format, title FROM Assets WHERE asset_id = ${id}
    `;

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: "Asset not found" });
    }

    const { file_url, format, title } = result.recordset[0];

    // If it's a GIF, convert it to MP4 for optimal WhatsApp sharing
    if (format.toLowerCase() === 'gif') {
      console.log(`🎬 Converting GIF to MP4 for asset ${id}...`);
      
      const response = await fetch(file_url);
      if (!response.ok) throw new Error("Failed to fetch sticker from storage");
      
      const buffer = Buffer.from(await response.arrayBuffer());
      const mp4Buffer = await convertGifToMp4(buffer, id.slice(0, 8));

      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Disposition', `attachment; filename="${title || 'sticker'}.mp4"`);
      return res.send(mp4Buffer);
    }

    // Otherwise, redirect to original file or serve original
    res.redirect(file_url);

  } catch (err) {
    console.error("❌ Share File Error:", err);
    res.status(500).json({ error: "Failed to process file for sharing" });
  }
};

module.exports = { createAsset, getMyAssets, getShareFile };