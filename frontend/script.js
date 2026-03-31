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

// Seed database with initial data
async function seedData() {
    const response = await fetch("/api/seed-data", {
        method: 'POST'
    });
    const responseData = await response.json();

    const messageElement = document.getElementById('seedResultMsg');
    if (responseData.success) {
        messageElement.textContent = "Data seeded successfully!";
        fetchTableData();
    } else {
        messageElement.textContent = "Error seeding data!";
    }
}

// Initialize page functionality
window.onload = function () {
    checkDbConnection();
    fetchTableData();
    document.getElementById("resetSchema").addEventListener("click", resetSchema);
    document.getElementById("seedData").addEventListener("click", seedData);
};

// Refresh displayed table data
function fetchTableData() {
    fetchAndDisplayData();
}
