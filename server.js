require("dotenv").config();
const express = require("express");
const path = require("path");
const { apiRouter } = require("./src/appController");
// ---

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "frontend")));
app.use("/api", apiRouter);

app.listen(port, () => {
    console.log(`Example app listening on port ${port}!`);
});
