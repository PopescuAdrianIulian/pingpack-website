import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { h2, lead } from "../components/ui";

/** Pornește singur (fără sunet) când ajunge pe ecran și se oprește când iese. */
export function VideoSection() {
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const userPaused = useRef(false);

  useEffect(() => {
    const element = video.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !userPaused.current && !reduce) element.play().catch(() => {});
      else if (!entry.isIntersecting) element.pause();
    }, { threshold: 0.45 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const element = video.current!;
    if (element.paused) { userPaused.current = false; element.play().catch(() => {}); }
    else { userPaused.current = true; element.pause(); }
  };

  return (
    <section id="video" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32" aria-labelledby="video-title">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-end">
        <h2 id="video-title" className={h2}>Unde ești?</h2>
        <p className={`${lead} lg:mt-0`}>Mesajele nu pleacă, apelul nu intră. Așa arată căutarea gășcii când rețeaua cade, și ce schimbă PingPack.</p>
      </div>
      <div className="relative mt-10 overflow-hidden rounded-[28px] border border-night-700 bg-night-900 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)]">
        <video
          ref={video}
          className="block aspect-video w-full bg-night-900 object-cover"
          src="/pingpack-unde-esti.mp4"
          poster="/video-poster.jpg"
          muted={muted}
          playsInline
          loop
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onClick={toggle}
          aria-label="Video de prezentare PingPack: Unde ești?"
        />
        <div className="absolute bottom-3 right-3 flex gap-2 sm:bottom-5 sm:right-5">
          <button type="button" onClick={toggle} aria-label={playing ? "Pauză" : "Pornește video"} className="grid size-11 place-items-center rounded-full bg-night-950/80 text-paper backdrop-blur transition-[transform,background-color] duration-150 ease-out hover:bg-night-800 active:scale-95">
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <button type="button" onClick={() => setMuted((m) => !m)} className="inline-flex h-11 items-center gap-2 rounded-full bg-night-950/80 px-4 text-sm font-semibold text-paper backdrop-blur transition-[transform,background-color] duration-150 ease-out hover:bg-night-800 active:scale-95">
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            {muted ? "Pornește sunetul" : "Oprește sunetul"}
          </button>
        </div>
      </div>
    </section>
  );
}
