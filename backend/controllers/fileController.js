// controllers/fileController.js

const path = require("path");
const fs = require("fs");
const EncryptedFile = require("../models/EncryptedFile");

const uploadFile = async (req, res, next) => {
  try {
    const { linkId } = req.params;
    const record = await EncryptedFile.findOne({ linkId });

    if (!record) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: "Link not found or has expired." });
    }

    if (new Date() > record.expiresAt) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(410).json({ error: "This link has expired." });
    }

    if (record.hasFile) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(409).json({ error: "A file has already been uploaded to this link." });
    }

    const { iv, originalName, mimeType, encryptedAESKey } = req.body;

    if (!iv) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "IV is required." });
    }

    if (!encryptedAESKey) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "Encrypted AES key is required." });
    }

    if (!originalName || originalName.trim().length === 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "Original filename is required." });
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file was uploaded." });
    }

    const safeName = path.basename(originalName.trim()).slice(0, 255);

    record.originalName = safeName;
    record.mimeType = mimeType || "application/octet-stream";
    record.fileSize = req.file.size;
    record.encryptedFilePath = req.file.path;
    record.iv = iv;
    record.encryptedAESKey = encryptedAESKey; // RSA-encrypted AES key
    record.hasFile = true;

    await record.save();

    res.status(200).json({
      message: "File uploaded successfully.",
      linkId: record.linkId,
      expiresAt: record.expiresAt,
    });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(err);
  }
};

const downloadFile = async (req, res, next) => {
  try {
    const { linkId } = req.params;
    const record = await EncryptedFile.findOne({ linkId });

    if (!record) {
      return res.status(404).json({ error: "Link not found or has expired." });
    }

    if (new Date() > record.expiresAt) {
      return res.status(410).json({ error: "This link has expired." });
    }

    if (record.oneTimeDownload && record.downloaded) {
      return res.status(410).json({ error: "This one-time link has already been used." });
    }

    if (!record.hasFile) {
      return res.status(404).json({ error: "No file has been uploaded to this link yet." });
    }

    if (!fs.existsSync(record.encryptedFilePath)) {
      return res.status(404).json({ error: "Encrypted file not found on server." });
    }

    if (record.oneTimeDownload) {
      record.downloaded = true;
      await record.save();
    }

    // Send IV, encrypted AES key, and original name as headers
    res.setHeader("X-File-IV", record.iv);
    res.setHeader("X-Encrypted-AES-Key", record.encryptedAESKey);
    res.setHeader("X-Original-Name", encodeURIComponent(record.originalName));
    res.setHeader("X-Mime-Type", record.mimeType);
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Disposition", `attachment; filename="encrypted_${record.linkId}"`);

    const fileStream = fs.createReadStream(record.encryptedFilePath);
    fileStream.pipe(res);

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
