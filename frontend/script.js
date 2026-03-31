// Check database connection and update status
async function checkDbConnection() {
    const statusElem = document.getElementById('dbStatus');
    const loadingGifElem = document.getElementById('loadingGif');

    const response = await fetch('/api/check-db-connection', {
        method: "GET"
    });

    // Hide the loading indicator once response is received
    loadingGifElem.style.display = 'none';
    statusElem.style.display = 'inline';

    response.text()
        .then((text) => {
            statusElem.textContent = text;
        })
        .catch((error) => {
            statusElem.textContent = 'connection timed out';
        });
}

// Fetch and display table data
async function fetchAndDisplayData() {
    const tableElement = document.getElementById('dataTable');
    const tableHeader = document.getElementById('tableHeader');
    const tableBody = tableElement.querySelector('tbody');

    const response = await fetch('/api/table-data', {
        method: 'GET'
    });

    const responseData = await response.json();
    const tableColumns = responseData.columns;
    const tableContent = responseData.data;

    // Generate table header dynamically
    if (tableHeader) {
        tableHeader.innerHTML = '';

        if (tableColumns.length === 0) {
            // No columns means table doesn't exist yet
            const th = document.createElement('th');
            th.textContent = 'No data - Click reset to initialize schema';
            tableHeader.appendChild(th);
        } else {
            tableColumns.forEach(col => {
                const th = document.createElement('th');
                th.textContent = col;
                tableHeader.appendChild(th);
            });
        }
    }

    // Clear and populate table body
    if (tableBody) {
        tableBody.innerHTML = '';
    }

    tableContent.forEach(row => {
        const tr = tableBody.insertRow();
        row.forEach((field, index) => {
            const cell = tr.insertCell(index);
            cell.textContent = field;
        });
    });
}

// Reset database schema
async function resetSchema() {
    const response = await fetch("/api/reset-schema", {
        method: 'POST'
    });
    const responseData = await response.json();

    const messageElement = document.getElementById('resetResultMsg');
    if (responseData.success) {
        messageElement.textContent = "Schema reset successfully!";
        fetchTableData();
    } else {
        messageElement.textContent = "Error resetting schema!";
    }
}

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

function renderPostSqlPreview() {
    const previewElem = document.getElementById('postSqlPreview');

    if (postInsertFields.length === 0) {
        previewElem.textContent = 'INSERT INTO posts (...) VALUES (...)';
        return;
    }

    const columns = postInsertFields.map(item => item.column).join(', ');
    const values = postInsertFields
        .map(item => item.column === 'id' ? item.value : `'${item.value.replace(/'/g, "''")}'`)
        .join(', ');

    previewElem.textContent = `INSERT INTO posts (${columns}) VALUES (${values});`;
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
        messageElem.textContent = "id must be a positive integer.";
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

    const response = await fetch('/api/insert-post', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fields: postInsertFields })
    });

    const responseData = await response.json();

    if (response.ok && responseData.success) {
        messageElem.textContent = responseData.message;
        messageElem.className = 'success-msg';
        fetchTableData();
        return;
    }

    messageElem.textContent = responseData.message || 'Insert failed.';
    messageElem.className = 'error-msg';
}

// Initialize page functionality
window.onload = function () {
    checkDbConnection();
    fetchTableData();
    document.getElementById("resetSchema").addEventListener("click", resetSchema);
    document.getElementById('addPostField').addEventListener('click', addPostField);
    document.getElementById('insertPostBtn').addEventListener('click', insertPost);
    document.getElementById('clearPostFieldsBtn').addEventListener('click', clearPostFields);
    renderPostFields();
    renderPostSqlPreview();
};

// Refresh displayed table data
function fetchTableData() {
    fetchAndDisplayData();
}
