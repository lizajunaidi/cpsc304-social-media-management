const statusMessageEl = document.getElementById("status-message");
const backendResponseEl = document.getElementById("backend-response");

function renderStatus(message, responseText = "") {
    statusMessageEl.textContent = message;
    backendResponseEl.textContent = responseText;
}

async function loadBackendStatus() {
    renderStatus("Connecting to backend...");

    try {
        const response = await fetch("/api/test");

        if (!response.ok) {
            throw new Error(`Request failed with status ${response.status}`);
        }

        const data = await response.json();
        renderStatus("Backend connected.", data.message);
    } catch (error) {
        renderStatus("Backend connection failed.", error.message);
    }
}

window.addEventListener("DOMContentLoaded", loadBackendStatus);
