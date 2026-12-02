
"use strict";

const API_URL = "https://stardrift-krav.onrender.com/api/apod";

const photoStatus = document.querySelector("#photo-status");
const photoContent = document.querySelector("#daily-photo-content");
const photoTitle = document.querySelector("#photo-title");
const photoDate = document.querySelector("#photo-date");
const dailyPhoto = document.querySelector("#daily-photo");
const photoDescription = document.querySelector("#photo-description");
const dailyVideo = document.querySelector("#daily-video");
const dailyVideoLink = document.querySelector("#daily-video-link");

function cleanHTML(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html || "", "text/html");

    doc.querySelectorAll("script, style").forEach(element => {
        element.remove();
    });

    return (doc.body.textContent || "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^Explanation:\s*/i, "");
}

function formatDate(date) {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString(
        "en-US",
        {
            year: "numeric",
            month: "long",
            day: "numeric",
            timeZone: "UTC"
        }
    );
}

async function loadPhotoOfTheDay() {
    photoStatus.hidden = false;
    photoContent.hidden = true;
    dailyPhoto.hidden = true;
    dailyVideo.hidden = true;

    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Unable to retrieve today's photograph."
            );
        }

        if (!data.title || !data.date) {
            throw new Error("NASA returned incomplete information.");
        }

        photoTitle.textContent = cleanHTML(data.title);

        photoDate.dateTime = data.date;
        photoDate.textContent = formatDate(data.date);

        photoDescription.textContent =
            cleanHTML(data.explanation) ||
            "No description available.";

        if (data.media_type === "image") {
            const imageURL = data.hdurl || data.url;

            if (!imageURL || imageURL.includes("nasa-logo")) {
                throw new Error(
                    "Today's astronomy photograph is unavailable."
                );
            }

            const image = new URL(imageURL);

            if (image.protocol !== "https:") {
                throw new Error("Invalid astronomy image URL.");
            }

            dailyPhoto.onload = () => {
                dailyPhoto.hidden = false;
                photoStatus.hidden = true;
            };

            dailyPhoto.onerror = () => {
                dailyPhoto.hidden = true;
                photoStatus.textContent =
                    "Today's astronomy image could not be loaded.";
                photoStatus.hidden = false;
            };

            dailyPhoto.alt = cleanHTML(data.title);

            photoStatus.textContent =
                "Loading today's astronomy photograph...";

            dailyPhoto.src = imageURL;

        } else if (data.media_type === "video") {
            const videoURL = new URL(data.url);

            if (videoURL.protocol !== "https:") {
                throw new Error("Invalid astronomy video URL.");
            }

            dailyVideoLink.href = videoURL.href;
            dailyVideo.hidden = false;
            photoStatus.hidden = true;

        } else {
            throw new Error("Unsupported NASA media type.");
        }

        photoContent.hidden = false;

    } catch (error) {
        console.error("Photo of the Day error:", error);

        photoStatus.textContent =
            "Today's cosmic discovery is currently unavailable. Visit Explore to discover more photographs.";

        photoStatus.hidden = false;
    }
}

loadPhotoOfTheDay();
