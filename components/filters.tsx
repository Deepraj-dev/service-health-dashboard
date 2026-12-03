import { useRef, useState } from "react";
import { CalendarDays, Check, ChevronDown, Layers, Search } from "lucide-react";
import type { UsageReport } from "../lib/usage-report";
import { date } from "./format";

type Props = { report: UsageReport; apply: (filters: UsageReport["filters"]) => void };

export function Filters({ report, apply }: Props) {
  const { filters, available } = report;
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState(filters.from);
  const [to, setTo] = useState(filters.to);
  const [open, setOpen] = useState<"service" | "dates" | null>(null);
  const serviceButton = useRef<HTMLButtonElement>(null);
  const dateButton = useRef<HTMLButtonElement>(null);
  const matches = available.services.filter(name => name.includes(search.trim().toLowerCase()));
  function close() {
    (open === "service" ? serviceButton : dateButton).current?.focus();
    setOpen(null);
  }
  return <div className="filters" onKeyDown={e => { if (e.key === "Escape") close(); }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null); }}>
    <div className="filter-field">
      <button className="control" ref={serviceButton} aria-expanded={open === "service"} onClick={() => { setSearch(""); setOpen(open === "service" ? null : "service"); }}>
        <Layers size={16}/><span>{filters.service ?? "All services"}</span><ChevronDown size={14}/>
      </button>
      {open === "service" && <div className="popover" role="group" aria-label="Service filter">
        <label className="mb-2 flex items-center gap-2 border-b border-rule p-2"><Search size={16}/>
          <input autoFocus aria-label="Search services" className="min-w-0 flex-1" placeholder="Search services…" value={search} onChange={e => setSearch(e.target.value)}/>
        </label>
        {([...(search.trim() ? [] : [null]), ...matches]).map(name => <button className="option" key={name ?? "all"} onClick={() => { close(); apply({ ...filters, service: name }); }}>
          {name ?? "All services"}{name === filters.service && <Check size={15}/>}
        </button>)}
        {!matches.length && <p className="p-2 text-sm">No matching services.</p>}
      </div>}
    </div>
    <div className="filter-field">
      <button ref={dateButton} className="control" aria-expanded={open === "dates"} onClick={() => { setFrom(filters.from); setTo(filters.to); setOpen(open === "dates" ? null : "dates"); }}>
        <CalendarDays size={16}/><span>{filters.from === filters.to ? date(filters.to) : date(filters.from) + " – " + date(filters.to)}</span><ChevronDown size={14}/>
      </button>
      {open === "dates" && <form className="popover date-pop" onSubmit={e => { e.preventDefault(); close(); apply({ ...filters, from, to }); }}>
        <div className="flex gap-2 pb-3">{["Latest day", "Full range"].map((name,i) => <button type="button" key={name} className="preset" onClick={() => { setFrom(i ? available.from : available.to); setTo(available.to); }}>{name}</button>)}</div>
        <label>From<input type="date" required min={available.from} max={available.to} value={from} onChange={e => setFrom(e.target.value)}/></label>
        <label>To<input type="date" required min={from || available.from} max={available.to} value={to} onChange={e => setTo(e.target.value)}/></label>
        <button className="apply">Apply dates</button>
      </form>}
    </div>
  </div>;
}
