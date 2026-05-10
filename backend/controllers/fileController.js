// controllers/fileController.js — Handles encrypted file uploads and downloads

const path = require("path");
const fs = require("fs");
const EncryptedFile = require("../models/EncryptedFile");

// Allowed MIME types
const ALLOWED_TYPES = [
  "image/jpeg", "image/png", "image/gif", "image/webp",
  "application/pdf",
  "text/plain", "text/csv",
  "application/zip", "application/x-zip-compressed",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "video/mp4", "audio/mpeg",
  // Encrypted blob — browser sends as this type after encryption
  "application/octet-stream",
];

/**
 * POST /api/files/upload/:linkId
 * Receives the encrypted file blob + IV from the browser.
 * The raw file is NEVER seen by the server — only encrypted bytes arrive.
 */
const uploadFile = async (req, res, next) => {
  try {
    const { linkId } = req.params;

    // Find the link record
    const record = await EncryptedFile.findOne({ linkId });

    if (!record) {
      // Clean up uploaded temp file if record missing
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: "Link not found or has expired." });
    }

    // Check expiry
    if (new Date() > record.expiresAt) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(410).json({ error: "This link has expired." });
    }

    // Prevent re-uploading to same link
    if (record.hasFile) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(409).json({ error: "A file has already been uploaded to this link." });
    }

    // Validate required fields from request body
    const { iv, originalName, mimeType } = req.body;

    if (!iv) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "IV (initialization vector) is required." });
    }

    if (!originalName || originalName.trim().length === 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "Original filename is required." });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file was uploaded." });
    }

    // Sanitize the original name (strip path traversal attempts)
    const safeName = path.basename(originalName.trim()).slice(0, 255);

    // Update the record with file metadata
    record.originalName = safeName;
    record.mimeType = mimeType || "application/octet-stream";
    record.fileSize = req.file.size;
    record.encryptedFilePath = req.file.path;
    record.iv = iv;
    record.hasFile = true;

    await record.save();

    res.status(200).json({
      message: "File uploaded successfully.",
      linkId: record.linkId,
      expiresAt: record.expiresAt,
    });
  } catch (err) {
    // Clean up temp file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(err);
  }
};

/**
 * GET /api/files/download/:linkId
 * Returns the encrypted file blob along with the IV.
 * The server sends only encrypted bytes — it cannot decrypt them.
 */
const downloadFile = async (req, res, next) => {
  try {
    const { linkId } = req.params;

    const record = await EncryptedFile.findOne({ linkId });

    if (!record) {
      return res.status(404).json({ error: "Link not found or has expired." });
    }

    // Check expiry
    if (new Date() > record.expiresAt) {
      return res.status(410).json({ error: "This link has expired." });
    }

    // Check one-time download flag
    if (record.oneTimeDownload && record.downloaded) {
      return res.status(410).json({ error: "This one-time link has already been used." });
    }

    if (!record.hasFile) {
      return res.status(404).json({ error: "No file has been uploaded to this link yet." });
    }

    // Verify file exists on disk
    if (!fs.existsSync(record.encryptedFilePath)) {
      return res.status(404).json({ error: "Encrypted file not found on server." });
    }

    // Mark as downloaded BEFORE sending (prevents race conditions on one-time links)
    if (record.oneTimeDownload) {
      record.downloaded = true;
      await record.save();
    }

    // Send IV + original name as response headers so browser can decrypt
    res.setHeader("X-File-IV", record.iv);
    res.setHeader("X-Original-Name", encodeURIComponent(record.originalName));
    res.setHeader("X-Mime-Type", record.mimeType);
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="encrypted_${record.linkId}"`
    );

    // Stream the encrypted file to the client
    const fileStream = fs.createReadStream(record.encryptedFilePath);
    fileStream.pipe(res);

    // If one-time download, schedule file deletion after stream ends
    if (record.oneTimeDownload) {
      fileStream.on("end", async () => {
        try {
          fs.unlinkSync(record.encryptedFilePath);
          await EncryptedFile.deleteOne({ linkId });
        } catch (cleanupErr) {
          console.error("Cleanup error:", cleanupErr.message);
        }
      });
    }
  } catch (err) {
    next(err);
  }
};

module.exports = { uploadFile, downloadFile };
