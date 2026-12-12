import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Circle, LoaderCircle, RotateCw, X } from "lucide-react";
import { crowdAt, program, timeLabel } from "@nibiru/history.js";
import { makeStaff, staffingSnapshot } from "@nibiru/staff.js";
import { STEPS, approvedActions, decide, pipelineStats, remember, runCycle, upcomingStages } from "@nibiru/pipeline.js";
import { btnQuiet } from "../components/ui";
import { SAMPLING, points } from "./shared";

type Cycle = ReturnType<typeof decide>;
// runCycle e JS: tipul dedus din parametrii impliciți nu știe că onUpdate primește ciclul
const run = runCycle as (options: object) => Promise<Cycle>;
type Action = { type: "move" | "call_extra" | "send_break"; role: string; count: number; from: string; to: string; priority: string; reason: string };

const DAY = 2;
const MINUTES = [360, 390, 420, 450, 330];
const STEP_NAMES: Record<string, string> = { perception: "Percepție", forecast: "Prognoză", dispatcher: "Dispecer", critic: "Critic", human: "Om" };
const ROLE: Record<string, [string, string]> = {
  pază: ["agent de pază", "agenți de pază"], medical: ["medic", "medici"], bar: ["barman", "barmani"], curățenie: ["om de curățenie", "oameni de curățenie"],
};
const staff = makeStaff(points);
const sosPoint = points.find((p) => p.name === "Scena A") ?? points[0];
const sets = (day: number) => program(points, day).map((s: { pointId: string }) => ({ ...s, name: points.find((p) => p.id === s.pointId)?.name ?? "" }));
const TYPE: Record<Action["type"], string> = { move: "Mută", call_extra: "Cheamă extra", send_break: "Pauză" };
const who = (a: Action) => `${a.count} ${ROLE[a.role]?.[a.count === 1 ? 0 : 1] ?? a.role}`;
const actionText = (a: Action) =>
  a.type === "move" ? `Mută ${who(a)}: ${a.from} → ${a.to}` : a.type === "call_extra" ? `Cheamă ${who(a)} în plus la ${a.to}` : `Pauză pentru ${who(a)} la ${a.from}`;
const offline = () => new Promise<never>((_, reject) => setTimeout(() => reject(new Error("fără server AI pe site")), 600));

function snapshotAt(minute: number, withSos: boolean) {
  const { byPoint } = crowdAt(points, DAY, minute);
  const crowd = Object.fromEntries([...byPoint].map(([id, phones]) => [id, phones * SAMPLING]));
  return staffingSnapshot({ points, crowd, staff, sos: withSos ? [{ lat: sosPoint.lat, lon: sosPoint.lon }] : [] });
}

export function AgentsTab() {
  const reduce = useReducedMotion();
  const [round, setRound] = useState(0);
  // toate ciclurile rulate în vizită, pentru cifrele de sus; ciclul curent e ultimul
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const latest = useRef(0);
  const minute = MINUTES[round % MINUTES.length];
  const upsert = (next: Cycle) => setCycles((all) => [...all.filter((c) => c.id !== next.id), next]);

  useEffect(() => {
    const id = ++latest.current;
    let history: ReturnType<typeof remember> = [];
    for (const back of [25, 20, 15, 10, 5]) history = remember(history, snapshotAt(minute - back, false), (minute - back) * 60_000);
    run({
      id: round + 1,
      snapshot: snapshotAt(minute, true),
      history,
      upcoming: upcomingStages(sets(DAY), minute),
      recommend: offline,
      critique: offline,
      onUpdate: (next: Cycle) => { if (latest.current === id) upsert(next); },
    });
    return () => { latest.current++; };
  }, [round]);

  const cycle = cycles.find((c) => c.id === round + 1) ?? null;
  const stats = pipelineStats(cycles);
  const actions: Action[] = cycle?.steps.dispatcher.output ?? [];
  const verdicts: { verdict: string; reason: string }[] = cycle?.steps.critic.output ?? [];
  const approved = new Set(cycle ? approvedActions(cycle).map((a: { index: number }) => a.index) : []);
  const numbers = [
    ["cicluri", stats.runs],
    ["acțiuni propuse", stats.proposed],
    ["aprobate de Critic", stats.critic],
    ["aprobate de om", stats.human],
  ] as const;

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-paper">
            Ciclul {round + 1} · <span className="font-mono tabular-nums">{timeLabel(minute)}</span>
          </h3>
          <p className="mt-0.5 text-sm text-mist-300">Un AI propune, alt AI verifică, omul decide. Pe site rulează regulile locale, fără server AI.</p>
        </div>
        <button type="button" className={btnQuiet} onClick={() => setRound((r) => r + 1)}>
          <RotateCw className="size-3.5" aria-hidden />
          Rulează un ciclu nou
        </button>
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {numbers.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-night-700 px-3 py-2">
            <dt className="text-xs text-mist-400">{label}</dt>
            <dd className="font-mono text-lg font-semibold tabular-nums text-paper">{value}</dd>
          </div>
        ))}
      </dl>

      <ol className="grid gap-2 lg:grid-cols-5" aria-label="Pașii agenților">
        {STEPS.map((key: string, n: number) => {
          const step = cycle?.steps[key];
          const status: string = step?.status ?? "idle";
          return (
            <li key={key} className={`rounded-xl border p-3 transition-[border-color,opacity] duration-200 ${status === "idle" ? "border-night-800 text-mist-400" : status === "working" ? "border-cyan/50" : "border-night-700"}`}>
              <p className="flex items-center gap-2 text-sm font-semibold text-paper">
                {status === "done" ? <Check className="size-4 text-cyan" aria-hidden />
                  : status === "working" ? <LoaderCircle className="size-4 animate-spin text-cyan motion-reduce:animate-none" aria-hidden />
                  : <Circle className="size-4 text-night-600" aria-hidden />}
                <span className="font-mono text-xs text-mist-400">{n + 1}</span>
                {STEP_NAMES[key]}
              </p>
              <p className="mt-1.5 text-sm text-mist-300" aria-live="polite">{status === "idle" ? "în așteptare" : step?.summary || "lucrează…"}</p>
              {step?.source && <p className="mt-1 font-mono text-[11px] text-mist-400">{step.source}{step.ms !== null ? ` · ${step.ms} ms` : ""}</p>}
            </li>
          );
        })}
      </ol>

      <section aria-labelledby="actions-title">
        <h3 id="actions-title" className="text-xs font-semibold text-mist-400">Deciziile: Dispecerul propune, Criticul verifică, tu decizi</h3>
        {!actions.length ? (
          <p className="mt-2 text-sm text-mist-300">{cycle?.steps.dispatcher.status === "done" ? "Nimic de mutat acum." : "Dispecerul lucrează…"}</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {actions.map((action, index) => {
              const verdict = verdicts[index];
              const decision: string | undefined = cycle?.decisions[index];
              return (
                <motion.li
                  key={`${cycle?.id}-${index}`}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: reduce ? 0 : index * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-xl border border-night-700 bg-night-800 p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-bold text-night-950">{TYPE[action.type]}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${action.priority === "normal" ? "bg-night-700 text-mist-300" : "bg-amber/15 text-amber"}`}>{action.priority}</span>
                    <span className="text-sm font-semibold text-paper">{who(action)}</span>
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-paper">
                    {action.from ? <span>{action.from}</span> : <span className="text-mist-400">{action.type === "call_extra" ? "echipă extra" : ""}</span>}
                    {action.type !== "send_break" && <ArrowRight className="size-3.5 text-mist-400" aria-label="spre" />}
                    {action.to ? <span>{action.to}</span> : <span className="text-mist-400">pauză 15 min</span>}
                  </p>
                  <dl className="mt-2 grid gap-1 text-xs leading-relaxed">
                    <div className="flex gap-2"><dt className="w-14 shrink-0 font-semibold text-mist-400">Dispecer</dt><dd className="text-mist-300">{action.reason}</dd></div>
                    {verdict && (
                      <div className="flex gap-2">
                        <dt className="w-14 shrink-0 font-semibold text-mist-400">Critic</dt>
                        <dd className="text-mist-300"><span className={verdict.verdict === "aprobat" ? "font-semibold text-cyan" : "font-semibold text-paper"}>{verdict.verdict}</span> · {verdict.reason}</dd>
                      </div>
                    )}
                  </dl>
                  {approved.has(index) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-night-700 pt-3">
                      <span className="w-14 shrink-0 text-xs font-semibold text-mist-400">Om</span>
                      {decision ? (
                        <p className={`flex items-center gap-1.5 text-sm font-semibold ${decision === "aprobat" ? "text-cyan" : "text-mist-300"}`}>
                          {decision === "aprobat" ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
                          {decision === "aprobat" ? "Aprobat de om" : "Respins"}
                        </p>
                      ) : (
                        <>
                          <button type="button" className={`${btnQuiet} h-9`} aria-label={`Aprobă: ${actionText(action)}`} onClick={() => cycle && upsert(decide(cycle, index, "aprobat"))}>
                            <Check className="size-3.5" aria-hidden />
                            Aprobă
                          </button>
                          <button type="button" className={`${btnQuiet} h-9`} aria-label={`Respinge: ${actionText(action)}`} onClick={() => cycle && upsert(decide(cycle, index, "respins"))}>
                            <X className="size-3.5" aria-hidden />
                            Respinge
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </motion.li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
