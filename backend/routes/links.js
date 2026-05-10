const express = require('express');
const { v4: uuidv4 } = require('uuid');
const rateLimit = require('express-rate-limit');
const { createLink, getLink, getAllLinks, deleteLink, isLinkValid } = require('../src/store');

const router = express.Router();

const createLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });

router.post('/', createLimiter, (req, res) => {
  const { label, expiryHours = 24, maxUses = 1 } = req.body;
  const parsedExpiry = Math.min(Math.max(parseInt(expiryHours) || 24, 1), 168);
  const parsedMaxUses = Math.min(Math.max(parseInt(maxUses) || 1, 1), 10);
  const id = uuidv4();
  const expiresAt = Date.now() + parsedExpiry * 60 * 60 * 1000;
  const record = createLink({ id, label, expiresAt, maxUses: parsedMaxUses });
  res.status(201).json({
    id: record.id,
    label: record.label,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
    maxUses: record.maxUses,
    uploadUrl: `${req.headers.origin || ''}/upload.html?token=${record.id}`
  });
});

router.get('/', (req, res) => {
  const links = getAllLinks().map(r => ({
    id: r.id, label: r.label, createdAt: r.createdAt,
    expiresAt: r.expiresAt, maxUses: r.maxUses,
    useCount: r.useCount, fileCount: r.files.length, valid: isLinkValid(r)
  }));
  res.json(links);
});

router.get('/:id', (req, res) => {
  const record = getLink(req.params.id);
  if (!record) return res.status(404).json({ error: 'Link not found.' });
  res.json({
    id: record.id, label: record.label, createdAt: record.createdAt,
    expiresAt: record.expiresAt, maxUses: record.maxUses,
    useCount: record.useCount, valid: isLinkValid(record),
    files: record.files.map(f => ({
      fileId: f.fileId, originalName: f.originalName,
      size: f.size, iv: f.iv, uploadedAt: f.uploadedAt
    }))
  });
});

router.delete('/:id', (req, res) => {
  const existed = deleteLink(req.params.id);
  if (!existed) return res.status(404).json({ error: 'Link not found.' });
  res.json({ message: 'Link deleted.' });
});

module.exports = router;
