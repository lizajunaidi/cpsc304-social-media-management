function createInsertFeature(refreshTableCallback) {
    const postInsertFields = [];

    async function fetchPostsRelationTable() {
        const headerElem = document.getElementById('postInsertHeader');
        const bodyElem = document.getElementById('postInsertBody');

        if (!headerElem || !bodyElem) {
            return;
        }

        const response = await fetch('/api/posts-data', {
            method: 'GET'
        });

        const responseData = await response.json();
        const columns = responseData.columns || [];
        const rows = responseData.data || [];

        headerElem.innerHTML = '';
        bodyElem.innerHTML = '';

        if (columns.length === 0) {
            const th = document.createElement('th');
            th.textContent = 'No POSTS data available';
            headerElem.appendChild(th);
            return;
        }

        columns.forEach((column) => {
            const th = document.createElement('th');
            th.textContent = column;
            headerElem.appendChild(th);
        });

        rows.forEach((row) => {
            const tr = document.createElement('tr');
            row.forEach((field) => {
                const td = document.createElement('td');
                td.textContent = field;
                tr.appendChild(td);
            });
            bodyElem.appendChild(tr);
        });
    }

    function renderPostFields() {
        const fieldListElem = document.getElementById('postFieldList');
        fieldListElem.innerHTML = '';

        postInsertFields.forEach((field, index) => {
            const row = document.createElement('div');
            row.className = 'post-field-row';

            const text = document.createElement('span');
            text.textContent = `${field.column} = ${field.value}`;

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.textContent = 'remove';
            removeBtn.addEventListener('click', () => {
                postInsertFields.splice(index, 1);
                renderPostFields();
                renderPostSqlPreview();
                clearInsertMessage();
            });

            row.appendChild(text);
            row.appendChild(removeBtn);
            fieldListElem.appendChild(row);
        });
    }

    function buildInsertQuery() {
        if (postInsertFields.length === 0) {
            return '';
        }

        const columns = postInsertFields.map(item => item.column).join(', ');
        const values = postInsertFields
            .map(item => item.column === 'id' ? item.value : `'${item.value.replace(/'/g, "''")}'`)
            .join(', ');

        return `INSERT INTO posts (${columns}) VALUES (${values});`;
    }

    function renderPostSqlPreview() {
        const previewElem = document.getElementById('postSqlPreview');
        const sqlQuery = buildInsertQuery();

        if (!sqlQuery) {
            previewElem.textContent = 'INSERT INTO posts (...) VALUES (...)';
            return;
        }

        previewElem.textContent = sqlQuery;
    }

    function clearInsertMessage() {
        const messageElem = document.getElementById('insertMsg');
        messageElem.textContent = '';
        messageElem.className = '';
    }

    function addPostField() {
        const columnElem = document.getElementById('postColumnSelect');
        const valueElem = document.getElementById('postValueInput');
        const messageElem = document.getElementById('insertMsg');

        const column = columnElem.value;
        const value = valueElem.value.trim();

        messageElem.className = '';

        if (value.length === 0) {
            messageElem.textContent = 'Please provide a value for the selected column.';
            messageElem.className = 'error-msg';
            return;
        }

        if (column === 'id' && !/^\d+$/.test(value)) {
            messageElem.textContent = 'id must be a positive integer.';
            messageElem.className = 'error-msg';
            return;
        }

        const existingIndex = postInsertFields.findIndex(item => item.column === column);

        if (existingIndex >= 0) {
            postInsertFields[existingIndex].value = value;
        } else {
            postInsertFields.push({ column, value });
        }

        valueElem.value = '';
        renderPostFields();
        renderPostSqlPreview();
        clearInsertMessage();
    }

    function clearPostFields() {
        postInsertFields.length = 0;
        document.getElementById('postValueInput').value = '';
        renderPostFields();
        renderPostSqlPreview();
        clearInsertMessage();
    }

    async function insert() {
        const messageElem = document.getElementById('insertMsg');
        const hasId = postInsertFields.some(item => item.column === 'id');
        const hasProfileUsername = postInsertFields.some(item => item.column === 'profile_username');
        const sqlQuery = buildInsertQuery();

        if (postInsertFields.length === 0) {
            messageElem.textContent = 'Add at least one field before inserting.';
            messageElem.className = 'error-msg';
            return;
        }

        if (!hasId || !hasProfileUsername) {
            messageElem.textContent = "POSTS insert requires both 'id' and 'profile_username'.";
            messageElem.className = 'error-msg';
            return;
        }

        if (!sqlQuery) {
            messageElem.textContent = 'Unable to build INSERT query.';
            messageElem.className = 'error-msg';
            return;
        }

        const response = await fetch('/api/insert', {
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
            refreshTableCallback();
            await fetchPostsRelationTable();
            return;
        }

        messageElem.textContent = responseData.message || 'Insert failed.';
        messageElem.className = 'error-msg';
    }

    return {
        init() {
            document.getElementById('addPostField').addEventListener('click', addPostField);
            document.getElementById('insertBtn').addEventListener('click', insert);
            document.getElementById('clearPostFieldsBtn').addEventListener('click', clearPostFields);
            renderPostFields();
            renderPostSqlPreview();
            fetchPostsRelationTable();
        }
    };
}

function initInsertFeature(refreshTableCallback) {
    const feature = createInsertFeature(refreshTableCallback);
    feature.init();
}
