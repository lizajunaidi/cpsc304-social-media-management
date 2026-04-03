function createProjectionFeature() {

    const allColumns = ['post_id', 'fps', 'quality', 'length', 'song_artist', 'song_title'];

    // build projection query, selecting the provided columns in the order selected
    function buildProjectionQuery() {
        const selected = getSelectedColumns();
        if (selected.length === 0) return '';
        return `SELECT ${selected.join(', ')} FROM videos`;
    }

    function getSelectedColumns() {
        const cols = [];
        [1, 2, 3, 4, 5, 6].forEach(i => {
            const val = document.getElementById(`proj-slot-${i}`).value;
            if (val !== 'none') cols.push(val);
        });
        return cols;
    }

    // clear result message
    function clearProjectionMessage() {
        const messageElem = document.getElementById('projectionResultMsg');
        messageElem.textContent = '';
        messageElem.className = '';
    }

    // clear projection table
    function clearProjectionTable() {
        document.querySelector('#projectionTable thead tr').innerHTML = '';
        document.querySelector('#projectionTable tbody').innerHTML = '';
    }

    // collect currently selected slots, disable options that have been picked, and ensure ordered filling
    function updateSlotOptions() {
        const selected = [];
        [1, 2, 3, 4, 5, 6].forEach(i => {
            const val = document.getElementById(`proj-slot-${i}`).value;
            if (val !== 'none') selected.push({ slot: i, val });
        });
        
        [1, 2, 3, 4, 5, 6].forEach(i => {
            const select = document.getElementById(`proj-slot-${i}`);
            const currentVal = select.value;
            Array.from(select.options).forEach(opt => {
                if (opt.value === 'none') return;
                const usedElsewhere = selected.some(s => s.slot !== i && s.val === opt.value);
                opt.disabled = usedElsewhere;
            });
        });

        for (let i = 2; i <= 6; i++) {
            const prev = document.getElementById(`proj-slot-${i - 1}`);
            const curr = document.getElementById(`proj-slot-${i}`);
            if (prev.value === 'none') {
                curr.value = 'none';
                curr.disabled = true;
            } else {
                curr.disabled = false;
            }
        }
    }

    // run the projection query and display selected columns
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

        messageElem.textContent = `Query executed successfully.`;
        messageElem.className = 'success-msg';
    }

    return {
        init() {
            [1, 2, 3, 4, 5, 6].forEach(i => {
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

// inialize projection feature
function initProjectionFeature() {
    const feature = createProjectionFeature();
    feature.init();
}