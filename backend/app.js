const express = require("express");

// Initialize Express application
const app = express();

// Register global middleware here (e.g., body parsers, CORS)
// app.use(express.json());

// Mount API routes from ./routes when ready
// const routes = require("./routes");
// app.use("/api", routes);

// Temporary root route
app.get("/", (req, res) => {
    res.send("Hello World!");
});

module.exports = app;
