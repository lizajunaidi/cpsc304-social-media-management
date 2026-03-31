function createInsertPostFeature(refreshTableCallback) {
    const postInsertFields = [];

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

    function buildPostInsertQuery() {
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
        const sqlQuery = buildPostInsertQuery();

        if (!sqlQuery) {
            previewElem.textContent = 'INSERT INTO posts (...) VALUES (...)';
            return;
        }

        previewElem.textContent = sqlQuery;
    }

    function clearInsertMessage() {
        const messageElem = document.getElementById('insertPostMsg');
        messageElem.textContent = '';
        messageElem.className = '';
    }

    function addPostField() {
        const columnElem = document.getElementById('postColumnSelect');
        const valueElem = document.getElementById('postValueInput');
        const messageElem = document.getElementById('insertPostMsg');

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

    async function insertPost() {
        const messageElem = document.getElementById('insertPostMsg');
        const hasId = postInsertFields.some(item => item.column === 'id');
        const hasProfileUsername = postInsertFields.some(item => item.column === 'profile_username');
        const sqlQuery = buildPostInsertQuery();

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

        const response = await fetch('/api/insert-post', {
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
            return;
        }

        messageElem.textContent = responseData.message || 'Insert failed.';
        messageElem.className = 'error-msg';
    }

    return {
        init() {
            document.getElementById('addPostField').addEventListener('click', addPostField);
            document.getElementById('insertPostBtn').addEventListener('click', insertPost);
            document.getElementById('clearPostFieldsBtn').addEventListener('click', clearPostFields);
            renderPostFields();
            renderPostSqlPreview();
        }
    };
}

function initInsertPostFeature(refreshTableCallback) {
    const feature = createInsertPostFeature(refreshTableCallback);
    feature.init();
}
