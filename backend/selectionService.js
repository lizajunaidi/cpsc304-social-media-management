function parseWhereClause(whereClause) {
	const connectors = (whereClause.match(/\b(?:and|or)\b/gi) || []).map(item => item.toUpperCase());
	const parts = whereClause
		.split(/\b(?:and|or)\b/i)
		.map(item => item.trim())
		.filter(Boolean);

	if (parts.length === 0 || connectors.length !== parts.length - 1) {
		return {
			success: false,
			message: "Invalid WHERE clause format."
		};
	}

	const conditions = [];

	for (const part of parts) {
		const equalIndex = part.indexOf("=");
		if (equalIndex === -1) {
			return {
				success: false,
				message: "Each condition must follow: column = value."
			};
		}

		const column = part.slice(0, equalIndex).trim().toLowerCase();
		const valueToken = part.slice(equalIndex + 1).trim();

		if (!column || !valueToken) {
			return {
				success: false,
				message: "Each condition must follow: column = value."
			};
		}

		conditions.push({ column, valueToken });
	}

	return {
		success: true,
		conditions,
		connectors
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
		const dateLiteral = valueToken.match(/^date\s+'([0-9]{4}-[0-9]{2}-[0-9]{2})'$/i);
		if (dateLiteral) {
			return { success: true, value: dateLiteral[1], type: "date" };
		}

		if (!(valueToken.startsWith("'") && valueToken.endsWith("'"))) {
			return {
				success: false,
				message: "incident_date must be DATE 'YYYY-MM-DD' or a quoted YYYY-MM-DD string."
			};
		}

		const dateText = valueToken.slice(1, -1).trim();
		if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
			return {
				success: false,
				message: "incident_date must be in YYYY-MM-DD format."
			};
		}

		return { success: true, value: dateText, type: "date" };
	}

	if (!(valueToken.startsWith("'") && valueToken.endsWith("'"))) {
		return {
			success: false,
			message: `Value for '${column}' must be a quoted string.`
		};
	}

	const text = valueToken.slice(1, -1).trim();
	if (!text) {
		return {
			success: false,
			message: `Value for '${column}' cannot be empty.`
		};
	}

	return {
		success: true,
		value: text,
		type: "string"
	};
}

function parseSelectReportsQuery(sqlQuery) {
	if (typeof sqlQuery !== "string" || !sqlQuery.trim()) {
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
	if (!whereClause) {
		return {
			success: true,
			conditions: [],
			connectors: []
		};
	}

	const parsedWhere = parseWhereClause(whereClause);
	if (!parsedWhere.success) {
		return parsedWhere;
	}

	const allowedColumns = {
		report_id: "number",
		incident_date: "date",
		status: "string",
		topic: "string",
		profile_username: "string"
	};

	const conditions = [];
	for (const rawCondition of parsedWhere.conditions) {
		if (!allowedColumns[rawCondition.column]) {
			return {
				success: false,
				message: `Invalid selection column '${rawCondition.column}'.`
			};
		}

		const valueResult = sanitizeValue(rawCondition.column, allowedColumns[rawCondition.column], rawCondition.valueToken);
		if (!valueResult.success) {
			return valueResult;
		}

		conditions.push({
			column: rawCondition.column,
			value: valueResult.value,
			type: valueResult.type
		});
	}

	return {
		success: true,
		conditions,
		connectors: parsedWhere.connectors
	};
}

async function selectReports(withOracleDB, sqlQuery) {
	const parseResult = parseSelectReportsQuery(sqlQuery);
	if (!parseResult.success) {
		return parseResult;
	}

	const { conditions, connectors } = parseResult;

	return await withOracleDB(async (connection) => {
		const whereParts = conditions.map(condition => {
			if (condition.type === "number") {
				return `${condition.column} = ${condition.value}`;
			}

			if (condition.type === "date") {
				return `${condition.column} = TO_DATE('${condition.value}', 'YYYY-MM-DD')`;
			}

			return `${condition.column} = '${String(condition.value).replace(/'/g, "''")}'`;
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
			const result = await connection.execute(sql);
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

