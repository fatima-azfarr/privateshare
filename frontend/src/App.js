// App.js — Root component with routing

import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import CreateLinkPage from "./pages/CreateLinkPage";
import UploadPage from "./pages/UploadPage";
import DownloadPage from "./pages/DownloadPage";
import KeyGenPage from "./pages/KeyGenPage";
import NotFoundPage from "./pages/NotFoundPage";

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/keys" element={<KeyGenPage />} />
          <Route path="/create" element={<CreateLinkPage />} />
          <Route path="/upload/:linkId" element={<UploadPage />} />
          <Route path="/download/:linkId" element={<DownloadPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
