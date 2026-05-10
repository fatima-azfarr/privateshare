// components/Layout.jsx — Main layout with navbar

import React from "react";
import { Link, useLocation } from "react-router-dom";

const LockIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const Layout = ({ children }) => {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <div className="noise-bg min-h-screen flex flex-col" style={{ background: "#0a0c10" }}>
      {/* ── Navbar ── */}
      <nav
        className="relative z-10 border-b"
        style={{ borderColor: "#1e2433", background: "rgba(15,17,23,0.95)", backdropFilter: "blur(12px)" }}
      >
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div
              className="w-8 h-8 rounded flex items-center justify-center transition-all duration-300"
              style={{
                background: "rgba(0,212,170,0.1)",
                border: "1px solid rgba(0,212,170,0.3)",
                color: "#00d4aa",
              }}
            >
              <LockIcon />
            </div>
            <span
              className="font-mono font-semibold text-lg tracking-tight"
              style={{ color: "#e2e8f0" }}
            >
              Private<span style={{ color: "#00d4aa" }}>Share</span>
            </span>
          </Link>

          {/* Nav links */}
          <div className="flex items-center gap-1">
            <NavLink to="/" active={isActive("/")}>Home</NavLink>
            <NavLink to="/create" active={isActive("/create")}>Create Link</NavLink>
          </div>
        </div>
      </nav>

      {/* ── Page Content ── */}
      <main className="relative z-10 flex-1">
        {children}
      </main>

      {/* ── Footer ── */}
      <footer className="relative z-10 border-t py-6" style={{ borderColor: "#1e2433" }}>
        <div className="max-w-5xl mx-auto px-4 text-center">
          <p className="font-mono text-xs" style={{ color: "#4a5568" }}>
            🔒 Zero-knowledge encryption — your files are encrypted before they leave your device
          </p>
        </div>
      </footer>
    </div>
  );
};

const NavLink = ({ to, active, children }) => (
  <Link
    to={to}
    className="px-3 py-1.5 rounded text-sm font-mono transition-all duration-200"
    style={{
      color: active ? "#00d4aa" : "#718096",
      background: active ? "rgba(0,212,170,0.1)" : "transparent",
      border: active ? "1px solid rgba(0,212,170,0.2)" : "1px solid transparent",
    }}
  >
    {children}
  </Link>
);

export default Layout;
