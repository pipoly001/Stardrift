
"use strict";

function initializeExplore() {

    const dateInput = document.getElementById("apod-date");
    const searchForm = document.getElementById("date-search-form");
    const searchButton = document.getElementById("search-button");
    const randomButton = document.getElementById("random-button");
    const statusMessage = document.getElementById("explore-status");

    const resultSection = document.getElementById("apod-result");
    const apodImage = document.getElementById("apod-image");
    const apodTitle = document.getElementById("apod-title");
    const apodDate = document.getElementById("apod-date-display");
    const apodExplanation = document.getElementById("apod-explanation");

    const videoSection = document.getElementById("apod-video");
    const videoLink = document.getElementById("apod-video-link");

    const saveButton = document.getElementById("save-journal-button");

    const API_URL = "https://stardrift-krav.onrender.com/api/apod";

    let currentApod = null;
    let isLoading = false;

    const earliestDate = "1995-06-16";

    const todayString = new Date().toLocaleDateString("en-CA", {
        timeZone: "America/New_York"
    });

    dateInput.value = todayString;
    dateInput.min = earliestDate;
    dateInput.max = todayString;

    saveButton.disabled = true;


    function cleanHTML(html) {

        const parser = new DOMParser();

        const doc = parser.parseFromString(
            html || "",
            "text/html"
        );

        doc.querySelectorAll("script, style").forEach(element => {
            element.remove();
        });

        return (doc.body.textContent || "")
            .replace(/\s+/g, " ")
            .trim()
            .replace(/^Explanation:\s*/i, "");

    }


    function generateRandomDate() {

        const start = Date.parse(earliestDate);
        const end = Date.parse(todayString);

        const days = Math.floor((end - start) / 86400000);
        const randomDay = Math.floor(Math.random() * (days + 1));

        return new Date(start + randomDay * 86400000)
            .toISOString()
            .split("T")[0];

    }


    async function fetchApod(date) {

        if (isLoading) return;

        isLoading = true;
        currentApod = null;

        apodImage.onload = null;
        apodImage.onerror = null;

        statusMessage.textContent = "";
        statusMessage.classList.remove("error");

        resultSection.hidden = true;

        searchButton.disabled = true;
        randomButton.disabled = true;

        searchButton.textContent = "Exploring...";

        saveButton.disabled = true;

        try {

            const response = await fetch(
                `${API_URL}?date=${encodeURIComponent(date)}`
            );

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.error || "Unable to retrieve NASA data."
                );

            }

            if (!data.url || !data.title) {

                throw new Error(
                    "NASA returned incomplete image information."
                );

            }

            currentApod = {
                ...data,
                date: data.date || date
            };

            apodTitle.textContent = cleanHTML(data.title);

            apodDate.textContent = currentApod.date;

            apodExplanation.textContent =
                cleanHTML(data.explanation) ||
                "No description available.";

            apodImage.hidden = true;
            videoSection.hidden = true;

            if (data.media_type === "image") {

                const imageURL = data.hdurl || data.url;

                if (imageURL.includes("nasa-logo")) {

                    throw new Error(
                        "No valid astronomy photograph is available for this date."
                    );

                }

                apodImage.onload = () => {

                    saveButton.disabled = false;

                    statusMessage.textContent =
                        "Your cosmic discovery is ready! ✨";

                };

                apodImage.onerror = () => {

                    saveButton.disabled = true;

                    statusMessage.textContent =
                        "The astronomy image could not be loaded.";

                    statusMessage.classList.add("error");

                };

                apodImage.alt = cleanHTML(data.title);

                saveButton.textContent = "Save to My Journal";

                statusMessage.textContent =
                    "Loading your astronomy photograph...";

                apodImage.src = imageURL;
                apodImage.hidden = false;

            } else if (data.media_type === "video") {

                videoSection.hidden = false;
                videoLink.href = data.url;

                saveButton.disabled = true;

                statusMessage.textContent =
                    "Enjoy this astronomy video! Only photographs can be saved to your journal.";

            } else {

                throw new Error(
                    "Unsupported NASA media type."
                );

            }

            resultSection.hidden = false;

        } catch (error) {

            console.error("Explore error:", error);

            currentApod = null;

            saveButton.disabled = true;

            statusMessage.textContent =
                error.message ||
                "Something went wrong. Please try again.";

            statusMessage.classList.add("error");

        } finally {

            isLoading = false;

            searchButton.disabled = false;
            randomButton.disabled = false;

            searchButton.textContent = "Explore Universe ✦";

        }

    }


    searchForm.addEventListener("submit", event => {

        event.preventDefault();

        const selectedDate = dateInput.value;

        if (!selectedDate) {

            statusMessage.textContent =
                "Please select a date.";

            statusMessage.classList.add("error");

            return;

        }

        if (
            selectedDate < earliestDate ||
            selectedDate > todayString
        ) {

            statusMessage.textContent =
                "Please select a valid astronomy photograph date.";

            statusMessage.classList.add("error");

            return;

        }

        fetchApod(selectedDate);

    });


    randomButton.addEventListener("click", () => {

        if (isLoading) return;

        let randomDate = generateRandomDate();

        while (randomDate === dateInput.value) {

            randomDate = generateRandomDate();

        }

        dateInput.value = randomDate;

        fetchApod(randomDate);

    });


    saveButton.addEventListener("click", () => {

        if (!currentApod || isLoading) return;

        if (currentApod.media_type !== "image") {

            statusMessage.textContent =
                "Only astronomy photographs can be saved to your journal.";

            statusMessage.classList.add("error");

            return;

        }

        window.location.href =
            `edit.html?date=${encodeURIComponent(currentApod.date)}`;

    });


    fetchApod(todayString);

}


document.addEventListener("DOMContentLoaded", () => {

    if (document.getElementById("explore-page")) {

        initializeExplore();

    }

});


