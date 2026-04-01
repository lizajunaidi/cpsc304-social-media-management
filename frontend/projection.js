function createProjectionFeature() {

    const allColumns = ['post_id', 'format_type', 'dimensions'];
    let selectedColumns = [];

    function buildProjectionQuery() {
        if (selectedColumns.length === 0) return '';
        return `SELECT ${selectedColumns.join(', ')} FROM photos_r1`;
    }

    function renderProjectionSqlPreview() {
        const previewElem = document.getElementById('projectionSqlPreview');
        const query = buildProjectionQuery();
        previewElem.textContent = query || 'SELECT ... FROM profiles';
    }

    function clearProjectionMessage() {
        const messageElem = document.getElementById('projectionResultMsg');
        messageElem.textContent = '';
        messageElem.className = '';
    }

    function clearProjectionTable() {
        document.querySelector('#projectionTable thead tr').innerHTML = '';
        document.querySelector('#projectionTable tbody').innerHTML = '';
    }

    function renderSelectedColumns() {
        const listElem = document.getElementById('projectionSelectedList');
        listElem.innerHTML = '';

        selectedColumns.forEach((col, index) => {
            const row = document.createElement('div');
            row.className = 'post-field-row';

            const text = document.createElement('span');
            text.textContent = col;

            const upBtn = document.createElement('button');
            upBtn.type = 'button';
            upBtn.textContent = '↑';
            upBtn.disabled = index === 0;
            upBtn.addEventListener('click', () => {
                [selectedColumns[index - 1], selectedColumns[index]] = [selectedColumns[index], selectedColumns[index - 1]];
                renderSelectedColumns();
                renderProjectionSqlPreview();
                clearProjectionMessage();
            });

            const downBtn = document.createElement('button');
            downBtn.type = 'button';
            downBtn.textContent = '↓';
            downBtn.disabled = index === selectedColumns.length - 1;
            downBtn.addEventListener('click', () => {
                [selectedColumns[index + 1], selectedColumns[index]] = [selectedColumns[index], selectedColumns[index + 1]];
                renderSelectedColumns();
                renderProjectionSqlPreview();
                clearProjectionMessage();
            });

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.textContent = 'remove';
            removeBtn.addEventListener('click', () => {
                selectedColumns.splice(index, 1);
                renderSelectedColumns();
                renderProjectionSqlPreview();
                clearProjectionMessage();
                updateCheckboxes();
            });

            row.appendChild(text);
            row.appendChild(upBtn);
            row.appendChild(downBtn);
            row.appendChild(removeBtn);
            listElem.appendChild(row);
        });

        renderProjectionSqlPreview();
    }

    function updateCheckboxes() {
        allColumns.forEach(col => {
            const checkbox = document.getElementById(`proj-col-${col}`);
            if (checkbox) checkbox.disabled = selectedColumns.includes(col);
        });
    }

    function addColumn(col) {
        if (selectedColumns.includes(col)) return;
        selectedColumns.push(col);
        renderSelectedColumns();
        updateCheckboxes();
        clearProjectionMessage();
    }

    async function runProjection() {
        const messageElem = document.getElementById('projectionResultMsg');
        messageElem.className = '';

        if (selectedColumns.length === 0) {
            messageElem.textContent = 'Please select at least one column.';
            messageElem.className = 'error-msg';
            return;
        }

        const sqlQuery = buildProjectionQuery();

        const response = await fetch('/api/table-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: sqlQuery })
        });

        const responseData = await response.json();
        clearProjectionTable();

        if (!response.ok) {
            messageElem.textContent = 'Query failed.';
            messageElem.className = 'error-msg';
            return;
        }

        const columns = responseData.columns;
        const data = responseData.data;

        if (!columns || columns.length === 0) {
            messageElem.textContent = 'No results returned.';
            messageElem.className = 'error-msg';
            return;
        }

        const headerRow = document.querySelector('#projectionTable thead tr');
        columns.forEach(col => {
            const th = document.createElement('th');
            th.textContent = col;
            headerRow.appendChild(th);
        });

        const tbody = document.querySelector('#projectionTable tbody');
        data.forEach(row => {
            const tr = document.createElement('tr');
            row.forEach(cell => {
                const td = document.createElement('td');
                td.textContent = cell ?? '—';
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });

        messageElem.textContent = `Query executed successfully. [200]`;
        messageElem.className = 'success-msg';
    }

    return {
        init() {
            allColumns.forEach(col => {
                const btn = document.getElementById(`proj-col-${col}`);
                if (btn) btn.addEventListener('click', () => addColumn(col));
            });
            document.getElementById('projectionQuery').addEventListener('click', runProjection);
            renderSelectedColumns();
            updateCheckboxes();
        }
    };
}

function initProjectionFeature() {
    const feature = createProjectionFeature();
    feature.init();
}