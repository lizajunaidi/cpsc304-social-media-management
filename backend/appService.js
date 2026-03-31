const fs = require("fs");
const path = require("path");
const oracledb = require("oracledb");
const loadEnvFile = require("./utils/envUtil");

const projectRoot = path.resolve(__dirname, "..");
const envVariables = loadEnvFile(path.join(projectRoot, ".env"));

// Database configuration setup. Ensure your .env file has the required database credentials.
const dbConfig = {
    user: envVariables.ORACLE_USER,
    password: envVariables.ORACLE_PASS,
    connectString: `${envVariables.ORACLE_HOST}:${envVariables.ORACLE_PORT}/${envVariables.ORACLE_DBNAME}`,
    poolMin: 1,
    poolMax: 3,
    poolIncrement: 1,
    poolTimeout: 60
};

// initialize connection pool
async function initializeConnectionPool() {
    try {
        await oracledb.createPool(dbConfig);
        console.log("Connection pool started");
    } catch (err) {
        console.error("Initialization error: " + err.message);
    }
}

async function closePoolAndExit() {
    console.log("\nTerminating");
    try {
        await oracledb.getPool().close(10); // 10 seconds grace period for connections to finish
        console.log("Pool closed");
        process.exit(0);
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }
}

initializeConnectionPool();

process
    .once("SIGTERM", closePoolAndExit)
    .once("SIGINT", closePoolAndExit);


// ----------------------------------------------------------
// Wrapper to manage OracleDB actions, simplifying connection handling.
async function withOracleDB(action) {
    let connection;
    try {
        connection = await oracledb.getConnection(); // Gets a connection from the default pool
        return await action(connection);
    } catch (err) {
        console.error(err);
        throw err;
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (err) {
                console.error(err);
            }
        }
    }
}


// ----------------------------------------------------------
// Core functions for database operations
// Modify these functions, especially the SQL queries, based on your project's requirements and design.
async function testOracleConnection() {
    return await withOracleDB(async (connection) => {
        return true;
    }).catch(() => {
        return false;
    });
}

async function fetchTableData() {
    return await withOracleDB(async (connection) => {
        // Query the PROFILES table - change to any table you want to display
        const result = await connection.execute("SELECT * FROM PROFILES");

        // Extract column names from metadata
        const columns = result.metaData.map(col => col.name);

        return {
            columns: columns,
            data: result.rows
        };
    }).catch(() => {
        return {
            columns: [],
            data: []
        };
    });
}

async function resetSchema() {
    return await withOracleDB(async (connection) => {
        const sqlFile = fs.readFileSync(path.join(projectRoot, "database", "schema.sql"), "utf8");

        console.log("Starting schema reset...");

        // Split by '/' to separate PL/SQL blocks from DDL
        const parts = sqlFile.split("/");

        // Execute the PL/SQL drop block first
        if (parts[0].trim()) {
            console.log("Dropping existing tables...");
            await connection.execute(parts[0].trim());
        }

        // Process remaining DDL statements - join all parts after first
        const remainingSQL = parts.slice(1).join("/");

        if (remainingSQL.trim()) {
            // Remove SQL comments and split by semicolon
            const cleanedSQL = remainingSQL
                .replace(/\/\*[\s\S]*?\*\//g, "") // Remove /* */ comments
                .replace(/--.*$/gm, ""); // Remove -- comments

            const statements = cleanedSQL
                .split(";")
                .map(stmt => stmt.trim())
                .filter(stmt => stmt.length > 0);

            console.log(`Executing ${statements.length} CREATE statements...`);

            for (let i = 0; i < statements.length; i++) {
                try {
                    await connection.execute(statements[i], [], { autoCommit: true });
                    console.log(`Statement ${i + 1} executed successfully`);
                } catch (err) {
                    console.error(`Error on statement ${i + 1}:`, err.message);
                    throw err;
                }
            }
        }

        console.log("Schema reset completed successfully!");
        return true;
    }).catch((err) => {
        console.error("Reset schema error:", err);
        return false;
    });
}

async function insertPost(fields) {
    const allowedColumns = ["id", "caption", "hashtag", "location", "profile_username"];
    const requiredColumns = ["id", "profile_username"];

    if (!Array.isArray(fields) || fields.length === 0) {
        return {
            success: false,
            message: "Provide at least one column/value pair for the insert."
        };
    }

    const seen = new Set();
    const sanitizedFields = [];

    for (const field of fields) {
        const rawColumn = (field?.column || "").trim().toLowerCase();
        const rawValue = (field?.value || "").toString().trim();

        if (!allowedColumns.includes(rawColumn)) {
            return {
                success: false,
                message: `Invalid column '${field?.column || ""}'.`
            };
        }

        if (seen.has(rawColumn)) {
            return {
                success: false,
                message: `Column '${rawColumn}' appears more than once.`
            };
        }

        if (rawValue.length === 0) {
            return {
                success: false,
                message: `Value for '${rawColumn}' cannot be empty.`
            };
        }

        seen.add(rawColumn);
        sanitizedFields.push({ column: rawColumn, value: rawValue });
    }

    for (const requiredColumn of requiredColumns) {
        if (!seen.has(requiredColumn)) {
            return {
                success: false,
                message: `Missing required column '${requiredColumn}'.`
            };
        }
    }

    const idEntry = sanitizedFields.find(item => item.column === "id");
    if (!/^\d+$/.test(idEntry.value)) {
        return {
            success: false,
            message: "The 'id' value must be a positive integer."
        };
    }

    const parsedId = Number(idEntry.value);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
        return {
            success: false,
            message: "The 'id' value must be a positive integer."
        };
    }

    return await withOracleDB(async (connection) => {
        const profileEntry = sanitizedFields.find(item => item.column === "profile_username");
        const profileCheck = await connection.execute(
            "SELECT 1 FROM profiles WHERE username = :username",
            { username: profileEntry.value }
        );

        if (profileCheck.rows.length === 0) {
            return {
                success: false,
                message: `Cannot insert post: profile_username '${profileEntry.value}' does not exist in PROFILES.`
            };
        }

        const columns = sanitizedFields.map(item => item.column);
        const bindNames = columns.map((_, index) => `:v${index + 1}`);
        const binds = {};

        sanitizedFields.forEach((item, index) => {
            const bindKey = `v${index + 1}`;
            binds[bindKey] = item.column === "id" ? parsedId : item.value;
        });

        const insertSQL = `INSERT INTO posts (${columns.join(", ")}) VALUES (${bindNames.join(", ")})`;

        try {
            await connection.execute(insertSQL, binds, { autoCommit: true });
            return {
                success: true,
                message: "Post inserted successfully."
            };
        } catch (err) {
            if (err && err.message) {
                if (err.message.includes("ORA-00001")) {
                    return {
                        success: false,
                        message: "Insert rejected: a post with this id already exists."
                    };
                }

                if (err.message.includes("ORA-12899")) {
                    return {
                        success: false,
                        message: "Insert rejected: one or more values are too long for their column."
                    };
                }
            }

            return {
                success: false,
                message: "Insert failed due to a database constraint or data type error."
            };
        }
    }).catch(() => {
        return {
            success: false,
            message: "Unable to reach the database for insert."
        };
    });
}

module.exports = {
    testOracleConnection,
    fetchTableData,
    resetSchema,
    insertPost,
    withOracleDB
};
