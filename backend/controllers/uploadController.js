const fs = require("fs/promises");
const path = require("path");
const streamifier = require("streamifier");
const cloudinary = require("cloudinary").v2;

// configure cloudinary
if (process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

const ALLOWED = ["gif", "webp", "apng", "mp4", "jpg", "jpeg", "png"];
const MAX_BYTES = 10 * 1024 * 1024;

// 🔐 safer format detection
const getFormat = (file) => {
  const mime = file.mimetype;

  if (mime.includes("gif")) return "gif";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("png")) return "png";
  if (mime.includes("video")) return "mp4";
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";

  return null;
};

const uploadFile = async (req, res) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    if (file.size > MAX_BYTES) {
      return res.status(400).json({ error: "File too large" });
    }

    const format = getFormat(file);

    if (!format || !ALLOWED.includes(format)) {
      return res.status(400).json({ error: "Invalid file format" });
    }

    // ☁️ CLOUDINARY UPLOAD
    if (process.env.CLOUDINARY_CLOUD_NAME) {
      const resourceType = format === "mp4" ? "video" : "image";

      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: resourceType,
          folder: "stickertube/assets", // 🔥 organized storage
        },
        (error, result) => {
          if (error) {
            console.error("❌ Cloudinary error:", error);
            return res.status(500).json({ error: "Upload failed" });
          }

          return res.json({
            file_url: result.secure_url,
            thumbnail_url: result.secure_url,
            format,
            size: file.size,
          });
        }
      );

      streamifier.createReadStream(file.buffer).pipe(uploadStream);
      return;
    }

    // 💾 LOCAL STORAGE
    const subfolder = req.query.folder || ""; // ✨ Support optional subfolder
    const uploadsDir = path.join(process.cwd(), "uploads");
    const targetDir = subfolder ? path.join(uploadsDir, subfolder) : uploadsDir;

    try {
      await fs.mkdir(targetDir, { recursive: true });
    } catch (err) {
      console.error("❌ Failed to create target dir:", err);
    }

    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${format}`;
    const target = path.join(targetDir, safeName);

    await fs.writeFile(target, file.buffer);

    const base = process.env.BASE_URL || "";
    const displayPath = subfolder ? `uploads/${subfolder}/${safeName}` : `uploads/${safeName}`;
    const fileUrl = base
      ? `${base.replace(/\/$/, "")}/${displayPath}`
      : `/${displayPath}`;

    return res.json({
      file_url: fileUrl,
      thumbnail_url: fileUrl,
      format,
      size: file.size,
    });

  } catch (err) {
    console.error("❌ Upload Error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { uploadFile };