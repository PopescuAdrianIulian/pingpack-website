import { useEffect, useState } from "react";
import { ArrowDown, Play } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { DotField } from "./DotField";
import { Badge } from "./Badge";
import { btnGhost, btnPrimary } from "../components/ui";

const EYEBROW = "NIBIRU 2026 · COSTINEȘTI";
const GLYPHS = "ABCDEFGHIJKLMNOPRSTUVZ0123456789·";

/** Eticheta se „decodează” de la stânga la dreapta, ca în șablon. */
function Decode({ text }: { text: string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? text : "");
  useEffect(() => {
    if (reduce) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const done = Math.floor((now - start) / 28);
      setShown(text.split("").map((c, i) => (i < done || c === " " ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
      if (done < text.length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, reduce]);
  return (
    <span className="relative inline-block">
      <span className="invisible">{text}</span>
      <span aria-hidden className="absolute inset-0">{shown}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

export function Hero() {
  const reduce = useReducedMotion();
  const [name, setName] = useState("");
  const rise = (delay: number) => (reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const, delay } });

  return (
    <section className="relative isolate overflow-hidden border-b border-night-800" aria-labelledby="hero-title">
      <DotField className="absolute inset-0 -z-10" />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_55%,var(--color-night-950)_10%,transparent_65%)] lg:bg-[radial-gradient(ellipse_at_18%_55%,var(--color-night-950)_15%,transparent_55%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-night-950 to-transparent" />

      <div className="mx-auto grid min-h-[100svh] max-w-7xl items-center gap-10 px-5 pb-16 pt-28 sm:px-8 lg:grid-cols-[1fr_auto] lg:pb-10 lg:pt-16">
        <div className="max-w-[52rem]">
          <p className="font-mono text-[0.8rem] font-medium tracking-[0.14em] text-mist-300">
            <Decode text={EYEBROW} />
          </p>
          <motion.h1 id="hero-title" {...rise(0.05)} className="mt-5 font-display text-[clamp(2.3rem,5.2vw,4.4rem)] font-bold leading-[1.02] tracking-[-0.035em] text-paper">
            Gașca ta, la un ping distanță. <span className="block text-lime">Chiar și fără semnal.</span>
          </motion.h1>
          <motion.p {...rise(0.15)} className="mt-6 max-w-[54ch] text-[1.1rem] leading-relaxed text-mist-300">
            Companionul de festival care îți arată unde sunt prietenii și trimite SOS fără internet, iar organizatorului îi dă harta live a mulțimii.
          </motion.p>
          <motion.div {...rise(0.25)} className="mt-9 flex flex-wrap items-center gap-2">
            <a href="#video" className={btnPrimary}><Play size={16} fill="currentColor" aria-hidden />Vezi cum merge</a>
            <a href="#pitch" className={btnGhost}>Pitch deck<ArrowDown size={16} aria-hidden /></a>
          </motion.div>
        </div>

        <div className="hidden flex-col items-center self-start lg:flex lg:-mt-16">
          <Badge name={name} />
          <label className="mt-6 flex w-[248px] flex-col gap-2">
            <span className="text-xs font-medium text-mist-400">Cum îți zice gașca?</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={14}
              placeholder="Ex: Vlad"
              autoComplete="off"
              className="h-10 rounded-full border border-night-700 bg-night-900/90 px-4 text-sm text-paper caret-lime placeholder:text-mist-400 focus:border-night-600 focus:outline-none focus-visible:outline-2 focus-visible:outline-lime"
            />
          </label>
        </div>
      </div>
    </section>
  );
}
