import { GithubMark, Logo } from "../components/Logo";
import { REPO_URL } from "../config";
import { btnGhost, btnPrimary } from "../components/ui";

export function Footer() {
  return (
    <footer className="border-t border-night-800">
      <div className="mx-auto max-w-7xl px-5 pb-10 pt-24 sm:px-8 lg:pt-32">
        <h2 className="max-w-[20ch] font-display text-[clamp(2rem,4.6vw,3.75rem)] font-bold leading-[1.05] tracking-[-0.035em]">
          Avem un prototip pe iPhone. <span className="text-lime">Cerem un pilot la vară.</span>
        </h2>
        <p className="mt-5 max-w-[56ch] text-[1.05rem] leading-relaxed text-mist-300">O zonă sau o scenă a unui festival, în 2027, cu telefoanele staff-ului ca relee fixe. Codul aplicației iOS, al gateway-ului și al dashboard-ului e pe GitHub.</p>
        <div className="mt-9 flex flex-wrap gap-2">
          <a href={REPO_URL} target="_blank" rel="noreferrer" className={btnPrimary}><GithubMark />Vezi codul pe GitHub</a>
          <a href="#pitch" className={btnGhost}>Pitch deck</a>
        </div>

        <div className="mt-24 flex flex-wrap items-end justify-between gap-6 border-t border-night-800 pt-8">
          <div>
            <Logo />
            <p className="mt-3 font-mono text-xs tracking-[0.08em] text-mist-400">Find your pack. No signal needed.</p>
          </div>
          <p className="text-sm text-mist-400">Daniel · Adi · Alex · Nibiru 2026, Costinești</p>
        </div>
      </div>
    </footer>
  );
}
