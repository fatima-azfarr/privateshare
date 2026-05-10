const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const rateLimit = require('express-rate-limit');
const { getLink, isLinkValid, incrementUse, addFileToLink } = require('../src/store');

const router = express.Router();
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
const MAX_FILE_MB = parseInt(process.env.MAX_FILE_SIZE_MB) || 50;

const uploadLimiter = rateLimit({ windowMs: 60 * 1000, max: 10 });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const linkDir = path.join(UPLOAD_DIR, req.params.token);
    fs.mkdirSync(linkDir, { recursive: true });
    cb(null, linkDir);
  },
  filename: (req, file, cb) => { cb(null, `${uuidv4()}.enc`); }
});

const upload = multer({ storage, limits: { fileSize: MAX_FILE_MB * 1024 * 1024 } });

router.post('/:token', uploadLimiter, (req, res, next) => {
  const record = getLink(req.params.token);
  if (!record) return res.status(404).json({ error: 'Invalid or expired upload link.' });
  if (!isLinkValid(record)) return res.status(410).json({ error: 'Link expired or usage limit reached.' });
  next();
}, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file received.' });
  const iv = req.body.iv || '';
  const originalName = req.body.originalName || 'unknown';
  if (!iv) { fs.unlinkSync(req.file.path); return res.status(400).json({ error: 'Missing IV.' }); }
  const fileRecord = {
    fileId: path.basename(req.file.filename, '.enc'),
    storedPath: req.file.path,
    originalName, size: req.file.size, iv, uploadedAt: Date.now()
  };
  incrementUse(req.params.token);
  addFileToLink(req.params.token, fileRecord);
  res.status(201).json({ fileId: fileRecord.fileId, originalName, size: fileRecord.size, uploadedAt: fileRecord.uploadedAt });
});

module.exports = router;
