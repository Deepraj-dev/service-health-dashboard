import usage from "../data/service-usage.json";

const dates = [...new Set(usage.map(row => row.date))].sort();
const services = new Set(usage.map(row => row.service.trim().toLowerCase()));
const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
});

export default function OverviewPage() {
  return (
    <>
      <header className="border-b border-rule bg-surface">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-6 py-5 font-semibold">
          <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 rounded-lg bg-ink p-1 text-white">
            <path d="M3 18h6l4-11 5 18 4-10h7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
          </svg>
          Service Health Dashboard
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Service overview</h1>
        <section className="mt-8 rounded-panel border border-rule bg-surface p-6 sm:p-8" aria-labelledby="coverage">
          <h2 id="coverage" className="text-sm font-semibold text-accent">Dataset coverage</h2>
          <p className="mt-3 text-2xl font-medium tracking-tight">{services.size} services across {dates.length} reporting days</p>
          <p className="mt-2 text-sm text-muted">{dateLabel.format(new Date(dates[0]))} – {dateLabel.format(new Date(dates[dates.length - 1]))}</p>
        </section>
      </main>
    </>
  );
}
