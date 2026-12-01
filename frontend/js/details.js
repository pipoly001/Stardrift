
"use strict";

// ==========================================
// STARD RIFT - JOURNAL ENTRY DETAILS
// ==========================================

const API_URL = "http://localhost:3000/api/entries";

// Get the record ID from the webpage URL
const params = new URLSearchParams(window.location.search);
const entryId = params.get("id");

// ==========================================
// 1. RETRIEVE JOURNAL ENTRY
// ==========================================

async function loadEntry() {
    try {
        if (!entryId) {
            throw new Error("No journal entry was selected.");
        }

        const response = await fetch(`${API_URL}/${entryId}`);

        if (!response.ok) {
            throw new Error("Unable to retrieve journal entry.");
        }

        const entry = await response.json();

        displayEntry(entry);

    } catch (error) {
        showError(error.message);
    }
}

// ==========================================
// 2. DISPLAY JOURNAL ENTRY
// ==========================================

function displayEntry(entry) {
    document.querySelector("#entry-image").src = entry.image_url;
    document.querySelector("#entry-image").alt = entry.nasa_title;

    document.querySelector("#entry-title").textContent = entry.title;
    document.querySelector("#entry-date").textContent = entry.image_date;
    document.querySelector("#nasa-title").textContent = entry.nasa_title;

    document.querySelector("#nasa-description").textContent =
        entry.nasa_description;

    document.querySelector("#entry-notes").textContent =
        entry.notes || "No personal notes added.";

    document.querySelector("#entry-observations").textContent =
        entry.observations || "No observations added.";

    document.querySelector("#entry-rating").textContent =
        entry.rating ? `${entry.rating}/5` : "Not rated";

    document.querySelector("#entry-favorite").textContent =
        entry.is_favorite ? "♥ Favorite" : "Not a favorite";

    // Display the journal record
    document.querySelector("#loading-message").hidden = true;
    document.querySelector("#journal-entry").hidden = false;
}

// ==========================================
// 3. ERROR HANDLING
// ==========================================

function showError(message) {
    document.querySelector("#loading-message").hidden = true;

    const errorMessage = document.querySelector("#error-message");

    errorMessage.textContent = message;
    errorMessage.hidden = false;
}

// ==========================================
// 4. EDIT JOURNAL ENTRY
// ==========================================

document.querySelector("#edit-button").addEventListener("click", () => {
    window.location.href = `edit.html?id=${entryId}`;
});

// ==========================================
// 5. DELETE JOURNAL ENTRY
// ==========================================

document.querySelector("#delete-button").addEventListener("click", () => {
    alert("Delete functionality will be tested separately.");
});

// ==========================================
// 6. INITIALIZE PAGE
// ==========================================

loadEntry();
