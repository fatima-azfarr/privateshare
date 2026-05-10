# 🔒 PrivateShare — Zero-Knowledge Encrypted File Portal

A full-stack web application for secure, zero-knowledge file sharing. Files are encrypted in the browser using AES-256-GCM before upload. The server **never** sees plaintext data. The encryption key lives only in the URL fragment and is never transmitted.

---

## How It Works

```
Browser (Sender)                   Server                  Browser (Recipient)
     │                               │                             │
     │  1. Generate AES-256 key      │                             │
     │─────────────────────────────► │  POST /api/links/create     │
     │  ◄── linkId returned ──────── │                             │
     │                               │                             │
     │  2. Encrypt file with key     │                             │
     │     (entirely in browser)     │                             │
     │─────────────────────────────► │  POST /api/files/upload     │
     │     Sends: encrypted blob     │  Stores: encrypted blob     │
     │             + IV              │           + IV only         │
     │  (key stays in URL #fragment) │  (KEY NEVER SEEN)           │
     │                               │                             │
     │                               │ ◄─── GET /api/files/download│
     │                               │  Sends: encrypted blob + IV │
     │                               │                             │
     │                               │  3. Decrypt with key ───────│
     │                               │     (entirely in browser)   │
```

---

## Tech Stack

| Layer     | Technology                      |
|-----------|---------------------------------|
| Frontend  | React.js, Tailwind CSS, Axios   |
| Backend   | Node.js, Express.js             |
| Database  | MongoDB + Mongoose              |
| Crypto    | Web Crypto API (AES-256-GCM)    |
| Security  | Helmet, express-rate-limit      |
| Upload    | Multer                          |

---

## Project Structure

```
privateshare/
├── backend/
│   ├── controllers/
│   │   ├── linkController.js      # Create & validate links
│   │   └── fileController.js      # Upload & download encrypted files
│   ├── middleware/
│   │   └── errorHandler.js        # Global error handler
│   ├── models/
│   │   └── EncryptedFile.js       # MongoDB schema
│   ├── routes/
│   │   ├── linkRoutes.js
│   │   └── fileRoutes.js
│   ├── uploads/                   # Encrypted file storage (gitignored)
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── Alert.jsx          # Success/error/warning banners
    │   │   ├── Layout.jsx         # Navbar + footer wrapper
    │   │   └── ProgressBar.jsx    # Upload progress display
    │   ├── pages/
    │   │   ├── HomePage.jsx       # Landing page
    │   │   ├── CreateLinkPage.jsx # Generate upload link + key
    │   │   ├── UploadPage.jsx     # Encrypt & upload file
    │   │   ├── DownloadPage.jsx   # Download & decrypt file
    │   │   └── NotFoundPage.jsx   # 404
    │   ├── utils/
    │   │   ├── api.js             # Axios API wrapper
    │   │   └── crypto.js          # AES-256-GCM encrypt/decrypt
    │   ├── App.js
    │   └── index.js
    ├── package.json
    └── tailwind.config.js
```

---

## Setup Instructions

### Prerequisites

- Node.js v18+
- MongoDB (local or MongoDB Atlas)
- npm

---

### 1. Clone the Repository

```bash
git clone https://github.com/yourname/privateshare.git
cd privateshare
```

---

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your values
nano .env
```

**`.env` values:**

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/privateshare
MAX_FILE_SIZE=10485760
UPLOAD_DIR=uploads
DEFAULT_EXPIRY_HOURS=24
FRONTEND_URL=http://localhost:3000
```

```bash
# Create uploads directory
mkdir -p uploads

# Start backend
npm run dev
```

Backend runs at: `http://localhost:5000`

---

### 3. Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install

# Start frontend
npm start
```

Frontend runs at: `http://localhost:3000`

---

## API Reference

### Links

| Method | Endpoint                  | Description                    |
|--------|---------------------------|--------------------------------|
| POST   | `/api/links/create`       | Create a new upload link       |
| GET    | `/api/links/:linkId`      | Get link metadata              |

**POST `/api/links/create`**
```json
{
  "expiryHours": 24,
  "oneTimeDownload": false
}
```

---

### Files

| Method | Endpoint                       | Description                     |
|--------|--------------------------------|---------------------------------|
| POST   | `/api/files/upload/:linkId`    | Upload encrypted file           |
| GET    | `/api/files/download/:linkId`  | Download encrypted file         |

**Upload** uses `multipart/form-data` with fields:
- `file` — encrypted blob
- `iv` — base64 IV
- `originalName` — original filename
- `mimeType` — original MIME type

**Download** returns encrypted bytes with headers:
- `X-File-IV` — base64 IV for decryption
- `X-Original-Name` — URL-encoded original filename
- `X-Mime-Type` — original MIME type

---

## Security Model

| Concern                    | Implementation                              |
|----------------------------|---------------------------------------------|
| Encryption algorithm       | AES-256-GCM (authenticated encryption)      |
| IV size                    | 12 bytes (random, per file)                 |
| Key storage                | URL fragment only — never sent to server    |
| Server knowledge           | IV + encrypted blob only                    |
| One-time links             | File + DB record deleted after download     |
| Link expiry                | MongoDB TTL index auto-deletes records      |
| Rate limiting              | 100 req/15min global, 20 uploads/hour       |
| HTTP security headers      | Helmet middleware                           |
| File size limit            | 10MB (configurable via env)                 |

---

## Important Notes

- **Save your URLs** — the encryption key is in the URL fragment. If lost, the file cannot be decrypted by anyone, including the server.
- The `uploads/` directory should be added to `.gitignore`.
- For production, consider storing encrypted files in S3 or similar object storage.
- HTTPS is strongly recommended in production so URL fragments are protected.

---

## License

MIT
