export interface UsageRecord {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number | null;
}

type IssueKind = "duplicate" | "conflict" | "missing-service" | "missing-latency" | "negative-cost";
type Issue = { date: string; service: string; kind: IssueKind };

function sameReading(a: UsageRecord, b: UsageRecord) {
  return a.service === b.service && a.region === b.region &&
    a.requests === b.requests && a.errors === b.errors &&
    a.p95_ms === b.p95_ms && a.cost_usd === b.cost_usd;
}

/** The source has one daily reading per service. Region describes that reading. */
export function prepareUsage(source: readonly UsageRecord[]) {
  const dates = [...new Set(source.map(row => row.date))].sort();
  const canonical = (name: string) => name.trim().toLowerCase();
  const services = [...new Set(source.map(row => canonical(row.service)))].sort();
  const groups = new Map<string, UsageRecord[]>();
  const issues: Issue[] = [];
  const records: UsageRecord[] = [];
  for (const row of source) {
    const service = canonical(row.service);
    const key = row.date + "/" + service;
    const group = groups.get(key);
    if (!group) groups.set(key, [row]);
    else if (group.some(other => sameReading(row, other))) {
      issues.push({ date: row.date, service, kind: "duplicate" });
    } else group.push(row);
  }

  for (const date of dates) {
    for (const service of services) {
      const group = groups.get(date + "/" + service) ?? [];
      let selected: UsageRecord | undefined = group[0];
      if (group.length > 1) {
        issues.push({ date, service, kind: "conflict" });
        const exact = group.filter(row => row.service === service);
        selected = exact.length === 1 ? exact[0] : undefined;
      }
      if (!selected) {
        issues.push({ date, service, kind: "missing-service" });
        continue;
      }
      const record = { ...selected, service };
      if (record.p95_ms === null) issues.push({ date, service, kind: "missing-latency" });
      if (record.cost_usd !== null && record.cost_usd < 0) {
        issues.push({ date, service, kind: "negative-cost" });
        record.cost_usd = null;
      }
      records.push(record);
    }
  }
  return { dates, services, records, issues };
}

/** Rate is a percentage. Empty observations and measured zero traffic are distinct. */
export function summarizeUsage(records: readonly UsageRecord[]) {
  if (!records.length) return { requests: null, errors: null, errorRate: null };
  let requests = 0;
  let errors = 0;
  for (const row of records) {
    requests += row.requests;
    errors += row.errors;
  }
  return { requests, errors, errorRate: requests ? (errors / requests) * 100 : null };
}
