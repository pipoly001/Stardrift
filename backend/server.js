
"use strict";

// ==========================================
// STARD RIFT - BACKEND SERVER
// Space Photography Journal
// ==========================================

// ==========================================
// 1. IMPORT DEPENDENCIES
// ==========================================

const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");

require("dotenv").config();

// ==========================================
// 2. SERVER CONFIGURATION
// ==========================================

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// ==========================================
// 3. SUPABASE DATABASE CONNECTION
// ==========================================

const supabaseURL = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;

let supabase = null;

if (supabaseURL && supabaseKey) {
  supabase = createClient(supabaseURL, supabaseKey);
  console.log("Supabase client initialized.");
} else {
  console.warn("Supabase credentials are missing.");
}

// Check database configuration
function checkDatabase(req, res, next) {
  if (!supabase) {
    return res.status(503).json({
      error: "Database is not configured."
    });
  }

  next();
}

// ==========================================
// 4. HOME / TEST ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to the Stardrift API! 🌌",
    status: "running"
  });
});

// ==========================================
// 5. NASA ASTRONOMY PICTURE OF THE DAY
// ==========================================


// ==========================================
// 5. NASA ASTRONOMY PICTURE OF THE DAY
// Updated NASA WordPress API
// ==========================================

// GET /api/apod
// Optional date: /api/apod?date=2022-07-13

app.get("/api/apod", async (req, res) => {

  try {

    // Determine the requested date

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());

    const date = req.query.date || today;

    // Validate date format

    if (
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date < "1995-06-16" ||
      date > today
    ) {
      return res.status(400).json({
        error: "Please select a valid NASA photograph date."
      });
    }

    // Convert YYYY-MM-DD to NASA's YYMMDD format

    const nasaDate = date.slice(2).replace(/-/g, "");

    // Updated NASA API endpoint

    const nasaURL =
      `https://science.nasa.gov/wp-json/wp/v2/apod-basic/${nasaDate}`;

    // Request astronomy data

    const response = await fetch(nasaURL);

    if (!response.ok) {

      console.error("NASA API error:", response.status);

      return res.status(502).json({
        error: "Unable to retrieve NASA astronomy data.",
        nasaStatus: response.status
      });
    }

    const result = await response.json();

    const data = Array.isArray(result)
      ? result[0]
      : result;

    if (!data || !data.title) {
      return res.status(404).json({
        error: "No astronomy entry found for this date."
      });
    }

    // The new API uses hdurl for the actual image.
    // Its url field points to the NASA article.

    const imageURL = data.hdurl || "";

    // Prevent placeholder images from being returned.

    if (
      data.media_type === "image" &&
      (!imageURL || imageURL.includes("nasa-logo"))
    ) {
      return res.status(502).json({
        error: "NASA did not provide a valid photograph for this date."
      });
    }

    // Convert the new response into Stardrift's
    // existing API format.

    res.json({
      date: data.date || date,
      title: data.title,
      explanation: data.explanation || "",
      media_type: data.media_type,
      url: data.media_type === "image"
        ? imageURL
        : data.url,
      hdurl: imageURL,
      permalink: data.permalink || data.url,
      service_version: "apod-basic"
    });

  } catch (error) {

    console.error("NASA request failed:", error.message);

    res.status(500).json({
      error: "An error occurred while contacting NASA."
    });

  }

});


// ==========================================
// 6. JOURNAL ENTRY VALIDATION
// ==========================================

function validateEntry(entry) {
  const requiredFields = [
    "title",
    "nasa_title",
    "image_url",
    "image_date",
    "nasa_description"
  ];

  for (const field of requiredFields) {
    if (
      typeof entry[field] !== "string" ||
      !entry[field].trim()
    ) {
      return `${field} is required.`;
    }
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.image_date)) {
    return "Image date must use YYYY-MM-DD format.";
  }

  if (
    entry.rating != null &&
    (!Number.isInteger(entry.rating) ||
      entry.rating < 1 ||
      entry.rating > 5)
  ) {
    return "Rating must be between 1 and 5.";
  }

  if (
    entry.is_favorite !== undefined &&
    typeof entry.is_favorite !== "boolean"
  ) {
    return "Favorite status must be true or false.";
  }

  for (const field of ["notes", "observations"]) {
    if (
      entry[field] !== undefined &&
      typeof entry[field] !== "string"
    ) {
      return `${field} must be text.`;
    }
  }

  try {
    const url = new URL(entry.image_url);

    if (!["https:", "http:"].includes(url.protocol)) {
      return "Image URL must use HTTP or HTTPS.";
    }
  } catch {
    return "Invalid image URL.";
  }

  return null;
}

// Select only permitted database fields
function getEntryData(entry) {
  return {
    title: entry.title.trim(),
    nasa_title: entry.nasa_title,
    image_url: entry.image_url,
    image_date: entry.image_date,
    nasa_description: entry.nasa_description,
    notes: entry.notes ?? "",
    observations: entry.observations ?? "",
    rating: entry.rating ?? null,
    is_favorite: entry.is_favorite ?? false
  };
}

// ==========================================
// 7. GET ALL JOURNAL ENTRIES
// ==========================================

// GET /api/entries
// Used by the My Journal page

app.get("/api/entries", checkDatabase, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("journal_entries")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json(data);

  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      error: "Unable to retrieve journal entries."
    });
  }
});

// ==========================================
// 8. GET A SINGLE JOURNAL ENTRY
// ==========================================

// GET /api/entries/:id
// Used by the Record Details page

app.get("/api/entries/:id", checkDatabase, async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("journal_entries")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Journal entry not found."
      });
    }

    res.json(data);

  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      error: "Unable to retrieve journal entry."
    });
  }
});

// ==========================================
// 9. CREATE A JOURNAL ENTRY
// ==========================================

// POST /api/entries
// Used when saving a NASA photograph

app.post("/api/entries", checkDatabase, async (req, res) => {
  try {
    const entry = req.body || {};
    const validationError = validateEntry(entry);

    if (validationError) {
      return res.status(400).json({
        error: validationError
      });
    }

    const { data, error } = await supabase
      .from("journal_entries")
      .insert(getEntryData(entry))
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(data);

  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      error: "Unable to create journal entry."
    });
  }
});

// ==========================================
// 10. UPDATE A JOURNAL ENTRY
// ==========================================

// PUT /api/entries/:id
// Used by the Add/Edit page

app.put("/api/entries/:id", checkDatabase, async (req, res) => {
  try {
    const { id } = req.params;
    const entry = req.body || {};

    const validationError = validateEntry(entry);

    if (validationError) {
      return res.status(400).json({
        error: validationError
      });
    }

    const updatedEntry = {
      ...getEntryData(entry),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from("journal_entries")
      .update(updatedEntry)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Journal entry not found."
      });
    }

    res.json(data);

  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      error: "Unable to update journal entry."
    });
  }
});

// ==========================================
// 11. DELETE A JOURNAL ENTRY
// ==========================================

// DELETE /api/entries/:id
// Used by My Journal and Record Details

app.delete("/api/entries/:id", checkDatabase, async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("journal_entries")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Journal entry not found."
      });
    }

    res.json({
      message: "Journal entry deleted successfully."
    });

  } catch (error) {
    console.error("Database error:", error.message);

    res.status(500).json({
      error: "Unable to delete journal entry."
    });
  }
});

// ==========================================
// 12. UNKNOWN ROUTES
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    error: "Route not found."
  });
});

// ==========================================
// 13. START SERVER
// ==========================================

app.listen(PORT, "127.0.0.1", () => {
  console.log("----------------------------------");
  console.log("🌌 Stardrift Backend Server");
  console.log(`Server running on port ${PORT}`);
  console.log(`Local URL: http://localhost:${PORT}`);
  console.log(
    `Database: ${supabase ? "Configured" : "Not configured"}`
  );
  console.log("----------------------------------");
});

