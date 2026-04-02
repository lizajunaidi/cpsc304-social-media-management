function createGroupEventUpdateFeature(refreshCallbacks) {
    const updateFields = [];
    let availableEvents = [];

    function renderGroupsR1Table(columns, rows, emptyLabel) {
        const headerElem = document.getElementById('groupsR1Header');
        const bodyElem = document.getElementById('groupsR1Body');

        if (!headerElem || !bodyElem) {
            return;
        }

        headerElem.innerHTML = '';
        bodyElem.innerHTML = '';

        if (!Array.isArray(columns) || columns.length === 0) {
            const th = document.createElement('th');
            th.textContent = emptyLabel;
            headerElem.appendChild(th);
            return;
        }

        columns.forEach((column) => {
            const th = document.createElement('th');
            th.textContent = column;
            headerElem.appendChild(th);
        });

        (rows || []).forEach((row) => {
            const tr = document.createElement('tr');
            row.forEach((cellValue) => {
                const td = document.createElement('td');
                td.textContent = cellValue;
                tr.appendChild(td);
            });
            bodyElem.appendChild(tr);
        });
    }

    async function fetchGroupsR1Data() {
        const response = await fetch('/api/groups-r1-data', {
            method: 'GET'
        });

        const responseData = await response.json();
        return {
            columns: Array.isArray(responseData.columns) ? responseData.columns : [],
            rows: Array.isArray(responseData.data) ? responseData.data : []
        };
    }

    async function refreshGroupsR1Table() {
        const snapshot = await fetchGroupsR1Data();

        renderGroupsR1Table(
            snapshot.columns,
            snapshot.rows,
            'No GROUPS data available'
        );
    }

    function clearUpdateMessage() {
        const messageElem = document.getElementById('groupEventUpdateMsg');
        messageElem.textContent = '';
        messageElem.className = '';
    }

    function renderUpdateFields() {
        const fieldListElem = document.getElementById('groupEventUpdateFieldList');
        fieldListElem.innerHTML = '';

        updateFields.forEach((field, index) => {
            const row = document.createElement('div');
            row.className = 'post-field-row';

            const text = document.createElement('span');
            text.textContent = `${field.column} = ${field.value}`;

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.textContent = 'remove';
            removeBtn.addEventListener('click', () => {
                updateFields.splice(index, 1);
                renderUpdateFields();
                clearUpdateMessage();
            });

            row.appendChild(text);
            row.appendChild(removeBtn);
            fieldListElem.appendChild(row);
        });
    }

    function selectedEventKey() {
        const tupleSelectElem = document.getElementById('groupEventTupleSelect');
        const rawValue = tupleSelectElem.value;

        if (!rawValue) {
            return null;
        }

        const [group_name, event_title] = rawValue.split('||');
        if (!group_name || !event_title) {
            return null;
        }

        return {
            group_name,
            event_title
        };
    }

    function buildUpdateQuery() {
        const key = selectedEventKey();
        if (!key || updateFields.length === 0) {
            return '';
        }

        const setClause = updateFields.map((field) => {
            if (field.column === 'event_date') {
                return `${field.column} = DATE '${field.value}'`;
            }

            if (field.column === 'start_time' || field.column === 'end_time') {
                return `${field.column} = ${field.value}`;
            }

            return `${field.column} = '${field.value.replace(/'/g, "''")}'`;
        }).join(', ');

        const escapedGroupName = key.group_name.replace(/'/g, "''");
        const escapedEventTitle = key.event_title.replace(/'/g, "''");

        return `UPDATE group_events SET ${setClause} WHERE group_name = '${escapedGroupName}' AND event_title = '${escapedEventTitle}';`;
    }

    function renderAvailableTuples() {
        const tableHeader = document.getElementById('groupEventTupleHeader');
        const tableBody = document.getElementById('groupEventTupleBody');
        const tupleSelectElem = document.getElementById('groupEventTupleSelect');

        tupleSelectElem.innerHTML = '';
        tableHeader.innerHTML = '';
        tableBody.innerHTML = '';

        if (availableEvents.length === 0) {
            const option = document.createElement('option');
            option.value = '';
            option.textContent = 'No GROUP_EVENTS tuples available';
            tupleSelectElem.appendChild(option);

            const emptyHeader = document.createElement('th');
            emptyHeader.textContent = 'No tuples available';
            tableHeader.appendChild(emptyHeader);
            return;
        }

        const headerLabels = ['GROUP_NAME', 'EVENT_TITLE', 'EVENT_DATE', 'START_TIME', 'END_TIME', 'EVENT_LOCATION'];
        headerLabels.forEach((label) => {
            const th = document.createElement('th');
            th.textContent = label;
            tableHeader.appendChild(th);
        });

        availableEvents.forEach((row, index) => {
            const [groupName, eventTitle] = row;

            const option = document.createElement('option');
            option.value = `${groupName}||${eventTitle}`;
            option.textContent = `${groupName} | ${eventTitle}`;
            tupleSelectElem.appendChild(option);

            const tr = document.createElement('tr');
            row.forEach((cellValue) => {
                const td = document.createElement('td');
                td.textContent = cellValue;
                tr.appendChild(td);
            });

            tableBody.appendChild(tr);

            if (index === 0) {
                option.selected = true;
            }
        });
    }

    async function fetchAvailableGroupEvents() {
        const response = await fetch('/api/group-events', {
            method: 'GET'
        });

        const responseData = await response.json();
        availableEvents = Array.isArray(responseData.data) ? responseData.data : [];
        renderAvailableTuples();
    }

    function addUpdateField() {
        const columnElem = document.getElementById('groupEventUpdateColumnSelect');
        const valueElem = document.getElementById('groupEventUpdateValueInput');
        const messageElem = document.getElementById('groupEventUpdateMsg');

        const column = columnElem.value;
        const value = valueElem.value.trim();
        messageElem.className = '';

        if (value.length === 0) {
            messageElem.textContent = 'Please provide a value for the selected update column.';
            messageElem.className = 'error-msg';
            return;
        }

        if ((column === 'start_time' || column === 'end_time') && !/^\d+$/.test(value)) {
            messageElem.textContent = `${column} must be an integer.`;
            messageElem.className = 'error-msg';
            return;
        }

        if (column === 'event_date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            messageElem.textContent = 'event_date must be in YYYY-MM-DD format.';
            messageElem.className = 'error-msg';
            return;
        }

        const existingIndex = updateFields.findIndex((item) => item.column === column);

        if (existingIndex >= 0) {
            updateFields[existingIndex].value = value;
        } else {
            updateFields.push({ column, value });
        }

        valueElem.value = '';
        renderUpdateFields();
        clearUpdateMessage();
    }

    function clearUpdateFields() {
        updateFields.length = 0;
        document.getElementById('groupEventUpdateValueInput').value = '';
        renderUpdateFields();
        clearUpdateMessage();
    }

    async function updateGroupEvent() {
        const messageElem = document.getElementById('groupEventUpdateMsg');
        const sqlQuery = buildUpdateQuery();

        if (!selectedEventKey()) {
            messageElem.textContent = 'Select a GROUP_EVENTS tuple to update.';
            messageElem.className = 'error-msg';
            return;
        }

        if (updateFields.length === 0) {
            messageElem.textContent = 'Add at least one non-primary key field to update.';
            messageElem.className = 'error-msg';
            return;
        }

        if (!sqlQuery) {
            messageElem.textContent = 'Unable to build UPDATE query.';
            messageElem.className = 'error-msg';
            return;
        }

        const response = await fetch('/api/update-group-event', {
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
            await fetchAvailableGroupEvents();
            await refreshGroupsR1Table();

            if (typeof refreshCallbacks?.refreshMainTable === 'function') {
                refreshCallbacks.refreshMainTable();
            }

            return;
        }

        messageElem.textContent = responseData.message || 'Update failed.';
        messageElem.className = 'error-msg';
    }

    return {
        async init() {
            document.getElementById('addGroupEventUpdateField').addEventListener('click', addUpdateField);
            document.getElementById('updateGroupEventBtn').addEventListener('click', updateGroupEvent);
            document.getElementById('clearGroupEventUpdateFieldsBtn').addEventListener('click', clearUpdateFields);
            document.getElementById('groupEventTupleSelect').addEventListener('change', () => {
                clearUpdateMessage();
            });

            renderUpdateFields();
            await fetchAvailableGroupEvents();
            await refreshGroupsR1Table();
        }
    };
}

function initGroupEventUpdateFeature(refreshMainTableCallback) {
    const feature = createGroupEventUpdateFeature({
        refreshMainTable: refreshMainTableCallback
    });

    feature.init();
}
