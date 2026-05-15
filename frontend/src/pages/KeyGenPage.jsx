import React, { useState } from "react";
import { generateRSAKeyPair, exportPublicKey, exportPrivateKey } from "../utils/crypto";
import Alert from "../components/Alert";

const KeyGenPage = () => {
  const [loading, setLoading] = useState(false);
  const [keyPair, setKeyPair] = useState(null);
  const [privateKeySaved, setPrivateKeySaved] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const pair = await generateRSAKeyPair();
      const publicKeyB64 = await exportPublicKey(pair.publicKey);
      const privateKeyB64 = await exportPrivateKey(pair.privateKey);
      setKeyPair({ publicKeyB64, privateKeyB64 });
    } catch (err) {
      console.error("Key generation failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const downloadPrivateKey = () => {
    const blob = new Blob([keyPair.privateKeyB64], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "privateshare_private.key";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setPrivateKeySaved(true);
    localStorage.setItem("privateshare_public_key", keyPair.publicKeyB64);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-14 animate-slide-up">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold mb-2" style={{ color: "#e2e8f0" }}>Generate Your Key Pair</h1>
        <p className="text-sm" style={{ color: "#718096" }}>
          Your browser will generate an RSA-2048 public/private key pair.
          The private key never leaves your device.
        </p>
      </div>

      <div className="rounded-xl p-5 mb-6" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
        <h2 className="font-mono text-xs uppercase tracking-widest mb-4" style={{ color: "#4a5568" }}>How It Works</h2>
        <div className="space-y-3">
          {[
            ["1", "Generate your RSA key pair here in your browser"],
            ["2", "Download and safely store your private key file"],
            ["3", "Go to Create Link — your public key is embedded automatically"],
            ["4", "Share the upload link with the sender"],
            ["5", "Download the file and use your private key to decrypt it"],
          ].map(([num, text]) => (
            <div key={num} className="flex gap-3 items-start">
              <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 font-mono text-xs font-bold"
                style={{ background: "rgba(0,212,170,0.15)", color: "#00d4aa", border: "1px solid rgba(0,212,170,0.3)" }}>
                {num}
              </div>
              <p className="text-sm" style={{ color: "#718096" }}>{text}</p>
            </div>
          ))}
        </div>
      </div>

      {!keyPair ? (
        <button onClick={handleGenerate} disabled={loading}
          className="w-full py-3 rounded-lg font-mono text-sm font-medium transition-all duration-200 glow-accent"
          style={{ background: loading ? "#1e2433" : "#00d4aa", color: loading ? "#4a5568" : "#0a0c10", cursor: loading ? "not-allowed" : "pointer" }}>
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              Generating RSA-2048 key pair…
            </span>
          ) : "🔑 Generate Key Pair"}
        </button>
      ) : (
        <div className="space-y-4 animate-slide-up">
          <Alert type="success" title="Key pair generated!" message="Download your private key now — it cannot be recovered later." />

          <div className="rounded-xl p-5" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
            <p className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: "#4a5568" }}>Private Key</p>
            <p className="text-sm mb-4" style={{ color: "#718096" }}>
              Keep this file safe. Never share it with anyone. You need it to decrypt files.
            </p>
            <button onClick={downloadPrivateKey}
              className="w-full py-2.5 rounded-lg font-mono text-sm font-medium transition-all duration-200"
              style={{ background: privateKeySaved ? "rgba(0,212,170,0.15)" : "#00d4aa", color: privateKeySaved ? "#00d4aa" : "#0a0c10", border: privateKeySaved ? "1px solid rgba(0,212,170,0.3)" : "none" }}>
              {privateKeySaved ? "✓ Private Key Downloaded" : "⬇ Download Private Key"}
            </button>
          </div>

          <div className="rounded-xl p-5" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
            <p className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: "#4a5568" }}>Public Key</p>
            <p className="text-sm mb-3" style={{ color: "#718096" }}>
              Saved in your browser automatically. Embedded in links you create.
            </p>
            <div className="rounded-lg p-3 font-mono text-xs break-all" style={{ background: "#0a0c10", border: "1px solid #1e2433", color: "#00d4aa", maxHeight: "80px", overflow: "hidden" }}>
              {keyPair.publicKeyB64.slice(0, 100)}…
            </div>
          </div>

          {privateKeySaved ? (
            <div className="space-y-3">
              <Alert type="info" title="Ready!" message="Your public key is saved. Go to Create Link to generate a secure upload link." />
              <a href="/create" className="block w-full py-3 rounded-lg font-mono text-sm font-medium text-center transition-all duration-200 glow-accent"
                style={{ background: "#00d4aa", color: "#0a0c10" }}>
                Go to Create Link →
              </a>
            </div>
          ) : (
            <Alert type="warning" title="Download your private key first!" message="You must download and save your private key before proceeding. It cannot be recovered." />
          )}
        </div>
      )}
    </div>
  );
};

export default KeyGenPage;
