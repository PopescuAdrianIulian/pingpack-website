// Datele comune ale celor trei taburi: punctele festivalului, originea în metri și potrivirea hărții oficiale.
import { useLayoutEffect, useRef, useState } from "react";
import { loadPoints } from "@nibiru/points.js";
import { toMeters, distanceMeters } from "@nibiru/heat.js";
import { OFFICIAL_MAP, projection } from "@dash/geo";
import { daySeries, dayPeak, program, timeLabel } from "@nibiru/history.js";
import { dayTrend, forecastDay } from "@nibiru/forecast.js";
import { recurringAlerts } from "@nibiru/alerts.js";
import { crowdGrid, sponsorReport, standDay } from "@nibiru/analytics.js";
import { STEPS } from "@nibiru/pipeline.js";

export type Point = { id: string; name: string; kind: string; lat: number; lon: number };
export type Geo = { lat: number; lon: number };

const AREA_MARGIN_METERS = 80;
export const SAMPLING = 10; // 1 telefon ≈ 10 oameni, ca valoarea implicită din dashboard
export const IMG = { w: 2332, h: 2016 };

// Mereu punctele implicite din cod: ascundem orice salvare din localStorage cât timp le citim, ca demo-ul să fie același pentru toți.
function defaultPoints(): Point[] {
  const getItem = Storage.prototype.getItem;
  Storage.prototype.getItem = function (key: string) { return key.startsWith("nibiru.") ? null : getItem.call(this, key); };
  try { return loadPoints(); } finally { Storage.prototype.getItem = getItem; }
}
export const points: Point[] = defaultPoints();
export const proj = projection(OFFICIAL_MAP.pairs)!;

// la fel ca în App.tsx din dashboard: originea puțin la nord-vest de toate punctele, aria cu 80 m margine
export const origin = {
  lat: Math.max(...points.map((p) => p.lat)) + 0.002,
  lon: Math.min(...points.map((p) => p.lon)) - 0.002,
};
const meters = points.map((p) => toMeters(p, origin));
export const area = {
  minX: Math.min(...meters.map((m) => m.x)) - AREA_MARGIN_METERS,
  maxX: Math.max(...meters.map((m) => m.x)) + AREA_MARGIN_METERS,
  minY: Math.min(...meters.map((m) => m.y)) - AREA_MARGIN_METERS,
  maxY: Math.max(...meters.map((m) => m.y)) + AREA_MARGIN_METERS,
};

export function nearest(position: Geo) {
  let best: (Point & { distance: number }) | null = null;
  for (const point of points) {
    const distance = distanceMeters(position, point);
    if (!best || distance < best.distance) best = { ...point, distance };
  }
  return best;
}

export const placeLabel = (place: ReturnType<typeof nearest>) =>
  !place ? "zonă fără nume" : place.distance < 40 ? `lângă ${place.name}` : `la ~${Math.round(place.distance)} m de ${place.name}`;

export const nf = (n: number) => Math.round(n).toLocaleString("ro-RO");

export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setSize({ w: element.clientWidth, h: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

// ---- cele 3 zile simulate (deterministe): calculate o singură dată, la prima cerere ----
// Sponsor de exemplu pe două standuri, ca raportul să aibă ce arăta; nu e o marcă reală.
export const SPONSOR = "Sponsor exemplu";
const SPONSOR_STANDS = ["Food court central", "Standuri Nord"];
const PLACE_KINDS = ["stage", "bar", "food", "activity", "wc"];

let cache: ReturnType<typeof compute> | null = null;
function compute() {
  const totals = [0, 1, 2].map((day) => daySeries(points, day));
  const grid = crowdGrid(points);
  const sponsorPoints = points.map((p) => (SPONSOR_STANDS.includes(p.name) ? { ...p, sponsor: SPONSOR } : p));
  // ca în Analysis.tsx: creșterea = trendul celor 3 zile, programul de mâine = programul ultimei zile
  const trend: number = dayTrend(totals);
  const places = sponsorPoints
    .filter((p) => PLACE_KINDS.includes(p.kind))
    .map((point) => ({ point, days: [0, 1, 2].map((d) => standDay(grid, point, d)) }));
  return {
    totals,
    grid,
    trend,
    places,
    sponsorPoints,
    forecast: forecastDay(totals, program(points, 2), trend),
    alerts: recurringAlerts(grid, points),
    sponsor: sponsorReport(grid, sponsorPoints, SPONSOR),
  };
}
export const analytics = () => (cache ??= compute());

/** Cifrele-cheie pentru textele din jurul cadrului, din aceleași funcții ca dashboard-ul. Pură, cu cache. */
export function headlineNumbers() {
  const { forecast, alerts, sponsor } = analytics();
  const peak = dayPeak(points, 2);
  return {
    peak: { people: Math.round(peak.phones * SAMPLING), time: timeLabel(peak.minute) as string },
    forecast: { people: Math.round(forecast.peak.phones * SAMPLING), time: timeLabel(forecast.peak.minute) as string },
    sponsor: { visits: Math.round(sponsor.visitors * SAMPLING), dwellMin: Math.round(sponsor.dwell) },
    alerts: alerts.length as number,
    steps: STEPS.length as number,
  };
}
