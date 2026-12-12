import { useMemo, useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Emblem } from "../components/Logo";

const STRAP = 220;
const TILT = 14;
const SWAY = 4;
const TILT_SPRING = { stiffness: 180, damping: 18 };
const QR = 21;

function hash(text: string) {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Un cod „de prieten” desenat din nume: aceleași trei pătrate de colț ca un QR, restul pseudo-aleator. */
function useCode(name: string) {
  return useMemo(() => {
    let seed = hash(name || "gașca");
    const next = () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822507) >>> 0), seed / 4294967296);
    const finder = (x: number, y: number) => {
      for (const [fx, fy] of [[0, 0], [QR - 7, 0], [0, QR - 7]]) {
        const dx = x - fx, dy = y - fy;
        if (dx >= 0 && dx < 7 && dy >= 0 && dy < 7) return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4) ? 1 : 0;
      }
      return -1;
    };
    const cells: [number, number][] = [];
    for (let y = 0; y < QR; y++) for (let x = 0; x < QR; x++) {
      const f = finder(x, y);
      if (f === 1 || (f === -1 && !(x === 7 || y === 7 || x === QR - 8 && y < 8 || y === QR - 8 && x < 8) && next() > 0.52)) cells.push([x, y]);
    }
    return cells;
  }, [name]);
}

/** Ecusonul de festival agățat de șnur: se poate trage și se leagănă înapoi. */
export function Badge({ name }: { name: string }) {
  const reduce = useReducedMotion();
  const target = useMotionValue(0);
  const rotate = useSpring(target, { stiffness: 140, damping: 9, mass: 0.9 });
  const strapScale = useTransform(rotate, (r) => 1 / Math.cos((r * Math.PI) / 180));
  const drag = useRef<{ x: number; top: number } | null>(null);
  const code = useCode(name);
  // înclinarea 3D după mouse și luciul care urmărește cursorul, fără re-render la fiecare mișcare
  const tiltX = useSpring(0, TILT_SPRING);
  const tiltY = useSpring(0, TILT_SPRING);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(50);
  const sheenOpacity = useSpring(0, { stiffness: 200, damping: 26 });
  const sheen = useMotionTemplate`radial-gradient(circle at ${sheenX}% ${sheenY}%, rgb(255 255 255 / 0.14), transparent 55%), linear-gradient(115deg, transparent calc(${sheenX}% - 30%), rgb(255 255 255 / 0.06) ${sheenX}%, transparent calc(${sheenX}% + 30%))`;

  const hover = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || drag.current || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    tiltY.set((px - 0.5) * 2 * TILT);
    tiltX.set(-(py - 0.5) * 2 * TILT);
    sheenX.set(px * 100);
    sheenY.set(py * 100);
    sheenOpacity.set(1);
    target.set(-(px - 0.5) * 2 * SWAY);
  };
  const unhover = () => {
    tiltX.set(0);
    tiltY.set(0);
    sheenOpacity.set(0);
    if (!drag.current) target.set(0);
  };

  const onDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    tiltX.set(0);
    tiltY.set(0);
    sheenOpacity.set(0);
    const rect = event.currentTarget.parentElement!.getBoundingClientRect();
    drag.current = { x: rect.left + rect.width / 2, top: rect.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return hover(event);
    const angle = Math.atan2(event.clientX - d.x, Math.max(80, event.clientY - d.top)) * (180 / Math.PI);
    target.set(Math.max(-40, Math.min(40, -angle)));
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    target.set(0);
  };

  return (
    <motion.div
      className="relative flex flex-col items-center"
      style={{ rotate, transformOrigin: "50% 0%" }}
      initial={reduce ? false : { y: -420 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 70, damping: 11, delay: 0.25 }}
      onAnimationStart={() => { if (!reduce) rotate.jump(6); }}
    >
      {/* șnurul, cu textul repetat ca pe un lanyard de festival */}
      <motion.div style={{ scaleY: strapScale, transformOrigin: "50% 0%", height: STRAP }} className="relative w-9 overflow-hidden bg-night-800 shadow-[inset_0_0_0_1px_var(--color-night-700)]">
        <div className="absolute inset-x-0 top-0 flex flex-col items-center gap-6 pt-6 font-mono text-[10px] font-semibold tracking-[0.2em] text-lime [writing-mode:vertical-rl]">
          <span>PINGPACK</span><span className="text-mist-400">NIBIRU 2026</span><span>PINGPACK</span>
        </div>
      </motion.div>
      <svg width="22" height="20" viewBox="0 0 22 20" aria-hidden className="text-mist-400/80">
        <path d="M6 0v9a5 5 0 0 0 10 0V0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="11" cy="15.5" r="2.4" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <motion.div
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={unhover}
        style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 900 }}
        className={`relative -mt-1 w-[248px] touch-none select-none rounded-[22px] border border-night-700 bg-night-900 p-5 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.04)] ${reduce ? "" : "cursor-grab active:cursor-grabbing"}`}
        role="img"
        aria-label={`Ecuson PingPack Nibiru 2026 pentru ${name || "tine"}, cu codul de prieten`}
      >
        {!reduce && <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-[22px]" style={{ backgroundImage: sheen, opacity: sheenOpacity }} />}
        <div className="mx-auto -mt-2 mb-4 h-2 w-12 rounded-full bg-night-950 shadow-[inset_0_1px_2px_rgb(0_0_0/0.8)]" />
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5"><Emblem size={22} /><span className="font-display text-sm font-extrabold tracking-[-0.02em]">pingpack</span></span>
          <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-mist-400">NIBIRU 26</span>
        </div>
        <div className="mt-5 rounded-2xl bg-paper p-3">
          <svg viewBox={`-1 -1 ${QR + 2} ${QR + 2}`} className="block aspect-square w-full" aria-hidden shapeRendering="crispEdges">
            {code.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#0A0A12" />)}
          </svg>
        </div>
        <p className="mt-4 truncate font-display text-[1.35rem] font-bold leading-tight tracking-[-0.02em]">{name || "Tu"}</p>
        <div className="mt-1 flex items-center justify-between font-mono text-[10px] font-semibold tracking-[0.12em] text-mist-400">
          <span>COD DE PRIETEN</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-cyan" />FĂRĂ SEMNAL</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
