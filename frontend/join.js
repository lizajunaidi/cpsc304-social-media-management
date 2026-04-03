function createJoinFeature() {

    // build the join query (get all group information to return all groups that are in the provided category)
    function buildJoinQuery(categoryName) {
        const safeName = categoryName.replace(/'/g, "''");
        return `
            SELECT g.name AS group_name, g.privacy_setting, g.creation_date,
                   g.member_count, c.name AS category, c.colour, c.icon
            FROM groups_r1 g
            JOIN category c ON g.category_name = c.name
            WHERE LOWER(c.name) = LOWER('${safeName}')
        `;
    }

    // clear result message
    function clearJoinMessage() {
        const messageElem = document.getElementById('joinResultMsg');
        messageElem.textContent = '';
        messageElem.className = '';
    }

    // clear join table
    function clearJoinTable() {
        document.querySelector('#joinTable thead tr').innerHTML = '';
        document.querySelector('#joinTable tbody').innerHTML = '';
    }

    // run join query based on provided category name and display the result table
    async function runJoin() {
        const inputElem = document.getElementById('joinUsernameInput');
        const messageElem = document.getElementById('joinResultMsg');
        const categoryName = inputElem.value.trim();

        messageElem.className = '';

        if (!categoryName) {
            messageElem.textContent = 'Please enter a category name.';
            messageElem.className = 'error-msg';
            return;
        }

        const sqlQuery = buildJoinQuery(categoryName);

        const response = await fetch('/api/table-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: sqlQuery })
        });

        const responseData = await response.json();

        clearJoinTable();

        if (!response.ok) {
            messageElem.textContent = 'Query failed.';
            messageElem.className = 'error-msg';
            return;
        }

        const columns = responseData.columns;
        const data = responseData.data;

        if (!columns || columns.length === 0 || data.length === 0) {
            messageElem.textContent = `No groups found for category '${categoryName}'.`;
            messageElem.className = 'error-msg';
            return;
        }

        const headerRow = document.querySelector('#joinTable thead tr');
        columns.forEach(col => {
            const th = document.createElement('th');
            th.textContent = col;
            headerRow.appendChild(th);
        });

        const tbody = document.querySelector('#joinTable tbody');
        data.forEach(row => {
            const tr = document.createElement('tr');
            row.forEach(cell => {
                const td = document.createElement('td');
                td.textContent = cell;
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });

        messageElem.textContent = `Found ${data.length} group(s) in category '${categoryName}'.`;
        messageElem.className = 'success-msg';
    }

    return {
        init() {
            document.getElementById('joinUsernameInput').addEventListener('input', clearJoinMessage);
            document.getElementById('joinBtn').addEventListener('click', runJoin);
        }
    };
}

// create and initialize join feature
function initJoinFeature() {
    const feature = createJoinFeature();
    feature.init();
}