import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../app/api/usage/route.ts";

function request(query = "") {
  return GET(new Request("http://localhost/api/usage" + query));
}

test("default response covers every service on the latest day", async () => {
  const response = request();
  assert.equal(response.status, 200);
  const report = await response.json();
  assert.deepEqual(report.filters, { from: "2026-10-30", to: "2026-10-30", service: null });
  assert.equal(report.totals.requests, 1693167);
  assert.equal(report.totals.errors, 12884);
  assert.equal(report.byService.length, 8);
  assert.equal(report.byService[0].service, "search");
});

test("case-insensitive service and inclusive date bounds apply to all metrics", async () => {
  const report = await request("?service=Search&from=2026-10-29&to=2026-10-30").json();
  assert.equal(report.byService.length, 1);
  assert.deepEqual(report.trend.map(row => row.date), ["2026-10-29", "2026-10-30"]);
  assert.equal(report.trend[1].requests, 276439);
  assert.equal(report.trend[1].errors, 9911);
  assert.equal(report.totals.requests, report.trend[0].requests + 276439);
  assert.equal(report.byService[0].endDateP95Ms, 1389);
});

test("partial and missing coverage stay visible", async () => {
  const fleet = await request("?to=2026-10-19").json();
  assert.deepEqual(fleet.coverage, { observed: 7, expected: 8 });
  const gateway = await request("?to=2026-10-19&service=web-gateway").json();
  assert.equal(gateway.totals.requests, null);
  assert.equal(gateway.trend[0].errorRate, null);
  assert.equal(gateway.issues[0].kind, "missing-service");
});

test("invalid, reversed, repeated and unknown filters return JSON errors", async () => {
  for (const query of ["?service=unknown", "?from=2026-02-30", "?to=2026-11-01",
    "?from=2026-10-02&to=2026-10-01", "?from=&to=", "?service=search&service=ledger", "?start=2026-10-01"]) {
    const response = request(query);
    assert.equal(response.status, 400, query);
    assert.equal(typeof (await response.json()).error, "string");
  }
});
