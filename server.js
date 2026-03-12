const express = require('express');
const loadEnvFile = require('./backend/utils/envUtil');
const envVariables = loadEnvFile('./.env');
const { apiRouter } = require("./backend/appController");

const app = express();
const port = envVariables.PORT || 65534;

app.use(express.json());
app.use(express.static('frontend'));
app.use("/api", apiRouter);

app.listen(port, () => {
    console.log(`Example app listening on port ${port}!`);
});
