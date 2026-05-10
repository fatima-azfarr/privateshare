// pages/DownloadPage.jsx — Downloads and decrypts the file client-side

import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { getLinkInfo, downloadEncryptedFile } from "../utils/api";
import { importKeyFromBase64, decryptFile, formatBytes } from "../utils/crypto";
import Alert from "../components/Alert";
import ProgressBar from "../components/ProgressBar";

const DownloadPage = () => {
  const { linkId } = useParams();

  const [linkInfo, setLinkInfo] = useState(null);
  const [linkError, setLinkError] = useState("");
  const [status, setStatus] = useState("idle"); // idle | downloading | decrypting | done | error
  const [progress, setProgress] = useState(0);
  const [alertMsg, setAlertMsg] = useState("");
  const [decryptedFileName, setDecryptedFileName] = useState("");

  // Load link info on mount
  useEffect(() => {
    const loadLink = async () => {
      try {
        const info = await getLinkInfo(linkId);
        setLinkInfo(info);
      } catch (err) {
        const msg = err.response?.data?.error || "This link is invalid or has expired.";
        setLinkError(msg);
      }
    };
    loadLink();
  }, [linkId]);

  const handleDownloadAndDecrypt = async () => {
    // Extract encryption key from URL fragment (#key=...)
    const fragment = window.location.hash;
    const keyBase64 = fragment.startsWith("#key=") ? fragment.slice(5) : null;

    if (!keyBase64) {
      setAlertMsg("Encryption key missing from URL. Please use the original download link.");
      setStatus("error");
      return;
    }

    setStatus("downloading");
    setProgress(0);
    setAlertMsg("");

    try {
      // 1. Download the encrypted file from the server
      const { encryptedBuffer, iv, originalName, mimeType } = await downloadEncryptedFile(linkId);
      setProgress(50);

      // 2. Decrypt the file in the browser
      setStatus("decrypting");

      const cryptoKey = await importKeyFromBase64(keyBase64);
      const decryptedBlob = await decryptFile(encryptedBuffer, cryptoKey, iv, mimeType);

      setProgress(100);

      // 3. Trigger browser file download
      const url = URL.createObjectURL(decryptedBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = originalName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      // Revoke object URL after a short delay
      setTimeout(() => URL.revokeObjectURL(url), 2000);

      setDecryptedFileName(originalName);
      setStatus("done");
    } catch (err) {
      console.error("Download/decrypt error:", err);

      // Check for decryption failure specifically
      if (err.name === "OperationError") {
        setAlertMsg("Decryption failed. The encryption key may be incorrect or the file may be corrupted.");
      } else {
        const msg = err.response?.data?.error || "Download failed. Please try again.";
        setAlertMsg(msg);
      }
      setStatus("error");
    }
  };

  // ── Link error state ─────────────────────────────────────────────────────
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

  // ── No file uploaded yet ──────────────────────────────────────────────────
  if (!linkInfo.hasFile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 animate-fade-in">
        <Alert
          type="warning"
          title="Waiting for upload"
          message="No file has been uploaded to this link yet. Share the upload URL with the sender."
        />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-14 animate-slide-up">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-2" style={{ color: "#e2e8f0" }}>
          Download & Decrypt File
        </h1>
        <p className="text-sm" style={{ color: "#718096" }}>
          The encrypted file will be downloaded and decrypted entirely in your browser.
        </p>
      </div>

      {/* ── File info card ── */}
      <div
        className="rounded-xl p-6 mb-6"
        style={{ background: "#0f1117", border: "1px solid #1e2433" }}
      >
        <div className="flex items-center gap-4 mb-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: "rgba(0,212,170,0.1)", color: "#00d4aa" }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <div>
            <p className="font-medium text-sm" style={{ color: "#e2e8f0" }}>{linkInfo.originalName}</p>
            <p className="text-xs mt-0.5" style={{ color: "#718096" }}>
              {formatBytes(linkInfo.fileSize)} · {linkInfo.mimeType}
            </p>
          </div>
        </div>

        <div className="flex gap-6 flex-wrap pt-4 border-t" style={{ borderColor: "#1e2433" }}>
          <MetaItem label="Expires" value={new Date(linkInfo.expiresAt).toLocaleString()} />
          {linkInfo.oneTimeDownload && (
            <MetaItem label="Mode" value="One-time download" accent />
          )}
        </div>
      </div>

      {/* ── One-time warning ── */}
      {linkInfo.oneTimeDownload && status === "idle" && (
        <Alert
          type="warning"
          title="One-time download"
          message="This link will be permanently destroyed after you download. Make sure you're ready."
          className="mb-4"
        />
      )}

      {/* ── Status messages ── */}
      {status === "error" && alertMsg && (
        <Alert type="error" message={alertMsg} className="mb-4" />
      )}

      {status === "done" && (
        <Alert
          type="success"
          title="File decrypted!"
          message={`"${decryptedFileName}" has been saved to your downloads.`}
          className="mb-4"
        />
      )}

      {/* ── Progress indicator ── */}
      {(status === "downloading" || status === "decrypting") && (
        <div className="rounded-xl p-4 mb-4" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
          {status === "downloading" ? (
            <div className="flex items-center gap-3 mb-3">
              <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              <span className="font-mono text-sm" style={{ color: "#00d4aa" }}>Downloading encrypted file…</span>
            </div>
          ) : (
            <div className="flex items-center gap-3 mb-3">
              <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              <span className="font-mono text-sm" style={{ color: "#00d4aa" }}>Decrypting in browser…</span>
            </div>
          )}
          <ProgressBar progress={progress} />
        </div>
      )}

      {/* ── Download button ── */}
      {status !== "done" && (
        <button
          onClick={handleDownloadAndDecrypt}
          disabled={["downloading", "decrypting"].includes(status)}
          className="w-full py-3 rounded-lg font-mono text-sm font-medium transition-all duration-200 glow-accent"
          style={{
            background: ["downloading", "decrypting"].includes(status) ? "#1e2433" : "#00d4aa",
            color: ["downloading", "decrypting"].includes(status) ? "#4a5568" : "#0a0c10",
            cursor: ["downloading", "decrypting"].includes(status) ? "not-allowed" : "pointer",
          }}
        >
          {status === "downloading" ? "Downloading…" :
           status === "decrypting" ? "Decrypting…" :
           "🔓 Download & Decrypt"}
        </button>
      )}

      <p className="text-center text-xs mt-3" style={{ color: "#4a5568" }}>
        Decrypted using AES-256-GCM · Key never sent to server
      </p>
    </div>
  );
};

const MetaItem = ({ label, value, accent }) => (
  <div>
    <p className="font-mono text-xs mb-0.5" style={{ color: "#4a5568" }}>{label}</p>
    <p className="font-mono text-xs font-medium" style={{ color: accent ? "#00d4aa" : "#e2e8f0" }}>{value}</p>
  </div>
);

export default DownloadPage;
