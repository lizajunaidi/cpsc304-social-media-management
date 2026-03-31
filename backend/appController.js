const express = require("express");
const appService = require("./appService");

const apiRouter = express.Router();

// --------------------------------------------------
// API endpoints
// Modify or extend these routes based on your project's needs.
// --------------------------------------------------

// Test Oracle DB connection
apiRouter.get("/check-db-connection", async (req, res) => {
    const isConnect = await appService.testOracleConnection();
    if (isConnect) {
        res.send("connected");
    } else {
        res.send("unable to connect");
    }
});

// Get table data - customize query in appService.js
apiRouter.get("/table-data", async (req, res) => {
    const result = await appService.fetchTableData();
    res.json(result);
});

// Reset schema - runs database/schema.sql
apiRouter.post("/reset-schema", async (req, res) => {
    const resetResult = await appService.resetSchema();
    if (resetResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// Insert into POSTS with dynamic column/value pairs
apiRouter.post("/insert-post", async (req, res) => {
    const { sqlQuery } = req.body;

    try {
        const result = await appService.insertPost(sqlQuery);
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (err) {
        res.status(500).json({
            success: false,
            message: "Unexpected server error while inserting post."
        });
    }
});

module.exports = { apiRouter };
