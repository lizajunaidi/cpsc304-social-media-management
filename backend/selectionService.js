function parseWhereClause(whereClause) {
	const conditions = [];
	const connectors = [];
	const conditionPattern = /\s*([a-z_]+)\s*=\s*(date\s+'(?:''|[^'])*'|'(?:''|[^'])*'|\d+)\s*(?:\b(AND|OR)\b)?\s*/iy;
	let cursor = 0;

	while (cursor < whereClause.length) {
		conditionPattern.lastIndex = cursor;
		const match = conditionPattern.exec(whereClause);
		if (!match || match.index !== cursor) {
			return {
				success: false,
				message: "Each condition must follow: column = value."
			};
		}

		conditions.push({
			column: match[1].toLowerCase(),
			valueToken: match[2].trim()
		});

		cursor = conditionPattern.lastIndex;
		const connector = match[3] ? match[3].toUpperCase() : null;

		if (connector) {
			connectors.push(connector);
			continue;
		}

		if (whereClause.slice(cursor).trim().length > 0) {
			return {
				success: false,
				message: "Conditions must be connected with AND or OR."
			};
		}

		break;
	}

	if (conditions.length === 0 || connectors.length !== conditions.length - 1) {
		return {
			success: false,
			message: "Invalid WHERE clause format."
		};
	}

	return {
		success: true,
		conditions,
		connectors
	};
}

function parseStringLiteral(rawValue, columnName) {
	if (!/^'(?:''|[^'])*'$/.test(rawValue)) {
		return {
			success: false,
			message: `Value for '${columnName}' must be a quoted string.`
		};
	}

	const parsed = rawValue.slice(1, -1).replace(/''/g, "'").trim();
	if (parsed.length === 0) {
		return {
			success: false,
			message: `Value for '${columnName}' cannot be empty.`
		};
	}

	return {
		success: true,
		value: parsed
	};
}

function parseDateLiteral(rawValue) {
	const dateMatch = rawValue.match(/^date\s+'([0-9]{4}-[0-9]{2}-[0-9]{2})'$/i);
	if (dateMatch) {
		return {
			success: true,
			value: dateMatch[1]
		};
	}

	const quoted = parseStringLiteral(rawValue, "incident_date");
	if (!quoted.success) {
		return {
			success: false,
			message: "incident_date must be DATE 'YYYY-MM-DD' or a quoted YYYY-MM-DD string."
		};
	}

	if (!/^\d{4}-\d{2}-\d{2}$/.test(quoted.value)) {
		return {
			success: false,
			message: "incident_date must be in YYYY-MM-DD format."
		};
	}

	return {
		success: true,
		value: quoted.value
	};
}

function sanitizeValue(column, type, valueToken) {
	if (type === "number") {
		if (!/^\d+$/.test(valueToken)) {
			return {
				success: false,
				message: `Value for '${column}' must be an integer.`
			};
		}

		return {
			success: true,
			value: Number(valueToken),
			type: "number"
		};
	}

	if (type === "date") {
		const parsedDate = parseDateLiteral(valueToken);
		if (!parsedDate.success) {
			return parsedDate;
		}

		return {
			success: true,
			value: parsedDate.value,
			type: "date"
		};
	}

	const parsedText = parseStringLiteral(valueToken, column);
	if (!parsedText.success) {
		return parsedText;
	}

	return {
		success: true,
		value: parsedText.value,
		type: "string"
	};
}

function parseSelectReportsQuery(sqlQuery) {
	if (typeof sqlQuery !== "string" || sqlQuery.trim().length === 0) {
		return {
			success: false,
			message: "Provide a non-empty SELECT query."
		};
	}

	const match = sqlQuery.trim().match(/^select\s+\*\s+from\s+report_r1(?:\s+where\s+([\s\S]+?))?\s*;?\s*$/i);
	if (!match) {
		return {
			success: false,
			message: "Only SELECT * FROM report_r1 [WHERE ...] is allowed."
		};
	}

	const whereClause = match[1] ? match[1].trim() : "";
	if (whereClause.length === 0) {
		return {
			success: true,
			conditions: [],
			connectors: []
		};
	}

	const whereParseResult = parseWhereClause(whereClause);
	if (!whereParseResult.success) {
		return whereParseResult;
	}

	const allowedColumns = {
		report_id: { type: "number" },
		incident_date: { type: "date" },
		status: { type: "string" },
		topic: { type: "string" },
		profile_username: { type: "string" }
	};

	const sanitizedConditions = [];
	const connectors = [];

	for (let i = 0; i < whereParseResult.conditions.length; i++) {
		const { column, valueToken } = whereParseResult.conditions[i];
		const columnConfig = allowedColumns[column];
		if (!columnConfig) {
			return {
				success: false,
				message: `Invalid selection column '${column}'.`
			};
		}

		const valueResult = sanitizeValue(column, columnConfig.type, valueToken);
		if (!valueResult.success) {
			return valueResult;
		}

		sanitizedConditions.push({
			column,
			value: valueResult.value,
			type: valueResult.type
		});
	}

	for (const connector of whereParseResult.connectors) {
		connectors.push(connector);
	}

	return {
		success: true,
		conditions: sanitizedConditions,
		connectors
	};
}

async function selectReports(withOracleDB, sqlQuery) {
	const parseResult = parseSelectReportsQuery(sqlQuery);
	if (!parseResult.success) {
		return parseResult;
	}

	const { conditions, connectors } = parseResult;

	return await withOracleDB(async (connection) => {
		const binds = {};
		const whereParts = [];

		conditions.forEach((condition, index) => {
			const bindKey = `c${index + 1}`;
			binds[bindKey] = condition.value;

			if (condition.type === "date") {
				whereParts.push(`${condition.column} = TO_DATE(:${bindKey}, 'YYYY-MM-DD')`);
				return;
			}

			whereParts.push(`${condition.column} = :${bindKey}`);
		});

		let whereSql = "";
		if (whereParts.length > 0) {
			const stitched = [whereParts[0]];
			for (let i = 1; i < whereParts.length; i++) {
				stitched.push(connectors[i - 1]);
				stitched.push(whereParts[i]);
			}

			whereSql = ` WHERE ${stitched.join(" ")}`;
		}

		const sql = `SELECT report_id,
							status,
							topic,
							TO_CHAR(incident_date, 'YYYY-MM-DD') AS incident_date,
							profile_username
					   FROM report_r1${whereSql}
				   ORDER BY report_id`;

		try {
			const result = await connection.execute(sql, binds);
			const columns = result.metaData.map(col => col.name);

			return {
				success: true,
				message: `Found ${result.rows.length} report tuple(s).`,
				columns,
				data: result.rows
			};
		} catch (err) {
			return {
				success: false,
				message: "Selection failed due to a database constraint or data type error."
			};
		}
	}).catch(() => {
		return {
			success: false,
			message: "Unable to reach the database for selection."
		};
	});
}

module.exports = {
	selectReports
};

