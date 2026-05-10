const express = require('express');
const path = require('path');
const fs = require('fs');
const { getLink } = require('../src/store');

const router = express.Router();
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

router.get('/:token/:fileId', (req, res) => {
  const { token, fileId } = req.params;
  if (!/^[0-9a-f-]{36}$/.test(token) || !/^[0-9a-f-]{36}$/.test(fileId))
    return res.status(400).json({ error: 'Invalid token or file ID.' });
  const record = getLink(token);
  if (!record) return res.status(404).json({ error: 'Link not found.' });
  const fileRecord = record.files.find(f => f.fileId === fileId);
  if (!fileRecord) return res.status(404).json({ error: 'File not found.' });
  const filePath = path.join(UPLOAD_DIR, token, `${fileId}.enc`);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File data not found on disk.' });
  res.setHeader('X-Encryption-IV', fileRecord.iv);
  res.setHeader('X-Original-Filename', encodeURIComponent(fileRecord.originalName));
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${fileId}.enc"`);
  res.setHeader('Content-Length', fs.statSync(filePath).size);
  const stream = fs.createReadStream(filePath);
  stream.pipe(res);
  stream.on('error', () => res.status(500).end());
});

module.exports = router;
