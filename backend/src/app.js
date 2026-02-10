require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

// Initialize Express app
const app = express();
app.use(cors());
app.use(express.json());

// Serve static files (the entire frontend directory)
app.use(express.static(path.join(__dirname, "..", "frontend")));

// Temporary root route
app.get("/", (req, res) => {
    res.send("Hello World!");
});

module.exports = app;
