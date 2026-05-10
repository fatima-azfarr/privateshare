// controllers/linkController.js — Handles creation and validation of upload links

const { v4: uuidv4 } = require("uuid");
const EncryptedFile = require("../models/EncryptedFile");

/**
 * POST /api/links/create
 * Creates a new secure upload link.
 * The encryption key is NEVER sent to or stored on the server.
 */
const createLink = async (req, res, next) => {
  try {
    const { expiryHours = 24, oneTimeDownload = false } = req.body;

    // Validate expiry range (1 hour to 7 days)
    const expiry = parseInt(expiryHours, 10);
    if (isNaN(expiry) || expiry < 1 || expiry > 168) {
      return res.status(400).json({
        error: "Expiry must be between 1 and 168 hours (7 days).",
      });
    }

    // Generate a unique link ID
    const linkId = uuidv4();

    // Calculate expiration timestamp
    const expiresAt = new Date(Date.now() + expiry * 60 * 60 * 1000);

    // Create a placeholder record — file will be populated on upload
    const record = new EncryptedFile({
      linkId,
      originalName: "pending",
      mimeType: "application/octet-stream",
      fileSize: 0,
      encryptedFilePath: "",
      iv: "",
      expiresAt,
      oneTimeDownload: Boolean(oneTimeDownload),
      hasFile: false,
    });

    await record.save();

    res.status(201).json({
      linkId,
      expiresAt,
      oneTimeDownload: record.oneTimeDownload,
      message: "Secure upload link created successfully.",
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/links/:linkId
 * Returns metadata about a link (without exposing file path).
 */
const getLinkInfo = async (req, res, next) => {
  try {
    const { linkId } = req.params;

    const record = await EncryptedFile.findOne({ linkId });

    if (!record) {
      return res.status(404).json({ error: "Link not found or has expired." });
    }

    // Check if link has expired
    if (new Date() > record.expiresAt) {
      return res.status(410).json({ error: "This link has expired." });
    }

    // Check if one-time link was already used
    if (record.oneTimeDownload && record.downloaded) {
      return res.status(410).json({ error: "This one-time link has already been used." });
    }

    res.json({
      linkId: record.linkId,
      hasFile: record.hasFile,
      originalName: record.hasFile ? record.originalName : null,
      mimeType: record.hasFile ? record.mimeType : null,
      fileSize: record.hasFile ? record.fileSize : null,
      expiresAt: record.expiresAt,
      oneTimeDownload: record.oneTimeDownload,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { createLink, getLinkInfo };
