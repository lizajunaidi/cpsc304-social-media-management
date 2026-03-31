/**
  * This file contains the following hard-coded queries
  * 
  * Victor (4 Hard-coded Queries):
  *  - Aggregation with Group By        -> Category              -> Groups
  *  - Aggregation with Having          -> Photos with Filters   -> Post (Photos)
  *  - Nested Aggregation with Group By -> Videos with Songs     -> Post (Videos)
  *  - Division                         -> Category with color   -> Cateogory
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

// Categories that have every color present in the category relation
const divisionQuery = `
     SELECT c1.name AS category_name
     FROM category c1
     WHERE NOT EXISTS (
         SELECT 1
    FROM (
      SELECT DISTINCT colour
      FROM category
    ) colors
    WHERE NOT EXISTS (
      SELECT 1
      FROM category c2
      WHERE c2.name = c1.name
        AND c2.colour = colors.colour
    )
  )
  ORDER BY c1.name
`;

// Mapping of tableId to corresponding query
const QUERY_BY_TABLE_ID = {
    groupByTable: aggGroupByQuery,
    havingTable: aggHavingQuery,
    nestedGroupByTable: nestedAggGroupByQuery,
    divisionTable: divisionQuery,
};

// --------------------------------------------------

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
    columns.array.forEach((column) => {
        const th = document.createElement('th');
        th.textContent = column;
        table.querySelector('thead tr').appendChild(th);
    });

    // Add data rows
    data.array.forEach((row) => {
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

    if (!response.ok) {
        console.error("Error fetching table data:", response.status);
        return null;
    }

    const responseData = await response.json();
    return responseData;
}

// Entry point
async function runQuery(tableId) {
    try {
        const query = QUERY_BY_TABLE_ID[tableId];
        if (!query) {
            console.error(`Invalid tableId: ${tableId}`);
            return;
        }

        const responseData = await sendQuery(query);
        parseResults(tableId, responseData);
        console.log(`Query for ${tableId} executed successfully.`);
    } catch (err) {
        console.error("Error running query:", err);
    }
}

// On page load, add event listeners to buttons
window.onload = function () {
    document.getElementById("groupByQuery").addEventListener("click", () => runQuery("groupByTable"));
    document.getElementById("havingQuery").addEventListener("click", () => runQuery("havingTable"));
    document.getElementById("nestedGroupByQuery").addEventListener("click", () => runQuery("nestedGroupByTable"));
    document.getElementById("divisionQuery").addEventListener("click", () => runQuery("divisionTable"));
}