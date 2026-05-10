require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const linksRouter = require('../routes/links');
const uploadRouter = require('../routes/upload');
const downloadRouter = require('../routes/download');

const app = express();
const PORT = process.env.PORT || 3001;
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5500',
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type', 'X-Upload-Token']
}));
app.use(express.json());

app.use('/api/links', linksRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/download', downloadRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`\n🔒 PrivateShare backend running on http://localhost:${PORT}`);
  console.log(`   Upload dir : ${path.resolve(UPLOAD_DIR)}`);
  console.log(`   Frontend   : ${process.env.FRONTEND_URL || 'http://localhost:5500'}\n`);
});

module.exports = app;
