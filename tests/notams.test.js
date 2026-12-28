// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const api = require("../examples/javascript/get_notams");
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, "../examples/fixtures/synthetic-notams.json"), "utf8"));

test("single selectors and historical filters", () => {
  for (const [selector, value] of [["icao", "LFPO"], ["iata", "ORY"], ["location", "LFFF"]]) {
    assert.deepEqual(Object.fromEntries(api.buildParams(selector, value)), { [selector]: value });
  }
  assert.deepEqual(
    Object.fromEntries(api.buildParams("location", "LFFF", "2025-01-01", "2025-01-31")),
    { location: "LFFF", date_from: "2025-01-01", date_to: "2025-01-31" }
  );
});

test("reject invalid selector, multi-code and calendar dates", () => {
  for (const args of [
    ["airport", "LFPO"],
    ["icao", "LFPO,EGLL"],
    ["icao", "LFPO", "2025-02-29"],
    ["location", "LFFF", "2025-02-01", "2025-01-01"],
  ]) assert.throws(() => api.buildParams(...args));
});

test("array and confirmed no-record response", () => {
  assert.deepEqual(api.normalizeRecords(fixture), fixture);
  assert.deepEqual(api.normalizeRecords([]), []);
  assert.deepEqual(api.normalizeRecords({ error: "No Record Found", success: false }), []);
  assert.throws(() => api.normalizeRecords({ error: "Other error", success: false }));
  assert.throws(() => api.normalizeRecords(["unexpected"]));
});

test("validity dates are explicitly UTC, not local or operational status", () => {
  assert.equal(api.parseUtcValidity("2026-01-15t09:00:00"), Date.UTC(2026, 0, 15, 9));
  assert.equal(api.parseUtcValidity("2026-01-15T09:00:00Z"), Date.UTC(2026, 0, 15, 9));
  assert.ok(Number.isNaN(api.parseUtcValidity("2026-02-30t09:00:00")));
  assert.ok(Number.isNaN(api.parseUtcValidity("PERM")));
  assert.equal(api.isWithinValidityWindow(fixture[0], Date.UTC(2026, 0, 15, 10)), true);
  assert.equal(api.isWithinValidityWindow(fixture[0], Date.UTC(2026, 0, 15, 12)), false);
});

test("mocked network request and placeholder guard", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls++;
    const parsed = new URL(url);
    assert.equal(parsed.origin + parsed.pathname, "https://aviation-edge.com/v2/public/notams");
    assert.equal(parsed.searchParams.get("key"), "LOCAL_TEST_ONLY");
    assert.equal(parsed.searchParams.get("location"), "LFFF");
    assert.equal(options.headers.Accept, "application/json");
    return { ok: true, json: async () => fixture };
  });
  assert.deepEqual(await api.fetchNotams("LOCAL_TEST_ONLY", "location", "LFFF"), fixture);
  await assert.rejects(api.fetchNotams("API_KEY", "location", "LFFF"));
  assert.equal(calls, 1);
});

test("unexpected HTTP response does not become an empty result", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({ ok: false, status: 500 }));
  await assert.rejects(api.fetchNotams("LOCAL_TEST_ONLY", "icao", "LFPO"), /HTTP 500/);
});
