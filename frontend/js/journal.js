
"use strict";

const JOURNAL_API = `${AUTH_API_BASE}/entries`;
const APOD_API = `${AUTH_API_BASE}/apod`;

const savedJournalGrid = document.getElementById("saved-journal-grid");
const journalStatus = document.getElementById("journal-status");
const journalEmpty = document.getElementById("journal-empty");
const logoutButton = document.getElementById("logout-button");

const gallery = document.getElementById("apod-gallery");
const galleryStatus = document.getElementById("gallery-status");
const galleryEmpty = document.getElementById("gallery-empty");
const loadMoreButton = document.getElementById("load-more-button");

const lightbox = document.getElementById("image-lightbox");
const lightboxImage = document.getElementById("lightbox-image");
const lightboxCaption = document.getElementById("lightbox-caption");
const closeLightboxButton = document.getElementById("close-lightbox");

const PHOTOS_PER_LOAD = 8;

let nextDate = new Date();
nextDate.setUTCDate(nextDate.getUTCDate() - 1);

let isLoading = false;
let previousFocus = null;


function formatDate(date) {
    return date.toISOString().split("T")[0];
}


function displayDate(date) {
    if (!date) return "";

    return new Date(`${date.slice(0, 10)}T00:00:00Z`)
        .toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            timeZone: "UTC"
        });
}


function toPlainText(text) {
    const parser = new DOMParser();
    const document = parser.parseFromString(text || "", "text/html");

    document.querySelectorAll("script, style").forEach(element => {
        element.remove();
    });

    return (document.body.textContent || "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^Explanation:\s*/i, "")
        .replace(/Tomorrow['’]s picture:.*$/i, "")
        .trim();
}


function safeURL(value) {
    try {
        const url = new URL(value);

        if (url.protocol === "https:") {
            return url.href;
        }

        return "";
    } catch {
        return "";
    }
}


function shortenText(text, limit = 180) {
    if (text.length <= limit) {
        return text;
    }

    return text.substring(0, limit).trimEnd() + "...";
}


function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}


function createLink(text, href, className) {
    const link = createElement("a", className, text);

    link.href = href;

    return link;
}


function createJournalCard(entry) {
    const card = createElement("article", "journal-card");

    const imageURL = safeURL(entry.image_url);

    if (imageURL) {
        const image = document.createElement("img");

        image.src = imageURL;
        image.alt = entry.nasa_title || entry.title || "Saved astronomy photograph";
        image.loading = "lazy";

        card.appendChild(image);
    }

    const content = createElement("div", "card-content");

    const date = createElement(
        "span",
        "card-date",
        displayDate(entry.image_date)
    );

    const title = createElement(
        "h3",
        "",
        entry.title || entry.nasa_title || "Untitled Entry"
    );

    content.appendChild(date);
    content.appendChild(title);

    if (entry.is_favorite) {
        const favorite = createElement(
            "span",
            "favorite-label",
            "♥ Favorite"
        );

        content.appendChild(favorite);
    }

    if (entry.rating !== null && entry.rating !== undefined) {
        const rating = Math.max(
            0,
            Math.min(5, Math.round(Number(entry.rating) || 0))
        );

        const stars = createElement(
            "p",
            "card-rating",
            "★".repeat(rating) + "☆".repeat(5 - rating)
        );

        stars.setAttribute(
            "aria-label",
            `${rating} out of 5 stars`
        );

        content.appendChild(stars);
    }

    const notes = createElement(
        "p",
        "",
        shortenText(
            entry.notes || "No personal notes added yet.",
            150
        )
    );

    content.appendChild(notes);

    const actions = createElement("div", "card-actions");

    const viewButton = createLink(
        "View Entry",
        `details.html?id=${encodeURIComponent(entry.id)}`,
        "view-entry-button"
    );

    const editButton = createLink(
        "Edit",
        `edit.html?id=${encodeURIComponent(entry.id)}`,
        "explore-link"
    );

    actions.appendChild(viewButton);
    actions.appendChild(editButton);

    content.appendChild(actions);
    card.appendChild(content);

    return card;
}


async function loadSavedJournal() {
    journalStatus.hidden = false;
    journalStatus.classList.remove("error");
    journalStatus.textContent = "Loading your saved discoveries...";

    journalEmpty.hidden = true;
    savedJournalGrid.replaceChildren();

    try {
        const response = await authenticatedFetch(JOURNAL_API);

        if (!response) return;

        if (!response.ok) {
            throw new Error("Unable to retrieve saved journal entries.");
        }

        const data = await response.json();

        const entries = Array.isArray(data)
            ? data
            : data.entries || data.data;

        if (!Array.isArray(entries)) {
            throw new Error("Unexpected journal response.");
        }

        if (entries.length === 0) {
            journalStatus.hidden = true;
            journalEmpty.hidden = false;
            return;
        }

        entries.sort((a, b) => {
            return new Date(b.created_at || 0) -
                new Date(a.created_at || 0);
        });

        entries.forEach(entry => {
            savedJournalGrid.appendChild(
                createJournalCard(entry)
            );
        });

        journalStatus.textContent =
            `${entries.length} saved ${entries.length === 1
                ? "discovery"
                : "discoveries"} in your journal.`;

    } catch (error) {
        console.error("Journal error:", error);

        journalStatus.hidden = false;
        journalStatus.classList.add("error");
        journalStatus.textContent =
            "Unable to load your saved discoveries. Please refresh and try again.";
    }
}


async function getApodPhoto(date) {
    const response = await fetch(
        `${APOD_API}?date=${encodeURIComponent(date)}`
    );

    if (!response.ok) {
        throw new Error("Unable to retrieve NASA photo.");
    }

    return await response.json();
}


function openLightbox(imageURL, title) {
    previousFocus = document.activeElement;

    lightboxImage.src = imageURL;
    lightboxImage.alt = title;
    lightboxCaption.textContent = title;

    lightbox.classList.add("active");
    lightbox.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

    closeLightboxButton.focus();
}


function closeLightbox() {
    if (!lightbox.classList.contains("active")) return;

    lightbox.classList.remove("active");
    lightbox.setAttribute("aria-hidden", "true");

    lightboxImage.removeAttribute("src");
    lightboxCaption.textContent = "";

    document.body.style.overflow = "";

    if (previousFocus) {
        previousFocus.focus();
    }
}


function createGalleryCard(photo) {
    const card = createElement("article", "gallery-card");

    const photoTitle = toPlainText(photo.title) ||
        "Untitled Discovery";

    const imageURL = safeURL(photo.hdurl) ||
        safeURL(photo.url);

    if (photo.media_type === "image" && imageURL) {
        const image = document.createElement("img");

        image.src = imageURL;
        image.alt = photoTitle;
        image.loading = "lazy";
        image.className = "gallery-image";
        image.tabIndex = 0;

        image.setAttribute("role", "button");
        image.setAttribute(
            "aria-label",
            `Enlarge ${photoTitle}`
        );

        image.addEventListener("click", () => {
            openLightbox(imageURL, photoTitle);
        });

        image.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openLightbox(imageURL, photoTitle);
            }
        });

        card.appendChild(image);

    } else if (photo.media_type === "video") {
        const videoURL = safeURL(photo.permalink) ||
            safeURL(photo.url);

        if (videoURL) {
            const videoLink = createLink(
                "View NASA Discovery ↗",
                videoURL,
                ""
            );

            videoLink.target = "_blank";
            videoLink.rel = "noopener noreferrer";

            card.appendChild(videoLink);
        }
    }

    const content = createElement("div", "card-content");

    const date = createElement(
        "span",
        "card-date",
        displayDate(photo.date)
    );

    const title = createElement(
        "h3",
        "",
        photoTitle
    );

    const description = toPlainText(photo.explanation) ||
        "No description available.";

    const explanation = createElement(
        "p",
        "",
        shortenText(description)
    );

    content.appendChild(date);
    content.appendChild(title);
    content.appendChild(explanation);

    if (photo.media_type === "image" && imageURL && photo.date) {
        const actions = createElement("div", "card-actions");

        const saveButton = createLink(
            "Save to Journal",
            `edit.html?date=${encodeURIComponent(photo.date)}`,
            "save-entry-button"
        );

        actions.appendChild(saveButton);
        content.appendChild(actions);
    }

    card.appendChild(content);

    return card;
}


async function loadGallery() {
    if (isLoading) return;

    isLoading = true;

    loadMoreButton.disabled = true;
    loadMoreButton.textContent = "Loading discoveries...";

    galleryStatus.classList.remove("error");
    galleryStatus.textContent = "Loading cosmic discoveries...";

    galleryEmpty.hidden = true;

    let loadedCount = 0;

    const batchStart = new Date(nextDate);

    try {
        const requests = [];

        for (let i = 0; i < PHOTOS_PER_LOAD; i++) {
            const date = formatDate(nextDate);

            requests.push(getApodPhoto(date));

            nextDate.setUTCDate(nextDate.getUTCDate() - 1);
        }

        const results = await Promise.allSettled(requests);

        results.forEach(result => {
            if (result.status !== "fulfilled") return;

            const photo = result.value;

            if (!photo || !photo.title || !photo.date) return;

            if (photo.media_type === "image") {
                const imageURL = safeURL(photo.hdurl) ||
                    safeURL(photo.url);

                if (!imageURL || imageURL.includes("nasa-logo")) {
                    return;
                }

            } else if (photo.media_type === "video") {
                if (!safeURL(photo.permalink) && !safeURL(photo.url)) {
                    return;
                }

            } else {
                return;
            }

            gallery.appendChild(
                createGalleryCard(photo)
            );

            loadedCount++;
        });

        if (loadedCount > 0) {
            galleryStatus.textContent =
                "Discover breathtaking moments from our universe.";

        } else if (results.every(result => result.status === "rejected")) {
            nextDate = batchStart;

            galleryStatus.classList.add("error");
            galleryStatus.textContent =
                "Unable to load discoveries. Please try again.";

            galleryEmpty.hidden = gallery.children.length !== 0;

        } else {
            galleryStatus.textContent =
                "No discoveries were available for these dates. Try loading more.";

            galleryEmpty.hidden = gallery.children.length !== 0;
        }

    } catch (error) {
        console.error("Gallery error:", error);

        nextDate = batchStart;

        galleryStatus.classList.add("error");
        galleryStatus.textContent =
            "Something went wrong while loading the gallery.";

        galleryEmpty.hidden = gallery.children.length !== 0;

    } finally {
        isLoading = false;

        loadMoreButton.disabled = false;
        loadMoreButton.textContent = "Load More Discoveries ✦";
    }
}


loadMoreButton.addEventListener("click", loadGallery);

logoutButton.addEventListener("click", () => {
    logout();
});

closeLightboxButton.addEventListener("click", closeLightbox);

lightbox.addEventListener("click", event => {
    if (event.target === lightbox) {
        closeLightbox();
    }
});

document.addEventListener("keydown", event => {
    if (!lightbox.classList.contains("active")) return;

    if (event.key === "Escape") {
        closeLightbox();
    }

    if (event.key === "Tab") {
        event.preventDefault();
        closeLightboxButton.focus();
    }
});


if (requireLogin()) {
    loadSavedJournal();
    loadGallery();
}
