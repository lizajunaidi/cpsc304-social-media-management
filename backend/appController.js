const express = require("express");
const appService = require("./appService");
const deleteService = require("./deleteService");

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
apiRouter.post("/table-data", async (req, res) => {
    try {

        // TODO - Add validation input here??
        const result = await appService.fetchTableData(req.body.query);
        res.json(result);
    } catch (err) {
        console.error("/table-data error:", err);
        res.status(500).json({
            success: false
        });
    }
});

// Reset schema - runs database/schema.sql
apiRouter.post("/reset-schema", async (req, res) => {
    // Call appService to run schema.sql
    const resetResult = await appService.resetSchema();
    if (resetResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

// Seed data - runs database/seed.sql
apiRouter.post("/seed-data", async (req, res) => {
    // Call appService to run seed.sql
    const seedResult = await appService.seedData();
    if (seedResult) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false });
    }
});

apiRouter.post("/delete", async (req, res) => {
    const { sqlQuery } = req.body;

    try {
        const result = await deleteService.deleteVideo(sqlQuery);
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (err) {
        res.status(500).json({
            success: false,
            message: "Unexpected server error while deleting video."
        });
    }
});

module.exports = { apiRouter };