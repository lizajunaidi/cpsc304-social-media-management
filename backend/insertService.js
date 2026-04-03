function toSqlLiteral(value) {
    return `'${String(value).replace(/'/g, "''")}'`;
}

function sanitizeInsertValue(column, rawValue, type) {
    if (type === "number") {
        if (!/^\d+$/.test(rawValue)) {
            return { success: false, message: "The 'id' value must be a positive integer." };
        }

        const parsedId = Number(rawValue);
        if (!Number.isInteger(parsedId) || parsedId <= 0) {
            return { success: false, message: "The 'id' value must be a positive integer." };
        }

        return { success: true, value: parsedId };
    }

    if (!(rawValue.startsWith("'") && rawValue.endsWith("'"))) {
        return { success: false, message: `Value for '${column}' must be a quoted string.` };
    }

    const textValue = rawValue.slice(1, -1).trim();
    if (textValue.length === 0) {
        return { success: false, message: `Value for '${column}' cannot be empty.` };
    }

    return { success: true, value: textValue };
}

function parseInsertQuery(sqlQuery) {
    if (typeof sqlQuery !== "string" || sqlQuery.trim().length === 0) {
        return { success: false, message: "Provide a non-empty INSERT query." };
    }

    const match = sqlQuery.trim().match(/^insert\s+into\s+posts\s*\((.*?)\)\s*values\s*\((.*?)\)\s*;?\s*$/i);
    if (!match) {
        return {
            success: false,
            message: "Only INSERT INTO posts (...) VALUES (...) is allowed."
        };
    }

    const columns = match[1]
        .split(/,(?=(?:[^']*'[^']*')*[^']*$)/)
        .map(col => col.trim().toLowerCase())
        .filter(Boolean);
    const values = match[2]
        .split(/,(?=(?:[^']*'[^']*')*[^']*$)/)
        .map(value => value.trim())
        .filter(Boolean);

    if (columns.length === 0 || values.length === 0 || columns.length !== values.length) {
        return { success: false, message: "Column and value counts must match." };
    }

    const allowedColumns = ["id", "caption", "hashtag", "location", "profile_username"];
    const requiredColumns = ["id", "profile_username"];
    const columnTypes = {
        id: "number",
        caption: "string",
        hashtag: "string",
        location: "string",
        profile_username: "string"
    };
    const seen = new Set();
    const sanitizedFields = [];

    for (let i = 0; i < columns.length; i++) {
        const column = columns[i];
        const rawValue = values[i];

        if (!allowedColumns.includes(column)) {
            return { success: false, message: `Invalid column '${column}'.` };
        }

        if (seen.has(column)) {
            return { success: false, message: `Column '${column}' appears more than once.` };
        }

        seen.add(column);

        const valueResult = sanitizeInsertValue(column, rawValue, columnTypes[column]);
        if (!valueResult.success) {
            return valueResult;
        }

        sanitizedFields.push({ column, value: valueResult.value });
    }

    for (const requiredColumn of requiredColumns) {
        if (!seen.has(requiredColumn)) {
            return { success: false, message: `Missing required column '${requiredColumn}'.` };
        }
    }

    return { success: true, sanitizedFields };
}

async function insert(withOracleDB, sqlQuery) {
    const parseResult = parseInsertQuery(sqlQuery);
    if (!parseResult.success) {
        return parseResult;
    }

    const { sanitizedFields } = parseResult;

    return await withOracleDB(async (connection) => {
        const profileEntry = sanitizedFields.find(item => item.column === "profile_username");
        const profileCheckSQL = `SELECT 1 FROM profiles WHERE username = ${toSqlLiteral(profileEntry.value)}`;
        const profileCheck = await connection.execute(profileCheckSQL);

        if (profileCheck.rows.length === 0) {
            return {
                success: false,
                message: `Cannot insert post: profile_username '${profileEntry.value}' does not exist in PROFILES.`
            };
        }

        const columns = sanitizedFields.map(item => item.column);
        const values = sanitizedFields.map(item => {
            if (item.column === "id") {
                return item.value;
            }

            return toSqlLiteral(item.value);
        });

        const insertSQL = `INSERT INTO posts (${columns.join(", ")}) VALUES (${values.join(", ")})`;

        try {
            await connection.execute(insertSQL, [], { autoCommit: true });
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
    insert
};
