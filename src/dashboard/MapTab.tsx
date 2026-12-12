import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Play, Siren } from "lucide-react";
import { People, buildCells, cellCorners, fromMeters, LEVELS } from "@nibiru/heat.js";
import { startSimulation } from "@nibiru/sim.js";
import { KINDS } from "@nibiru/points.js";
import { btnQuiet } from "../components/ui";
import { IMG, SAMPLING, area, nearest, nf, origin, placeLabel, points, proj, useSize } from "./shared";

type Sos = { msgId: string; id: string; lat: number; lon: number; ts: number; path: string[] };
type Cell = { i: number; j: number; size: number; density: number; level: { label: string; color: number[] } };

const PHONES = 6000; // maximul din dashboard
const SPEED = 8;
// primele secunde la viteză mare, ca lumea să ajungă la scene până se uită vizitatorul; apoi viteza normală
const WARMUP = { speed: 60, ms: 4000 };
const ROTATE_CONCERT_MS = 30_000;
const SEED_SOS_MS = [1500, 5000, 9000];
const STALE_SECONDS = 120;
const RISK_DENSITY = 3.5;
const CANVAS_SCALE = 0.5;
const SHOWN_SOS = 6;
const stages = points.filter((p) => p.kind === "stage");
const now = () => Math.floor(Date.now() / 1000);
const pct = (geo: { lat: number; lon: number }) => {
  const p = proj.toImage(geo);
  return { left: `${(p.x / IMG.w) * 100}%`, top: `${(p.y / IMG.h) * 100}%` };
};

export function MapTab({ active }: { active: boolean }) {
  const reduce = useReducedMotion();
  const people = useRef(new People());
  const sim = useRef<ReturnType<typeof startSimulation> | null>(null);
  const seeded = useRef(false);
  const [tick, setTick] = useState(0);
  const [sos, setSos] = useState<Sos[]>([]);
  const [toasts, setToasts] = useState<Sos[]>([]);
  const [stage, setStage] = useState(stages[0]?.id ?? "");
  const [concertAt, setConcertAt] = useState<string | null>(null);
  const [frameRef, frame] = useSize<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);

  // Simularea merge doar cât tabul e deschis și cadrul e pe ecran.
  useEffect(() => {
    if (!active) return;
    const raise = (message: Sos) => {
      setSos((current) => (current.some((a) => a.msgId === message.msgId) ? current : [message, ...current].slice(0, 12)));
      setToasts((current) => [message, ...current].slice(0, 2));
      window.setTimeout(() => setToasts((current) => current.filter((t) => t.msgId !== message.msgId)), 4500);
    };
    const running = startSimulation({
      points, origin, area, phones: PHONES, onSos: raise,
      receive: (message: Sos & { type: string }) => { if (message.type === "pos") people.current.update(message); },
    });
    running.setSpeed(WARMUP.speed);
    sim.current = running;
    // concert(stage) mută 6 din 10 oameni la scenă, ultimul apel câștigă: D, B, apoi A lasă cea mai mare mulțime la Scena A
    for (const name of ["Scena D", "Scena B", "Scena A"]) {
      const stagePoint = stages.find((s) => s.name === name);
      if (stagePoint) running.concert(stagePoint);
    }
    const settle = window.setTimeout(() => running.setSpeed(SPEED), WARMUP.ms);
    let next = 0;
    const rotate = window.setInterval(() => { if (stages.length) running.concert(stages[next++ % stages.length]); }, ROTATE_CONCERT_MS);
    // primele SOS-uri în ~10 s, ca vizitatorul să nu aștepte ciclul simulării; fiecare trece prin doi vecini până la Mac
    const seeds = seeded.current ? [] : SEED_SOS_MS.map((ms) => window.setTimeout(() => {
      const known = [...people.current.byId.entries()];
      if (known.length < 3) return;
      const pick = () => known[Math.floor(Math.random() * known.length)];
      const [id, at] = pick();
      seeded.current = true;
      raise({ msgId: crypto.randomUUID(), id, lat: at.lat, lon: at.lon, ts: now(), path: [id, pick()[0], pick()[0], "MAC"] });
    }, ms));
    const timer = window.setInterval(() => setTick((t) => t + 1), 500);
    return () => { running.stop(); sim.current = null; window.clearTimeout(settle); window.clearInterval(rotate); seeds.forEach(window.clearTimeout); window.clearInterval(timer); };
  }, [active]);

  const positions = useMemo(() => {
    people.current.forgetOlderThan(now() - STALE_SECONDS);
    return [...people.current.byId.values()];
  }, [tick]);
  const cells = useMemo(() => buildCells(positions, origin, SAMPLING) as Cell[], [positions]);
  const risky = useMemo(
    () => [...new Set(cells.filter((c) => c.density >= RISK_DENSITY).map((c) => nearest(cellCorners(c, origin).center)?.name))].filter(Boolean) as string[],
    [cells],
  );

  // Heatmap-ul ca în dashboard: un gradient radial pe celulă, cele mai aglomerate desenate ultimele.
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, IMG.w * CANVAS_SCALE, IMG.h * CANVAS_SCALE);
    if (!cells.length) return;
    const size = cells[0].size;
    const corner = (i: number, j: number) => {
      const p = proj.toImage(fromMeters({ x: i * size, y: j * size }, origin));
      return { x: p.x * CANVAS_SCALE, y: p.y * CANVAS_SCALE };
    };
    const a = corner(0, 0);
    const b = corner(1, 0);
    const radius = Math.hypot(b.x - a.x, b.y - a.y) * 1.3;
    for (const cell of [...cells].reverse()) {
      const center = corner(cell.i + 0.5, cell.j + 0.5);
      const rgb = cell.level.color.join(" ");
      const glow = context.createRadialGradient(center.x, center.y, 0, center.x, center.y, radius);
      glow.addColorStop(0, `rgb(${rgb} / ${Math.min(0.95, 0.55 + cell.density / 10)})`);
      glow.addColorStop(0.55, `rgb(${rgb} / 0.35)`);
      glow.addColorStop(1, `rgb(${rgb} / 0)`);
      context.fillStyle = glow;
      context.fillRect(center.x - radius, center.y - radius, radius * 2, radius * 2);
    }
  }, [cells]);

  const scale = frame.w ? Math.min(frame.w / IMG.w, frame.h / IMG.h) : 0;
  const shownSos = sos.slice(0, SHOWN_SOS);
  const stageName = (id: string) => stages.find((s) => s.id === id)?.name ?? "";

  return (
    <div className="flex h-full flex-col lg:flex-row">
      <div ref={frameRef} className="relative grid aspect-[2332/2016] w-full place-items-center overflow-hidden bg-night-950 lg:aspect-auto lg:h-full lg:flex-1">
        <div
          role="img"
          aria-label={`Harta oficială Nibiru 2026 cu heatmap-ul mulțimii: ${risky.length ? `zone de risc lângă ${risky.join(", ")}` : "nicio zonă de risc"}, ${shownSos.length} SOS pe hartă.`}
          className="relative"
          style={{ width: IMG.w * scale, height: IMG.h * scale }}
        >
          <img
            src="/nibiru-harta-2026-hd.webp"
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full select-none [filter:invert(0.9)_hue-rotate(180deg)_saturate(0.4)_brightness(0.8)_contrast(0.95)]"
          />
          <canvas ref={canvas} width={IMG.w * CANVAS_SCALE} height={IMG.h * CANVAS_SCALE} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
          {points.map((point) => (
            <span
              key={point.id}
              aria-hidden
              title={point.name}
              className="absolute grid size-[18px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-night-900/90 text-[8px] font-bold text-paper shadow-[0_2px_6px_rgb(0_0_0/0.5)]"
              style={pct(point)}
            >
              <span className="size-1.5 rounded-full" style={{ background: (KINDS as Record<string, { color: string }>)[point.kind]?.color }} />
            </span>
          ))}
          {shownSos.map((alert) => (
            <span key={alert.msgId} aria-hidden className="pointer-events-none absolute" style={pct(alert)}>
              <span className="sos-ring absolute left-0 top-0 size-6 rounded-full bg-sos" />
              <span className="absolute left-0 top-0 grid h-5 min-w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-sos px-1 text-[9px] font-bold text-white">SOS</span>
            </span>
          ))}
        </div>

        <ul aria-hidden className="absolute bottom-3 left-3 flex flex-wrap gap-x-3 gap-y-1 rounded-lg border border-night-700 bg-night-900/90 px-2.5 py-1.5 text-xs text-mist-300">
          {LEVELS.map((level: { label: string; color: number[] }) => (
            <li key={level.label} className="flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: `rgb(${level.color.join(" ")})` }} />
              {level.label}
            </li>
          ))}
        </ul>

        <div role="status" className="pointer-events-none absolute right-3 top-3 flex w-[min(17rem,calc(100%-1.5rem))] flex-col gap-2">
          <AnimatePresence initial={false}>
            {toasts.map((alert) => (
              <motion.div
                key={alert.msgId}
                layout={!reduce}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start gap-2.5 rounded-xl border border-sos/50 bg-night-900/95 p-3 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.7)]"
              >
                <Siren className="mt-0.5 size-4 shrink-0 text-sos" aria-hidden />
                <div className="min-w-0 text-sm">
                  <p className="font-semibold text-paper">SOS {placeLabel(nearest(alert))}</p>
                  <p className="truncate font-mono text-xs text-mist-400">{alert.path.join(" → ")}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <aside className="flex flex-col gap-5 border-t border-night-700 p-4 text-sm lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
        <section aria-label="Oameni în festival">
          <p className="flex items-center gap-2 text-xs font-medium text-mist-400">
            <span className={`size-2 rounded-full ${active ? "bg-cyan" : "bg-night-600"}`} aria-hidden />
            {active ? "simulare live" : "simulare oprită"}
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-paper">~{nf(positions.length * SAMPLING)}</p>
          <p className="text-mist-300">oameni estimați</p>
          <p className="mt-1 font-mono text-xs tabular-nums text-mist-400">{nf(positions.length)} telefoane · 1 telefon ≈ {SAMPLING} oameni</p>
        </section>

        <section aria-labelledby="risk-title">
          <h3 id="risk-title" className="text-xs font-semibold text-mist-400">Zone de risc</h3>
          {risky.length ? (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {risky.map((name) => (
                <li key={name} className="rounded-full border border-amber/40 bg-amber/10 px-2.5 py-1 text-xs font-medium text-amber">{name}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-mist-300">Nicio zonă peste 3,5 oameni/m² acum.</p>
          )}
        </section>

        <section aria-labelledby="sos-title">
          <h3 id="sos-title" className="text-xs font-semibold text-mist-400">SOS</h3>
          {sos.length ? (
            <ul className="mt-2 flex flex-col gap-2">
              {sos.slice(0, 4).map((alert) => (
                <li key={alert.msgId} className="rounded-lg border border-night-700 bg-night-800 p-2.5">
                  <p className="flex items-center gap-2 font-medium text-paper">
                    <Siren className="size-3.5 text-sos" aria-hidden />
                    {placeLabel(nearest(alert))}
                    <span className="ml-auto font-mono text-xs tabular-nums text-mist-400">acum {Math.max(0, now() - alert.ts)} s</span>
                  </p>
                  <p className="mt-1 truncate font-mono text-xs text-mist-400">{alert.path.join(" → ")}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-mist-300">Niciun SOS deschis.</p>
          )}
        </section>

        <section aria-labelledby="concert-title">
          <h3 id="concert-title" className="text-xs font-semibold text-mist-400">Pornește un concert</h3>
          <div className="mt-2 flex gap-2">
            <label className="sr-only" htmlFor="concert-stage">Scena</label>
            <select
              id="concert-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              className="h-10 min-w-0 flex-1 rounded-full border border-night-700 bg-night-800 px-3 text-sm text-paper"
            >
              {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <button
              type="button"
              className={btnQuiet}
              disabled={!active}
              onClick={() => {
                const at = stages.find((s) => s.id === stage);
                if (!at || !sim.current) return;
                sim.current.concert(at);
                setConcertAt(at.id);
              }}
            >
              <Play className="size-3.5" aria-hidden />
              Start
            </button>
          </div>
          <p className="mt-2 text-xs text-mist-400" aria-live="polite">
            {concertAt ? `Lumea pornește spre ${stageName(concertAt)}. Urmărește cum se umple zona.` : "6 din 10 oameni pleacă spre scenă."}
          </p>
        </section>

        <p className="mt-auto text-xs leading-relaxed text-mist-400">
          Zonele cu sub 5 telefoane nu apar pe hartă (k-anonimitate). Organizatorul vede zone, nu nume.
        </p>
      </aside>
    </div>
  );
}
