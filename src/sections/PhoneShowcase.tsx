import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Camera, Clock3, Map, MessageCircle, Music2, Phone as PhoneIcon, Plane, Settings, Sun } from "lucide-react";
import { h2 } from "../components/ui";
import { Emblem } from "../components/Logo";

// Telefonul e macheta HTML a aplicației (design/ios-mock), copiată în public/app-mock la dev/build.
// O conducem din afară prin butoanele panoului ei lateral (ascuns), ca să nu modificăm macheta.
const DEVICE = { w: 417, h: 876, radius: 67, bezel: 12, screenRadius: 55 };
const SCREEN = { w: 393, h: 852 };
const IOS = [0.32, 0.72, 0, 1] as const;
const OUT = [0.16, 1, 0.3, 1] as const;

type Step = { title: string; text: string; note?: string; accent: "cyan" | "lime" | "sos"; run: (doc: Document) => void };

const click = (doc: Document, selector: string) => doc.querySelector<HTMLElement>(selector)?.click();

const STEPS: Step[] = [
  {
    title: "Fără internet",
    text: "Telefon la telefon, prin Bluetooth și Wi-Fi peer-to-peer. Merge în modul avion, și cu aplicația în fundal.",
    accent: "cyan",
    run: (doc) => click(doc, '[data-conn="direct"]'),
  },
  {
    title: "Din salt în salt",
    text: "Fiecare telefon retransmite un mesaj o singură dată, până la 5 salturi. Prietenul de departe ajunge la tine prin telefoanele din jur.",
    accent: "cyan",
    run: (doc) => click(doc, '[data-conn="mesh"]'),
  },
  {
    title: "Ultra-Wideband (UWB), la centimetru",
    text: "GPS și busolă de departe. De la câțiva metri trece pe UWB, unde GPS-ul greșea cu 17 m.",
    note: "test pe 2 iPhone-uri: UWB a măsurat 0,2–2,9 m",
    accent: "lime",
    run: (doc) => {
      click(doc, '[data-conn="direct"]');
      click(doc, '[data-j="find"]');
      // te întorci spre Ana: săgeata se aliniază și distanța scade până trece pe „de aproape”
      setTimeout(() => {
        const heading = doc.querySelector<HTMLInputElement>("#heading");
        if (!heading) return;
        heading.value = "35";
        heading.dispatchEvent(new Event("input", { bubbles: true }));
      }, 900);
    },
  },
  {
    title: "SOS, ținut apăsat 2 s",
    text: "Ajunge la toți din jur și la staff, cu notificare pe telefon și traseul pe dashboard.",
    accent: "sos",
    run: (doc) => {
      click(doc, '[data-conn="direct"]');
      // apăsarea ținută, ca în app: butonul se umple 2 s, apoi pleacă SOS-ul
      setTimeout(() => doc.querySelector<HTMLElement>("#s-home .sos-hold")?.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true })), 500);
    },
  },
];

const ACCENT = { cyan: "var(--color-cyan)", lime: "var(--color-lime)", sos: "var(--color-sos)" };

const MOCK_CSS = `
  :root { color-scheme: dark; }
  html, body { background: transparent !important; overflow: hidden !important; }
  body { padding: 0 !important; display: block !important; }
  .panel { display: none !important; }
  .stage { position: static !important; }
`;

/* ---------- ecranul principal iOS, din care se deschide aplicația ---------- */

const APPS: { label: string; icon: ReactNode; bg: string }[] = [
  { label: "Mesaje", icon: <MessageCircle size={30} fill="currentColor" strokeWidth={0} />, bg: "#30D158" },
  { label: "Hărți", icon: <Map size={28} />, bg: "#2C2C3A" },
  { label: "Cameră", icon: <Camera size={28} />, bg: "#3A3A48" },
  { label: "Ceas", icon: <Clock3 size={28} />, bg: "#1C1C24" },
  { label: "Muzică", icon: <Music2 size={28} />, bg: "#FF375F" },
  { label: "Vremea", icon: <Sun size={28} />, bg: "#2E7CF6" },
  { label: "Setări", icon: <Settings size={28} />, bg: "#48485A" },
];
const ICON = 62;
const COL_X = (c: number) => 27 + c * (ICON + 26);
const ROW_Y = (r: number) => 96 + r * 104;
const PP = { c: 3, r: 1 }; // PingPack stă pe al doilea rând, ultima coloană

function AppIcon({ bg, children }: { bg: string; children: ReactNode }) {
  return <div className="grid place-items-center text-white" style={{ width: ICON, height: ICON, borderRadius: 15, background: bg }}>{children}</div>;
}

function Springboard({ phase }: { phase: "home" | "open" }) {
  const x = COL_X(PP.c), y = ROW_Y(PP.r);
  const inset = `inset(${y}px ${SCREEN.w - x - ICON}px ${SCREEN.h - y - ICON}px ${x}px round 15px)`;
  const open = phase === "open";
  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(120%_80%_at_30%_10%,#2a2350_0%,#14121f_45%,#0A0A12_100%)]" style={{ borderRadius: DEVICE.screenRadius }}>
      <motion.div className="absolute inset-0" animate={open ? { scale: 1.12, opacity: 0, filter: "blur(6px)" } : { scale: 1, opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.5, ease: IOS }}>
        <div className="flex h-[54px] items-center justify-between pl-11 pr-8 pt-1.5 text-[16px] font-semibold text-white">
          <span>23:47</span><Plane size={15} fill="currentColor" strokeWidth={0} aria-hidden />
        </div>
        {APPS.map((app, i) => {
          const slot = i >= 3 ? i + 1 : i; // locul PingPack-ului rămâne liber pe rândul 2
          const c = slot % 4, r = Math.floor(slot / 4);
          return (
            <div key={app.label} className="absolute flex flex-col items-center gap-1.5" style={{ left: COL_X(c), top: ROW_Y(r), width: ICON }}>
              <AppIcon bg={app.bg}>{app.icon}</AppIcon>
              <span className="text-[11.5px] font-medium text-white/90">{app.label}</span>
            </div>
          );
        })}
        <div className="absolute flex flex-col items-center gap-1.5" style={{ left: x, top: y, width: ICON }}>
          <div style={{ width: ICON, height: ICON }} />
          <span className="text-[11.5px] font-medium text-white/90">PingPack</span>
        </div>
        <div className="absolute inset-x-3 bottom-3 flex h-[92px] items-center justify-around rounded-[34px] bg-white/10 backdrop-blur-xl">
          <AppIcon bg="#30D158"><PhoneIcon size={28} fill="currentColor" strokeWidth={0} /></AppIcon>
          <AppIcon bg="#2E7CF6"><MessageCircle size={28} /></AppIcon>
          <AppIcon bg="#3A3A48"><Camera size={28} /></AppIcon>
          <AppIcon bg="#FF375F"><Music2 size={28} /></AppIcon>
        </div>
      </motion.div>
      {/* iconița PingPack se lărgește în aplicație: același strat, decupat întâi la forma iconiței */}
      <motion.div
        className="absolute inset-0 grid place-items-center bg-night-950"
        initial={false}
        animate={{ clipPath: open ? `inset(0px 0px 0px 0px round ${DEVICE.screenRadius}px)` : inset }}
        transition={{ duration: 0.55, ease: IOS }}
      >
        <motion.div
          className="absolute grid place-items-center"
          initial={false}
          animate={open ? { left: SCREEN.w / 2 - 48, top: SCREEN.h / 2 - 48, width: 96, height: 96 } : { left: x + 7, top: y + 7, width: 48, height: 48 }}
          transition={{ duration: 0.55, ease: IOS }}
        >
          <Emblem size={open ? 96 : 48} />
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ---------- telefonul ---------- */

function Phone({ step }: { step: number }) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0.7);
  const [loaded, setLoaded] = useState(false);
  const [inView, setInView] = useState(false);
  const [launch, setLaunch] = useState<"home" | "open" | "done">(reduce ? "done" : "home");

  useLayoutEffect(() => {
    const element = box.current!;
    const resize = new ResizeObserver(() => setScale(element.clientWidth / DEVICE.w));
    resize.observe(element);
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setInView(true); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(element);
    return () => { resize.disconnect(); io.disconnect(); };
  }, []);

  // pornirea: o dată pe vizită, când telefonul e pe ecran și macheta s-a încărcat
  const started = useRef(false);
  useEffect(() => {
    if (started.current || launch !== "home" || !inView || !loaded) return;
    started.current = true;
    const timers = [
      setTimeout(() => setLaunch("open"), 700),
      setTimeout(() => {
        click(frame.current!.contentDocument!, '[data-j="splash"]');
        setLaunch("done");
      }, 700 + 600),
    ];
    return () => { timers.forEach(clearTimeout); started.current = false; };
  }, [inView, loaded]);

  const done = launch === "done";
  const first = useRef(true);
  useEffect(() => {
    if (!done || !loaded) return;
    const doc = frame.current?.contentDocument;
    // prima dată așteptăm animația de pornire a aplicației (~1,6 s), apoi pașii intră imediat
    const wait = first.current && !reduce ? 1700 : 0;
    first.current = false;
    const timer = setTimeout(() => {
      try { if (doc) STEPS[step].run(doc); } catch { /* macheta s-a schimbat: rămâne interactivă, fără pași automați */ }
    }, wait);
    return () => clearTimeout(timer);
  }, [step, done, loaded]);

  return (
    <div ref={box} className="relative w-full" style={{ height: DEVICE.h * scale }}>
      <span aria-hidden className="absolute -left-[3px] top-[19%] h-[3.5%] w-[3px] rounded-l bg-[#2d2d38]" />
      <span aria-hidden className="absolute -left-[3px] top-[25%] h-[7%] w-[3px] rounded-l bg-[#2d2d38]" />
      <span aria-hidden className="absolute -left-[3px] top-[33.5%] h-[7%] w-[3px] rounded-l bg-[#2d2d38]" />
      <span aria-hidden className="absolute -right-[3px] top-[28%] h-[10%] w-[3px] rounded-r bg-[#2d2d38]" />
      {/* decupat la forma telefonului: colțurile rămân curate orice ar picta iframe-ul dedesubt */}
      <div className="absolute inset-0 overflow-hidden bg-[#1a1a22] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.9)]" style={{ borderRadius: DEVICE.radius * scale, clipPath: `inset(0 round ${DEVICE.radius * scale}px)` }}>
        <iframe
          ref={frame}
          src="/app-mock/index.html"
          title="Macheta interactivă a aplicației PingPack: ecranul Gașca"
          loading="lazy"
          tabIndex={done ? 0 : -1}
          className="absolute left-0 top-0 origin-top-left border-0"
          style={{ width: DEVICE.w, height: DEVICE.h + 48, transform: `scale(${scale})`, colorScheme: "dark" }}
          onLoad={(event) => {
            const doc = event.currentTarget.contentDocument;
            if (!doc) return;
            const style = doc.createElement("style");
            style.textContent = MOCK_CSS;
            doc.head.append(style);
            setTimeout(() => setLoaded(true), 300);
          }}
        />
        <AnimatePresence>
          {!done && (
            <motion.div
              key="springboard"
              aria-hidden
              className="absolute origin-top-left"
              style={{ left: DEVICE.bezel * scale, top: DEVICE.bezel * scale, width: SCREEN.w, height: SCREEN.h, scale }}
              exit={{ opacity: 0, transition: { duration: 0.2, ease: "easeOut" } }}
            >
              <Springboard phase={launch === "open" ? "open" : "home"} />
              <div className="absolute left-1/2 top-[11px] h-[37px] w-[126px] -translate-x-1/2 rounded-[20px] bg-black" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- aura din jurul telefonului, câte una pe pas ---------- */

function Aura({ step }: { step: number }) {
  const reduce = useReducedMotion();
  const loop = (duration: number, delay = 0) => (reduce ? { duration: 0 } : { duration, delay, repeat: Infinity, ease: OUT });
  return (
    <svg aria-hidden viewBox="-300 -300 600 600" className="pointer-events-none absolute left-1/2 top-1/2 -z-10 hidden h-[150%] w-[190%] lg:block -translate-x-1/2 -translate-y-1/2 overflow-visible">
      <defs>
        <radialGradient id="aura-glow"><stop offset="0%" stopColor={ACCENT[STEPS[step].accent]} stopOpacity="0.22" /><stop offset="70%" stopColor={ACCENT[STEPS[step].accent]} stopOpacity="0" /></radialGradient>
      </defs>
      <motion.circle r="260" fill="url(#aura-glow)" animate={{ opacity: 1 }} key={`glow-${step}`} initial={{ opacity: 0 }} transition={{ duration: 0.6 }} />
      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.g key="direct" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            {[-210, 210].map((cx) => (
              <g key={cx}>
                <line x1={0} y1={0} x2={cx} y2={-40} stroke="var(--color-cyan)" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="2 6" strokeLinecap="round" />
                <circle cx={cx} cy={-40} r="9" fill="var(--color-cyan)" />
                <motion.circle cx={cx} cy={-40} r="9" fill="none" stroke="var(--color-cyan)" strokeWidth="1.5" style={{ transformBox: "fill-box", transformOrigin: "center" }} animate={{ scale: [1, 34 / 9], opacity: [0.7, 0] }} transition={loop(2.2, cx > 0 ? 1.1 : 0)} />
              </g>
            ))}
          </motion.g>
        )}
        {step === 1 && (
          <motion.g key="mesh" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            {(() => {
              const hops = [[250, -200], [205, -60], [235, 90], [0, 0]];
              const d = `M ${hops.map((p) => p.join(" ")).join(" L ")}`;
              return (
                <>
                  <path d={d} fill="none" stroke="var(--color-cyan)" strokeOpacity=".4" strokeWidth="1.5" strokeDasharray="2 6" strokeLinecap="round" />
                  {hops.slice(0, 3).map(([cx, cy], i) => (
                    <g key={i}>
                      <circle cx={cx} cy={cy} r={i === 0 ? 11 : 7} fill={i === 0 ? "#FF8A3D" : "none"} stroke={i === 0 ? "none" : "var(--color-mist-400)"} strokeWidth="2" />
                      <motion.circle cx={cx} cy={cy} r="7" fill="none" stroke="var(--color-cyan)" strokeWidth="1.5" style={{ transformBox: "fill-box", transformOrigin: "center" }} animate={{ scale: [1, 4], opacity: [0.8, 0] }} transition={loop(2.4, i * 0.45)} />
                    </g>
                  ))}
                  <motion.circle r="4" fill="var(--color-cyan)" animate={reduce ? {} : { offsetDistance: ["0%", "100%"] }} style={{ offsetPath: `path("${d}")` }} transition={loop(2.4)} />
                  <text x={250} y={-226} textAnchor="middle" className="fill-mist-300 font-mono text-[13px]">prin 2 telefoane</text>
                </>
              );
            })()}
          </motion.g>
        )}
        {step === 2 && (
          <motion.g key="uwb" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            {[150, 200, 250].map((r, i) => (
              <motion.circle key={r} r={r} fill="none" stroke="var(--color-lime)" strokeWidth="1.2" strokeDasharray={i === 2 ? "1 7" : undefined} animate={{ opacity: [0.12, 0.45, 0.12] }} transition={loop(2.4, i * 0.3)} />
            ))}
            <g className="font-mono text-[12px]">
              <text x={0} y={-262} textAnchor="middle" className="fill-lime">UWB · măsurat direct</text>
              <text x={0} y={278} textAnchor="middle" className="fill-mist-400">GPS-ul greșea cu 17 m</text>
            </g>
          </motion.g>
        )}
        {step === 3 && (
          <motion.g key="sos" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            {[0, 1, 2].map((i) => (
              <motion.circle key={i} r="150" fill="none" stroke="var(--color-sos)" strokeWidth="2" style={{ transformBox: "fill-box", transformOrigin: "center" }} animate={{ scale: [1, 290 / 150], opacity: [0.55, 0] }} transition={loop(2.4, i * 0.8)} />
            ))}
          </motion.g>
        )}
      </AnimatePresence>
    </svg>
  );
}

/* ---------- secțiunea ---------- */

export function PhoneShowcase() {
  const reduce = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const { scrollYProgress: entry } = useScroll({ target: track, offset: ["start end", "start start"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => setStep(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length * 0.999))));
  const tilt = useTransform(entry, [0, 1], [reduce ? 0 : 18, 0]);
  const lift = useTransform(entry, [0, 1], [reduce ? 0 : 80, 0]);
  const fade = useTransform(entry, [0, 0.6], [reduce ? 1 : 0.2, 1]);
  const progress = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section id="aplicatia" aria-labelledby="app-title" className="border-t border-night-800">
      <div className="mx-auto max-w-7xl px-5 pt-24 sm:px-8 lg:pt-32">
        <h2 id="app-title" className={`${h2} max-w-[22ch]`}>Scanezi un cod, apoi urmezi săgeata până la prieten, fără semnal</h2>
        <p className="mt-4 max-w-[60ch] text-[1.05rem] leading-relaxed text-mist-300">Prietenia se salvează doar pe telefon. Te adaugă unul din gașcă, intri în tot grupul. Macheta de mai jos e interactivă: atinge un prieten sau ține apăsat SOS.</p>
      </div>

      <div ref={track} className="relative" style={{ height: `${STEPS.length * 85}svh` }}>
        <div className="sticky top-16 flex h-[calc(100svh-4rem)] items-center overflow-hidden">
          <div className="mx-auto grid w-full max-w-7xl items-center gap-6 px-5 sm:px-8 lg:grid-cols-[minmax(0,32rem)_auto] lg:justify-center lg:gap-28">
            <div className="relative order-2 hidden lg:order-1 lg:block">
              {/* linia de progres: se umple cu scroll-ul */}
              <div aria-hidden className="absolute bottom-6 left-[1.6rem] top-6 w-px bg-night-700">
                <motion.div className="h-full w-full origin-top bg-[linear-gradient(var(--color-cyan),var(--color-lime),var(--color-sos))]" style={{ scaleY: progress }} />
              </div>
              <ol aria-label="Ce face aplicația" className="relative">
                {STEPS.map((s, i) => {
                  const active = i === step;
                  const color = ACCENT[s.accent];
                  return (
                    <li key={s.title} aria-current={active ? "step" : undefined} className="relative flex gap-6 py-5">
                      <span
                        className="relative z-10 grid size-[3.2rem] flex-none place-items-center rounded-full border font-mono text-lg font-semibold tabular-nums transition-[color,border-color,background-color,box-shadow] duration-300"
                        style={active
                          ? { color: "var(--color-night-950)", background: color, borderColor: color, boxShadow: `0 0 0 6px color-mix(in oklab, ${color} 18%, transparent), 0 10px 40px -8px ${color}` }
                          : { color: "var(--color-mist-400)", background: "var(--color-night-950)", borderColor: "var(--color-night-700)" }}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div className="pt-1">
                        <h3 className={`font-display text-xl font-bold leading-snug tracking-[-0.02em] transition-colors duration-300 ${active ? "text-paper" : "text-mist-400"}`}>{s.title}</h3>
                        <motion.div initial={false} animate={{ height: active ? "auto" : 0, opacity: active ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.35, ease: OUT }} className="overflow-hidden">
                          <p className="mt-2 max-w-[44ch] leading-relaxed text-mist-300">{s.text}</p>
                          {s.note && <p className="mt-2 inline-block rounded-full border border-lime/25 bg-lime/10 px-3 py-1 font-mono text-[0.8rem] text-lime">{s.note}</p>}
                        </motion.div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <motion.div style={{ rotateX: tilt, y: lift, opacity: fade, transformPerspective: 1400 }} className="relative isolate order-1 mx-auto w-[min(290px,calc((100svh-16rem)*0.476))] lg:order-2 lg:w-[min(360px,calc((100svh-7rem)*0.476))]">
              <Aura step={step} />
              <Phone step={step} />
            </motion.div>

            {/* pe telefon: doar pasul curent, sub telefon */}
            <div className="order-3 min-h-[8rem] lg:hidden">
              <div className="mb-3 flex items-center gap-3">
                <span className="font-mono text-2xl font-semibold tabular-nums" style={{ color: ACCENT[STEPS[step].accent] }}>{String(step + 1).padStart(2, "0")}</span>
                <div className="flex flex-1 gap-1.5" aria-hidden>
                  {STEPS.map((s, i) => <span key={s.title} className="h-1 flex-1 rounded-full bg-night-700"><span className="block h-full rounded-full transition-[width] duration-300" style={{ width: i <= step ? "100%" : "0%", background: ACCENT[STEPS[step].accent] }} /></span>)}
                </div>
              </div>
              <h3 className="font-display text-lg font-bold tracking-[-0.02em]">{STEPS[step].title}</h3>
              <p className="mt-1.5 text-[0.95rem] leading-relaxed text-mist-300">{STEPS[step].text}</p>
              {STEPS[step].note && <p className="mt-2 font-mono text-xs text-lime">{STEPS[step].note}</p>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
