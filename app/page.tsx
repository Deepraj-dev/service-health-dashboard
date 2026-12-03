import { Dashboard } from "../components/dashboard";
import { dataset } from "../lib/dataset";
import { usageReport } from "../lib/usage-report";

export default function OverviewPage() {
  const latest = usageReport(dataset, new URLSearchParams());
  const history = usageReport(dataset, new URLSearchParams({ from: dataset.dates[0] }));
  if (!latest.totals || !history.totals) throw new Error("Reporting dates unavailable");
  return <Dashboard initial={latest} initialTrend={history.trend} />;
}
