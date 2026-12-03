import { ArrowUpRight, ChartNoAxesCombined } from "lucide-react";
import type { UsageReport } from "../lib/usage-report";
import { date, number, percent } from "./format";

type Props = {
  insight: UsageReport["insight"];
  selected: string | null;
  onInspect: (service: string) => void;
};

export function Insight({ insight, selected, onInspect }: Props) {
  const day = date(insight.date);
  const period = date(insight.baselineFrom) + " – " + date(insight.baselineTo);
  const finding = insight.status === "worsening" ? insight.finding : null;
  return (
    <section className="insight-panel panel p-5 sm:p-7" aria-labelledby="insight-title">
      <div className="flex items-center gap-2 text-sm font-semibold text-accent">
        <ChartNoAxesCombined size={17} aria-hidden="true"/>Daily insight · {day}
      </div>
      <h2 id="insight-title" className="mt-2">
        {finding ? `Error rate rose for ${finding.service}` :
          insight.status === "unavailable" ? "Comparison unavailable" : "No increase among compared services"}
      </h2>
      {insight.status === "worsening" && finding ? <>
        <p className="mt-2 text-sm leading-6">
          The error rate rose from <strong>{percent(finding.baselineRate)}</strong> over {period} to <strong>{percent(finding.currentRate)}</strong> on {day}.
          {" "}{selected ? `The service recorded ${number(finding.errors)} errors that day.` :
            `It accounted for ${number(finding.errors)} of ${number(insight.observedErrors)} observed errors that day.`}
        </p>
        {!selected && <button className="control mt-3" onClick={() => onInspect(finding.service)}>Inspect {finding.service}<ArrowUpRight size={15}/></button>}
      </> : <p className="caption">{insight.status === "unavailable"
        ? `A comparison needs a measured rate on ${day} and seven days of readings with traffic over ${period}.`
        : `Error rates on ${day} were at or below their weighted rates for ${period}.`}</p>}
      {insight.compared < insight.expected && <p className="caption">Comparable services: {insight.compared} of {insight.expected}.</p>}
    </section>
  );
}
