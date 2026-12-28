// SPDX-License-Identifier: MIT
// Node.js 18+; no external dependencies.
const API_ENDPOINT = "https://aviation-edge.com/v2/public/notams";

function validateDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Dates must use YYYY-MM-DD.");
  }
  const timestamp = Date.parse(value + "T00:00:00Z");
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
    throw new Error("Provide a valid calendar date.");
  }
  return value;
}

function buildParams(selector, code, dateFrom, dateTo) {
  if (!["icao", "iata", "location"].includes(selector) || !/^[a-z0-9]+$/i.test(code || "")) {
    throw new Error("Provide one location selector and one code.");
  }
  const params = new URLSearchParams({ [selector]: code.toUpperCase() });
  if (dateFrom !== undefined) params.set("date_from", validateDate(dateFrom));
  if (dateTo !== undefined) params.set("date_to", validateDate(dateTo));
  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw new Error("date_from must not be later than date_to.");
  }
  return params;
}

function normalizeRecords(payload) {
  if (Array.isArray(payload) && payload.every(record => record && typeof record === "object" && !Array.isArray(record))) {
    return payload;
  }
  if (payload && payload.success === false && payload.error === "No Record Found") {
    return [];
  }
  throw new Error("Unexpected API response. Check your request and subscription.");
}

// Interpret the documented timezone-less format explicitly as UTC.
// Return NaN for unfamiliar or calendar-invalid values; do not guess.
function parseUtcValidity(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}[Tt]\d{2}:\d{2}:\d{2}(?:[Zz])?$/.test(value)) {
    return NaN;
  }
  const normalized = value.replace("t", "T").replace(/[Zz]$/, "");
  const time = Date.parse(normalized + "Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === normalized ? time : NaN;
}

// Checks the overall validity window only, not operational status.
function isWithinValidityWindow(notam, now = Date.now()) {
  const start = parseUtcValidity(notam.startdateutc);
  const end = parseUtcValidity(notam.enddateutc);
  return Number.isFinite(start) && Number.isFinite(end) && start <= now && now <= end;
}

async function fetchNotams(apiKey, selector, code, dateFrom, dateTo) {
  if (!apiKey || apiKey === "API_KEY") {
    throw new Error("Set AVIATION_EDGE_API_KEY to your own subscription key.");
  }
  const params = buildParams(selector, code, dateFrom, dateTo);
  params.set("key", apiKey);

  let response;
  try {
    response = await fetch(API_ENDPOINT + "?" + params, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    // Avoid logging exception objects or authenticated request URLs.
    throw new Error("API request failed. Check connectivity and try again.");
  }
  if (!response.ok) throw new Error("API request failed (HTTP " + response.status + ").");
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("API returned an unexpected response format.");
  }
  return normalizeRecords(payload);
}

async function main() {
  const [selector, code, dateFrom, dateTo, ...extra] = process.argv.slice(2);
  if (!selector || !code || extra.length) {
    console.error("Usage: node get_notams.js <icao|iata|location> <code> [date_from] [date_to]");
    process.exitCode = 1;
    return;
  }
  try {
    const records = await fetchNotams(process.env.AVIATION_EDGE_API_KEY, selector, code, dateFrom, dateTo);
    console.log(JSON.stringify(records, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (require.main === module) main();
module.exports = { buildParams, normalizeRecords, parseUtcValidity, isWithinValidityWindow, fetchNotams };
