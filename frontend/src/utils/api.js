// utils/api.js — Axios wrapper for backend API calls

import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "";

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  timeout: 30000,
});

/**
 * Create a new secure upload link.
 * @param {number} expiryHours — How many hours before link expires
 * @param {boolean} oneTimeDownload — Whether link self-destructs after first download
 */
export const createLink = async (expiryHours, oneTimeDownload) => {
  const res = await api.post("/links/create", { expiryHours, oneTimeDownload });
  return res.data;
};

/**
 * Get metadata about an existing link.
 * @param {string} linkId
 */
export const getLinkInfo = async (linkId) => {
  const res = await api.get(`/links/${linkId}`);
  return res.data;
};

/**
 * Upload an encrypted file to a link.
 * @param {string} linkId
 * @param {Blob} encryptedBlob — The AES-GCM encrypted file blob
 * @param {string} ivBase64 — The IV as base64
 * @param {string} originalName — The original file name
 * @param {string} mimeType — The original MIME type
 * @param {Function} onProgress — Upload progress callback (0–100)
 */
export const uploadEncryptedFile = async (
  linkId,
  encryptedBlob,
  ivBase64,
  originalName,
  mimeType,
  onProgress
) => {
  const formData = new FormData();
  formData.append("file", encryptedBlob, `encrypted_${linkId}.enc`);
  formData.append("iv", ivBase64);
  formData.append("originalName", originalName);
  formData.append("mimeType", mimeType);

  const res = await api.post(`/files/upload/${linkId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const pct = Math.round((progressEvent.loaded / progressEvent.total) * 100);
        onProgress(pct);
      }
    },
  });

  return res.data;
};

/**
 * Download an encrypted file from a link.
 * Returns the raw ArrayBuffer and response headers.
 * @param {string} linkId
 */
export const downloadEncryptedFile = async (linkId) => {
  const res = await api.get(`/files/download/${linkId}`, {
    responseType: "arraybuffer",
  });

  // Extract metadata from response headers
  const iv = res.headers["x-file-iv"];
  const originalName = decodeURIComponent(res.headers["x-original-name"] || "file");
  const mimeType = res.headers["x-mime-type"] || "application/octet-stream";

  return {
    encryptedBuffer: res.data,
    iv,
    originalName,
    mimeType,
  };
};

export default api;
