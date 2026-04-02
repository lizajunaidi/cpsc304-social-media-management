function createDeleteFeature() {

    // fetch photos table
    async function fetchPhotosRelationTable() {
        const headerElem = document.getElementById('deleteVideoHeader');
        const bodyElem = document.getElementById('deleteVideoBody');

        if (!headerElem || !bodyElem) {
            return;
        }

        const response = await fetch('/api/photos-data', {
            method: 'GET'
        });

        const responseData = await response.json();
        const columns = responseData.columns || [];
        const rows = responseData.data || [];

        headerElem.innerHTML = '';
        bodyElem.innerHTML = '';

        if (columns.length === 0) {
            const th = document.createElement('th');
            th.textContent = 'No PHOTOS data available';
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


    // fetch filters table
    async function fetchFiltersRelationTable() {
        const response = await fetch('/api/table-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: 'SELECT * FROM filters ORDER BY name' })
        });

        const responseData = await response.json();
        const columns = responseData.columns || [];
        const rows = responseData.data || [];

        const headerElem = document.getElementById('deleteFiltersHeader');
        const bodyElem = document.getElementById('deleteFiltersBody');

        headerElem.innerHTML = '';
        bodyElem.innerHTML = '';

        if (columns.length === 0) {
            const th = document.createElement('th');
            th.textContent = 'No FILTERS data available';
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

    // build the query for deleting based on user provided postId
    function buildDeleteQuery(postId) {
        return `DELETE FROM photos_r1 WHERE post_id = ${postId};`;
    }

    function clearDeleteMessage() {
        const messageElem = document.getElementById('deleteMsg');
        messageElem.textContent = '';
        messageElem.className = '';
    }

    // call delete endpoint here
    async function deleteVideo() {
        const inputElem = document.getElementById('deletePostIdInput');
        const messageElem = document.getElementById('deleteMsg');
        const postId = inputElem.value.trim();

        messageElem.className = '';
        
        if (!postId) {
            messageElem.textContent = 'Please enter a Post ID to delete.';
            messageElem.className = 'error-msg';
            return;
        }

        if (!/^\d+$/.test(postId)) {
            messageElem.textContent = 'Post ID must be a positive integer.';
            messageElem.className = 'error-msg';
            return;
        }

        const sqlQuery = buildDeleteQuery(postId);

        const response = await fetch('/api/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sqlQuery })
        });

        const responseData = await response.json();

        if (response.ok && responseData.success) {
            messageElem.textContent = responseData.message;
            messageElem.className = 'success-msg';
            inputElem.value = '';
            await fetchPhotosRelationTable();
            await fetchFiltersRelationTable();
            return;
        }

        messageElem.textContent = responseData.message || 'Delete failed.';
        messageElem.className = 'error-msg';
    }

    return {
        init() {
            document.getElementById('deletePostIdInput').addEventListener('input', clearDeleteMessage);
            document.getElementById('deleteBtn').addEventListener('click', deleteVideo);
            fetchPhotosRelationTable();
            fetchFiltersRelationTable();
        }
    };
}

function initDeleteFeature() {
    const feature = createDeleteFeature();
    feature.init();
}