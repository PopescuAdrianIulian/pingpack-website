import { useMemo, useRef, useState } from "react";
import { SendHorizontal } from "lucide-react";
import { askContext } from "@nibiru/askContext.js";
import { SAMPLING, analytics, nf } from "./shared";

type Msg = { role: "user" | "assistant"; content: string };
type Context = ReturnType<typeof askContext>;

// aceleași sugestii ca chatul din dashboard
const SUGGESTIONS = ["Care a fost cel mai aglomerat bar în Ziua 2?", "La ce oră vine vârful în fiecare zi?", "Ce locuri intră în Risc în fiecare seară?", "Câți oameni vin mâine și la ce oră?", "Cum au mers sponsorii?"];
const plain = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Răspunsuri din reguli peste același context JSON pe care îl primește AI-ul în dashboard. shortcut: doar cuvinte-cheie; cu serverul AI, orice întrebare. */
export function answer(question: string, c: Context): string {
  const q = plain(question);
  const day = Number(q.match(/ziua\s*([1-3])/)?.[1] ?? 0) - 1;
  const places = c.locuri as { nume: string; tip: string; vizite: number; varf: { zi: string; ora: string; oameni: number }; peZile: { zi: string; vizite: number; varf: { ora: string; oameni: number } }[] }[];
  const kind = q.includes("bar") ? "bar" : q.includes("manc") || q.includes("food") ? "mâncare" : q.includes("scen") ? "scenă" : null;
  if (kind && (q.includes("aglomer") || q.includes("vizit") || q.includes("popular"))) {
    const ofKind = places.filter((p) => p.tip === kind);
    if (day >= 0) {
      const best = ofKind.reduce((a, b) => (b.peZile[day].vizite > a.peZile[day].vizite ? b : a));
      const d = best.peZile[day];
      return `În Ziua ${day + 1}, ${best.nume}: ${nf(d.vizite)} vizite, vârf la ${d.varf.ora} cu ${nf(d.varf.oameni)} oameni.`;
    }
    const best = ofKind[0];
    return `Pe tot festivalul, ${best.nume}: ${nf(best.vizite)} vizite, vârf în ${best.varf.zi} la ${best.varf.ora} (${nf(best.varf.oameni)} oameni).`;
  }
  if (q.includes("maine") || q.includes("prognoz")) {
    const t = c.prognozaMaine;
    return `${t.zi}: vârf estimat la ${t.varf.ora}, cu ~${nf(t.varf.oameni)} oameni (creștere ${t.cresterePct >= 0 ? "+" : ""}${t.cresterePct}% față de ieri, ${t.program}).`;
  }
  if (q.includes("risc") || q.includes("alert") || q.includes("pericol")) {
    const list = c.alerteRecurente.slice(0, 4).map((a: { text: string }) => a.text);
    return list.length ? `${list.join(". ")}.` : "Niciun loc nu trece de prag la aceeași oră în mai multe zile.";
  }
  if (q.includes("sponsor")) {
    return c.sponsori.map((s: { sponsor: string; vizite: number; timpMediuMin: number; standuri: string[]; varf: { zi: string; ora: string } }) =>
      `${s.sponsor} (${s.standuri.join(", ")}): ${nf(s.vizite)} vizite, ${s.timpMediuMin} min în medie, vârf în ${s.varf.zi} la ${s.varf.ora}.`).join(" ") || "Niciun sponsor încă.";
  }
  if (q.includes("varf") || q.includes("ora") || q.includes("cand")) {
    return c.zile.map((z: { zi: string; varf: { ora: string; oameni: number } }) => `${z.zi}: ${z.varf.ora}, ${nf(z.varf.oameni)} oameni`).join(" · ");
  }
  return "Pe site răspund doar din reguli, nu cu AI. Întreabă de vârf, baruri, alerte, ziua de mâine sau sponsori.";
}

export function AskPanel() {
  const context = useMemo(() => {
    const { grid, sponsorPoints, trend } = analytics();
    return askContext({ points: sponsorPoints, grid, sampling: SAMPLING, settings: { level: 2, minDays: 2, growth: trend } });
  }, []);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const send = (text: string) => {
    const question = text.trim();
    if (!question) return;
    setMessages((m): Msg[] => [...m, { role: "user" as const, content: question }, { role: "assistant" as const, content: answer(question, context) }].slice(-12));
    setDraft("");
    requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight }));
  };

  return (
    <div className="flex h-full flex-col gap-3">
      <div ref={list} className="flex max-h-64 min-h-24 flex-col gap-2 overflow-y-auto" aria-live="polite">
        {messages.length ? messages.map((m, i) => (
          <p key={i} className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${m.role === "user" ? "self-end bg-paper text-night-950" : "self-start bg-night-700 text-paper"}`}>{m.content}</p>
        )) : <p className="text-sm text-mist-300">Întreabă despre cifrele din cele 3 zile. În dashboard răspunde AI-ul; aici, regulile.</p>}
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <li key={s}><button type="button" onClick={() => send(s)} className="rounded-full border border-night-700 px-2.5 py-1 text-left text-xs text-mist-300 transition-colors duration-150 hover:border-night-600 hover:text-paper">{s}</button></li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
        <label htmlFor="ask-input" className="sr-only">Întrebarea ta</label>
        <input id="ask-input" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={200} placeholder="Ex: la ce oră vine vârful?" className="h-10 min-w-0 flex-1 rounded-full border border-night-700 bg-night-900 px-4 text-sm text-paper placeholder:text-mist-400" />
        <button type="submit" aria-label="Trimite" className="grid size-10 shrink-0 place-items-center rounded-full bg-paper text-night-950 transition-transform duration-150 active:scale-95"><SendHorizontal className="size-4" aria-hidden /></button>
      </form>
    </div>
  );
}
