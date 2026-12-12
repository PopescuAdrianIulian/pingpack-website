import { useState } from "react";
import { nf, useSize } from "./shared";

export type Series = { label: string; values: number[]; color: string; width?: number; opacity?: number; dash?: string };

const PAD = { l: 44, r: 12, t: 10, b: 22 };

/** Grafic cu linii, desenat de mână (fără recharts): grilă, etichete la 2 h, bandă opțională, cursor cu tooltip și din tastatură. */
export function LineChart({ labels, series, band, label, className = "h-56" }: {
  labels: string[]; series: Series[]; band?: { lo: number[]; hi: number[] }; label: string; className?: string;
}) {
  const [boxRef, { w, h }] = useSize<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = labels.length;
  const top = Math.max(...series.flatMap((s) => s.values), ...(band?.hi ?? []));
  const step = top > 20000 ? 10000 : top > 4000 ? 2000 : 500;
  const yMax = Math.max(step, Math.ceil(top / step) * step);
  const x = (i: number) => PAD.l + (i * (w - PAD.l - PAD.r)) / (n - 1);
  const y = (v: number) => PAD.t + (1 - v / yMax) * (h - PAD.t - PAD.b);
  const path = (values: number[]) => values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const bandPath = band && `${path(band.hi)}${band.lo.map((_, i) => { const k = n - 1 - i; return `L${x(k).toFixed(1)},${y(band.lo[k]).toFixed(1)}`; }).join("")}Z`;
  const pick = (clientX: number, left: number) => Math.max(0, Math.min(n - 1, Math.round(((clientX - left - PAD.l) / (w - PAD.l - PAD.r)) * (n - 1))));

  return (
    <div
      ref={boxRef}
      tabIndex={0}
      role="img"
      aria-label={`${label} Folosește săgețile pentru valori.`}
      className={`relative touch-none rounded-lg ${className}`}
      onPointerMove={(e) => setHover(pick(e.clientX, e.currentTarget.getBoundingClientRect().left))}
      onPointerLeave={() => setHover(null)}
      onBlur={() => setHover(null)}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        setHover((c) => Math.max(0, Math.min(n - 1, (c ?? n - 1) + (e.key === "ArrowRight" ? 1 : -1))));
      }}
    >
      {w > 0 && (
        <svg width={w} height={h} className="absolute inset-0" aria-hidden>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <g key={f}>
              <line x1={PAD.l} x2={w - PAD.r} y1={y(yMax * f)} y2={y(yMax * f)} stroke="var(--color-night-700)" strokeDasharray={f ? "3 4" : undefined} />
              <text x={PAD.l - 8} y={y(yMax * f) + 4} textAnchor="end" className="fill-mist-400 font-mono text-[10px]">{f ? `${(yMax * f) / 1000}k` : "0"}</text>
            </g>
          ))}
          {labels.map((l, i) => i % 8 === 0 && <text key={i} x={x(i)} y={h - 5} textAnchor="middle" className="fill-mist-400 font-mono text-[10px]">{l}</text>)}
          {bandPath && <path d={bandPath} fill="var(--color-mist-400)" opacity={0.12} />}
          {series.map((s) => (
            <path key={s.label} d={path(s.values)} fill="none" stroke={s.color} strokeOpacity={s.opacity ?? 1} strokeWidth={s.width ?? 1.5} strokeDasharray={s.dash} strokeLinejoin="round" />
          ))}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={h - PAD.b} stroke="var(--color-mist-400)" strokeDasharray="2 3" />
              {series.filter((s) => (s.opacity ?? 1) > 0.6).map((s) => <circle key={s.label} cx={x(hover)} cy={y(s.values[hover])} r={3.5} fill={s.color} />)}
            </g>
          )}
        </svg>
      )}
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-1 z-10 w-44 rounded-lg border border-night-700 bg-night-900/95 p-2.5 text-xs shadow-[0_8px_24px_-6px_rgb(0_0_0/0.7)]"
          style={x(hover) > w / 2 ? { right: w - x(hover) + 10 } : { left: x(hover) + 10 }}
          aria-live="polite"
        >
          <p className="font-mono font-semibold text-paper">{labels[hover]}</p>
          {series.map((s) => (
            <p key={s.label} className="mt-1 flex items-center justify-between gap-2 text-mist-300">
              <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full" style={{ background: s.color }} aria-hidden />{s.label}</span>
              <span className="font-mono tabular-nums text-paper">{nf(s.values[hover])}</span>
            </p>
          ))}
          {band && <p className="mt-1 flex justify-between text-mist-400">Interval zile<span className="font-mono tabular-nums">{nf(band.lo[hover])}–{nf(band.hi[hover])}</span></p>}
        </div>
      )}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string; dash?: boolean; faint?: boolean }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-mist-300" aria-label="Legendă">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <svg width="14" height="4" aria-hidden>
            <line x1="1" x2="13" y1="2" y2="2" stroke={item.color} strokeOpacity={item.faint ? 0.5 : 1} strokeWidth="2" strokeDasharray={item.dash ? "3 2" : undefined} strokeLinecap="round" />
          </svg>
          {item.label}
        </li>
      ))}
    </ul>
  );
}
