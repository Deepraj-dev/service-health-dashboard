import source from "../../../data/service-usage.json" with { type: "json" };
import { prepareUsage } from "../../../lib/usage.ts";
import { usageReport } from "../../../lib/usage-report.ts";

const data = prepareUsage(source);

export function GET(request: Request) {
  const report = usageReport(data, new URL(request.url).searchParams);
  return Response.json(report, { status: "error" in report ? 400 : 200 });
}
