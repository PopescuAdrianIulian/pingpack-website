// Generează cele două rapoarte PDF demo din tabul Analiză, cu cifrele reale ale logicii din dashboard-nibiru.
// Rulare: cd website && node scripts/make-reports.mjs   (are nevoie de Google Chrome; scrie în public/reports/)
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const lib = (name) => pathToFileURL(join(root, "src/vendor/lib", name)).href;
const { loadPoints } = await import(lib("points.js"));
const { DAYS, daySeries, program, timeLabel } = await import(lib("history.js"));
const { crowdGrid, sponsorReport } = await import(lib("analytics.js"));
const { recurringAlerts, alertText, alertAction } = await import(lib("alerts.js"));
const { dayTrend, forecastDay } = await import(lib("forecast.js"));
const { dayReport } = await import(lib("dayReport.js"));

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SAMPLING = 10;
const DAY = 2; // raportul zilei: Ziua 3, ultima zi simulată
const SPONSOR = "Sponsor exemplu";
const SPONSOR_STANDS = ["Food court central", "Standuri Nord"];
const out = join(root, "public/reports");

// ---- cifrele: aceleași apeluri ca website/src/dashboard/shared.ts și Analysis.tsx din dashboard ----
const points = loadPoints().map((p) => (SPONSOR_STANDS.includes(p.name) ? { ...p, sponsor: SPONSOR } : p));
const grid = crowdGrid(points);
const totals = Array.from({ length: DAYS }, (_, d) => daySeries(points, d));
const trend = dayTrend(totals);
const forecast = forecastDay(totals, program(points, DAYS - 1), trend);
const alerts = recurringAlerts(grid, points);
const report = dayReport({ points, grid, totals, day: DAY, sampling: SAMPLING, alerts, forecast, liveDay: -1, sos: [], cycles: [] });
const sponsor = sponsorReport(grid, points, SPONSOR);

const nf = (n) => Math.round(n).toLocaleString("ro-RO");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const when = (day, minute) => `Ziua ${day + 1}, ${timeLabel(minute)}`;

// ---- fonturile brandului, din @fontsource (doar latin + latin-ext), puse inline ca PDF-ul să nu depindă de rețea ----
function fontCss(pkg) {
  const dir = join(root, "node_modules/@fontsource-variable", pkg);
  return readFileSync(join(dir, "index.css"), "utf8")
    .split(/(?=\/\*)/)
    .filter((block) => /-latin(-ext)?-wght/.test(block.slice(0, 80)))
    .map((block) => block.replace(/url\(\.\/files\/([^)]+)\)/, (_, file) => `url(data:font/woff2;base64,${readFileSync(join(dir, "files", file)).toString("base64")})`))
    .join("\n");
}
const fonts = ["unbounded", "geist", "jetbrains-mono"].map(fontCss).join("\n");

// ---- grafic SVG static ----
function chart(series, { width = 680, height = 210, band } = {}) {
  const pad = { l: 46, r: 10, t: 10, b: 24 };
  const n = series[0].values.length;
  const top = Math.max(...series.flatMap((s) => s.values), ...(band?.hi ?? []));
  const step = top > 20000 ? 10000 : top > 4000 ? 2000 : 500;
  const yMax = Math.ceil(top / step) * step;
  const x = (i) => pad.l + (i * (width - pad.l - pad.r)) / (n - 1);
  const y = (v) => pad.t + (1 - v / yMax) * (height - pad.t - pad.b);
  const path = (vals) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => `<line x1="${pad.l}" x2="${width - pad.r}" y1="${y(yMax * f)}" y2="${y(yMax * f)}" stroke="#E3E3EB" ${f ? 'stroke-dasharray="3 4"' : ""}/><text x="${pad.l - 8}" y="${y(yMax * f) + 3.5}" text-anchor="end" class="ax">${f ? `${(yMax * f) / 1000}k` : "0"}</text>`).join("");
  const ticks = series[0].values.map((_, i) => (i % 8 === 0 ? `<text x="${x(i)}" y="${height - 6}" text-anchor="middle" class="ax">${timeLabel(i * 15)}</text>` : "")).join("");
  const bandPath = band ? `<path d="${path(band.hi)}${band.lo.map((_, i) => { const k = n - 1 - i; return `L${x(k).toFixed(1)},${y(band.lo[k]).toFixed(1)}`; }).join("")}Z" fill="#8A8AA3" opacity=".14"/>` : "";
  const lines = series.map((s) => `<path d="${path(s.values)}" fill="none" stroke="${s.color}" stroke-width="${s.width ?? 1.6}" stroke-opacity="${s.opacity ?? 1}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""} stroke-linejoin="round"/>`).join("");
  const legend = series.map((s) => `<span><svg width="16" height="4"><line x1="1" x2="15" y1="2" y2="2" stroke="${s.color}" stroke-width="2.4" stroke-opacity="${Math.max(0.5, s.opacity ?? 1)}" ${s.dash ? 'stroke-dasharray="3 2"' : ""}/></svg>${esc(s.label)}</span>`).join("");
  return `<svg viewBox="0 0 ${width} ${height}" width="100%">${grid}${ticks}${bandPath}${lines}</svg><div class="legend">${legend}${band ? '<span><i class="sw"></i>minim–maxim zilele 1–3</span>' : ""}</div>`;
}

const EMBLEM = `<svg width="30" height="30" viewBox="0 0 64 64"><circle cx="30" cy="34" r="22" fill="none" stroke="#C8FF2E" stroke-opacity=".4" stroke-width="4"/><circle cx="30" cy="34" r="12" fill="none" stroke="#C8FF2E" stroke-width="4"/><circle cx="30" cy="34" r="5.5" fill="#C8FF2E"/><circle cx="47" cy="15" r="6" fill="#3DE0FF"/></svg>`;
const DAY_COLORS = ["#A98BFF", "#FF7AD9", "#0A0A12"];

const page = (title, kicker, heading, sub, body) => `<!doctype html><html lang="ro"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
${fonts}
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { width: 210mm; font: 9.5pt/1.45 "Geist Variable", sans-serif; color: #0A0A12; background: #fff; }
.sheet { height: 296mm; overflow: hidden; display: flex; flex-direction: column; }
header { background: #0A0A12; color: #F4F4F8; padding: 10mm 14mm 8mm; }
.brand { display: flex; align-items: center; justify-content: space-between; }
.logo { display: flex; align-items: center; gap: 8px; font: 800 15pt "Unbounded Variable"; letter-spacing: -.02em; }
.meta { font: 500 7.5pt "JetBrains Mono Variable"; letter-spacing: .08em; text-transform: uppercase; color: #B4B4C8; text-align: right; }
.kicker { margin-top: 7mm; font: 600 7.5pt "JetBrains Mono Variable"; letter-spacing: .1em; text-transform: uppercase; color: #C8FF2E; }
h1 { margin-top: 2mm; font: 700 23pt/1.08 "Unbounded Variable"; letter-spacing: -.03em; }
header p.sub { margin-top: 2.5mm; color: #B4B4C8; max-width: 140mm; }
main { flex: 1; padding: 7mm 14mm 0; display: flex; flex-direction: column; gap: 5.5mm; }
.kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3mm; }
.kpi { border: 1px solid #E3E3EB; border-radius: 10px; padding: 3.2mm 3.5mm; }
.kpi .l { font-size: 7.5pt; color: #55556B; }
.kpi .v { margin-top: 1mm; font: 600 15pt/1.15 "JetBrains Mono Variable"; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.kpi .d { margin-top: .6mm; font-size: 7.5pt; color: #55556B; }
h2 { font: 700 10.5pt "Unbounded Variable"; letter-spacing: -.01em; margin-bottom: 2.5mm; }
h2 small { font: 400 8pt "Geist Variable"; color: #55556B; margin-left: 6px; letter-spacing: 0; }
.ax { font: 500 7pt "JetBrains Mono Variable"; fill: #6B6B82; }
.legend { display: flex; flex-wrap: wrap; gap: 4mm; margin-top: 1.5mm; font-size: 7.5pt; color: #55556B; }
.legend span { display: inline-flex; align-items: center; gap: 5px; }
.legend .sw { width: 14px; height: 7px; border-radius: 2px; background: #8A8AA3; opacity: .3; display: inline-block; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 7mm; }
table { width: 100%; border-collapse: collapse; font-size: 8.5pt; }
th { text-align: left; font-weight: 500; font-size: 7.5pt; color: #55556B; padding: 0 0 1.5mm; border-bottom: 1px solid #E3E3EB; }
td { padding: 1.7mm 0; border-bottom: 1px solid #EEEEF3; }
td.n, th.n { text-align: right; font-family: "JetBrains Mono Variable"; font-variant-numeric: tabular-nums; }
.list { list-style: none; display: flex; flex-direction: column; gap: 2.5mm; }
.list li { display: grid; grid-template-columns: 8px 1fr; gap: 6px; }
.dot { width: 7px; height: 7px; border-radius: 50%; margin-top: 4px; background: #E26014; }
.list b { font-weight: 600; }
.list p { color: #55556B; font-size: 8pt; margin-top: .5mm; }
ol.recs { padding-left: 5mm; display: flex; flex-direction: column; gap: 1.2mm; }
ol.recs li::marker { font: 600 8pt "JetBrains Mono Variable"; color: #6B6B82; }
.box { border-radius: 10px; background: #F4F4F8; padding: 3.5mm 4mm; font-size: 8pt; color: #3A3A4E; }
.box b { color: #0A0A12; }
.bars { display: flex; flex-direction: column; gap: 2mm; }
.bar { display: grid; grid-template-columns: 14mm 1fr 18mm; align-items: center; gap: 3mm; font-size: 8pt; }
.bar .t { height: 6px; border-radius: 3px; background: #EEEEF3; overflow: hidden; }
.bar .t i { display: block; height: 100%; border-radius: 3px; background: #0A0A12; }
.bar .n { text-align: right; font-family: "JetBrains Mono Variable"; }
footer { margin: 5mm 14mm 7mm; padding-top: 3mm; border-top: 1px solid #E3E3EB; display: flex; justify-content: space-between; gap: 8mm; font-size: 7pt; color: #6B6B82; }
footer .tag { font: 500 7pt "JetBrains Mono Variable"; letter-spacing: .06em; text-transform: uppercase; white-space: nowrap; }
</style></head><body><div class="sheet">
<header><div class="brand"><span class="logo">${EMBLEM}pingpack</span><span class="meta">Nibiru 2026 · Costinești<br>${esc(kicker)}</span></div>
<p class="kicker">Raport demo · date simulate</p><h1>${esc(heading)}</h1><p class="sub">${esc(sub)}</p></header>
<main>${body}</main>
<footer><span>Date simulate pentru Nibiru 2026. Cifrele sunt estimări: telefoanele cu PingPack × ${SAMPLING}. Zonele cu sub 5 telefoane nu apar nicăieri (k-anonimitate): organizatorul și sponsorii văd zone, nu nume.</span><span class="tag">Generat din logica dashboard-ului PingPack</span></footer>
</div></body></html>`;

const kpi = (l, v, d) => `<div class="kpi"><div class="l">${esc(l)}</div><div class="v">${esc(v)}</div><div class="d">${esc(d)}</div></div>`;
const people = (series) => series.map((s) => s.phones * SAMPLING);

// ---- raportul zilei ----
const dayHtml = page(
  "PingPack · Raportul zilei (demo)", `Raportul zilei · Ziua ${DAY + 1}`,
  `${report.zi} în 30 de secunde`,
  "Vârful, locurile cele mai vizitate, tiparele care se repetă și ce pregătim pentru mâine. Cifrele vin din aceeași logică ca dashboard-ul organizatorului.",
  `<section class="kpis">
    ${kpi("Vârful zilei", report.varf.ora, `${nf(report.varf.oameni)} oameni în festival`)}
    ${kpi("Cel mai vizitat loc", nf(report.topLocuri[0].vizite), `vizite la ${report.topLocuri[0].nume}`)}
    ${kpi("Alerte care se repetă", String(alerts.length), "tipare peste pragul Risc")}
    ${kpi(`Mâine · ${report.maine.zi}`, report.maine.ora, `~${nf(report.maine.oameni)} oameni (${report.maine.sursa})`)}
  </section>
  <section><h2>Oameni în festival, pe ore <small>16:00–04:00, la 15 minute</small></h2>
    ${chart([
      ...totals.map((s, d) => ({ label: `Ziua ${d + 1}`, values: people(s), color: DAY_COLORS[d], width: d === DAY ? 2.4 : 1.4, opacity: d === DAY ? 1 : 0.55 })),
      { label: "Prognoză Ziua 4", values: forecast.rows.map((r) => r.forecast * SAMPLING), color: "#12B5D6", width: 1.8, dash: "5 4" },
    ], { height: 160 })}
  </section>
  <section class="cols">
    <div><h2>Cele mai vizitate locuri</h2>
      <table><thead><tr><th>Loc</th><th class="n">Vizite</th><th class="n">Vârf</th><th class="n">Oameni</th></tr></thead><tbody>
      ${report.topLocuri.map((p) => `<tr><td>${esc(p.nume)}</td><td class="n">${nf(p.vizite)}</td><td class="n">${p.varf.ora}</td><td class="n">${nf(p.varf.oameni)}</td></tr>`).join("")}
      </tbody></table></div>
    <div><h2>Tipare care se repetă</h2>
      <ul class="list">${alerts.slice(0, 3).map((a) => `<li><span class="dot"></span><div><b>${esc(alertText(a, DAYS))}</b><p>${esc(alertAction(a))}</p></div></li>`).join("")}</ul></div>
  </section>
  <section><h2>Recomandări pentru mâine</h2>
    <ol class="recs">${report.recomandari.map((r) => `<li>${esc(r)}</li>`).join("")}</ol>
  </section>`,
);

// ---- raportul pentru sponsor ----
const mostDay = Math.max(...sponsor.days.map((d) => d.visitors));
const sponsorHtml = page(
  "PingPack · Raport pentru sponsori (demo)", "Raport pentru sponsori",
  SPONSOR,
  `Raport pentru sponsor: câți oameni au trecut pe la standurile lui, cât au stat și când a fost cel mai plin. „${SPONSOR}” e un exemplu pe ${sponsor.stands.length} standuri, nu o marcă reală.`,
  `<section class="kpis">
    ${kpi("Vizite, 3 zile", nf(sponsor.visitors * SAMPLING), sponsor.stands.map((s) => s.name).join(" + "))}
    ${kpi("Timp mediu stat", `${Math.round(sponsor.dwell)} min`, "ponderat cu numărul de vizite")}
    ${kpi("Vârf", timeLabel(sponsor.peak.minute), `${when(sponsor.peak.day, sponsor.peak.minute)} · ${nf(sponsor.peak.phones * SAMPLING)} oameni`)}
    ${kpi("Cea mai bună zi", `Ziua ${sponsor.days.reduce((a, b) => (b.visitors > a.visitors ? b : a)).day + 1}`, `${nf(mostDay * SAMPLING)} vizite`)}
  </section>
  <section><h2>Oameni la standuri, pe ore <small>prezenți în același timp, la 15 minute</small></h2>
    ${chart(sponsor.days.map((d) => ({ label: `Ziua ${d.day + 1}`, values: people(d.series), color: DAY_COLORS[d.day], width: 1.9 })), { height: 190 })}
  </section>
  <section class="cols">
    <div><h2>Vizite pe zile</h2>
      <div class="bars">${sponsor.days.map((d) => `<div class="bar"><span>Ziua ${d.day + 1}</span><span class="t"><i style="width:${(d.visitors / mostDay) * 100}%"></i></span><span class="n">${nf(d.visitors * SAMPLING)}</span></div>`).join("")}</div>
      <h2 style="margin-top:6mm">Cum calculăm</h2>
      <div class="box"><b>Vizite</b> = oameni prezenți × minute / timpul mediu stat (legea lui Little), din telefoanele cu PingPack × ${SAMPLING}. Cine revine e numărat din nou. <b>Timp mediu</b> = ponderat cu vizitele fiecărui stand.</div>
    </div>
    <div><h2>Pe standuri și zile</h2>
      <table><thead><tr><th>Stand</th><th>Zi</th><th class="n">Vizite</th><th class="n">Timp</th><th class="n">Vârf</th></tr></thead><tbody>
      ${sponsor.days.flatMap((d) => d.perStand.map((s) => `<tr><td>${esc(s.point.name)}</td><td>Ziua ${d.day + 1}</td><td class="n">${nf(s.visitors * SAMPLING)}</td><td class="n">${s.dwell} min</td><td class="n">${timeLabel(s.peak.minute)}</td></tr>`)).join("")}
      </tbody></table></div>
  </section>
  <div class="box"><b>Confidențialitate:</b> raportul conține doar numărători pe zone, fără nume, fără telefoane individuale și fără trasee. Prietenii se adaugă doar prin cod QR și rămân pe telefon. Datele brute (la 15 minute, pe stand) vin și ca fișier CSV.</div>`,
);

mkdirSync(out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "pingpack-reports-"));
for (const [name, html] of [["pingpack-raportul-zilei-demo", dayHtml], ["pingpack-raport-sponsori-demo", sponsorHtml]]) {
  const file = join(tmp, `${name}.html`);
  writeFileSync(file, html);
  execFileSync(CHROME, ["--headless", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${join(out, `${name}.pdf`)}`, pathToFileURL(file).href], { stdio: "ignore" });
  console.log(`public/reports/${name}.pdf`);
}
