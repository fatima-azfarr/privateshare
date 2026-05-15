// controllers/linkController.js

const { v4: uuidv4 } = require("uuid");
const EncryptedFile = require("../models/EncryptedFile");

/**
 * POST /api/links/create
 * Creates a new secure upload link.
 * Now accepts recipient's RSA public key.
 */
const createLink = async (req, res, next) => {
  try {
    const { expiryHours = 24, oneTimeDownload = false, publicKey } = req.body;

    // Validate expiry range
    const expiry = parseInt(expiryHours, 10);
    if (isNaN(expiry) || expiry < 1 || expiry > 168) {
      return res.status(400).json({
        error: "Expiry must be between 1 and 168 hours (7 days).",
      });
    }

    if (!publicKey) {
      return res.status(400).json({
        error: "RSA public key is required to create a link.",
      });
    }

    const linkId = uuidv4();
    const expiresAt = new Date(Date.now() + expiry * 60 * 60 * 1000);

    const record = new EncryptedFile({
      linkId,
      originalName: "pending",
      mimeType: "application/octet-stream",
      fileSize: 0,
      encryptedFilePath: "",
      iv: "",
      encryptedAESKey: "",
      publicKey, // store recipient's public key so sender can fetch it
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
 * Returns metadata + public key so sender can encrypt the AES key.
 */
const getLinkInfo = async (req, res, next) => {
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

    res.json({
      linkId: record.linkId,
      hasFile: record.hasFile,
      originalName: record.hasFile ? record.originalName : null,
      mimeType: record.hasFile ? record.mimeType : null,
      fileSize: record.hasFile ? record.fileSize : null,
      expiresAt: record.expiresAt,
      oneTimeDownload: record.oneTimeDownload,
      publicKey: record.publicKey, // sender needs this to encrypt AES key
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { createLink, getLinkInfo };
