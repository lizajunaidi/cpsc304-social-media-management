const fs = require("fs");
const path = require("path");
const oracledb = require("oracledb");
const loadEnvFile = require("./utils/envUtil");
const { insert: runInsert } = require("./insertService");
const { updateGroupEvent: runGroupEventUpdate } = require("./updateService");
const { selectReports: runSelectReports } = require("./selectionService");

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
async function testOracleConnection() {
    return await withOracleDB(async (connection) => {
        return true;
    }).catch(() => {
        return false;
    });
}

async function fetchTableData(sqlQuery) {
    return await withOracleDB(async (connection) => {
        // Query the custom SQL query passed as an argument
        const result = await connection.execute(sqlQuery);

        // Extract column names from metadata
        const columns = result.metaData.map(col => col.name);

        return {
            columns: columns,
            data: result.rows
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

async function insert(sqlQuery) {
    return runInsert(withOracleDB, sqlQuery);
}

async function fetchPostsData() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT id, caption, hashtag, location, profile_username
               FROM posts
              ORDER BY id`
        );

        const columns = result.metaData.map(col => col.name);

        return {
            columns,
            data: result.rows
        };
    }).catch(() => {
        return {
            columns: [],
            data: []
        };
    });
}

async function fetchGroupEvents() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT group_name,
                    event_title,
                    TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                    start_time,
                    end_time,
                    event_location
               FROM group_events
              ORDER BY group_name, event_title`
        );

        const columns = result.metaData.map(col => col.name);

        return {
            columns,
            data: result.rows
        };
    }).catch(() => {
        return {
            columns: [],
            data: []
        };
    });
}

async function fetchGroupsR1Data() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT name,
                    member_count,
                    privacy_setting,
                    TO_CHAR(creation_date, 'YYYY-MM-DD') AS creation_date,
                    profile_username,
                    category_name
               FROM groups_r1
              ORDER BY name`
        );

        const columns = result.metaData.map(col => col.name);

        return {
            columns,
            data: result.rows
        };
    }).catch(() => {
        return {
            columns: [],
            data: []
        };
    });
}

async function updateGroupEvent(sqlQuery) {
    return runGroupEventUpdate(withOracleDB, sqlQuery);
}

async function selectReports(sqlQuery) {
    return runSelectReports(withOracleDB, sqlQuery);
}

async function seedData() {
    return await withOracleDB(async (connection) => {
        const sqlFile = fs.readFileSync(path.join(projectRoot, "database", "seed.sql"), "utf8");

        console.log("Starting seed data load...");

        // Remove SQL comments before splitting into statements.
        const cleanedSQL = sqlFile
            .replace(/\/\*[\s\S]*?\*\//g, "")
            .replace(/--.*$/gm, "");

        // Split on semicolons that are outside single-quoted strings.
        const statements = cleanedSQL
            .split(/;(?=(?:[^']*'[^']*')*[^']*$)/g)
            .map((stmt) => stmt.trim())
            .filter((stmt) => stmt.length > 0 && !/^commit$/i.test(stmt));

        console.log(`Executing ${statements.length} seed statements...`);

        for (let i = 0; i < statements.length; i++) {
            try {
                await connection.execute(statements[i], [], { autoCommit: true });
            } catch (err) {
                console.error(`Seed error on statement ${i + 1}:`, err.message);
                throw err;
            }
        }

        console.log("Seed data load completed successfully!");
        return true;
    }).catch((err) => {
        console.error("Seed data error:", err);
        return false;
    });
}

// executes deletion query
async function deletePhoto(sqlQuery) {
    // input sanitization for delete
    if (typeof sqlQuery !== "string" || sqlQuery.trim().length === 0) {
        return { success: false, message: "Provide a non-empty DELETE query." };
    }
    
    const trimmed = sqlQuery.trim();
    const anyMatch = trimmed.match(/^DELETE FROM photos_r1 WHERE post_id = (.+?);?$/i);
    if (!anyMatch) {
        return { success: false, message: "Invalid DELETE query format." };
    }
    
    const postId = parseInt(anyMatch[1], 10);
    if (!Number.isInteger(postId) || postId <= 0 || String(postId) !== anyMatch[1].trim()) {
        return { success: false, message: "Post ID must be a positive integer." };
    }

    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            "DELETE FROM photos_r1 WHERE post_id = :postId",
            { postId },
            { autoCommit: true }
        );

        if (result.rowsAffected === 0) {
            return { success: false, message: `No photo found with Post ID ${postId}.` };
        }
        return { success: true, message: `Photo with Post ID ${postId} deleted successfully.` };
    }).catch(() => {
        return { success: false, message: "Unable to reach the database for delete." };
    });
}
// gets photo table data by sending query to the database
async function fetchPhotosData() {
    return await withOracleDB(async (connection) => {
        const result = await connection.execute(
            `SELECT post_id, format_type, dimensions
               FROM photos_r1
              ORDER BY post_id`
        );
        const columns = result.metaData.map(col => col.name);
        return { columns, data: result.rows };
    }).catch(() => {
        return { columns: [], data: [] };
    });
}

module.exports = {
    testOracleConnection,
    fetchTableData,
    resetSchema,
    insert,
    fetchPostsData,
    fetchGroupEvents,
    fetchGroupsR1Data,
    updateGroupEvent,
    selectReports,
    seedData,
    withOracleDB,
    deletePhoto: deletePhoto,
    fetchPhotosData,
};
