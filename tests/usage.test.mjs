import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { prepareUsage, summarizeUsage } from "../lib/usage.ts";

const raw = JSON.parse(readFileSync(new URL("../data/service-usage.json", import.meta.url), "utf8"));
const data = prepareUsage(raw);
const rowsFor = (date, service) => data.records.filter(row =>
  row.date === date && (!service || row.service === service)
);

test("counts the October 12 payments reading once", () => {
  const rows = rowsFor("2026-10-12", "payments-api");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].requests, 92895);
  assert.equal(data.issues.filter(issue => issue.kind === "duplicate").length, 1);
});

test("October 19 retains the canonical payments reading and flags incomplete coverage", () => {
  const rows = rowsFor("2026-10-19");
  assert.equal(rows.length, 7);
  assert.equal(rowsFor("2026-10-19", "payments-api")[0].requests, 95398);
  assert.deepEqual(data.issues.filter(issue => issue.date === "2026-10-19"), [
    { date: "2026-10-19", service: "payments-api", kind: "conflict" },
    { date: "2026-10-19", service: "web-gateway", kind: "missing-service" }
  ]);
  assert.deepEqual(prepareUsage([...raw].reverse()).records, data.records);
});

test("equally plausible conflicting rows leave the service-day unavailable", () => {
  const row = raw[0];
  const result = prepareUsage([row, { ...row, requests: row.requests + 1 }]);
  assert.equal(result.records.length, 0);
  assert.deepEqual(result.issues.map(issue => issue.kind), ["conflict", "missing-service"]);
});

test("missing latency and negative cost preserve traffic and source values", () => {
  const missingLatency = data.records.filter(row => row.p95_ms === null);
  assert.equal(missingLatency.length, 2);
  for (const row of missingLatency) {
    const source = raw.find(item => item.date === row.date && item.service === row.service);
    assert.equal(row.requests, source.requests);
    assert.equal(row.errors, source.errors);
  }
  const search = rowsFor("2026-10-09", "search")[0];
  assert.equal(search.cost_usd, null);
  assert.equal(search.errors, 1695);
  assert.equal(raw.find(row => row.date === search.date && row.service === "search").cost_usd, -130.28);
});

test("weights the latest daily error rate by requests", () => {
  assert.deepEqual(summarizeUsage(rowsFor("2026-10-30")), {
    requests: 1693167, errors: 12884, errorRate: 12884 / 1693167 * 100
  });
});

test("distinguishes missing service readings from measured zero traffic", () => {
  assert.deepEqual(summarizeUsage(rowsFor("2026-10-19", "web-gateway")),
    { requests: null, errors: null, errorRate: null });
  assert.deepEqual(summarizeUsage([{ ...raw[0], requests: 0, errors: 0 }]),
    { requests: 0, errors: 0, errorRate: null });
});
