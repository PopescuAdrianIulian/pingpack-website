import { useRef, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useInView } from "../components/useInView";
import { MapTab } from "./MapTab";
import { AnalysisTab } from "./AnalysisTab";
import { AgentsTab } from "./AgentsTab";

const TABS = [
  { id: "harta", label: "Hartă" },
  { id: "analiza", label: "Analiză" },
  { id: "agenti", label: "Agenți" },
] as const;
export type Tab = (typeof TABS)[number]["id"];

/** Controlat din afară (callout-urile din jurul ramei schimbă tabul) sau singur. */
export default function DashboardShowcase(props: { tab?: Tab; onTab?: (tab: Tab) => void }) {
  const reduce = useReducedMotion();
  const [own, setOwn] = useState<Tab>("harta");
  const tab = props.tab ?? own;
  const setTab = (next: Tab) => { setOwn(next); props.onTab?.(next); };
  const [frameRef, inView] = useInView<HTMLDivElement>({ rootMargin: "100px" });
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (event: KeyboardEvent, index: number) => {
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: TABS.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const target = (next + TABS.length) % TABS.length;
    setTab(TABS[target].id);
    buttons.current[target]?.focus();
  };

  return (
    <div ref={frameRef} className="overflow-hidden rounded-2xl border border-night-700 bg-night-900 shadow-[0_40px_120px_-40px_rgb(0_0_0/0.9)]">
      <div className="flex h-12 items-center gap-3 border-b border-night-700 px-3 sm:px-4">
        <div className="hidden gap-1.5 sm:flex" aria-hidden>
          <span className="size-3 rounded-full bg-night-700" />
          <span className="size-3 rounded-full bg-night-700" />
          <span className="size-3 rounded-full bg-night-700" />
        </div>
        <div role="tablist" aria-label="Taburile dashboard-ului" className="flex gap-1">
          {TABS.map((t, index) => (
            <button
              key={t.id}
              ref={(el) => { buttons.current[index] = el; }}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onKey(e, index)}
              className={`relative h-8 rounded-full px-3.5 text-sm font-semibold transition-colors duration-150 ${tab === t.id ? "text-night-950" : "text-mist-300 hover:text-paper"}`}
            >
              {tab === t.id && (
                <motion.span
                  layoutId="dash-tab"
                  className="absolute inset-0 rounded-full bg-paper"
                  transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.35, bounce: 0 }}
                  aria-hidden
                />
              )}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
        <span className="ml-auto hidden truncate rounded-full border border-night-700 bg-night-800 px-3 py-1 font-mono text-xs text-mist-400 md:block">
          Dashboard · Nibiru 2026
        </span>
      </div>

      {TABS.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`panel-${t.id}`}
          aria-labelledby={`tab-${t.id}`}
          hidden={tab !== t.id}
          className="lg:h-[min(720px,80svh)]"
        >
          {tab === t.id && (
            <motion.div
              className="h-full"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              {t.id === "harta" ? <MapTab active={inView} /> : t.id === "analiza" ? <AnalysisTab /> : <AgentsTab />}
            </motion.div>
          )}
        </div>
      ))}
    </div>
  );
}
