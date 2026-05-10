// utils/crypto.js — Client-side AES-256-GCM encryption/decryption
// The encryption key NEVER leaves the browser.

/**
 * Generates a new AES-256-GCM encryption key using the Web Crypto API.
 * @returns {Promise<CryptoKey>}
 */
export const generateKey = async () => {
  return window.crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true, // extractable — so we can export it for the URL fragment
    ["encrypt", "decrypt"]
  );
};

/**
 * Exports a CryptoKey to a URL-safe base64 string.
 * @param {CryptoKey} key
 * @returns {Promise<string>} base64url-encoded key
 */
export const exportKeyToBase64 = async (key) => {
  const raw = await window.crypto.subtle.exportKey("raw", key);
  return arrayBufferToBase64(raw);
};

/**
 * Imports a base64url key string back into a CryptoKey.
 * @param {string} base64Key
 * @returns {Promise<CryptoKey>}
 */
export const importKeyFromBase64 = async (base64Key) => {
  const raw = base64ToArrayBuffer(base64Key);
  return window.crypto.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM", length: 256 },
    false, // not extractable when importing
    ["encrypt", "decrypt"]
  );
};

/**
 * Encrypts a file using AES-256-GCM.
 * @param {File} file — The raw file to encrypt
 * @param {CryptoKey} key — The AES-256-GCM key
 * @returns {Promise<{ encryptedBlob: Blob, ivBase64: string }>}
 */
export const encryptFile = async (file, key) => {
  // Read file as ArrayBuffer
  const fileBuffer = await file.arrayBuffer();

  // Generate a random 12-byte IV (recommended for AES-GCM)
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  // Encrypt the file bytes
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    fileBuffer
  );

  // Return encrypted blob and base64-encoded IV
  return {
    encryptedBlob: new Blob([encryptedBuffer], { type: "application/octet-stream" }),
    ivBase64: arrayBufferToBase64(iv.buffer),
  };
};

/**
 * Decrypts an encrypted file blob using AES-256-GCM.
 * @param {ArrayBuffer} encryptedBuffer — The downloaded encrypted bytes
 * @param {CryptoKey} key — The AES-256-GCM key
 * @param {string} ivBase64 — The IV as base64 string (from response header)
 * @param {string} mimeType — Original file MIME type
 * @returns {Promise<Blob>} — The decrypted file as a Blob
 */
export const decryptFile = async (encryptedBuffer, key, ivBase64, mimeType) => {
  const iv = base64ToArrayBuffer(ivBase64);

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(iv) },
    key,
    encryptedBuffer
  );

  return new Blob([decryptedBuffer], { type: mimeType || "application/octet-stream" });
};

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Converts an ArrayBuffer to a base64 string.
 */
export const arrayBufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

/**
 * Converts a base64 string back to an ArrayBuffer.
 */
export const base64ToArrayBuffer = (base64) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

/**
 * Formats bytes into a human-readable string (e.g., "4.2 MB").
 */
export const formatBytes = (bytes) => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};
