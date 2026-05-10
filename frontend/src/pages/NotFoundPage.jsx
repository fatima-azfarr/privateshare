// pages/NotFoundPage.jsx — 404 page

import React from "react";
import { Link } from "react-router-dom";

const NotFoundPage = () => (
  <div className="max-w-xl mx-auto px-4 py-20 text-center animate-fade-in">
    <p className="font-mono text-6xl font-bold mb-4" style={{ color: "#1e2433" }}>404</p>
    <p className="text-lg font-medium mb-2" style={{ color: "#e2e8f0" }}>Page not found</p>
    <p className="text-sm mb-8" style={{ color: "#718096" }}>
      The page you're looking for doesn't exist or the link has expired.
    </p>
    <Link
      to="/"
      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-mono text-sm transition-all duration-200"
      style={{ background: "#0f1117", border: "1px solid #1e2433", color: "#718096" }}
    >
      ← Go home
    </Link>
  </div>
);

export default NotFoundPage;
