// components/ProgressBar.jsx — Upload/download progress indicator

import React from "react";

const ProgressBar = ({ progress = 0, label = "" }) => {
  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between items-center mb-2">
          <span className="font-mono text-xs" style={{ color: "#718096" }}>{label}</span>
          <span className="font-mono text-xs font-medium" style={{ color: "#00d4aa" }}>
            {progress}%
          </span>
        </div>
      )}
      <div
        className="w-full h-1.5 rounded-full overflow-hidden"
        style={{ background: "#1e2433" }}
      >
        <div
          className="h-full rounded-full progress-bar"
          style={{
            width: `${progress}%`,
            background: "linear-gradient(90deg, #00d4aa, #00a884)",
            boxShadow: "0 0 8px rgba(0,212,170,0.4)",
          }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
