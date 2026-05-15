// pages/DownloadPage.jsx — Downloads encrypted file, decrypts AES key with private key, decrypts file

import React, { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { getLinkInfo, downloadEncryptedFile } from "../utils/api";
import { importPrivateKey, decryptAESKeyWithPrivateKey, decryptFile, formatBytes } from "../utils/crypto";
import Alert from "../components/Alert";
import ProgressBar from "../components/ProgressBar";

const DownloadPage = () => {
  const { linkId } = useParams();
  const fileInputRef = useRef(null);

  const [linkInfo, setLinkInfo] = useState(null);
  const [linkError, setLinkError] = useState("");
  const [privateKeyFile, setPrivateKeyFile] = useState(null);
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState(0);
  const [alertMsg, setAlertMsg] = useState("");
  const [decryptedFileName, setDecryptedFileName] = useState("");

  useEffect(() => {
    const loadLink = async () => {
      try {
        const info = await getLinkInfo(linkId);
        setLinkInfo(info);
      } catch (err) {
        setLinkError(err.response?.data?.error || "This link is invalid or has expired.");
      }
    };
    loadLink();
  }, [linkId]);

  const handlePrivateKeySelect = (file) => {
    if (!file) return;
    setPrivateKeyFile(file);
    setAlertMsg("");
  };

  const handleDownloadAndDecrypt = async () => {
    if (!privateKeyFile) {
      setAlertMsg("Please select your private key file first.");
      return;
    }

    setStatus("downloading");
    setProgress(0);
    setAlertMsg("");

    try {
      // 1. Download encrypted file + encrypted AES key from server
      const { encryptedBuffer, iv, encryptedAESKey, originalName, mimeType } = await downloadEncryptedFile(linkId);
      setProgress(40);

      // 2. Read private key file
      const privateKeyB64 = await readFileAsText(privateKeyFile);
      setStatus("decrypting");

      // 3. Import private key
      const privateKey = await importPrivateKey(privateKeyB64.trim());
      setProgress(60);

      // 4. Decrypt AES key using private key
      const aesKey = await decryptAESKeyWithPrivateKey(encryptedAESKey, privateKey);
      setProgress(80);

      // 5. Decrypt file using AES key
      const decryptedBlob = await decryptFile(encryptedBuffer, aesKey, iv, mimeType);
      setProgress(100);

      // 6. Trigger browser download
      const url = URL.createObjectURL(decryptedBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = originalName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);

      setDecryptedFileName(originalName);
      setStatus("done");
    } catch (err) {
      console.error("Decrypt error:", err);
      if (err.name === "OperationError") {
        setAlertMsg("Decryption failed. Make sure you are using the correct private key file.");
      } else {
        setAlertMsg(err.response?.data?.error || "Download failed. Please try again.");
      }
      setStatus("error");
    }
  };

  // Helper to read file as text
  const readFileAsText = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsText(file);
    });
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

  if (!linkInfo.hasFile) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 animate-fade-in">
        <Alert type="warning" title="Waiting for upload" message="No file has been uploaded to this link yet." />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-14 animate-slide-up">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-2" style={{ color: "#e2e8f0" }}>Download & Decrypt File</h1>
        <p className="text-sm" style={{ color: "#718096" }}>
          Upload your private key file to decrypt. The key never leaves your browser.
        </p>
      </div>

      {/* File info */}
      <div className="rounded-xl p-6 mb-6" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(0,212,170,0.1)", color: "#00d4aa" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <div>
            <p className="font-medium text-sm" style={{ color: "#e2e8f0" }}>{linkInfo.originalName}</p>
            <p className="text-xs mt-0.5" style={{ color: "#718096" }}>{formatBytes(linkInfo.fileSize)} · {linkInfo.mimeType}</p>
          </div>
        </div>
        <div className="flex gap-6 flex-wrap pt-4 border-t" style={{ borderColor: "#1e2433" }}>
          <MetaItem label="Expires" value={new Date(linkInfo.expiresAt).toLocaleString()} />
          <MetaItem label="Encryption" value="AES-256-GCM + RSA-2048" accent />
          {linkInfo.oneTimeDownload && <MetaItem label="Mode" value="One-time download" accent />}
        </div>
      </div>

      {/* Private key upload */}
      {status !== "done" && (
        <div className="rounded-xl p-5 mb-4" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
          <p className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: "#4a5568" }}>Your Private Key</p>
          <p className="text-sm mb-4" style={{ color: "#718096" }}>
            Select the <span className="font-mono" style={{ color: "#00d4aa" }}>privateshare_private.key</span> file you downloaded when generating your key pair.
          </p>
          <div
            className="rounded-lg p-4 text-center cursor-pointer transition-all duration-200"
            style={{ border: `2px dashed ${privateKeyFile ? "#00d4aa" : "#1e2433"}`, background: privateKeyFile ? "rgba(0,212,170,0.04)" : "#0a0c10" }}
            onClick={() => fileInputRef.current?.click()}
          >
            <input ref={fileInputRef} type="file" accept=".key" className="hidden" onChange={(e) => handlePrivateKeySelect(e.target.files[0])} />
            {privateKeyFile ? (
              <p className="font-mono text-sm" style={{ color: "#00d4aa" }}>✓ {privateKeyFile.name}</p>
            ) : (
              <p className="text-sm" style={{ color: "#4a5568" }}>Click to select your .key file</p>
            )}
          </div>
        </div>
      )}

      {linkInfo.oneTimeDownload && status === "idle" && (
        <Alert type="warning" title="One-time download" message="This link will be permanently destroyed after you download." className="mb-4" />
      )}

      {status === "error" && alertMsg && <Alert type="error" message={alertMsg} className="mb-4" />}

      {status === "done" && (
        <Alert type="success" title="File decrypted!" message={`"${decryptedFileName}" has been saved to your downloads.`} className="mb-4" />
      )}

      {(status === "downloading" || status === "decrypting") && (
        <div className="rounded-xl p-4 mb-4" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
          <div className="flex items-center gap-3 mb-3">
            <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00d4aa" strokeWidth="2">
              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
            <span className="font-mono text-sm" style={{ color: "#00d4aa" }}>
              {status === "downloading" ? "Downloading encrypted file…" : "Decrypting with private key…"}
            </span>
          </div>
          <ProgressBar progress={progress} />
        </div>
      )}

      {status !== "done" && (
        <button
          onClick={handleDownloadAndDecrypt}
          disabled={!privateKeyFile || ["downloading", "decrypting"].includes(status)}
          className="w-full py-3 rounded-lg font-mono text-sm font-medium transition-all duration-200 glow-accent"
          style={{
            background: !privateKeyFile || ["downloading", "decrypting"].includes(status) ? "#1e2433" : "#00d4aa",
            color: !privateKeyFile || ["downloading", "decrypting"].includes(status) ? "#4a5568" : "#0a0c10",
            cursor: !privateKeyFile || ["downloading", "decrypting"].includes(status) ? "not-allowed" : "pointer",
          }}
        >
          {status === "downloading" ? "Downloading…" : status === "decrypting" ? "Decrypting…" : "🔓 Download & Decrypt"}
        </button>
      )}

      <p className="text-center text-xs mt-3" style={{ color: "#4a5568" }}>
        RSA-2048 key decryption · AES-256-GCM file decryption · Private key never leaves browser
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
