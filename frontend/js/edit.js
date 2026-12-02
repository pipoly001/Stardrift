
"use strict";

const API_BASE = AUTH_API_BASE;
const ENTRIES_URL = `${API_BASE}/entries`;
const NASA_URL = `${API_BASE}/apod`;

const params = new URLSearchParams(window.location.search);

const entryId = params.get("id");
const selectedDate = params.get("date");
const isEditMode = params.has("id");

let currentPhoto = null;
let isLoadingPhoto = false;
let isSaving = false;

const pageTitle = document.querySelector("#page-title");
const editContent = document.querySelector("#edit-content");

const loadingMessage = document.querySelector("#loading-message");
const errorMessage = document.querySelector("#error-message");
const successMessage = document.querySelector("#success-message");

const photoStatus = document.querySelector("#photo-status");
const browseGallery = document.querySelector("#browse-gallery");

const previewImage = document.querySelector("#preview-image");
const previewTitle = document.querySelector("#preview-title");
const previewDate = document.querySelector("#preview-date");
const previewDescription = document.querySelector("#preview-description");

const form = document.querySelector("#journal-form");

const titleInput = document.querySelector("#entry-title");
const notesInput = document.querySelector("#entry-notes");
const observationsInput = document.querySelector("#entry-observations");
const ratingInput = document.querySelector("#entry-rating");
const favoriteInput = document.querySelector("#entry-favorite");

const stars = document.querySelectorAll(".rating-star");
const ratingText = document.querySelector("#rating-text");
const clearRating = document.querySelector("#clear-rating");

const saveButton = document.querySelector("#save-button");
const cancelButton = document.querySelector("#cancel-button");

const earliestDate = "1995-06-16";

const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/New_York"
});


async function requestData(url, options = {}) {
    const isJournalRequest =
        url === ENTRIES_URL ||
        url.startsWith(`${ENTRIES_URL}/`);

    const response = isJournalRequest
        ? await authenticatedFetch(url, options)
        : await fetch(url, options);

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
    }

    return data;
}


function cleanHTML(html) {

    const parser = new DOMParser();

    const doc = parser.parseFromString(
        html || "",
        "text/html"
    );

    doc.querySelectorAll("script, style").forEach(
        element => element.remove()
    );

    return (doc.body.textContent || "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^Explanation:\s*/i, "");
}


function displayPhoto(photo) {

    currentPhoto = {
        nasa_title: photo.nasa_title,
        image_url: photo.image_url,
        image_date: photo.image_date,
        nasa_description: photo.nasa_description
    };

    previewImage.alt = currentPhoto.nasa_title;
    previewImage.src = currentPhoto.image_url;
    previewImage.hidden = false;

    previewTitle.textContent = currentPhoto.nasa_title;
    previewDate.textContent = currentPhoto.image_date;

    previewDescription.textContent =
        currentPhoto.nasa_description;

    updateButtons();
}


function clearPhoto() {

    currentPhoto = null;

    previewImage.hidden = true;
    previewImage.removeAttribute("src");

    previewTitle.textContent = "No Photograph Selected";
    previewDate.textContent = "";

    previewDescription.textContent =
        "Select a photograph from the Explore page.";

    updateButtons();
}


async function loadSelectedPhoto(date) {

    if (
        !date ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        date < earliestDate ||
        date > today
    ) {

        showError("Please select a valid photograph from Explore.");

        return;
    }

    isLoadingPhoto = true;

    photoStatus.textContent =
        "Loading your selected photograph...";

    updateButtons();

    try {

        const data = await requestData(
            `${NASA_URL}?date=${encodeURIComponent(date)}`
        );

        const imageURL = data.hdurl || data.url;

        if (
            data.media_type !== "image" ||
            !imageURL ||
            imageURL.includes("nasa-logo")
        ) {

            throw new Error(
                "This discovery is not a valid astronomy photograph."
            );
        }

        displayPhoto({

            nasa_title: cleanHTML(data.title),
            image_url: imageURL,
            image_date: data.date || date,
            nasa_description: cleanHTML(data.explanation)

        });

        photoStatus.textContent =
            "Photograph selected successfully!";

        if (browseGallery) {

            browseGallery.textContent =
                "Choose a Different Photograph →";
        }

    } catch (error) {

        clearPhoto();

        photoStatus.textContent =
            "Please return to Explore to select a photograph.";

        showError(error.message);

    } finally {

        isLoadingPhoto = false;

        updateButtons();
    }
}


previewImage.addEventListener("error", () => {

    if (!currentPhoto) {
        return;
    }

    previewImage.hidden = true;

    if (isEditMode) {

        photoStatus.textContent =
            "The saved photograph is unavailable, but you can still edit your journal.";

    } else {

        clearPhoto();

        photoStatus.textContent =
            "This photograph could not be loaded. Please return to Explore.";
    }

});


async function loadEntry() {

    loadingMessage.hidden = false;
    editContent.hidden = true;

    isLoadingPhoto = true;

    updateButtons();

    try {

        const entry = await requestData(
            `${ENTRIES_URL}/${encodeURIComponent(entryId)}`
        );

        displayPhoto(entry);

        titleInput.value = entry.title;
        notesInput.value = entry.notes || "";
        observationsInput.value = entry.observations || "";

        ratingInput.value = entry.rating ?? "";

        favoriteInput.checked = entry.is_favorite;

        displayStars(Number(ratingInput.value));

        photoStatus.textContent =
            "You are editing an existing journal entry.";

        editContent.hidden = false;

    } catch (error) {

        showError(error.message);

    } finally {

        isLoadingPhoto = false;
        loadingMessage.hidden = true;

        updateButtons();
    }
}


function displayStars(value) {

    stars.forEach((star) => {

        const starValue = Number(star.dataset.value);

        star.classList.toggle(
            "active",
            starValue <= value
        );

        star.setAttribute(
            "aria-pressed",
            starValue === Number(ratingInput.value)
        );

    });

    ratingText.textContent = value
        ? `${value} out of 5 stars`
        : "Not rated yet";
}


stars.forEach((star) => {

    star.addEventListener("mouseenter", () => {

        displayStars(Number(star.dataset.value));

    });

    star.addEventListener("mouseleave", () => {

        displayStars(Number(ratingInput.value));

    });

    star.addEventListener("click", () => {

        ratingInput.value = star.dataset.value;

        displayStars(Number(ratingInput.value));

    });

});


clearRating.addEventListener("click", () => {

    ratingInput.value = "";

    displayStars(0);

});


form.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (isSaving || isLoadingPhoto) {
        return;
    }

    errorMessage.hidden = true;
    successMessage.hidden = true;

    if (!currentPhoto) {

        showError(
            "Please select a photograph from Explore first."
        );

        return;
    }

    if (!titleInput.value.trim()) {

        showError("Please enter a journal title.");

        return;
    }

    const journalEntry = {

        nasa_title: currentPhoto.nasa_title,
        image_url: currentPhoto.image_url,
        image_date: currentPhoto.image_date,
        nasa_description: currentPhoto.nasa_description,

        title: titleInput.value.trim(),
        notes: notesInput.value.trim(),
        observations: observationsInput.value.trim(),

        rating: ratingInput.value
            ? Number(ratingInput.value)
            : null,

        is_favorite: favoriteInput.checked
    };

    const url = isEditMode
        ? `${ENTRIES_URL}/${encodeURIComponent(entryId)}`
        : ENTRIES_URL;

    const method = isEditMode ? "PUT" : "POST";

    isSaving = true;

    updateButtons();

    try {

        const savedEntry = await requestData(url, {

            method: method,

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(journalEntry)
        });

        const savedId = isEditMode
            ? entryId
            : savedEntry.id;

        if (!savedId) {

            throw new Error(
                "The entry was saved, but no record ID was returned. Check My Journal before trying again."
            );
        }

        window.location.href =
            `details.html?id=${encodeURIComponent(savedId)}`;

    } catch (error) {

        showError(error.message);

    } finally {

        isSaving = false;

        updateButtons();
    }

});


function updateButtons() {

    saveButton.disabled =
        !currentPhoto || isLoadingPhoto || isSaving;

    saveButton.textContent = isSaving
        ? "Saving..."
        : isEditMode
            ? "Save Changes"
            : "Save Entry";
}


function showError(message) {

    errorMessage.textContent = message;

    errorMessage.hidden = false;

    errorMessage.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


async function initializePage() {

    if (!isEditMode && !selectedDate) {

        window.location.replace("explore.html");

        return;
    }

    clearPhoto();

    displayStars(0);

    if (isEditMode) {

        pageTitle.textContent = "Edit Journal Entry";

        if (browseGallery) {
            browseGallery.hidden = true;
        }

        cancelButton.href =
            `details.html?id=${encodeURIComponent(entryId)}`;

        await loadEntry();

    } else {

        pageTitle.textContent = "Add Journal Entry";

        cancelButton.href = "explore.html";

        form.reset();

        displayStars(0);

        editContent.hidden = false;

        await loadSelectedPhoto(selectedDate);
    }

    updateButtons();
}


if (requireLogin()) {
    initializePage();
}



