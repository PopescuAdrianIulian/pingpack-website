import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, ExternalLink } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DECK_URL } from "../config";
import { btnPrimary, btnQuiet, h2, lead } from "../components/ui";

// Paginile PDF-ului, randate ca imagini (public/deck), ca să se vadă la fel și pe telefon.
const SLIDES = [
  "pingpack: Gașca ta, la un ping distanță. Chiar și fără semnal.",
  "Pe scurt: PingPack ține gașca împreună și duce SOS-ul la staff, chiar și când rețeaua cade",
  "25 din 30 de festivalieri s-au pierdut de gașcă la ultimul festival",
  "Toți se bazează pe telefon, dar rețeaua cade exact acolo unde e lumea",
  "Oamenii nu găsesc apa, WC-ul sau ieșirea, iar organizatorul nu vede unde se adună lumea",
  "Telefoanele vorbesc direct între ele, iar mesajul sare din telefon în telefon",
  "Demo live: acum oprim internetul",
  "Scanezi un cod, apoi urmezi săgeata până la prieten, fără semnal",
  "Organizatorul vede unde se aglomerează lumea cu 10 minute înainte",
  "Un SOS apare la admin pe hartă, iar zona primește pe loc un medic și un agent de pază",
  "Adminul vede unde lipsesc oameni din echipă și îi mută cu un click",
  "La fiecare 30 de secunde, agenții AI propun ce e de făcut, iar un om decide",
  "Merge cu 1.000 de oameni simulați și nu urmărește pe nimeni",
  "Gratis pentru public, plătit de festival și de sponsori",
  "Avem un prototip funcțional pe iPhone și cerem un pilot pe o zonă, la vară",
];
const src = (i: number) => `/deck/p${String(i + 1).padStart(2, "0")}.jpg`;

export function PitchDeck() {
  const reduce = useReducedMotion();
  const [[index, direction], setState] = useState([0, 0]);
  const thumbs = useRef<HTMLDivElement>(null);
  const go = (next: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, next));
    if (clamped === index) return;
    setState([clamped, clamped > index ? 1 : -1]);
    thumbs.current?.children[clamped]?.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section id="pitch" aria-labelledby="pitch-title" className="border-t border-night-800">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 id="pitch-title" className={h2}>Toată povestea, în 15 slide-uri</h2>
            <p className={lead}>Problema, din sondajul nostru, soluția, demo-ul și pilotul pe care îl cerem pentru vara lui 2027.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={DECK_URL} download="PingPack-pitch-deck.pdf" className={btnPrimary}><Download size={16} aria-hidden />Descarcă PDF</a>
            <a href={DECK_URL} target="_blank" rel="noreferrer" className={`${btnQuiet} h-11`}><ExternalLink size={16} aria-hidden />Deschide</a>
          </div>
        </div>

        <div
          className="relative mt-10 overflow-hidden rounded-[22px] border border-night-700 bg-night-900 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)]"
          role="region"
          aria-roledescription="carusel"
          aria-label="Slide-urile pitch deck-ului"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") { event.preventDefault(); go(index + 1); }
            if (event.key === "ArrowLeft") { event.preventDefault(); go(index - 1); }
          }}
        >
          <div className="relative aspect-video">
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.img
                key={index}
                src={src(index)}
                alt={`Slide ${index + 1}: ${SLIDES[index]}`}
                custom={direction}
                variants={{
                  enter: (d: number) => ({ x: reduce ? 0 : `${d * 6}%`, opacity: 0 }),
                  center: { x: 0, opacity: 1 },
                  exit: (d: number) => ({ x: reduce ? 0 : `${d * -6}%`, opacity: 0 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 h-full w-full object-cover"
                draggable={false}
              />
            </AnimatePresence>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-night-800 px-3 py-2.5">
            <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Slide-ul anterior" className={`${btnQuiet} w-10 px-0`}><ChevronLeft size={18} /></button>
            <p className="font-mono text-sm tabular-nums text-mist-300" aria-live="polite">{String(index + 1).padStart(2, "0")} / {SLIDES.length}</p>
            <button type="button" onClick={() => go(index + 1)} disabled={index === SLIDES.length - 1} aria-label="Slide-ul următor" className={`${btnQuiet} w-10 px-0`}><ChevronRight size={18} /></button>
          </div>
        </div>

        <div ref={thumbs} className="mt-4 flex snap-x gap-2 overflow-x-auto pb-2" role="group" aria-label="Toate slide-urile">
          {SLIDES.map((title, i) => (
            <button
              key={title}
              type="button"
              onClick={() => go(i)}
              aria-label={`Slide ${i + 1}`}
              aria-current={i === index}
              className={`relative w-32 flex-none snap-start overflow-hidden rounded-lg border transition-[border-color,opacity] duration-150 ${i === index ? "border-paper opacity-100" : "border-night-700 opacity-55 hover:opacity-90"}`}
            >
              <img src={`/deck/t${String(i + 1).padStart(2, "0")}.jpg`} alt="" loading="lazy" className="block aspect-video w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
