const checkConnectionBtn = document.getElementById("check-connection-btn");
const connectionStatusEl = document.getElementById("connection-status");

async function checkDatabaseConnection() {
    connectionStatusEl.textContent = "Checking connection...";
    connectionStatusEl.style.color = "blue";

    try {
        const response = await fetch("/api/check-db-connection");

        if (!response.ok) {
            throw new Error(`Request failed with status ${response.status}`);
        }

        const result = await response.text();

        if (result === "connected") {
            connectionStatusEl.textContent = "✓ Database connected successfully!";
            connectionStatusEl.style.color = "green";
        } else {
            connectionStatusEl.textContent = "✗ Unable to connect to database";
            connectionStatusEl.style.color = "red";
        }
    } catch (error) {
        connectionStatusEl.textContent = `✗ Error: ${error.message}`;
        connectionStatusEl.style.color = "red";
    }
}

// Event listeners
checkConnectionBtn.addEventListener("click", checkDatabaseConnection);

// Removed automatic status check on page load to avoid race conditions
