import { serviceInsight } from "./insight.ts";
import { prepareUsage, summarizeUsage } from "./usage.ts";

export function usageReport(data: ReturnType<typeof prepareUsage>, query: URLSearchParams) {
  const firstDate = data.dates[0];
  const lastDate = data.dates[data.dates.length - 1];
  const service = query.get("service")?.trim().toLowerCase() ?? null;
  const to = query.get("to") ?? lastDate;
  const from = query.get("from") ?? to;

  for (const key of query.keys()) {
    if (!["service", "from", "to"].includes(key) || query.getAll(key).length > 1) {
      return { error: "Use service, from and to at most once each." };
    }
  }
  if (service !== null && !data.services.includes(service)) {
    return { error: "Unknown service. Omit service to include all services." };
  }
  if (!data.dates.includes(from) || !data.dates.includes(to) || from > to) {
    return { error: `Choose reporting dates between ${firstDate} and ${lastDate}, with from on or before to.` };
  }

  const dates = data.dates.filter(date => date >= from && date <= to);
  const services = service === null ? data.services : [service];
  const inScope = (item: { service: string; date: string }) =>
    item.date >= from && item.date <= to && services.includes(item.service);
  const records = data.records.filter(inScope);
  const byService = services.map(name => {
    const rows = records.filter(row => row.service === name);
    return {
      service: name, ...summarizeUsage(rows),
      reportingDays: rows.length,
      // A daily percentile cannot be combined into a range percentile.
      endDateP95Ms: rows.find(row => row.date === to)?.p95_ms ?? null
    };
  }).sort((a, b) => (b.errors ?? -1) - (a.errors ?? -1) || a.service.localeCompare(b.service));

  return {
    available: { from: firstDate, to: lastDate, services: data.services },
    filters: { from, to, service },
    totals: summarizeUsage(records),
    insight: serviceInsight(data.records, services, to),
    coverage: { observed: records.length, expected: dates.length * services.length },
    byService,
    trend: dates.map(date => {
      const rows = records.filter(row => row.date === date);
      return { date, ...summarizeUsage(rows), reportingServices: rows.length };
    }),
    issues: data.issues.filter(inScope)
  };
}

export type UsageReport = Extract<ReturnType<typeof usageReport>, { totals: unknown }>;
