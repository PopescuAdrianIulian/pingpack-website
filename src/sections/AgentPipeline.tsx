import { motion, useReducedMotion } from "motion/react";

// Lanțul de agenți din dashboard (src/lib/pipeline.js): fiecare pas cu ce face de fapt în cod.
const AGENTS = [
  { name: "Percepție", role: "agregă pozițiile anonime în snapshot pe zone: oameni, nivel, SOS, staff", tag: "local" },
  { name: "Prognoză", role: "trend liniar pe ultimele 6 snapshot-uri, extrapolat la 10 min; ×1,5 când începe un set", tag: "local" },
  { name: "Dispecer", role: "propune mutări de staff, extra sau pauze, cu prioritate și motiv", tag: "Claude Haiku 5.5" },
  { name: "Critic", role: "verifică adversarial: nu golește zone cu SOS sau risc prognozat", tag: "Claude Haiku 5.5" },
  { name: "Om", role: "organizatorul aprobă sau respinge fiecare acțiune", tag: "human-in-the-loop" },
];

export function AgentPipeline() {
  const reduce = useReducedMotion();
  return (
    <div className="mt-12 rounded-2xl border border-night-800 bg-night-900/60 p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h3 className="font-display text-xl font-bold tracking-[-0.02em]">Pipeline agentic, cu omul în buclă</h3>
        <p className="font-mono text-xs tracking-[0.06em] text-mist-400">ciclu la 30 s · fallback pe reguli deterministe</p>
      </div>
      <p className="mt-3 max-w-[78ch] leading-relaxed text-mist-300">
        Cinci agenți autonomi rulează în lanț, la fiecare 30 de secunde. Fiecare primește ieșirea celui dinainte, își scrie decizia și motivul, iar următorul o poate contesta. Un AI propune, alt AI verifică, omul decide: nicio mutare de staff nu se aplică fără aprobarea organizatorului. Dacă serverul AI nu răspunde, Dispecerul și Criticul trec pe reguli locale, fără să oprească ciclul.
      </p>
      <ol className="relative mt-7 grid gap-3 md:grid-cols-5 md:gap-0">
        {/* firul pe care circulă datele de la un agent la altul */}
        <div aria-hidden className="absolute left-[1.15rem] top-3 bottom-3 w-px bg-night-700 md:left-0 md:right-0 md:top-[1.15rem] md:bottom-auto md:h-px md:w-auto">
          {!reduce && (
            <motion.span
              className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan shadow-[0_0_12px_var(--color-cyan)] max-md:left-1/2 md:top-1/2"
              animate={{ left: ["0%", "100%"], top: ["0%", "100%"] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "linear" }}
              style={{ left: "50%" }}
            />
          )}
        </div>
        {AGENTS.map((agent, i) => (
          <li key={agent.name} className="relative flex gap-4 md:flex-col md:gap-3 md:pr-5">
            <span className={`relative z-10 grid size-[2.3rem] flex-none place-items-center rounded-full border font-mono text-sm font-semibold ${i === AGENTS.length - 1 ? "border-lime bg-lime text-night-950" : "border-night-600 bg-night-950 text-paper"}`}>
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <p className="font-display text-base font-bold tracking-[-0.01em]">{agent.name}</p>
              <p className="mt-1 text-sm leading-snug text-mist-300">{agent.role}</p>
              <p className="mt-2 font-mono text-[0.72rem] tracking-[0.04em] text-mist-400">{agent.tag}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
