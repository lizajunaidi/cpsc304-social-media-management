require("dotenv").config();
const express = require("express");
const cors = require("cors");

// Initialize Express app
const app = express();
app.use(cors());
app.use(express.json());

// Temporary root route
app.get("/", (req, res) => {
    res.send("Hello World!");
});

module.exports = app;
