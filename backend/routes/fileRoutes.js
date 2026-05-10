// routes/fileRoutes.js

const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { uploadFile, downloadFile } = require("../controllers/fileController");

// Ensure upload directory exists
const uploadDir = path.join(__dirname, "..", process.env.UPLOAD_DIR || "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// ── Multer Configuration ──────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Use linkId + timestamp as filename (content is already encrypted)
    const uniqueName = `${req.params.linkId}_${Date.now()}.enc`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 10 * 1024 * 1024, // 10MB default
  },
  fileFilter: (req, file, cb) => {
    // Accept any binary/octet-stream (encrypted files are always this type)
    cb(null, true);
  },
});

// Handle multer errors gracefully
const handleUpload = (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ error: "File too large. Maximum size is 10MB." });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    }
    if (err) return next(err);
    next();
  });
};

// POST /api/files/upload/:linkId — upload an encrypted file
router.post("/upload/:linkId", handleUpload, uploadFile);

// GET /api/files/download/:linkId — download the encrypted file
router.get("/download/:linkId", downloadFile);

module.exports = router;
