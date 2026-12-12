import { GithubMark, Logo } from "../components/Logo";
import { REPO_URL } from "../config";

const LINKS = [
  { href: "#video", label: "Video" },
  { href: "#aplicatia", label: "Aplicația" },
  { href: "#dashboard", label: "Dashboard" },
  { href: "#pitch", label: "Pitch" },
];

export function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-night-800/80 bg-night-950/75 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8" aria-label="Principal">
        <a href="#" aria-label="PingPack, înapoi sus" className="rounded-md"><Logo /></a>
        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="rounded-full px-3 py-2 text-sm font-medium text-mist-300 transition-colors duration-150 hover:text-paper">{link.label}</a>
            </li>
          ))}
        </ul>
        <a href={REPO_URL} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-full bg-paper px-4 text-sm font-semibold text-night-950 transition-[transform,background-color] duration-150 ease-out hover:bg-white active:scale-[0.97]">
          <GithubMark />GitHub
        </a>
      </nav>
    </header>
  );
}
