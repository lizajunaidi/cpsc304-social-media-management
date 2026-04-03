/**
  * This file contains the following hard-coded queries
  * 
  * Victor (4 Hard-coded Queries):
  *  - Aggregation with Group By        -> Category              -> Groups
  *  - Aggregation with Having          -> Photos with Filters   -> Post (Photos)
  *  - Nested Aggregation with Group By -> Videos with Songs     -> Post (Videos)
  *  - Division                         -> Profiles with Follows -> Profile (Users)
  */

// Number of groups in each category
const aggGroupByQuery = `
    SELECT c.name AS category_name,
           COUNT(g.name) AS num_groups
    FROM category c
    LEFT JOIN groups_r1 g
      ON g.category_name = c.name
    GROUP BY c.name
    ORDER BY c.name
`;

// Photos w/ more than 1 filter
const aggHavingQuery = `
    SELECT p.post_id AS photo_id,
           COUNT(f.name) AS num_filters
    FROM photos_r1 p
    JOIN filters f
      ON f.photo_post_id = p.post_id
    GROUP BY p.post_id
    HAVING COUNT(f.name) > 1
    ORDER BY p.post_id
`;

// Songs with the most videos (being used the most)
const nestedAggGroupByQuery = `
    SELECT s.artist,
           s.title,
           COUNT(*) AS num_videos
    FROM videos v
    JOIN songs_r1 s
      ON v.song_artist = s.artist
     AND v.song_title = s.title
    GROUP BY s.artist, s.title
    HAVING COUNT(*) = (
        SELECT MAX(video_count)
        FROM (
            SELECT COUNT(*) AS video_count
            FROM videos v2
            WHERE v2.song_artist IS NOT NULL
              AND v2.song_title IS NOT NULL
            GROUP BY v2.song_artist, v2.song_title
        ) t
    )
`;

// Profiles who follow every other profile (relational division)
const divisionQuery = `
        SELECT p.username
        FROM profiles p
        WHERE NOT EXISTS (
                SELECT 1
                FROM profiles q
                WHERE q.username <> p.username
                    AND NOT EXISTS (
                            SELECT 1
                            FROM follows f
                            WHERE f.follow_username = p.username
                                AND f.followed_username = q.username
                    )
        )
        ORDER BY p.username
`;

// Mapping of tableId to corresponding query
const QUERY_BY_TABLE_ID = {
    groupByTable: aggGroupByQuery,
    havingTable: aggHavingQuery,
    nestedGroupByTable: nestedAggGroupByQuery,
    divisionTable: divisionQuery,
};

const MESSAGE_ID_BY_TABLE_ID = {
    groupByTable: 'groupByResultMsg',
    havingTable: 'havingResultMsg',
    nestedGroupByTable: 'nestedGroupByResultMsg',
    divisionTable: 'divisionResultMsg',
};

// --------------------------------------------------

function showFeedback(messageId, text, type) {
    const messageElement = document.getElementById(messageId);
    if (!messageElement) {
        return;
    }

    messageElement.textContent = text;
    messageElement.classList.remove('message-success', 'message-error');

    if (type === 'success') {
        messageElement.classList.add('message-success');
    } else {
        messageElement.classList.add('message-error');
    }
}

function clearTable(tableId) {
    const table = document.getElementById(tableId);
    if (!table) {
        return;
    }

    const headerRow = table.querySelector('thead tr');
    const tbody = table.querySelector('tbody');

    if (headerRow) {
        headerRow.innerHTML = '';
    }

    if (tbody) {
        tbody.innerHTML = '';
    }
}

// Helper function to parse query results
async function parseResults(tableId, response) {
    const table = document.getElementById(tableId);
    const columns = response.columns;
    const data = response.data;

    if (!columns || columns.length === 0) {
        console.log(`No columns returned for ${tableId}`);

        // Create a header cell to indicate no data
        const headerCell = document.createElement('th');
        headerCell.textContent = 'No data';
        table.querySelector('thead tr').appendChild(headerCell);
        return;
    }

    // Data exists

    // Add column headers
    columns.forEach((column) => {
        const th = document.createElement('th');
        th.textContent = column;
        table.querySelector('thead tr').appendChild(th);
    });

    // Add data rows
    data.forEach((row) => {
        const tr = document.createElement('tr');
        row.forEach((cell) => {
            const td = document.createElement('td');
            td.textContent = cell;
            tr.appendChild(td);
        });

        table.querySelector('tbody').appendChild(tr);
    });

}

// Main function to send queries to backend
async function sendQuery(query) {
    const response = await fetch("/api/table-data", {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query })
    });
    const responseData = await response.json();

    if (!response.ok) {
        console.error("Error fetching table data:", response.status);
        return { ok: false, status: response.status, data: null };
    }

    // Turning it into json and returning it to be parsed by parseResults.
    return { ok: true, status: response.status, data: responseData };
}

// Entry point
async function runQuery(tableId) {
    try {
        const query = QUERY_BY_TABLE_ID[tableId];
        const messageId = MESSAGE_ID_BY_TABLE_ID[tableId];

        // Always clear previous results before rendering new data.
        clearTable(tableId);

        if (!query) {
            console.error(`Invalid tableId: ${tableId}`);
            showFeedback(messageId, 'Invalid query target.', 'error');
            return;
        }

        const result = await sendQuery(query);
        if (!result.ok) {
            showFeedback(messageId, `Error running query. [${result.status}]`, 'error');
            return;
        }

        parseResults(tableId, result.data);
        showFeedback(messageId, `Query executed successfully. [${result.status}]`, 'success');
        console.log(`Query for ${tableId} executed successfully.`);

    } catch (err) {
        console.error("Error running query:", err);
        const messageId = MESSAGE_ID_BY_TABLE_ID[tableId];
        showFeedback(messageId, 'Unexpected error running query.', 'error');
    }
}

// On page load, add event listeners to buttons
window.onload = function () {
    document.getElementById("groupByQuery").addEventListener("click", () => runQuery("groupByTable"));
    document.getElementById("havingQuery").addEventListener("click", () => runQuery("havingTable"));
    document.getElementById("nestedGroupByQuery").addEventListener("click", () => runQuery("nestedGroupByTable"));
    document.getElementById("divisionQuery").addEventListener("click", () => runQuery("divisionTable"));
}