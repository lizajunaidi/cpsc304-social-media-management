function createReportSelectionFeature() {
    const clauses = [];

    function clearSelectionMessage() {
        const messageElem = document.getElementById('reportSelectionMsg');
        messageElem.textContent = '';
        messageElem.className = '';
    }

    function allowedOperatorsForColumn(column) {
        if (column === 'report_id' || column === 'incident_date') {
            return ['=', '<', '<=', '>', '>='];
        }

        return ['='];
    }

    function renderOperatorOptions(column) {
        const operatorElem = document.getElementById('reportOperatorSelect');
        const options = allowedOperatorsForColumn(column);
        const currentValue = operatorElem.value;

        operatorElem.innerHTML = '';
        options.forEach((operator) => {
            const option = document.createElement('option');
            option.value = operator;
            option.textContent = operator;
            operatorElem.appendChild(option);
        });

        if (options.includes(currentValue)) {
            operatorElem.value = currentValue;
        }
    }

    function formatClausePreview(clause, index) {
        const prefix = index === 0 ? '' : `${clause.connector} `;
        return `${prefix}${clause.column} ${clause.operator} ${clause.previewValue}`;
    }

    function renderClauseList() {
        const clauseListElem = document.getElementById('reportClauseList');
        clauseListElem.innerHTML = '';

        clauses.forEach((clause, index) => {
            const row = document.createElement('div');
            row.className = 'post-field-row';

            const text = document.createElement('span');
            text.textContent = formatClausePreview(clause, index);

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.textContent = 'remove';
            removeBtn.addEventListener('click', () => {
                clauses.splice(index, 1);
                renderClauseList();
                clearSelectionMessage();
            });

            row.appendChild(text);
            row.appendChild(removeBtn);
            clauseListElem.appendChild(row);
        });
    }

    function buildSelectQuery() {
        if (clauses.length === 0) {
            return 'SELECT * FROM report_r1;';
        }

        let whereClause = '';
        clauses.forEach((clause, index) => {
            if (index === 0) {
                whereClause += `${clause.column} ${clause.operator} ${clause.sqlValue}`;
                return;
            }

            whereClause += ` ${clause.connector} ${clause.column} ${clause.operator} ${clause.sqlValue}`;
        });

        return `SELECT * FROM report_r1 WHERE ${whereClause};`;
    }

    function renderResults(columns, rows) {
        const tableHeader = document.getElementById('reportSelectionHeader');
        const tableBody = document.getElementById('reportSelectionBody');

        tableHeader.innerHTML = '';
        tableBody.innerHTML = '';

        if (!columns || columns.length === 0) {
            const th = document.createElement('th');
            th.textContent = 'No REPORTS data available';
            tableHeader.appendChild(th);
            return;
        }

        columns.forEach((col) => {
            const th = document.createElement('th');
            th.textContent = col;
            tableHeader.appendChild(th);
        });

        rows.forEach((row) => {
            const tr = document.createElement('tr');
            row.forEach((cell) => {
                const td = document.createElement('td');
                td.textContent = cell;
                tr.appendChild(td);
            });
            tableBody.appendChild(tr);
        });
    }

    function parseClauseInput() {
        const columnElem = document.getElementById('reportColumnSelect');
        const operatorElem = document.getElementById('reportOperatorSelect');
        const valueElem = document.getElementById('reportValueInput');
        const connectorElem = document.getElementById('reportConnectorSelect');

        const column = columnElem.value;
        const operator = operatorElem.value;
        const rawValue = valueElem.value.trim();
        const connector = connectorElem.value;

        if (rawValue.length === 0) {
            return {
                success: false,
                message: 'Please provide a value for the selected condition.'
            };
        }

        if (column === 'report_id') {
            if (!/^\d+$/.test(rawValue)) {
                return {
                    success: false,
                    message: 'report_id must be a positive integer.'
                };
            }

            return {
                success: true,
                clause: {
                    column,
                    operator,
                    connector,
                    previewValue: rawValue,
                    sqlValue: rawValue
                }
            };
        }

        if (column === 'incident_date') {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(rawValue)) {
                return {
                    success: false,
                    message: 'incident_date must be in YYYY-MM-DD format.'
                };
            }

            return {
                success: true,
                clause: {
                    column,
                    operator,
                    connector,
                    previewValue: `DATE '${rawValue}'`,
                    sqlValue: `DATE '${rawValue}'`
                }
            };
        }

        const escapedValue = rawValue.replace(/'/g, "''");
        return {
            success: true,
            clause: {
                column,
                operator,
                connector,
                previewValue: `'${rawValue}'`,
                sqlValue: `'${escapedValue}'`
            }
        };
    }

    function addClause() {
        const messageElem = document.getElementById('reportSelectionMsg');
        messageElem.className = '';

        const parseResult = parseClauseInput();
        if (!parseResult.success) {
            messageElem.textContent = parseResult.message;
            messageElem.className = 'error-msg';
            return;
        }

        const clause = parseResult.clause;
        if (clauses.length === 0) {
            clause.connector = '';
        }

        clauses.push(clause);
        document.getElementById('reportValueInput').value = '';

        renderClauseList();
        clearSelectionMessage();
    }

    async function clearClauses() {
        clauses.length = 0;
        document.getElementById('reportValueInput').value = '';
        renderClauseList();
        clearSelectionMessage();
        await loadInitialReports();
    }

    async function runSelection() {
        const messageElem = document.getElementById('reportSelectionMsg');
        const sqlQuery = buildSelectQuery();

        const response = await fetch('/api/select-reports', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ sqlQuery })
        });

        const responseData = await response.json();

        if (response.ok && responseData.success) {
            messageElem.textContent = responseData.message;
            messageElem.className = 'success-msg';
            renderResults(responseData.columns, responseData.data);
            return;
        }

        messageElem.textContent = responseData.message || 'Selection failed.';
        messageElem.className = 'error-msg';
        renderResults([], []);
    }

    async function loadInitialReports() {
        const response = await fetch('/api/select-reports', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ sqlQuery: 'SELECT * FROM report_r1;' })
        });

        const responseData = await response.json();

        if (response.ok && responseData.success) {
            renderResults(responseData.columns, responseData.data);
            return;
        }

        renderResults([], []);
    }

    return {
        init() {
            const columnElem = document.getElementById('reportColumnSelect');
            columnElem.addEventListener('change', () => {
                renderOperatorOptions(columnElem.value);
                clearSelectionMessage();
            });

            document.getElementById('addReportClauseBtn').addEventListener('click', addClause);
            document.getElementById('runReportSelectionBtn').addEventListener('click', runSelection);
            document.getElementById('clearReportClausesBtn').addEventListener('click', clearClauses);

            renderOperatorOptions(columnElem.value);
            renderClauseList();
            loadInitialReports();
        }
    };
}

function initReportSelectionFeature() {
    const feature = createReportSelectionFeature();
    feature.init();
}
