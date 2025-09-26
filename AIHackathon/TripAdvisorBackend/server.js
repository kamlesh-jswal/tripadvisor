const express = require("express");
const axios = require("axios");
const repair = require("jsonrepair");
const PORT = 3000;
const app = express();
app.use(express.json());

// Simple route
app.get("/", (req, res) => {
  res.send("Hello World from Express server!!!");
});

const LLM_API_KEY =
  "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";
const MAPS_API_KEY = "AIzaSyBEgNq-KD6Uwfr-pjLC5IYOyHkwBTjhLAw";

// Escape POI strings
function escapePOIs(pois) {
  return pois.map((p) => ({
    ...p,
    name: p.name.replace(/"/g, '\\"'),
    address: p.address.replace(/"/g, '\\"'),
  }));
}

// Fetch POIs from Google Maps
async function fetchPOIs(destination, preference, count = 8) {
  const q = encodeURIComponent(`${preference} in ${destination}`);
  const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${q}&key=${MAPS_API_KEY}`;
  const res = await axios.get(url);
  return escapePOIs(
    (res.data.results || []).slice(0, count).map((p) => ({
      name: p.name,
      address: p.formatted_address,
      lat: p.geometry.location.lat,
      lng: p.geometry.location.lng,
      rating: p.rating,
      maps_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        p.name + " " + p.formatted_address
      )}`,
    }))
  );
}

// Call LLM API
async function callLLM(prompt) {
  const res = await axios.post(
    "https://api.openai.com/v1/chat/completions",
    {
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a travel itinerary generator. Return ONLY valid JSON, no explanations.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.2,
      max_tokens: 800,
    },
    { headers: { Authorization: `Bearer ${LLM_API_KEY}` } }
  );
  return res.data.choices[0].message.content;
}

// Safely extract JSON from LLM text
function extractJSON(text) {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first < 0 || last < 0 || last <= first) {
    throw new Error("No valid JSON found in LLM response");
  }
  const jsonText = text.substring(first, last + 1);
  console.log("jsonText: ", jsonText);
  try {
    return JSON.parse(jsonText);
  } catch {
    // fallback repair
    const repaired = repair(jsonText);
    return JSON.parse(repaired);
  }
}

// POST /api/itinerary
app.post("/api/itinerary", async (req, res) => {
  try {
    const { destination, days = 1, preferences = "sightseeing" } = req.body;
    if (!destination)
      return res.status(400).json({ error: "destination required" });

    const pois = await fetchPOIs(destination, preferences, 12);

    // Build prompt dynamically with user input for days
    const prompt = `
SYSTEM: You are an expert travel planner. RETURN ONLY valid JSON, no extra text, no explanations.

USER:
Destination: ${destination}
Number of Days: ${days}
User Preference: ${preferences}
Candidate POIs: ${JSON.stringify(pois)}

Instructions:
1) Create a day-wise itinerary JSON following this schema:
{
  "destination": "string",
  "days": [
    {
      "day": 1,
      "segments": [
        {
          "time": "HH:MM",
          "poi": {
            "name": "string",
            "address": "string"
          },
          "notes": "string",
          "travel_time_minutes": 0
        }
      ]
    }
  ],
  "summary": "short 1-2 sentence summary of the itinerary"
}

2) Include exactly ${days} days. Number each day starting from 1.
3) Use only the POIs provided. Repeat POIs if needed.
4) Each day should include morning, and evening max 2 segments if possible.
5) Provide estimated travel_time_minutes between POIs.
6) Return STRICTLY valid JSON.
`;

    //console.log("Prompt: ", prompt);

    const llmText = await callLLM(prompt);
    const itinerary = extractJSON(llmText);
    console.log("llmText ", llmText);
    return res.json(itinerary);
  } catch (err) {
    console.error(err.message || err);
    return res.status(500).json({ error: "failed to generate itinerary" });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
