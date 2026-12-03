"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, ArrowDown, ArrowLeftRight, ArrowUpRight, CircleAlert, Layers, Percent, Server } from "lucide-react";
import type { UsageReport } from "../lib/usage-report";
import { Insight } from "./insight";
import { Filters } from "./filters";
import { date, number, percent } from "./format";
import { Trend } from "./trend";

type Selection = UsageReport["filters"];

async function readReport(filters: Selection, signal: AbortSignal): Promise<UsageReport> {
  const query = new URLSearchParams({ from: filters.from, to: filters.to });
  if (filters.service) query.set("service", filters.service);
  const response = await fetch("/api/usage?" + query, { signal });
  if (!response.ok) throw new Error("Usage request failed");
  return response.json();
}

export function Dashboard({ initial, initialTrend }: { initial: UsageReport; initialTrend: UsageReport["trend"] }) {
  const [view, setView] = useState({ report: initial, trend: initialTrend });
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState<Selection | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const { report, trend } = view;
  const { filters, available, coverage, totals } = report;
  async function apply(next: Selection) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setFailed(null);
    try {
      const selected = readReport(next, controller.signal);
      // On a single day, show its history up to that day for context.
      const history = next.from === next.to && next.from !== available.from
        ? readReport({ ...next, from: available.from }, controller.signal) : selected;
      const [result, context] = await Promise.all([selected, history]);
      if (!controller.signal.aborted) setView({ report: result, trend: context.trend });
    } catch {
      if (!controller.signal.aborted) setFailed(next);
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }
  const scopeCount = filters.service ? 1 : available.services.length;
  const period = (filters.from === filters.to ? date(filters.to) : date(filters.from) + " – " + date(filters.to)) + ", " + filters.to.slice(0,4);
  return <>
    <header className="masthead"><div className="shell flex items-center justify-between gap-4 py-4">
      <div className="flex items-center gap-3 font-semibold tracking-tight"><span className="brand-icon"><Activity size={21}/></span>Service Health Dashboard</div>
      <span className="hidden items-center gap-2 text-sm text-emerald-100 sm:flex"><Layers size={15}/>{available.services.length} services</span>
    </div></header>
    <main className="shell py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-5">
        <div><h1 className="text-4xl font-semibold tracking-[-.055em] sm:text-5xl">Service overview</h1><p className="mt-2 text-sm text-muted">{period} <span aria-hidden="true"> / </span> {filters.service ?? "All services"}</p></div>
        <Filters report={report} apply={apply}/>
      </div>
      <div aria-live="polite" role="status">{pending && <p className="notice">Updating report…</p>}
        {failed && <p className="notice">Couldn’t load that selection. <button className="underline" onClick={() => apply(failed)}>Retry</button></p>}
      </div>
      <div aria-busy={pending} className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5">
        <div className="metric-grid">
          {[
            { label: "Total requests", value: number(totals.requests), icon: ArrowLeftRight, theme: "primary" },
            { label: "Total errors", value: number(totals.errors), icon: CircleAlert, theme: "errors" },
            { label: "Error rate", value: percent(totals.errorRate), icon: Percent, theme: "rate" }
          ].map(({label,value,icon: Icon,theme}) => <section className={"metric "+theme} key={label}>
            <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-medium">{label}</h2><Icon size={18} aria-hidden="true"/></div>
            <p className="metric-value">{value}</p>
          </section>)}
        </div>
        {coverage.observed < coverage.expected && <p className="notice">Incomplete coverage · {coverage.observed} of {coverage.expected} expected service readings. Totals include available readings only.</p>}
        <Insight key={[filters.service, filters.to].join("/")} insight={report.insight} selected={filters.service}
          onInspect={service => apply({ ...filters, service })}/>
        <Trend key={[filters.service,filters.from,filters.to].join("/")} points={trend} expected={scopeCount}/>
        <section className="panel overflow-hidden" aria-labelledby="service-title">
          <div className="p-5 sm:px-7"><h2 id="service-title">Service breakdown</h2><p className="caption">{period} · Ranked by total errors</p></div>
          <ul className="divide-y divide-rule border-t border-rule md:hidden">
            {report.byService.map(row => (
              <li key={row.service} className="px-5 pb-4">
                <button className="service-link min-h-12 w-full" onClick={() => apply({ ...filters, service: row.service })}>
                  <Server size={16}/>{row.service}<ArrowUpRight className="ml-auto" size={16}/>
                </button>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {[
                    ["Requests", number(row.requests)],
                    ["Errors", number(row.errors)],
                    ["Error rate", percent(row.errorRate)],
                    ["p95 on " + date(filters.to), row.endDateP95Ms === null ? "Unavailable" : number(row.endDateP95Ms) + " ms"]
                  ].map(([label, value]) => (
                    <div key={label}><dt className="text-xs text-muted">{label}</dt>
                      <dd className="font-medium tabular-nums">{value}</dd></div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block"><table><thead><tr><th>Service</th><th>Requests</th><th aria-sort="descending">Errors <ArrowDown className="inline" size={12}/></th><th>Error rate</th><th>p95 on {date(filters.to)}</th></tr></thead>
            <tbody>{report.byService.map(row => <tr key={row.service}><th scope="row"><button className="service-link" onClick={() => apply({ ...filters, service: row.service })}><Server size={15}/>{row.service}<ArrowUpRight size={13}/></button></th>
              <td>{number(row.requests)}</td><td>{number(row.errors)}</td><td>{percent(row.errorRate)}</td><td>{row.endDateP95Ms === null ? "Unavailable" : number(row.endDateP95Ms)+" ms"}</td></tr>)}</tbody>
          </table></div>
          <div className="border-t border-rule px-5 py-3 text-xs text-muted sm:px-7">{number(coverage.observed)} of {number(coverage.expected)} expected service readings</div>
        </section>
      </div>
    </main></>;
}
