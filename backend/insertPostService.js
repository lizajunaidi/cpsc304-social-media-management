function splitByCommaOutsideQuotes(input) {
    const tokens = [];
    let current = "";
    let inQuote = false;

    for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        const next = input[i + 1];

        if (ch === "'" && inQuote && next === "'") {
            current += "''";
            i += 1;
            continue;
        }

        if (ch === "'") {
            inQuote = !inQuote;
            current += ch;
            continue;
        }

        if (ch === "," && !inQuote) {
            tokens.push(current.trim());
            current = "";
            continue;
        }

        current += ch;
    }

    if (current.trim().length > 0) {
        tokens.push(current.trim());
    }

    return tokens;
}

function parseInsertPostQuery(sqlQuery) {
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

    const columns = splitByCommaOutsideQuotes(match[1]).map(col => col.toLowerCase());
    const values = splitByCommaOutsideQuotes(match[2]);

    if (columns.length === 0 || values.length === 0 || columns.length !== values.length) {
        return { success: false, message: "Column and value counts must match." };
    }

    const allowedColumns = ["id", "caption", "hashtag", "location", "profile_username"];
    const requiredColumns = ["id", "profile_username"];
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

        if (column === "id") {
            if (!/^\d+$/.test(rawValue)) {
                return { success: false, message: "The 'id' value must be a positive integer." };
            }

            const parsedId = Number(rawValue);
            if (!Number.isInteger(parsedId) || parsedId <= 0) {
                return { success: false, message: "The 'id' value must be a positive integer." };
            }

            sanitizedFields.push({ column, value: parsedId });
        } else {
            if (!/^'(?:''|[^'])*'$/.test(rawValue)) {
                return { success: false, message: `Value for '${column}' must be a quoted string.` };
            }

            const textValue = rawValue.slice(1, -1).replace(/''/g, "'").trim();
            if (textValue.length === 0) {
                return { success: false, message: `Value for '${column}' cannot be empty.` };
            }

            sanitizedFields.push({ column, value: textValue });
        }
    }

    for (const requiredColumn of requiredColumns) {
        if (!seen.has(requiredColumn)) {
            return { success: false, message: `Missing required column '${requiredColumn}'.` };
        }
    }

    return { success: true, sanitizedFields };
}

async function insertPost(withOracleDB, sqlQuery) {
    const parseResult = parseInsertPostQuery(sqlQuery);
    if (!parseResult.success) {
        return parseResult;
    }

    const { sanitizedFields } = parseResult;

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
            binds[bindKey] = item.value;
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
    insertPost
};