// routes/linkRoutes.js

const express = require("express");
const router = express.Router();
const { createLink, getLinkInfo } = require("../controllers/linkController");

// POST /api/links/create — create a new secure upload link
router.post("/create", createLink);

// GET /api/links/:linkId — get info about a link
router.get("/:linkId", getLinkInfo);

module.exports = router;
