const mongoose = require("mongoose");

const encryptedFileSchema = new mongoose.Schema(
  {
    linkId: { type: String, required: true, unique: true, index: true },
    originalName: { type: String, required: true, maxlength: 255 },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    encryptedFilePath: { type: String, default: "" },
    iv: { type: String, default: "" },

    // RSA-OAEP encrypted AES key — only recipient's private key can decrypt this
    encryptedAESKey: { type: String, default: "" },

    // Recipient's RSA public key — stored so sender can encrypt the AES key
    publicKey: { type: String, default: "" },

    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    oneTimeDownload: { type: Boolean, default: false },
    downloaded: { type: Boolean, default: false },
    hasFile: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EncryptedFile", encryptedFileSchema);
