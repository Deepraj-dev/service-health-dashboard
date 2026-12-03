import { summarizeUsage, type UsageRecord } from "./usage.ts";

function daysBefore(date: string, days: number) {
  const value = new Date(date);
  value.setUTCDate(value.getUTCDate() - days);
  return value.toISOString().slice(0, 10);
}

export function serviceInsight(records: readonly UsageRecord[], services: string[], date: string) {
  const baselineFrom = daysBefore(date, 7);
  const baselineTo = daysBefore(date, 1);
  const day = records.filter(row => row.date === date && services.includes(row.service));
  const baseline = records.filter(row => row.date >= baselineFrom && row.date <= baselineTo);
  const candidates = [];
  let compared = 0;
  for (const row of day) {
    const history = baseline.filter(previous => previous.service === row.service);
    if (history.length !== 7 || row.requests === 0) continue;
    const baselineRate = summarizeUsage(history).errorRate;
    if (baselineRate === null) continue;
    compared++;
    const currentRate = row.errors / row.requests * 100;
    if (currentRate > baselineRate) {
      candidates.push({ service: row.service, errors: row.errors, currentRate, baselineRate });
    }
  }
  candidates.sort((a, b) => b.errors - a.errors || a.service.localeCompare(b.service));
  const scope = { date, baselineFrom, baselineTo, compared, expected: services.length };
  if (candidates.length) return {
    ...scope, status: "worsening" as const, finding: candidates[0],
    observedErrors: day.reduce((sum, row) => sum + row.errors, 0)
  };
  return { ...scope, status: compared ? "no-increase" as const : "unavailable" as const };
}
