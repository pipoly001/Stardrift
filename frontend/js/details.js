
"use strict";

const API_URL = `${AUTH_API_BASE}/entries`;

const params = new URLSearchParams(window.location.search);

let selectedId = params.get("id");
let entries = [];
let isDeleting = false;

const entryList = document.querySelector("#entry-list");
const entryCount = document.querySelector("#entry-count");

const journalEntry = document.querySelector("#journal-entry");
const emptyJournal = document.querySelector("#empty-journal");

const loadingMessage = document.querySelector("#loading-message");
const errorMessage = document.querySelector("#error-message");
const successMessage = document.querySelector("#success-message");

const editButton = document.querySelector("#edit-button");
const deleteButton = document.querySelector("#delete-button");

const deleteModal = document.querySelector("#delete-modal");
const deleteModalMessage = document.querySelector("#delete-modal-message");

const cancelDelete = document.querySelector("#cancel-delete");
const confirmDelete = document.querySelector("#confirm-delete");

deleteModal.setAttribute(
    "aria-labelledby",
    "delete-modal-title"
);

deleteModal.setAttribute(
    "aria-describedby",
    "delete-modal-message"
);


async function requestData(url, options = {}) {
    const response = await authenticatedFetch(url, options);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
    }

    return data;
}


async function loadEntries() {

    loadingMessage.hidden = false;
    errorMessage.hidden = true;

    try {

        entries = await requestData(API_URL);

        if (!Array.isArray(entries)) {
            throw new Error("Invalid journal data received.");
        }

        if (entries.length === 0) {

            showEmptyJournal();

        } else {

            const selectedEntry = entries.find(
                entry => String(entry.id) === String(selectedId)
            );

            selectEntry(
                selectedEntry ? selectedEntry.id : entries[0].id
            );

        }

    } catch (error) {

        showError(error.message);

    } finally {

        loadingMessage.hidden = true;

    }

}


function renderEntryList() {

    entryList.replaceChildren();

    entryCount.textContent =
        `${entries.length} saved ${entries.length === 1 ? "entry" : "entries"}`;

    entries.forEach(entry => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "sidebar-entry";
        button.disabled = isDeleting;

        const isSelected =
            String(entry.id) === String(selectedId);

        button.classList.toggle("active", isSelected);

        button.setAttribute("aria-pressed", isSelected);

        const image = document.createElement("img");

        image.src = entry.image_url;
        image.alt = entry.nasa_title;
        image.loading = "lazy";

        const information = document.createElement("div");

        information.className = "sidebar-entry-info";

        const title = document.createElement("h3");

        title.textContent = entry.title;

        const date = document.createElement("p");

        date.textContent = entry.image_date;

        const rating = document.createElement("span");

        rating.className = "sidebar-rating";

        rating.textContent = entry.rating
            ? "★".repeat(entry.rating) +
              "☆".repeat(5 - entry.rating)
            : "Not rated";

        information.append(title, date, rating);

        if (entry.is_favorite) {

            const favorite = document.createElement("span");

            favorite.className = "sidebar-favorite";
            favorite.textContent = "♥";

            information.appendChild(favorite);

        }

        button.append(image, information);

        button.addEventListener("click", () => {

            if (!isDeleting) {

                successMessage.hidden = true;

                selectEntry(entry.id);

            }

        });

        entryList.appendChild(button);

    });

}


function selectEntry(id) {

    const entry = entries.find(
        item => String(item.id) === String(id)
    );

    if (!entry) {

        showError("Journal entry not found.");

        return;

    }

    selectedId = entry.id;

    const url = new URL(window.location.href);

    url.searchParams.set("id", selectedId);

    window.history.replaceState({}, "", url);

    displayEntry(entry);

    renderEntryList();

}


function displayEntry(entry) {

    errorMessage.hidden = true;
    emptyJournal.hidden = true;

    document.querySelector("#entry-image").src =
        entry.image_url;

    document.querySelector("#entry-image").alt =
        entry.nasa_title;

    document.querySelector("#entry-title").textContent =
        entry.title;

    document.querySelector("#entry-date").textContent =
        entry.image_date;

    document.querySelector("#nasa-title").textContent =
        entry.nasa_title;

    document.querySelector("#nasa-description").textContent =
        entry.nasa_description;

    document.querySelector("#entry-notes").textContent =
        entry.notes || "No personal notes added.";

    document.querySelector("#entry-observations").textContent =
        entry.observations || "No observations added.";

    document.querySelector("#entry-rating").textContent =
        entry.rating
            ? `${"★".repeat(entry.rating)}${"☆".repeat(5 - entry.rating)} (${entry.rating}/5)`
            : "Not rated";

    document.querySelector("#entry-favorite").textContent =
        entry.is_favorite
            ? "♥ Favorite"
            : "Not a favorite";

    journalEntry.hidden = false;

}


function showEmptyJournal() {

    selectedId = null;

    journalEntry.hidden = true;
    emptyJournal.hidden = false;

    const url = new URL(window.location.href);

    url.searchParams.delete("id");

    window.history.replaceState({}, "", url);

    renderEntryList();

}


function showError(message) {

    loadingMessage.hidden = true;

    errorMessage.textContent = message;
    errorMessage.hidden = false;

    errorMessage.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


function showSuccess(message) {

    successMessage.textContent = message;
    successMessage.hidden = false;

}


function updateButtons() {

    editButton.disabled = isDeleting;
    deleteButton.disabled = isDeleting;

    deleteButton.textContent = isDeleting
        ? "Deleting..."
        : "Delete Entry";

    entryList.querySelectorAll("button").forEach(button => {

        button.disabled = isDeleting;

    });

}


function confirmDeletion(title) {

    return new Promise(resolve => {

        deleteModalMessage.textContent =
            `Are you sure you want to delete "${title}"? Your personal notes and observations will also be removed.`;

        deleteModal.returnValue = "cancel";

        deleteModal.addEventListener("close", () => {

            resolve(
                deleteModal.returnValue === "delete"
            );

        }, { once: true });

        deleteModal.showModal();

        cancelDelete.focus();

    });

}


cancelDelete.addEventListener("click", () => {

    deleteModal.close("cancel");

});


confirmDelete.addEventListener("click", () => {

    deleteModal.close("delete");

});


deleteModal.addEventListener("cancel", () => {

    deleteModal.returnValue = "cancel";

});


editButton.addEventListener("click", () => {

    if (selectedId === null || isDeleting) {
        return;
    }

    window.location.href =
        `edit.html?id=${encodeURIComponent(selectedId)}`;

});


deleteButton.addEventListener("click", async () => {

    if (selectedId === null || isDeleting || deleteModal.open) {
        return;
    }

    const entry = entries.find(
        item => String(item.id) === String(selectedId)
    );

    if (!entry) {
        return;
    }

    const deletedId = entry.id;

    const deletedIndex = entries.findIndex(
        item => String(item.id) === String(deletedId)
    );

    const confirmed = await confirmDeletion(entry.title);

    if (!confirmed) {
        return;
    }

    isDeleting = true;

    errorMessage.hidden = true;
    successMessage.hidden = true;

    updateButtons();

    try {

        await requestData(
            `${API_URL}/${encodeURIComponent(deletedId)}`,
            {
                method: "DELETE"
            }
        );

        entries = entries.filter(
            item => String(item.id) !== String(deletedId)
        );

        if (entries.length > 0) {

            const nextIndex = Math.min(
                deletedIndex,
                entries.length - 1
            );

            selectEntry(entries[nextIndex].id);

        } else {

            showEmptyJournal();

        }

        showSuccess("Journal entry deleted successfully!");

    } catch (error) {

        showError(error.message);

    } finally {

        isDeleting = false;

        updateButtons();

    }

});


if (requireLogin()) {
    loadEntries();
}



