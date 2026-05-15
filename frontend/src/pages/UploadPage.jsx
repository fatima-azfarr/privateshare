// pages/UploadPage.jsx — Encrypts file with AES, then encrypts AES key with recipient's RSA public key

import React, { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { getLinkInfo, uploadEncryptedFile } from "../utils/api";
import { generateAESKey, encryptFile, encryptAESKeyWithPublicKey, importPublicKey, formatBytes } from "../utils/crypto";
import Alert from "../components/Alert";
import ProgressBar from "../components/ProgressBar";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const UploadPage = () => {
  const { linkId } = useParams();
  const fileInputRef = useRef(null);

  const [linkInfo, setLinkInfo] = useState(null);
  const [linkError, setLinkError] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState(0);
  const [alertMsg, setAlertMsg] = useState("");
  const [fileError, setFileError] = useState("");

  useEffect(() => {
    const loadLink = async () => {
      try {
        const info = await getLinkInfo(linkId);
        if (info.hasFile) {
          setLinkError("A file has already been uploaded to this link.");
          return;
        }
        if (!info.publicKey) {
          setLinkError("This link has no public key. It may be invalid.");
          return;
        }
        setLinkInfo(info);
      } catch (err) {
        setLinkError(err.response?.data?.error || "This link is invalid or has expired.");
      }
    };
    loadLink();
  }, [linkId]);

  const handleFileSelect = (file) => {
    setFileError("");
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      setFileError(`File too large. Maximum size is ${formatBytes(MAX_FILE_SIZE)}.`);
      return;
    }
    if (file.size === 0) {
      setFileError("Cannot upload an empty file.");
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setStatus("encrypting");
    setProgress(0);
    setAlertMsg("");

    try {
      // 1. Generate a fresh AES-256 key
      const aesKey = await generateAESKey();

      // 2. Encrypt the file with AES key
      const { encryptedBlob, ivBase64 } = await encryptFile(selectedFile, aesKey);

      // 3. Import recipient's RSA public key from link info
      const recipientPublicKey = await importPublicKey(linkInfo.publicKey);

      // 4. Encrypt the AES key with recipient's RSA public key
      const encryptedAESKey = await encryptAESKeyWithPublicKey(aesKey, recipientPublicKey);

      setStatus("uploading");
      setProgress(0);

      // 5. Upload encrypted file + encrypted AES key to server
      await uploadEncryptedFile(
        linkId,
        encryptedBlob,
        ivBase64,
        selectedFile.name,
        selectedFile.type || "application/octet-stream",
        encryptedAESKey,
        (pct) => setProgress(pct)
      );

      setStatus("done");
    } catch (err) {
      console.error("Upload error:", err);
      setAlertMsg(err.response?.data?.error || "Upload failed. Please try again.");
      setStatus("error");
    }
  };

  if (linkError) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 animate-fade-in">
        <Alert type="error" title="Link unavailable" message={linkError} />
      </div>
    );
  }

  if (!linkInfo) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 text-center">
        <div className="font-mono text-sm" style={{ color: "#4a5568" }}>Loading link…</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-14 animate-slide-up">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-2" style={{ color: "#e2e8f0" }}>Secure File Upload</h1>
        <p className="text-sm" style={{ color: "#718096" }}>
          File is encrypted with AES-256-GCM. The AES key is then encrypted with the recipient's RSA public key.
        </p>
      </div>

      <div className="rounded-xl p-4 mb-6 flex gap-4 flex-wrap" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
        <MetaItem label="Link ID" value={linkId.slice(0, 8) + "…"} />
        <MetaItem label="Expires" value={new Date(linkInfo.expiresAt).toLocaleString()} />
        <MetaItem label="Encryption" value="AES-256-GCM + RSA-2048" accent />
        {linkInfo.oneTimeDownload && <MetaItem label="Mode" value="One-time download" accent />}
      </div>

      {status === "done" ? (
        <Alert type="success" title="Upload complete!" message="The file is encrypted and stored. Only the recipient's private key can decrypt it." />
      ) : (
        <>
          <div
            className={`drop-zone rounded-xl p-10 text-center cursor-pointer mb-4 ${dragOver ? "drag-over" : ""}`}
            style={{ border: `2px dashed ${selectedFile ? "#00d4aa" : "#1e2433"}`, background: selectedFile ? "rgba(0,212,170,0.04)" : "#0f1117" }}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => handleFileSelect(e.target.files[0])} />
            {selectedFile ? (
              <div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3" style={{ background: "rgba(0,212,170,0.1)", color: "#00d4aa" }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                  </svg>
                </div>
                <p className="font-mono text-sm font-medium mb-1" style={{ color: "#e2e8f0" }}>{selectedFile.name}</p>
                <p className="text-xs" style={{ color: "#718096" }}>{formatBytes(selectedFile.size)}</p>
                <p className="text-xs mt-2" style={{ color: "#4a5568" }}>Click to change file</p>
              </div>
            ) : (
              <div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3" style={{ background: "#1e2433", color: "#4a5568" }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" />
                    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
                  </svg>
                </div>
                <p className="text-sm mb-1" style={{ color: "#718096" }}>Drop your file here or click to browse</p>
                <p className="text-xs" style={{ color: "#4a5568" }}>Max 10 MB</p>
              </div>
            )}
          </div>

          {fileError && <Alert type="error" message={fileError} className="mb-4" />}
          {status === "error" && alertMsg && <Alert type="error" message={alertMsg} className="mb-4" />}

          {(status === "encrypting" || status === "uploading") && (
            <div className="mb-4 rounded-xl p-4" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
              {status === "encrypting" ? (
                <div className="flex items-center gap-3">
                  <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                  <span className="font-mono text-sm" style={{ color: "#00d4aa" }}>Encrypting file + wrapping AES key with RSA…</span>
                </div>
              ) : (
                <ProgressBar progress={progress} label="Uploading encrypted data" />
              )}
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={!selectedFile || ["encrypting", "uploading"].includes(status)}
            className="w-full py-3 rounded-lg font-mono text-sm font-medium transition-all duration-200"
            style={{
              background: !selectedFile || ["encrypting", "uploading"].includes(status) ? "#1e2433" : "#00d4aa",
              color: !selectedFile || ["encrypting", "uploading"].includes(status) ? "#4a5568" : "#0a0c10",
              cursor: !selectedFile || ["encrypting", "uploading"].includes(status) ? "not-allowed" : "pointer",
            }}
          >
            {status === "encrypting" ? "Encrypting…" : status === "uploading" ? `Uploading… ${progress}%` : "🔒 Encrypt & Upload"}
          </button>

          <p className="text-center text-xs mt-3" style={{ color: "#4a5568" }}>
            AES-256-GCM file encryption · RSA-2048 key wrapping · Zero knowledge
          </p>
        </>
      )}
    </div>
  );
};

const MetaItem = ({ label, value, accent }) => (
  <div>
    <p className="font-mono text-xs mb-0.5" style={{ color: "#4a5568" }}>{label}</p>
    <p className="font-mono text-xs font-medium" style={{ color: accent ? "#00d4aa" : "#e2e8f0" }}>{value}</p>
  </div>
);

export default UploadPage;
