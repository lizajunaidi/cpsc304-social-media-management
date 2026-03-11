const express = require("express");

const apiRouter = express.Router();

// --------------------------------------------------
// Add route below this line
// ----------------------------------------------------

// Test route
apiRouter.get("/test", (req, res) => {
    res.json({ message: "CPSC 302" });
});

module.exports = { apiRouter };
