const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const { S3Client } = require('@aws-sdk/client-s3');
const multerS3 = require('multer-s3');
require('dotenv').config();

// Check for required environment variables
const requiredEnv = ['AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_S3_BUCKET_NAME'];
const missingEnv = requiredEnv.filter(key => !process.env[key]);

let storage;
if (missingEnv.length > 0) {
  console.error(`❌ AWS S3 Configuration Error: Missing environment variables: ${missingEnv.join(', ')}`);
  storage = null;
} else {
  // S3 Client configuration
  const s3 = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });

  // Multer S3 config
  storage = multerS3({
    s3: s3,
    bucket: process.env.AWS_S3_BUCKET_NAME,
    contentType: multerS3.AUTO_CONTENT_TYPE,
    metadata: function (req, file, cb) {
      cb(null, { fieldName: file.fieldname });
    },
    key: function (req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueName = `stickers/${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
      cb(null, uniqueName);
    }
  });
}

const fileFilter = (req, file, cb) => {
  const allowed = ['.gif', '.webp', '.png', '.mp4', '.jpg', '.jpeg'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type'), false);
  }
};

const upload = storage ? multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
}) : null;

// POST /api/upload (authenticated)
router.post('/', verifyToken, (req, res, next) => {
  if (!upload) {
    return res.status(500).json({ error: 'AWS S3 is not configured on the server. Check your .env file.' });
  }
  upload.single('file')(req, res, (err) => {
    if (err) {
      console.error('❌ Multer Error:', err);
      return res.status(400).json({ error: err.message });
    }
    next();
  });
}, (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');
    const formatMap = { jpg: 'png', jpeg: 'png', png: 'png', gif: 'gif', webp: 'webp', mp4: 'mp4' };

    res.json({
      file_url: req.file.location,
      thumbnail_url: req.file.location,
      format: formatMap[ext] || ext,
      size: req.file.size,
    });
  } catch (err) {
    console.error('❌ Upload Error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
