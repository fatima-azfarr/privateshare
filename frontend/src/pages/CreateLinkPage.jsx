// pages/CreateLinkPage.jsx — Creates a secure upload link using recipient's public key

import React, { useState, useEffect } from "react";
import { createLink } from "../utils/api";
import Alert from "../components/Alert";

const CreateLinkPage = () => {
  const [expiryHours, setExpiryHours] = useState(24);
  const [oneTimeDownload, setOneTimeDownload] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [publicKey, setPublicKey] = useState(null);

  // Load public key from localStorage (saved during key generation)
  useEffect(() => {
    const key = localStorage.getItem("privateshare_public_key");
    setPublicKey(key);
  }, []);

  const handleCreate = async () => {
    setError(""); setResult(null); setLoading(true);
    try {
      // Send public key to server when creating the link
      const data = await createLink(expiryHours, oneTimeDownload, publicKey);
      const uploadUrl = `${window.location.origin}/upload/${data.linkId}`;
      const downloadUrl = `${window.location.origin}/download/${data.linkId}`;

      // Save to localStorage history
      const existing = JSON.parse(localStorage.getItem("privateshare_history") || "[]");
      localStorage.setItem("privateshare_history", JSON.stringify([{
        linkId: data.linkId, uploadUrl, downloadUrl,
        expiresAt: data.expiresAt, oneTimeDownload: data.oneTimeDownload,
        hasFile: false, fileName: null, createdAt: new Date().toISOString()
      }, ...existing].slice(0, 20)));

      setResult({ uploadUrl, downloadUrl, expiresAt: data.expiresAt });
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create link. Please try again.");
    } finally { setLoading(false); }
  };

  const copyToClipboard = async (text, key) => {
    try { await navigator.clipboard.writeText(text); } catch {
      const el = document.createElement("textarea"); el.value = text;
      document.body.appendChild(el); el.select();
      document.execCommand("copy"); document.body.removeChild(el);
    }
    setCopied(key); setTimeout(() => setCopied(""), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-14 animate-slide-up">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-2" style={{ color: "#e2e8f0" }}>Create Secure Upload Link</h1>
        <p className="text-sm" style={{ color: "#718096" }}>
          Your RSA public key is embedded in the link. Only your private key can decrypt files sent to you.
        </p>
      </div>

      {/* No public key warning */}
      {!publicKey && (
        <Alert type="warning" title="No key pair found!"
          message="You need to generate your RSA key pair first before creating a link."
          className="mb-4" />
      )}
      {!publicKey && (
        <a href="/keys" className="block w-full py-3 rounded-lg font-mono text-sm font-medium text-center mb-6 transition-all duration-200"
          style={{ background: "#00d4aa", color: "#0a0c10" }}>
          🔑 Generate Key Pair First →
        </a>
      )}

      {publicKey && (
        <>
          {/* Key status */}
          <div className="rounded-xl p-4 mb-6 flex items-center gap-3" style={{ background: "#0f1117", border: "1px solid rgba(0,212,170,0.2)" }}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "rgba(0,212,170,0.1)", color: "#00d4aa" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium" style={{ color: "#00d4aa" }}>RSA public key loaded</p>
              <p className="font-mono text-xs mt-0.5" style={{ color: "#4a5568" }}>{publicKey.slice(0, 40)}…</p>
            </div>
          </div>

          {/* Settings */}
          <div className="rounded-xl p-6 mb-6" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
            <h2 className="font-mono text-xs uppercase tracking-widest mb-5" style={{ color: "#4a5568" }}>Link Settings</h2>
            <div className="mb-5">
              <label className="block text-sm font-medium mb-2" style={{ color: "#e2e8f0" }}>Link expires after</label>
              <select value={expiryHours} onChange={(e) => setExpiryHours(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-lg text-sm font-mono outline-none"
                style={{ background: "#0a0c10", border: "1px solid #1e2433", color: "#e2e8f0" }}>
                <option value={1}>1 hour</option>
                <option value={6}>6 hours</option>
                <option value={24}>24 hours</option>
                <option value={48}>48 hours</option>
                <option value={72}>72 hours</option>
                <option value={168}>7 days</option>
              </select>
            </div>
            <div className="flex items-center justify-between py-3 rounded-lg px-4" style={{ background: "#0a0c10", border: "1px solid #1e2433" }}>
              <div>
                <p className="text-sm font-medium" style={{ color: "#e2e8f0" }}>One-time download</p>
                <p className="text-xs mt-0.5" style={{ color: "#718096" }}>Link is destroyed after the first download</p>
              </div>
              <button onClick={() => setOneTimeDownload(!oneTimeDownload)}
                className="relative w-11 h-6 rounded-full transition-all duration-300 flex-shrink-0"
                style={{ background: oneTimeDownload ? "#00d4aa" : "#1e2433" }}>
                <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full transition-all duration-300"
                  style={{ background: "#e2e8f0", transform: oneTimeDownload ? "translateX(20px)" : "translateX(0)" }} />
              </button>
            </div>
          </div>

          {error && <Alert type="error" message={error} className="mb-4" />}

          {!result && (
            <button onClick={handleCreate} disabled={loading}
              className="w-full py-3 rounded-lg font-mono text-sm font-medium transition-all duration-200 glow-accent"
              style={{ background: loading ? "#1e2433" : "#00d4aa", color: loading ? "#4a5568" : "#0a0c10", cursor: loading ? "not-allowed" : "pointer" }}>
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                  Creating link…
                </span>
              ) : "Generate Secure Link →"}
            </button>
          )}

          {result && (
            <div className="animate-slide-up space-y-4">
              <Alert type="success" title="Link created!" message={`Expires: ${new Date(result.expiresAt).toLocaleString()}`} />
              {[["📤  Upload URL — share this with the file sender", result.uploadUrl, "upload"],
                ["📥  Download URL — keep this for yourself", result.downloadUrl, "download"]].map(([label, url, id]) => (
                <div key={id} className="rounded-xl overflow-hidden" style={{ border: "1px solid #1e2433" }}>
                  <div className="px-4 py-2.5 border-b" style={{ background: "#0f1117", borderColor: "#1e2433" }}>
                    <p className="font-mono text-xs" style={{ color: "#718096" }}>{label}</p>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-3" style={{ background: "#0a0c10" }}>
                    <p className="font-mono text-xs flex-1 break-all" style={{ color: "#00d4aa" }}>{url}</p>
                    <button onClick={() => copyToClipboard(url, id)}
                      className="flex-shrink-0 px-3 py-1.5 rounded text-xs font-mono transition-all duration-200"
                      style={{ background: copied === id ? "rgba(0,212,170,0.2)" : "#1e2433", color: copied === id ? "#00d4aa" : "#718096", border: "1px solid", borderColor: copied === id ? "rgba(0,212,170,0.4)" : "#1e2433" }}>
                      {copied === id ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>
              ))}
              <Alert type="info" title="Note" message="The encryption key is managed via RSA. Sender encrypts with your public key. Only your private key file can decrypt." />
              <button onClick={() => { setResult(null); setError(""); }}
                className="w-full py-2.5 rounded-lg font-mono text-sm transition-all duration-200"
                style={{ border: "1px solid #1e2433", color: "#718096" }}>
                Create another link
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CreateLinkPage;
