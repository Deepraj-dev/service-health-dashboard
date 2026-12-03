import { dataset } from "../../../lib/dataset.ts";
import { usageReport } from "../../../lib/usage-report.ts";


export function GET(request: Request) {
  const report = usageReport(dataset, new URL(request.url).searchParams);
  return Response.json(report, { status: "error" in report ? 400 : 200 });
}
