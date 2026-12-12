import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import DashboardShowcase, { type Tab } from "./DashboardShowcase";
import { headlineNumbers } from "./shared";

const n = (v: number) => v.toLocaleString("ro-RO");

/** Cifrele de deasupra ramei (din aceeași logică ca dashboard-ul) și cele două explicații de sub ea. Fiecare deschide tabul lui. */
export default function DashboardStage() {
  const [tab, setTab] = useState<Tab>("harta");
  const h = useMemo(() => headlineNumbers(), []);

  const figures: { value: string; label: string; tab: Tab }[] = [
    { value: `~${n(h.peak.people)}`, label: `oameni la vârf, la ${h.peak.time}, în seara a 3-a`, tab: "harta" },
    { value: `~${n(h.forecast.people)}`, label: `prognoza pentru mâine, cu vârf la ${h.forecast.time}`, tab: "analiza" },
    { value: n(h.sponsor.visits), label: `vizite în 3 zile la standurile unui sponsor, ${h.sponsor.dwellMin} min stat în medie`, tab: "analiza" },
    { value: String(h.steps), label: "agenți în lanț: Percepție, Prognoză, Dispecer, Critic și omul care decide", tab: "agenti" },
  ];

  const open = (next: Tab) => {
    setTab(next);
    document.getElementById("dashboard-frame")?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <>
      <ul className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-night-800 bg-night-800 lg:grid-cols-4">
        {figures.map((f) => (
          <li key={f.label} className="bg-night-950">
            <button type="button" onClick={() => open(f.tab)} className="group relative flex h-full w-full flex-col-reverse gap-2 p-5 text-left transition-colors duration-150 hover:bg-night-900 sm:p-6">
              <span className="pr-5 text-sm leading-snug text-mist-300">{f.label}</span>
              <ArrowUpRight aria-hidden className="absolute right-4 top-4 size-4 text-mist-400 transition-colors duration-150 group-hover:text-paper" />
              <span className="font-mono text-[clamp(1.6rem,3vw,2.4rem)] font-semibold leading-none tracking-[-0.03em] tabular-nums text-paper">{f.value}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-mist-400">Date simulate pe harta Nibiru 2026: 1 telefon cu PingPack ≈ 10 oameni. Sponsorul e un exemplu.</p>

      <div id="dashboard-frame" className="mt-8 scroll-mt-24">
        <DashboardShowcase tab={tab} onTab={setTab} />
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <article>
          <h3 className="font-display text-xl font-bold tracking-[-0.02em]">Analiză pentru organizator și sponsori</h3>
          <p className="mt-3 leading-relaxed text-mist-300">Câți oameni au trecut pe la fiecare stand, cât au stat, la ce oră e vârful și ce locuri trec în Risc în fiecare seară. Prognoza pentru mâine și raportul zilei ies din aceleași cifre, iar fiecare sponsor își descarcă raportul în CSV.</p>
          <button type="button" onClick={() => open("analiza")} className="mt-4 text-sm font-semibold text-paper underline decoration-night-600 underline-offset-4 transition-colors hover:decoration-paper">Deschide Analiză</button>
        </article>
        <article>
          <h3 className="font-display text-xl font-bold tracking-[-0.02em]">Un AI propune, alt AI verifică, omul decide</h3>
          <p className="mt-3 leading-relaxed text-mist-300">Percepția citește harta, Prognoza vede ce urmează în 10 minute, Dispecerul propune unde să mute staff-ul, Criticul respinge ce slăbește altă zonă, iar organizatorul aprobă. Pe site rulează regulile locale, fără server AI.</p>
          <button type="button" onClick={() => open("agenti")} className="mt-4 text-sm font-semibold text-paper underline decoration-night-600 underline-offset-4 transition-colors hover:decoration-paper">Deschide Agenți</button>
        </article>
      </div>
    </>
  );
}
