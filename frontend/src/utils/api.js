import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "";

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  timeout: 30000,
});

export const createLink = async (expiryHours, oneTimeDownload, publicKey) => {
  const res = await api.post("/links/create", { expiryHours, oneTimeDownload, publicKey });
  return res.data;
};

export const getLinkInfo = async (linkId) => {
  const res = await api.get(`/links/${linkId}`);
  return res.data;
};

export const uploadEncryptedFile = async (linkId, encryptedBlob, ivBase64, originalName, mimeType, encryptedAESKey, onProgress) => {
  const formData = new FormData();
  formData.append("file", encryptedBlob, `encrypted_${linkId}.enc`);
  formData.append("iv", ivBase64);
  formData.append("originalName", originalName);
  formData.append("mimeType", mimeType);
  formData.append("encryptedAESKey", encryptedAESKey);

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

export const downloadEncryptedFile = async (linkId) => {
  const res = await api.get(`/files/download/${linkId}`, { responseType: "arraybuffer" });
  const iv = res.headers["x-file-iv"];
  const encryptedAESKey = res.headers["x-encrypted-aes-key"];
  const originalName = decodeURIComponent(res.headers["x-original-name"] || "file");
  const mimeType = res.headers["x-mime-type"] || "application/octet-stream";
  return { encryptedBuffer: res.data, iv, encryptedAESKey, originalName, mimeType };
};

export default api;
