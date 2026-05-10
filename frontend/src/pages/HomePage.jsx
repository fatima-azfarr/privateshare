import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getLinkInfo } from "../utils/api";

const StatusBadge = ({ hasFile, expired }) => {
  if (expired) return <span className="px-2 py-0.5 rounded-full font-mono text-xs" style={{ background: "rgba(255,107,53,0.1)", color: "#ff6b35", border: "1px solid rgba(255,107,53,0.2)" }}>Expired</span>;
  if (hasFile) return <span className="px-2 py-0.5 rounded-full font-mono text-xs" style={{ background: "rgba(0,212,170,0.1)", color: "#00d4aa", border: "1px solid rgba(0,212,170,0.2)" }}>✓ Uploaded</span>;
  return <span className="px-2 py-0.5 rounded-full font-mono text-xs" style={{ background: "rgba(251,191,36,0.1)", color: "#fbbf24", border: "1px solid rgba(251,191,36,0.2)" }}>⏳ Waiting</span>;
};

const CopyBtn = ({ label, copyKey, text, copied, onCopy }) => (
  <button onClick={() => onCopy(text, copyKey)} className="px-2.5 py-1 rounded text-xs font-mono transition-all duration-200 whitespace-nowrap" style={{ background: copied === copyKey ? "rgba(0,212,170,0.15)" : "#1e2433", color: copied === copyKey ? "#00d4aa" : "#718096", border: "1px solid", borderColor: copied === copyKey ? "rgba(0,212,170,0.3)" : "#1e2433" }}>
    {copied === copyKey ? "Copied!" : label}
  </button>
);

const Feature = ({ icon, title, desc }) => (
  <div className="rounded-xl p-5 flex gap-4 items-start" style={{ background: "#0f1117", border: "1px solid #1e2433" }}>
    <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "rgba(0,212,170,0.1)", color: "#00d4aa" }}>{icon}</div>
    <div>
      <p className="font-mono text-sm font-medium mb-1" style={{ color: "#e2e8f0" }}>{title}</p>
      <p className="text-sm leading-relaxed" style={{ color: "#718096" }}>{desc}</p>
    </div>
  </div>
);

const HomePage = () => {
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("privateshare_history") || "[]");
    if (stored.length === 0) return;
    setHistory(stored);
    const refresh = async () => {
      const updated = await Promise.all(stored.map(async (entry) => {
        try {
          const info = await getLinkInfo(entry.linkId);
          return { ...entry, hasFile: info.hasFile, fileName: info.hasFile ? info.originalName : entry.fileName, expired: false };
        } catch {
          return { ...entry, expired: true };
        }
      }));
      setHistory(updated);
      localStorage.setItem("privateshare_history", JSON.stringify(updated));
    };
    refresh();
  }, []);

  const copyToClipboard = async (text, key) => {
    try { await navigator.clipboard.writeText(text); } catch { const el = document.createElement("textarea"); el.value = text; document.body.appendChild(el); el.select(); document.execCommand("copy"); document.body.removeChild(el); }
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  };

  const clearHistory = () => { localStorage.removeItem("privateshare_history"); setHistory([]); };
  const removeEntry = (linkId) => { const updated = history.filter(e => e.linkId !== linkId); setHistory(updated); localStorage.setItem("privateshare_history", JSON.stringify(updated)); };

  return (
    <div className="max-w-4xl mx-auto px-4 py-16 animate-slide-up">
      <div className="text-center mb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full font-mono text-xs mb-6" style={{ background: "rgba(0,212,170,0.08)", border: "1px solid rgba(0,212,170,0.2)", color: "#00d4aa" }}>
          <span>🔐</span><span>Zero-Knowledge Encryption</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-semibold mb-4 tracking-tight" style={{ color: "#e2e8f0" }}>
          Share files with <span style={{ background: "linear-gradient(135deg, #00d4aa, #00a884)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>zero trust</span>
        </h1>
        <p className="text-lg max-w-xl mx-auto mb-8" style={{ color: "#718096" }}>Files are encrypted in your browser before upload. The server stores only encrypted bytes.</p>
        <Link to="/create" className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-mono text-sm font-medium transition-all duration-200 glow-accent" style={{ background: "#00d4aa", color: "#0a0c10" }}>
          Create Secure Link
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
        </Link>
      </div>

      {history.length > 0 && (
        <div className="mb-14">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-mono text-xs uppercase tracking-widest" style={{ color: "#4a5568" }}>Your Encrypted Files</h2>
            <button onClick={clearHistory} className="font-mono text-xs" style={{ color: "#4a5568" }}>Clear all</button>
          </div>
          <div className="rounded-xl overflow-hidden" style={{ border: "1px solid #1e2433" }}>
            <div className="grid gap-4 px-4 py-3 font-mono text-xs uppercase tracking-wider" style={{ background: "#0f1117", borderBottom: "1px solid #1e2433", color: "#4a5568", gridTemplateColumns: "1fr 100px 140px 160px 32px" }}>
              <span>File / Link ID</span><span>Status</span><span>Expires</span><span>Actions</span><span></span>
            </div>
            {history.map((entry, i) => (
              <div key={entry.linkId} className="grid gap-4 px-4 py-4 items-center" style={{ gridTemplateColumns: "1fr 100px 140px 160px 32px", borderBottom: i < history.length - 1 ? "1px solid #1e2433" : "none", background: "#0a0c10", opacity: entry.expired ? 0.5 : 1 }}>
                <div>
                  <p className="text-sm font-medium truncate" style={{ color: "#e2e8f0" }}>{entry.fileName || <span style={{ color: "#4a5568" }}>No file yet</span>}</p>
                  <p className="font-mono text-xs mt-0.5" style={{ color: "#4a5568" }}>{entry.linkId.slice(0, 16)}…</p>
                </div>
                <div><StatusBadge hasFile={entry.hasFile} expired={entry.expired} /></div>
                <div className="font-mono text-xs" style={{ color: "#718096" }}>{new Date(entry.expiresAt).toLocaleDateString()} {new Date(entry.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                <div className="flex gap-2">
                  {!entry.expired && !entry.hasFile && <CopyBtn label="Copy Upload" copyKey={`upload-${entry.linkId}`} text={entry.uploadUrl} copied={copied} onCopy={copyToClipboard} />}
                  {!entry.expired && entry.hasFile && <CopyBtn label="Copy Download" copyKey={`download-${entry.linkId}`} text={entry.downloadUrl} copied={copied} onCopy={copyToClipboard} />}
                  {entry.expired && <span className="text-xs font-mono" style={{ color: "#4a5568" }}>—</span>}
                </div>
                <button onClick={() => removeEntry(entry.linkId)} className="w-7 h-7 rounded flex items-center justify-center" style={{ color: "#4a5568" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>
            ))}
          </div>
          <p className="text-xs mt-2 text-center" style={{ color: "#4a5568" }}>Stored locally in your browser only — the server cannot see this list</p>
        </div>
      )}

      <div>
        <h2 className="font-mono text-xs uppercase tracking-widest mb-6" style={{ color: "#4a5568" }}>Security features</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <Feature icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>} title="AES-256-GCM Encryption" desc="Military-grade symmetric encryption with authentication tag to detect tampering." />
          <Feature icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>} title="Server sees zero plaintext" desc="Encryption happens in your browser. The server only ever receives encrypted bytes." />
          <Feature icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>} title="Link expiration" desc="Links automatically expire after your chosen duration. Expired files are deleted." />
          <Feature icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 .49-4.95" /></svg>} title="One-time download" desc="Optionally destroy the link after the first download for maximum security." />
        </div>
      </div>
    </div>
  );
};

export default HomePage;
