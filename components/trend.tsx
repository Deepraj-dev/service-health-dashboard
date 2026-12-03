import { useState } from "react";
import type { UsageReport } from "../lib/usage-report";
import { date, percent } from "./format";

export function Trend({ points, expected }: { points: UsageReport["trend"]; expected: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const upper = Math.max(0.5, Math.ceil(Math.max(...points.map(p => p.errorRate ?? 0)) * 2) / 2);
  const x = (i: number) => points.length === 1 ? 500 : 8 + i / (points.length - 1) * 984;
  const y = (rate: number) => 8 + 116 * (1 - rate / upper);
  const segments: string[][] = [];
  points.forEach((p, i) => {
    if (p.errorRate === null) return;
    if (!i || points[i - 1].errorRate === null) segments.push([]);
    segments[segments.length - 1].push(x(i) + "," + y(p.errorRate));
  });
  const active = hover === null ? points.length - 1 : Math.min(hover, points.length - 1);
  const point = points[active];
  return (
    <section className="panel p-5 sm:p-7" aria-labelledby="trend-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 id="trend-title">Error rate trend</h2><p className="caption">{date(points[0].date)} – {date(points.at(-1)!.date)} · Daily readings</p></div>
        <div className="legend"><i /> Error rate</div>
      </div>
      <div className="mt-6 flex gap-3">
        <div className="flex w-11 shrink-0 flex-col justify-between pb-1 pt-1 text-right font-mono text-xs text-muted">
          {[upper, upper / 2, 0].map(v => <span key={v}>{percent(v)}</span>)}
        </div>
        <svg role="img" aria-label="Daily error rate, with gaps for missing readings" className="h-36 w-full min-w-0 touch-pan-y"
          viewBox="0 0 1000 132" preserveAspectRatio="none" onPointerLeave={event => { if (event.pointerType === "mouse") setHover(null); }}
          onPointerMove={event => { const box = event.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(points.length - 1, Math.round(((event.clientX - box.left) / box.width * 1000 - 8) / 984 * (points.length - 1))))); }}>
          <defs><linearGradient id="trend-fill" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#67bc97" stopOpacity=".44"/><stop offset="1" stopColor="#67bc97" stopOpacity=".03"/></linearGradient></defs>
          {[8,66,124].map(line => <line key={line} x1="0" x2="1000" y1={line} y2={line} stroke="#dbe2dc" strokeDasharray="4 5"/>)}
          {segments.map(segment => <g key={segment[0]}>
            <polygon points={segment[0].split(",")[0]+",124 "+segment.join(" ")+" "+segment.at(-1)!.split(",")[0]+",124"} fill="url(#trend-fill)"/>
            <polyline points={segment.join(" ")} fill="none" stroke="#167353" strokeWidth="2.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round"/>
          </g>)}
          {points.map((p,i) => p.errorRate !== null && <circle key={p.date} cx={x(i)} cy={y(p.errorRate)} r={i === active ? 4 : 2} fill="#167353"/>)}
        </svg>
      </div>
      <div className="ml-14 flex justify-between font-mono text-xs text-muted"><span>{date(points[0].date)}</span>{points.length > 1 && <span>{date(points.at(-1)!.date)}</span>}</div>
      <div className="mt-4 border-t border-rule pt-3 text-sm text-muted">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><label className="flex items-center gap-2">Reading
          <select aria-label="Inspect daily reading" value={point.date} onChange={e => setHover(points.findIndex(p => p.date === e.target.value))}>
            {points.map(p => <option key={p.date} value={p.date}>{date(p.date)}</option>)}
          </select></label>
          <span><strong className="text-ink">{percent(point.errorRate)}</strong> · {point.reportingServices}/{expected} services reporting</span>
        </div>
      </div>
    </section>
  );
}
