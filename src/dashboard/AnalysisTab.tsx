// Pagina Analiză din dashboard-nibiru (Analysis.tsx), fără shadcn și recharts: aceleași widgeturi, aceeași logică din @nibiru.
import { useMemo, useState, type ReactNode } from "react";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { timeLabel } from "@nibiru/history.js";
import { alertText, alertAction } from "@nibiru/alerts.js";
import { reportCsv } from "@nibiru/analytics.js";
import { dayReport, reportText } from "@nibiru/dayReport.js";
import { LEVELS } from "@nibiru/heat.js";
import { btnQuiet } from "../components/ui";
import { LineChart, Legend } from "./Chart";
import { AskPanel } from "./AskPanel";
import { SAMPLING, SPONSOR, analytics, nf, points } from "./shared";

const DAYS = 3;
const STAND_KINDS = ["bar", "food", "activity"];
const KIND_PLURAL: Record<string, string> = { stage: "Scene", bar: "Baruri", food: "Mâncare", activity: "Activități", wc: "WC" };
const DAY_COLORS = ["#A98BFF", "#FF7AD9", "#F4F4F8"];
const REPORT_PDF = "/reports/pingpack-raportul-zilei-demo.pdf";
const SPONSOR_PDF = "/reports/pingpack-raport-sponsori-demo.pdf";
const minutes = (v: number) => `${Math.round(v)} min`;
const when = (day: number, minute: number) => `Ziua ${day + 1}, ${timeLabel(minute)}`;
const decimal = (v: number) => v.toFixed(1).replace(".", ",");
const btnSmall = `${btnQuiet} h-9 px-3 text-xs`;

type Stand = { day: number; visitors: number; dwell: number; peak: { minute: number; phones: number } };

function Card({ title, note, className = "", children }: { title: string; note?: string; className?: string; children: ReactNode }) {
  return (
    <section className={`flex min-w-0 flex-col gap-3 rounded-xl border border-night-700 bg-night-900 p-4 ${className}`} aria-label={title}>
      <header>
        <h3 className="text-sm font-semibold text-paper">{title}</h3>
        {note && <p className="mt-0.5 text-xs leading-relaxed text-mist-400">{note}</p>}
      </header>
      {children}
    </section>
  );
}

function Figure({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-lg border border-night-700 bg-night-800 px-3 py-2.5">
      <p className="text-xs text-mist-400">{label}</p>
      <p className="mt-1 font-mono text-xl font-semibold tabular-nums tracking-tight text-paper">{value}</p>
      <p className="mt-0.5 text-xs text-mist-400">{detail}</p>
    </div>
  );
}

function downloadCsv() {
  const url = URL.createObjectURL(new Blob([reportCsv(analytics().sponsor, SAMPLING)], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "nibiru-2026-sponsor-exemplu.csv" });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AnalysisTab() {
  const { totals, grid, forecast, alerts, sponsor, places, trend } = analytics();
  const [range, setRange] = useState(-1); // -1 = tot festivalul, ca în dashboard
  const days = range < 0 ? [0, 1, 2] : [range];
  const reportDay = range < 0 ? DAYS - 1 : range;
  // liveDay -1, fără SOS și fără cicluri: pe site nu există o sesiune live, deci nici incidente inventate
  const report = useMemo(
    () => dayReport({ points, grid, totals, day: reportDay, sampling: SAMPLING, alerts, forecast, liveDay: -1, sos: [], cycles: [] }),
    [reportDay],
  );

  const peak = days.map((d) => ({ day: d, ...totals[d].reduce((a, b) => (b.phones > a.phones ? b : a)) }))
    .reduce((a, b) => (b.phones > a.phones ? b : a));
  const inRange = places.map(({ point, days: all }: { point: { id: string; name: string; kind: string; sponsor?: string }; days: Stand[] }) => {
    const chosen = days.map((d) => all[d]);
    const visitors = chosen.reduce((s, d) => s + d.visitors, 0);
    const dwell = visitors ? chosen.reduce((s, d) => s + d.dwell * d.visitors, 0) / visitors : 0;
    const best = chosen.reduce((a, b) => (b.peak.phones > a.peak.phones ? b : a));
    return { point, visitors, dwell, peak: { day: best.day, ...best.peak } };
  });
  const stands = inRange.filter((p) => STAND_KINDS.includes(p.point.kind));
  const standVisits = stands.reduce((s, p) => s + p.visitors, 0);
  const standDwell = standVisits ? stands.reduce((s, p) => s + p.dwell * p.visitors, 0) / standVisits : 0;
  const top = inRange.filter((p) => p.point.kind !== "wc").sort((a, b) => b.visitors - a.visitors).slice(0, 8);
  const byKind = Object.keys(KIND_PLURAL).map((kind) => ({ kind, visits: inRange.filter((p) => p.point.kind === kind).reduce((s, p) => s + p.visitors, 0) * SAMPLING }));
  const mostKind = Math.max(1, ...byKind.map((k) => k.visits));
  const labels = totals[0].map((slot: { minute: number }) => timeLabel(slot.minute));
  const people = (series: { phones: number }[]) => series.map((s) => s.phones * SAMPLING);
  const mostSponsorDay = Math.max(1, ...sponsor.days.map((d: { visitors: number }) => d.visitors));
  const rangeNote = range < 0 ? "toate cele 3 zile" : `Ziua ${range + 1}`;

  return (
    <div className="flex flex-col gap-3 p-3 sm:p-4 lg:h-full lg:overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-mist-300">Din cele 3 zile simulate. Cifre în oameni: telefoane × {SAMPLING}.</p>
        <div role="radiogroup" aria-label="Perioada" className="flex rounded-full border border-night-700 bg-night-800 p-0.5">
          {[-1, 0, 1, 2].map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={range === d}
              onClick={() => setRange(d)}
              className={`h-8 rounded-full px-3 text-xs font-semibold transition-colors duration-150 ${range === d ? "bg-paper text-night-950" : "text-mist-300 hover:text-paper"}`}
            >
              {d < 0 ? "Tot festivalul" : `Ziua ${d + 1}`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-12">
        <Card title="Pe scurt" className="lg:col-span-12">
          <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
            <Figure label="Oameni la vârf" value={nf(peak.phones * SAMPLING)} detail={when(peak.day, peak.minute)} />
            <Figure label="Vizite la standuri" value={nf(standVisits * SAMPLING)} detail="baruri, mâncare și activități" />
            <Figure label="Timp mediu la un stand" value={minutes(standDwell)} detail="ponderat cu numărul de vizite" />
            <Figure label="Sponsori" value="1" detail={`${sponsor.stands.length} standuri cu sponsor (exemplu)`} />
          </div>
        </Card>

        <Card title="Oameni în festival, pe ore" note="Fiecare zi, de la 16:00 la 04:00" className="lg:col-span-7">
          <LineChart
            label={`Oamenii din festival în cele 3 zile; vârful din ${rangeNote}: ${when(peak.day, peak.minute)}, ${nf(peak.phones * SAMPLING)} oameni.`}
            labels={labels}
            series={totals.map((series: { phones: number }[], d: number) => ({ label: `Ziua ${d + 1}`, values: people(series), color: DAY_COLORS[d], width: days.includes(d) ? 2.25 : 1.25, opacity: days.includes(d) ? 1 : 0.3 }))}
          />
          <Legend items={DAY_COLORS.map((color, d) => ({ label: `Ziua ${d + 1}`, color, faint: !days.includes(d) }))} />
        </Card>

        <Card title="Vizite pe tip de loc" note={range < 0 ? "Toate cele 3 zile" : `Ziua ${range + 1}`} className="lg:col-span-5">
          <ul className="flex flex-col gap-2.5">
            {byKind.map(({ kind, visits }) => (
              <li key={kind} className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-2 text-sm">
                <span className="text-mist-300">{KIND_PLURAL[kind]}</span>
                <span className="h-2 rounded-full bg-night-800"><span className="block h-full rounded-full bg-cyan/80" style={{ width: `${(visits / mostKind) * 100}%` }} /></span>
                <span className="text-right font-mono text-xs tabular-nums text-paper">{nf(visits)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card
          title="Prognoză pentru mâine"
          note={`Ziua 4: media zilelor, adusă la nivelul Zilei 3 × creștere (${trend >= 0 ? "+" : ""}${Math.round(trend * 100)}%, trendul celor 3 zile), plus 10% la seturile de headliner (22:00–01:00). Programul de mâine nu e introdus, așa că folosim programul din Ziua 3.`}
          className="lg:col-span-7"
        >
          <p className="text-sm text-paper">Vârf estimat la <strong className="font-mono">{timeLabel(forecast.peak.minute)}</strong>, cu <strong className="font-mono">~{nf(forecast.peak.phones * SAMPLING)}</strong> oameni.</p>
          <LineChart
            label={`Prognoza pentru Ziua 4: vârf la ${timeLabel(forecast.peak.minute)}, ~${nf(forecast.peak.phones * SAMPLING)} oameni.`}
            labels={labels}
            band={{ lo: forecast.rows.map((r: { band: number[] }) => r.band[0] * SAMPLING), hi: forecast.rows.map((r: { band: number[] }) => r.band[1] * SAMPLING) }}
            series={[
              ...[0, 1, 2].map((d) => ({ label: `Ziua ${d + 1}`, values: forecast.rows.map((r: { days: number[] }) => r.days[d] * SAMPLING), color: DAY_COLORS[d], width: 1.25, opacity: 0.35 })),
              { label: "Ziua 4", values: forecast.rows.map((r: { forecast: number }) => r.forecast * SAMPLING), color: "var(--color-cyan)", width: 2.25, dash: "6 4" },
            ]}
          />
          <Legend items={[{ label: "Prognoză Ziua 4", color: "var(--color-cyan)", dash: true }, { label: "Zilele 1–3, estompate", color: "#B4B4C8", faint: true }]} />
        </Card>

        <Card title="Alerte istorice" note="Locuri care trec în Risc sau mai rău cam la aceeași oră în cel puțin 2 zile. Densitate = oameni / aria locului." className="lg:col-span-5">
          <ul className="flex flex-col gap-2">
            {alerts.slice(0, 5).map((a: Parameters<typeof alertText>[0] & { days: number[]; peak: { day: number; minute: number; density: number } }) => (
              <li key={`${a.point.id}-${a.start}`} className="rounded-lg border border-night-700 bg-night-800 px-3 py-2.5 text-sm">
                <p className="flex items-start gap-2 font-medium text-paper">
                  <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: `rgb(${LEVELS[2].color.join(" ")})` }} />
                  {alertText(a, DAYS)}
                </p>
                <p className="mt-1 pl-4 text-xs text-mist-400">{a.days.map((d: number) => `Ziua ${d + 1}`).join(", ")} · vârf {decimal(a.peak.density)} oameni/m² ({when(a.peak.day, a.peak.minute)})</p>
                <p className="mt-1 pl-4 text-xs text-mist-300">{alertAction(a)}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Cele mai vizitate locuri" note={`Scene și standuri · ${rangeNote}`} className="lg:col-span-7">
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[28rem] text-sm">
              <thead className="text-left text-xs text-mist-400">
                <tr className="border-b border-night-700">
                  <th className="px-1 py-2 font-medium">Loc</th>
                  <th className="px-1 py-2 text-right font-medium">Vizite</th>
                  <th className="px-1 py-2 text-right font-medium">Timp mediu</th>
                  <th className="px-1 py-2 text-right font-medium">Cel mai aglomerat</th>
                </tr>
              </thead>
              <tbody>
                {top.map(({ point, visitors, dwell, peak: best }) => (
                  <tr key={point.id} className="border-b border-night-700/60 last:border-0">
                    <td className="px-1 py-2 text-paper">
                      {point.name}
                      {point.sponsor && <span className="ml-2 rounded-md bg-cyan/10 px-1.5 py-0.5 text-[11px] font-medium text-cyan">{point.sponsor}</span>}
                    </td>
                    <td className="px-1 py-2 text-right font-mono tabular-nums text-paper">{nf(visitors * SAMPLING)}</td>
                    <td className="px-1 py-2 text-right font-mono tabular-nums text-mist-300">{minutes(dwell)}</td>
                    <td className="px-1 py-2 text-right text-xs text-mist-400">{when(best.day, best.minute)} · {nf(best.phones * SAMPLING)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Sponsori" note={`„${SPONSOR}” e un exemplu, nu o marcă reală. Raportul acoperă tot festivalul: vizite la standurile lui, cât au stat oamenii și ora de vârf.`} className="lg:col-span-5">
          <p className="truncate text-xs text-mist-300">{sponsor.stands.map((s: { name: string }) => s.name).join(", ")}</p>
          <dl className="grid grid-cols-3 gap-2">
            <div><dt className="text-xs text-mist-400">Vizite</dt><dd className="font-mono text-lg font-semibold tabular-nums text-paper">{nf(sponsor.visitors * SAMPLING)}</dd></div>
            <div><dt className="text-xs text-mist-400">Timp mediu</dt><dd className="font-mono text-lg font-semibold tabular-nums text-paper">{minutes(sponsor.dwell)}</dd></div>
            <div><dt className="text-xs text-mist-400">Vârf</dt><dd className="text-sm font-semibold leading-7 text-paper">{when(sponsor.peak.day, sponsor.peak.minute)}</dd></div>
          </dl>
          <ol aria-label="Vizite pe zile" className="flex flex-col gap-1.5">
            {sponsor.days.map((d: { day: number; visitors: number }) => (
              <li key={d.day} className={`grid grid-cols-[3.5rem_1fr_4.5rem] items-center gap-2 text-xs ${days.includes(d.day) ? "" : "opacity-50"}`}>
                <span className="text-mist-400">Ziua {d.day + 1}</span>
                <span className="h-1.5 rounded-full bg-night-800"><span className="block h-full rounded-full bg-cyan" style={{ width: `${(d.visitors / mostSponsorDay) * 100}%` }} /></span>
                <span className="text-right font-mono tabular-nums text-paper">{nf(d.visitors * SAMPLING)}</span>
              </li>
            ))}
          </ol>
          <div className="mt-auto flex flex-wrap gap-2">
            <a href={SPONSOR_PDF} download className={btnSmall}><FileDown className="size-3.5" aria-hidden />Descarcă raportul pentru sponsori (PDF demo)</a>
            <button type="button" className={btnSmall} onClick={downloadCsv}><FileSpreadsheet className="size-3.5" aria-hidden />Date CSV</button>
          </div>
        </Card>

        <Card title={`Raportul zilei · Ziua ${reportDay + 1}`} note="Text din reguli (pe site fără AI). În dashboard îl poate povesti AI-ul, cu aceleași cifre." className="lg:col-span-7">
          <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
            <div className="flex flex-col gap-2 text-sm leading-relaxed text-mist-300">
              {reportText(report).split("\n\n").map((paragraph: string) => <p key={paragraph}>{paragraph}</p>)}
            </div>
            <div>
              <h4 className="text-xs font-semibold text-mist-400">Recomandări</h4>
              <ol className="mt-1.5 flex list-decimal flex-col gap-1.5 pl-4 text-xs leading-relaxed text-paper marker:text-mist-400">
                {(report.recomandari as string[]).map((r) => <li key={r}>{r}</li>)}
              </ol>
            </div>
          </div>
          <a href={REPORT_PDF} download className={`${btnSmall} self-start`}><FileDown className="size-3.5" aria-hidden />Descarcă raportul zilei (PDF demo)</a>
        </Card>

        <Card title="Întreabă" note="Răspunsuri din reguli, peste aceleași cifre pe care le primește AI-ul în dashboard." className="lg:col-span-5">
          <AskPanel />
        </Card>
      </div>
    </div>
  );
}
