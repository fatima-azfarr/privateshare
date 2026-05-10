// components/Alert.jsx — Reusable alert/notification component

import React from "react";

const icons = {
  success: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  error: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  warning: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
};

const styles = {
  success: {
    border: "1px solid rgba(0,212,170,0.3)",
    background: "rgba(0,212,170,0.07)",
    color: "#00d4aa",
  },
  error: {
    border: "1px solid rgba(255,107,53,0.3)",
    background: "rgba(255,107,53,0.07)",
    color: "#ff6b35",
  },
  warning: {
    border: "1px solid rgba(251,191,36,0.3)",
    background: "rgba(251,191,36,0.07)",
    color: "#fbbf24",
  },
  info: {
    border: "1px solid rgba(96,165,250,0.3)",
    background: "rgba(96,165,250,0.07)",
    color: "#60a5fa",
  },
};

const Alert = ({ type = "info", title, message, className = "" }) => {
  const style = styles[type] || styles.info;

  return (
    <div
      className={`rounded-lg p-4 flex items-start gap-3 animate-fade-in ${className}`}
      style={style}
    >
      <span className="mt-0.5 flex-shrink-0" style={{ color: style.color }}>
        {icons[type]}
      </span>
      <div>
        {title && (
          <p className="font-mono text-sm font-medium mb-0.5" style={{ color: style.color }}>
            {title}
          </p>
        )}
        {message && (
          <p className="text-sm" style={{ color: type === "success" ? "#00d4aa" : style.color, opacity: 0.9 }}>
            {message}
          </p>
        )}
      </div>
    </div>
  );
};

export default Alert;
