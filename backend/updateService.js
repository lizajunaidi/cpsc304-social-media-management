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

function parseQuotedString(rawValue, fieldName) {
    if (!/^'(?:''|[^'])*'$/.test(rawValue)) {
        return {
            success: false,
            message: `Value for '${fieldName}' must be a quoted string.`
        };
    }

    const textValue = rawValue.slice(1, -1).replace(/''/g, "'").trim();
    if (textValue.length === 0) {
        return {
            success: false,
            message: `Value for '${fieldName}' cannot be empty.`
        };
    }

    return {
        success: true,
        value: textValue
    };
}

function parseDateValue(rawValue) {
    const dateLiteralMatch = rawValue.match(/^date\s*'([0-9]{4}-[0-9]{2}-[0-9]{2})'$/i);
    if (dateLiteralMatch) {
        return { success: true, value: dateLiteralMatch[1] };
    }

    const quotedResult = parseQuotedString(rawValue, "event_date");
    if (!quotedResult.success) {
        return {
            success: false,
            message: "event_date must be DATE 'YYYY-MM-DD' or a quoted YYYY-MM-DD string."
        };
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(quotedResult.value)) {
        return {
            success: false,
            message: "event_date must be in YYYY-MM-DD format."
        };
    }

    return { success: true, value: quotedResult.value };
}

function parseNumericHour(rawValue, fieldName) {
    if (!/^\d+$/.test(rawValue)) {
        return {
            success: false,
            message: `The '${fieldName}' value must be an integer.`
        };
    }

    const parsedNumber = Number(rawValue);
    if (!Number.isInteger(parsedNumber)) {
        return {
            success: false,
            message: `The '${fieldName}' value must be an integer.`
        };
    }

    return {
        success: true,
        value: parsedNumber
    };
}

function parseWhereClause(whereClauseRaw) {
    const parts = whereClauseRaw.split(/\s+and\s+/i).map(part => part.trim()).filter(Boolean);
    const keyValues = {};

    for (const part of parts) {
        const match = part.match(/^([a-z_]+)\s*=\s*(.+)$/i);
        if (!match) {
            return {
                success: false,
                message: "WHERE clause must use equality checks for group_name and event_title."
            };
        }

        const column = match[1].toLowerCase();
        const rawValue = match[2].trim();

        if (column !== "group_name" && column !== "event_title") {
            return {
                success: false,
                message: "WHERE clause may only contain group_name and event_title."
            };
        }

        if (keyValues[column] !== undefined) {
            return {
                success: false,
                message: `WHERE clause contains duplicate key '${column}'.`
            };
        }

        const parsed = parseQuotedString(rawValue, column);
        if (!parsed.success) {
            return parsed;
        }

        keyValues[column] = parsed.value;
    }

    if (!keyValues.group_name || !keyValues.event_title) {
        return {
            success: false,
            message: "WHERE clause must include both group_name and event_title."
        };
    }

    return {
        success: true,
        keyValues
    };
}

function parseUpdateQuery(sqlQuery) {
    if (typeof sqlQuery !== "string" || sqlQuery.trim().length === 0) {
        return { success: false, message: "Provide a non-empty UPDATE query." };
    }

    const match = sqlQuery.trim().match(/^update\s+group_events\s+set\s+([\s\S]+?)\s+where\s+([\s\S]+?)\s*;?\s*$/i);
    if (!match) {
        return {
            success: false,
            message: "Only UPDATE group_events SET ... WHERE group_name = ... AND event_title = ... is allowed."
        };
    }

    const setClause = match[1].trim();
    const whereClause = match[2].trim();

    const updates = splitByCommaOutsideQuotes(setClause);
    if (updates.length === 0) {
        return {
            success: false,
            message: "Provide at least one non-primary key attribute to update."
        };
    }

    const allowedNonPrimaryColumns = ["event_date", "start_time", "end_time", "event_location"];
    const seenColumns = new Set();
    const sanitizedUpdates = [];

    for (const updateToken of updates) {
        const tokenMatch = updateToken.match(/^([a-z_]+)\s*=\s*(.+)$/i);
        if (!tokenMatch) {
            return {
                success: false,
                message: "SET clause must use the format column = value."
            };
        }

        const column = tokenMatch[1].toLowerCase();
        const rawValue = tokenMatch[2].trim();

        if (!allowedNonPrimaryColumns.includes(column)) {
            return {
                success: false,
                message: `Only non-primary key columns can be updated. Invalid column '${column}'.`
            };
        }

        if (seenColumns.has(column)) {
            return {
                success: false,
                message: `Column '${column}' appears more than once in SET clause.`
            };
        }

        seenColumns.add(column);

        if (column === "event_date") {
            const parsedDate = parseDateValue(rawValue);
            if (!parsedDate.success) {
                return parsedDate;
            }

            sanitizedUpdates.push({ column, value: parsedDate.value, type: "date" });
            continue;
        }

        if (column === "start_time" || column === "end_time") {
            const parsedNumber = parseNumericHour(rawValue, column);
            if (!parsedNumber.success) {
                return parsedNumber;
            }

            sanitizedUpdates.push({ column, value: parsedNumber.value, type: "number" });
            continue;
        }

        const parsedLocation = parseQuotedString(rawValue, column);
        if (!parsedLocation.success) {
            return parsedLocation;
        }

        sanitizedUpdates.push({ column, value: parsedLocation.value, type: "string" });
    }

    const whereResult = parseWhereClause(whereClause);
    if (!whereResult.success) {
        return whereResult;
    }

    return {
        success: true,
        sanitizedUpdates,
        keyValues: whereResult.keyValues
    };
}

// Note that Oracle does not support ON UPDATE (e.g., for ON UPDATE CASCADE). 
// We know that foreign keys should be updated.
async function updateGroupEvent(withOracleDB, sqlQuery) {
    const parseResult = parseUpdateQuery(sqlQuery);
    if (!parseResult.success) {
        return parseResult;
    }

    const { sanitizedUpdates, keyValues } = parseResult;

    return await withOracleDB(async (connection) => {
        const existsResult = await connection.execute(
            `SELECT 1
               FROM group_events
              WHERE group_name = :groupName
                AND event_title = :eventTitle`,
            {
                groupName: keyValues.group_name,
                eventTitle: keyValues.event_title
            }
        );

        if (existsResult.rows.length === 0) {
            return {
                success: false,
                message: "Update rejected: selected group event does not exist."
            };
        }

        const binds = {
            groupName: keyValues.group_name,
            eventTitle: keyValues.event_title
        };

        const setAssignments = sanitizedUpdates.map((item, index) => {
            const bindKey = `setVal${index + 1}`;
            binds[bindKey] = item.value;

            if (item.type === "date") {
                return `${item.column} = TO_DATE(:${bindKey}, 'YYYY-MM-DD')`;
            }

            return `${item.column} = :${bindKey}`;
        });

        const updateSQL = `UPDATE group_events
                              SET ${setAssignments.join(", ")}
                            WHERE group_name = :groupName
                              AND event_title = :eventTitle`;

        try {
            await connection.execute(updateSQL, binds, { autoCommit: true });
            return {
                success: true,
                message: "Group event updated successfully."
            };
        } catch (err) {
            if (err && err.message) {
                if (err.message.includes("ORA-00001")) {
                    return {
                        success: false,
                        message: "Update rejected: this would violate a UNIQUE constraint on GROUP_EVENTS."
                    };
                }

                if (err.message.includes("ORA-02290")) {
                    return {
                        success: false,
                        message: "Update rejected: check constraint failed (time values are invalid)."
                    };
                }

                if (err.message.includes("ORA-01861") || err.message.includes("ORA-01843")) {
                    return {
                        success: false,
                        message: "Update rejected: event_date must be a valid date in YYYY-MM-DD format."
                    };
                }
            }

            return {
                success: false,
                message: "Update failed due to a database constraint or data type error."
            };
        }
    }).catch(() => {
        return {
            success: false,
            message: "Unable to reach the database for update."
        };
    });
}

module.exports = {
    updateGroupEvent
};
