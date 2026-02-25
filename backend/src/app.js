require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

// Initialize Express app
const app = express();
app.use(cors());
app.use(express.json());

// Serve static files (the entire frontend directory) at root route
app.use(express.static(path.join(__dirname, "..", "..", "frontend")));

// Backend API routes only. Frontend fetch/render logic belongs in frontend/script.js.
app.get("/api/test", (req, res) => {
    res.json({ message: "Hello from backend API." });
});

module.exports = app;
