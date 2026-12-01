"use strict";

// ==========================================
// TEMPORARY JOURNAL RECORD
// ==========================================

const entry = {
    id: 1,
    title: "My Favorite Nebula",
    nasa_title: "The Cosmic Cliffs",
    image_url: "https://cdn.esawebb.org/archives/images/screen/weic2205a.jpg",
    image_date: "2022-07-12",
    nasa_description: "A region of star formation captured by the James Webb Space Telescope.",
    notes: "I love the colors and details in this photograph.",
    observations: "The clouds resemble mountains in space.",
    rating: 5,
    is_favorite: true
};

// ==========================================
// DISPLAY JOURNAL RECORD
// ==========================================

function displayEntry(entry) {
    document.querySelector("#entry-image").src = entry.image_url;
    document.querySelector("#entry-title").textContent = entry.title;
    document.querySelector("#entry-date").textContent = entry.image_date;
    document.querySelector("#nasa-title").textContent = entry.nasa_title;
    document.querySelector("#nasa-description").textContent = entry.nasa_description;
    document.querySelector("#entry-notes").textContent = entry.notes;
    document.querySelector("#entry-observations").textContent = entry.observations;
    document.querySelector("#entry-rating").textContent = `${entry.rating}/5`;

    document.querySelector("#entry-favorite").textContent =
        entry.is_favorite ? "♥ Favorite" : "Not a favorite";

    // Hide loading message and display record
    document.querySelector("#loading-message").hidden = true;
    document.querySelector("#journal-entry").hidden = false;
}

// ==========================================
// BUTTON EVENTS
// ==========================================

document.querySelector("#edit-button").addEventListener("click", () => {
    window.location.href = `edit.html?id=${entry.id}`;
});

document.querySelector("#delete-button").addEventListener("click", () => {
    alert("Delete functionality will be connected to the database later.");
});

// ==========================================
// INITIALIZE PAGE
// ==========================================

displayEntry(entry);