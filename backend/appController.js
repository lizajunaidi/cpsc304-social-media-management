const express = require("express");
const appService = require("./appService");

const apiRouter = express.Router();

function sanitizeQuery(rawQuery) {
    if (typeof rawQuery !== "string") {
        return null;
    }

    const query = rawQuery.trim();
    if (!query) {
        return null;
    }

    // Keep this endpoint read-only and block obvious SQL injection patterns.
    if (!/^select\b/i.test(query)) {
        return null;
    }

    if (/[;]|--|\/\*|\*\//.test(query)) {
        return null;
    }

    if (/\b(insert|update|delete|drop|alter|truncate|merge|grant|revoke|create|begin|declare|commit|rollback|execute)\b/i.test(query)) {
        return null;
    }

    return query;
}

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
        const sanitizedQuery = sanitizeQuery(req.body.query);
        if (!sanitizedQuery) {
            return res.status(400).json({
                success: false,
                message: "Invalid query. Only single SELECT statements are allowed."
            });
        }

        const result = await appService.fetchTableData(sanitizedQuery);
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

module.exports = { apiRouter };
