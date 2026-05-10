const mongoose = require("mongoose");

const encryptedFileSchema = new mongoose.Schema(
  {
    linkId: { type: String, required: true, unique: true, index: true },
    originalName: { type: String, required: true, maxlength: 255 },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    encryptedFilePath: { type: String, default: "" },
    iv: { type: String, default: "" },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    oneTimeDownload: { type: Boolean, default: false },
    downloaded: { type: Boolean, default: false },
    hasFile: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EncryptedFile", encryptedFileSchema);
