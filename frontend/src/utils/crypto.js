// utils/crypto.js — AES-256-GCM + RSA-OAEP encryption using Web Crypto API

// ── AES-256-GCM ──────────────────────────────────────────────────────────────

export const generateAESKey = async () => {
  return window.crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
};

export const exportAESKeyToBase64 = async (key) => {
  const raw = await window.crypto.subtle.exportKey("raw", key);
  return arrayBufferToBase64(raw);
};

export const importAESKeyFromBase64 = async (base64Key) => {
  const raw = base64ToArrayBuffer(base64Key);
  return window.crypto.subtle.importKey(
    "raw", raw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
  );
};

export const encryptFile = async (file, key) => {
  const fileBuffer = await file.arrayBuffer();
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv }, key, fileBuffer
  );
  return {
    encryptedBlob: new Blob([encryptedBuffer], { type: "application/octet-stream" }),
    ivBase64: arrayBufferToBase64(iv.buffer),
  };
};

export const decryptFile = async (encryptedBuffer, key, ivBase64, mimeType) => {
  const iv = base64ToArrayBuffer(ivBase64);
  const decryptedBuffer = await window.crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(iv) }, key, encryptedBuffer
  );
  return new Blob([decryptedBuffer], { type: mimeType || "application/octet-stream" });
};

// ── RSA-OAEP ─────────────────────────────────────────────────────────────────

// Generate RSA public/private key pair
export const generateRSAKeyPair = async () => {
  return window.crypto.subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt"]
  );
};

// Export public key to base64 (safe to share)
export const exportPublicKey = async (publicKey) => {
  const exported = await window.crypto.subtle.exportKey("spki", publicKey);
  return arrayBufferToBase64(exported);
};

// Export private key to base64 (keep secret)
export const exportPrivateKey = async (privateKey) => {
  const exported = await window.crypto.subtle.exportKey("pkcs8", privateKey);
  return arrayBufferToBase64(exported);
};

// Import public key from base64
export const importPublicKey = async (base64Key) => {
  const raw = base64ToArrayBuffer(base64Key);
  return window.crypto.subtle.importKey(
    "spki", raw,
    { name: "RSA-OAEP", hash: "SHA-256" },
    false, ["encrypt"]
  );
};

// Import private key from base64
export const importPrivateKey = async (base64Key) => {
  const raw = base64ToArrayBuffer(base64Key);
  return window.crypto.subtle.importKey(
    "pkcs8", raw,
    { name: "RSA-OAEP", hash: "SHA-256" },
    false, ["decrypt"]
  );
};

// Encrypt AES key with recipient's RSA public key
export const encryptAESKeyWithPublicKey = async (aesKey, publicKey) => {
  const rawAESKey = await window.crypto.subtle.exportKey("raw", aesKey);
  const encryptedKey = await window.crypto.subtle.encrypt(
    { name: "RSA-OAEP" }, publicKey, rawAESKey
  );
  return arrayBufferToBase64(encryptedKey);
};

// Decrypt AES key with recipient's RSA private key
export const decryptAESKeyWithPrivateKey = async (encryptedAESKeyBase64, privateKey) => {
  const encryptedBuffer = base64ToArrayBuffer(encryptedAESKeyBase64);
  const rawAESKey = await window.crypto.subtle.decrypt(
    { name: "RSA-OAEP" }, privateKey, encryptedBuffer
  );
  return window.crypto.subtle.importKey(
    "raw", rawAESKey, { name: "AES-GCM", length: 256 }, false, ["decrypt"]
  );
};

// ── Helpers ───────────────────────────────────────────────────────────────────

export const arrayBufferToBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

export const base64ToArrayBuffer = (base64) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

export const formatBytes = (bytes) => {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

// Keep old name as alias for backward compatibility
export const generateKey = generateAESKey;
export const exportKeyToBase64 = exportAESKeyToBase64;
export const importKeyFromBase64 = importAESKeyFromBase64;
