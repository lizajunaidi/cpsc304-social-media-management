function createProjectionFeature() {

    const allColumns = ['post_id', 'format_type', 'dimensions'];

    function buildProjectionQuery() {
        const selected = getSelectedColumns();
        if (selected.length === 0) return '';
        return `SELECT ${selected.join(', ')} FROM photos_r1`;
    }

    function getSelectedColumns() {
        const cols = [];
        [1, 2, 3].forEach(i => {
            const val = document.getElementById(`proj-slot-${i}`).value;
            if (val !== 'none') cols.push(val);
        });
        return cols;
    }

    function renderProjectionSqlPreview() {
        const previewElem = document.getElementById('projectionSqlPreview');
        const query = buildProjectionQuery();
        previewElem.textContent = query || 'SELECT ... FROM photos_r1';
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

    function updateSlotOptions() {
        const selected = [];
        [1, 2, 3].forEach(i => {
            const val = document.getElementById(`proj-slot-${i}`).value;
            if (val !== 'none') selected.push({ slot: i, val });
        });


        [1, 2, 3].forEach(i => {
            const select = document.getElementById(`proj-slot-${i}`);
            const currentVal = select.value;
            Array.from(select.options).forEach(opt => {
                if (opt.value === 'none') return;
                const usedElsewhere = selected.some(s => s.slot !== i && s.val === opt.value);
                opt.disabled = usedElsewhere;
            });
        });

        const slot1 = document.getElementById('proj-slot-1').value;
        const slot2 = document.getElementById('proj-slot-2');
        const slot3 = document.getElementById('proj-slot-3');

        if (slot1 === 'none') {
            slot2.value = 'none';
            slot2.disabled = true;
        } else {
            slot2.disabled = false;
        }

        if (slot2.value === 'none') {
            slot3.value = 'none';
            slot3.disabled = true;
        } else {
            slot3.disabled = false;
        }

        renderProjectionSqlPreview();
    }

    async function runProjection() {
        const messageElem = document.getElementById('projectionResultMsg');
        messageElem.className = '';

        const selected = getSelectedColumns();

        if (selected.length === 0) {
            messageElem.textContent = 'Please select at least one column for position 1.';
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
            [1, 2, 3].forEach(i => {
                document.getElementById(`proj-slot-${i}`).addEventListener('change', () => {
                    updateSlotOptions();
                    clearProjectionMessage();
                    clearProjectionTable();
                });
            });
            document.getElementById('projectionQuery').addEventListener('click', runProjection);
            updateSlotOptions();
        }
    };
}

function initProjectionFeature() {
    const feature = createProjectionFeature();
    feature.init();
}