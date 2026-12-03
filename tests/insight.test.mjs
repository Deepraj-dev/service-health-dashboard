import assert from "node:assert/strict";
import test from "node:test";
import { serviceInsight } from "../lib/insight.ts";
import { GET } from "../app/api/usage/route.ts";

async function report(query) {
  return GET(new Request("http://localhost/api/usage?" + query)).json();
}

test("latest insight uses the preceding calendar week independently of range start", async () => {
  const a = (await report("")).insight;
  assert.deepEqual(a, (await report("from=2026-10-01")).insight);
  assert.equal(a.status, "worsening");
  assert.equal(a.finding.service, "search");
  assert.equal(a.finding.errors, 9911);
  assert.equal(a.finding.baselineRate.toFixed(2), "2.31");
  assert.equal(a.finding.currentRate.toFixed(2), "3.59");
  assert.equal(a.observedErrors, 12884);
  assert.equal(a.baselineFrom, "2026-10-23");
  assert.equal(a.baselineTo, "2026-10-29");
});

test("requires a reporting day and a complete week for each selected service", async () => {
  for (const query of ["to=2026-10-01", "service=web-gateway&to=2026-10-19", "service=web-gateway&to=2026-10-20"]) {
    assert.equal((await report(query)).insight.status, "unavailable");
  }
  assert.equal((await report("to=2026-10-20")).insight.compared, 7);
});

test("stable, recovering and zero-traffic services are handled explicitly", () => {
  const rows = Array.from({length: 8}, (_, i) => ({
    date: "2026-10-0" + (i + 1), service: "search", requests: 100, errors: 2
  }));
  const compare = () => serviceInsight(rows, ["search"], rows[7].date).status;
  assert.equal(compare(), "no-increase");
  rows[7].errors = 1;
  assert.equal(compare(), "no-increase");
  rows[7].requests = 0;
  assert.equal(compare(), "unavailable");
});
