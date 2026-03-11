const express = require("express");
const appService = require("./appService");

const apiRouter = express.Router();

// --------------------------------------------------
// API endpoints
// Modify or extend these routes based on your project's needs.
// --------------------------------------------------

// Test route
apiRouter.get("/test", (req, res) => {
    res.json({ message: "CPSC 304" });
});

// Test Oracle DB connection
apiRouter.get("/check-db-connection", async (req, res) => {
    const isConnect = await appService.testOracleConnection();
    if (isConnect) {
        res.send("connected");
    } else {
        res.send("unable to connect");
    }
});

module.exports = { apiRouter };
