function tokenizeWhereClause(whereClause) {
	const tokens = [];
	let i = 0;

	while (i < whereClause.length) {
		const ch = whereClause[i];

		if (/\s/.test(ch)) {
			i += 1;
			continue;
		}

		if (ch === "'") {
			let token = "'";
			i += 1;

			while (i < whereClause.length) {
				const current = whereClause[i];
				const next = whereClause[i + 1];

				if (current === "'" && next === "'") {
					token += "''";
					i += 2;
					continue;
				}

				token += current;
				i += 1;

				if (current === "'") {
					break;
				}
			}

			if (!token.endsWith("'")) {
				return {
					success: false,
					message: "Malformed string literal in WHERE clause."
				};
			}

			tokens.push(token);
			continue;
		}

		if (ch === "<" || ch === ">" || ch === "=") {
			const next = whereClause[i + 1];
			if ((ch === "<" || ch === ">") && next === "=") {
				tokens.push(ch + "=");
				i += 2;
				continue;
			}

			tokens.push(ch);
			i += 1;
			continue;
		}

		let token = "";
		while (i < whereClause.length) {
			const current = whereClause[i];
			if (/\s/.test(current) || current === "<" || current === ">" || current === "=") {
				break;
			}

			token += current;
			i += 1;
		}

		tokens.push(token);
	}

	return {
		success: true,
		tokens
	};
}

function parseConditionTokens(tokens) {
	if (tokens.length === 0) {
		return {
			success: true,
			conditions: [],
			connectors: []
		};
	}

	const conditions = [];
	const connectors = [];
	let i = 0;

	while (i < tokens.length) {
		const column = (tokens[i] || "").toLowerCase();
		const operator = tokens[i + 1];
		let valueToken = tokens[i + 2];

		if (!column || !operator || valueToken === undefined) {
			return {
				success: false,
				message: "Each condition must follow: column operator value."
			};
		}

		// Support DATE 'YYYY-MM-DD' literals as two tokens.
		if (/^date$/i.test(valueToken)) {
			const dateLiteral = tokens[i + 3];
			if (!dateLiteral) {
				return {
					success: false,
					message: "DATE literals must be in DATE 'YYYY-MM-DD' format."
				};
			}

			valueToken = `DATE ${dateLiteral}`;
			i += 1;
		}

		conditions.push({ column, operator, valueToken });
		i += 3;

		if (i < tokens.length) {
			const connector = (tokens[i] || "").toUpperCase();
			if (connector !== "AND" && connector !== "OR") {
				return {
					success: false,
					message: "Conditions must be connected with AND or OR."
				};
			}

			connectors.push(connector);
			i += 1;
		}
	}

	if (connectors.length !== Math.max(conditions.length - 1, 0)) {
		return {
			success: false,
			message: "Invalid connector placement in WHERE clause."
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

	const tokenResult = tokenizeWhereClause(whereClause);
	if (!tokenResult.success) {
		return tokenResult;
	}

	const conditionResult = parseConditionTokens(tokenResult.tokens);
	if (!conditionResult.success) {
		return conditionResult;
	}

	const allowedColumns = {
		report_id: { type: "number", operators: ["=", "<", "<=", ">", ">="] },
		incident_date: { type: "date", operators: ["=", "<", "<=", ">", ">="] },
		status: { type: "string", operators: ["="] },
		topic: { type: "string", operators: ["="] },
		profile_username: { type: "string", operators: ["="] }
	};

	const sanitizedConditions = [];

	for (const condition of conditionResult.conditions) {
		const columnConfig = allowedColumns[condition.column];
		if (!columnConfig) {
			return {
				success: false,
				message: `Invalid selection column '${condition.column}'.`
			};
		}

		if (!columnConfig.operators.includes(condition.operator)) {
			return {
				success: false,
				message: `Operator '${condition.operator}' is not allowed for '${condition.column}'.`
			};
		}

		if (columnConfig.type === "number") {
			if (!/^\d+$/.test(condition.valueToken)) {
				return {
					success: false,
					message: `Value for '${condition.column}' must be an integer.`
				};
			}

			sanitizedConditions.push({
				column: condition.column,
				operator: condition.operator,
				value: Number(condition.valueToken),
				type: "number"
			});
			continue;
		}

		if (columnConfig.type === "date") {
			const parsedDate = parseDateLiteral(condition.valueToken);
			if (!parsedDate.success) {
				return parsedDate;
			}

			sanitizedConditions.push({
				column: condition.column,
				operator: condition.operator,
				value: parsedDate.value,
				type: "date"
			});
			continue;
		}

		const parsedText = parseStringLiteral(condition.valueToken, condition.column);
		if (!parsedText.success) {
			return parsedText;
		}

		sanitizedConditions.push({
			column: condition.column,
			operator: condition.operator,
			value: parsedText.value,
			type: "string"
		});
	}

	return {
		success: true,
		conditions: sanitizedConditions,
		connectors: conditionResult.connectors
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
				whereParts.push(`${condition.column} ${condition.operator} TO_DATE(:${bindKey}, 'YYYY-MM-DD')`);
				return;
			}

			whereParts.push(`${condition.column} ${condition.operator} :${bindKey}`);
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

