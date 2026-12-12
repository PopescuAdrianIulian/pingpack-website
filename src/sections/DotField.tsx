import { useEffect, useRef } from "react";

// Harta oficială Nibiru, redesenată ca rețea de puncte. Din când în când un ping pleacă dintr-un telefon
// și sare din punct în punct, ca mesajele din mesh (maxim 4 salturi).
const GRID = 7;
const MAX_HOPS = 4;
const WAVE_MS = 1500;
const HOP_DELAY_MS = 650;
const LIME = [200, 255, 46];
const CYAN = [61, 224, 255];
const MOUSE_R = 130;
const MOUSE_PUSH = 10;

type Dot = { x: number; y: number; v: number };
type Wave = { x: number; y: number; start: number; hops: number; color: number[]; spawned: boolean };

export function DotField({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current!;
    const context = element.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const image = new Image();
    image.src = "/nibiru-harta-2026.webp";

    let dots: Dot[] = [];
    let cells: (Dot | undefined)[] = [];
    let cols = 0;
    let rows = 0;
    // cursorul: ținta (din pointermove) și poziția netezită din bucla rAF; `s` = cât de tare e efectul acum
    const mouse = { tx: 0, ty: 0, x: 0, y: 0, s: 0, active: false };
    let mouseDrawn = false;
    let nodes: Dot[] = [];
    let base: HTMLCanvasElement | null = null;
    let waves: Wave[] = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let visible = true;
    let nextPing = 0;

    const build = () => {
      if (!image.complete || !image.naturalWidth) return;
      dpr = Math.min(2, devicePixelRatio || 1);
      width = element.clientWidth;
      height = element.clientHeight;
      element.width = width * dpr;
      element.height = height * dpr;
      cols = Math.ceil(width / GRID);
      rows = Math.ceil(height / GRID);
      // „cover”, ușor deplasată spre dreapta, ca harta să stea în spatele ecusonului, nu al textului
      const scale = Math.max(cols / image.naturalWidth, rows / image.naturalHeight) * 1.05;
      const sample = document.createElement("canvas");
      sample.width = cols;
      sample.height = rows;
      const sc = sample.getContext("2d", { willReadFrequently: true })!;
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      sc.drawImage(image, (cols - w) * (width > 900 ? 0.15 : 0.5), (rows - h) / 2, w, h);
      const data = sc.getImageData(0, 0, cols, rows).data;
      dots = [];
      cells = new Array(cols * rows);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = (j * cols + i) * 4;
          const [r, g, b] = [data[k], data[k + 1], data[k + 2]];
          const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
          // cerneala hărții: copaci, scene, contururi; fundalul crem dispare aproape de tot
          const v = Math.min(1, Math.max(0, (1 - luma) * 1.6 + sat * 0.35 - 0.18));
          if (v > 0.06) {
            const dot = { x: i * GRID + GRID / 2, y: j * GRID + GRID / 2, v };
            dots.push(dot);
            cells[j * cols + i] = dot;
          }
        }
      }
      nodes = dots.filter((d) => d.v > 0.55);
      base = document.createElement("canvas");
      base.width = element.width;
      base.height = element.height;
      const bc = base.getContext("2d")!;
      bc.scale(dpr, dpr);
      for (const d of dots) {
        const size = 1 + d.v * 2.6;
        bc.fillStyle = `rgba(190, 190, 210, ${0.16 + d.v * 0.62})`;
        bc.fillRect(d.x - size / 2, d.y - size / 2, size, size);
      }
      draw(performance.now());
    };

    const ping = (now: number, from?: Dot, hops = MAX_HOPS) => {
      if (!nodes.length) return;
      const origin = from ?? nodes[Math.floor(Math.random() * nodes.length)];
      waves.push({ x: origin.x, y: origin.y, start: now, hops, color: hops === MAX_HOPS ? LIME : CYAN, spawned: false });
    };

    const draw = (now: number) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, element.width, element.height);
      if (base) context.drawImage(base, 0, 0);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (mouse.s > 0.002) drawMouse();
      const reach = Math.min(240, Math.max(width, height) * 0.2);
      for (const wave of waves) {
        const t = (now - wave.start) / WAVE_MS;
        if (t >= 1) continue;
        const eased = 1 - Math.pow(1 - t, 3);
        const radius = eased * reach;
        const band = 14;
        const [r, g, b] = wave.color;
        for (const d of dots) {
          const dist = Math.hypot(d.x - wave.x, d.y - wave.y);
          const off = Math.abs(dist - radius);
          if (off > band) continue;
          const a = (1 - off / band) * (1 - t) * (0.35 + d.v * 0.65);
          const size = 1.2 + d.v * 2.4;
          context.fillStyle = `rgba(${r}, ${g}, ${b}, ${a})`;
          context.fillRect(d.x - size / 2, d.y - size / 2, size, size);
        }
        context.fillStyle = `rgba(${r}, ${g}, ${b}, ${1 - t * 0.6})`;
        context.fillRect(wave.x - 3, wave.y - 3, 6, 6);
        // salt: când unda a trecut de jumătate, telefonul de pe margine dă mesajul mai departe
        if (!wave.spawned && wave.hops > 1 && now - wave.start > HOP_DELAY_MS) {
          wave.spawned = true;
          const angle = Math.random() * Math.PI * 2;
          const tx = wave.x + Math.cos(angle) * reach * 0.8;
          const ty = wave.y + Math.sin(angle) * reach * 0.8;
          let best: Dot | null = null;
          let bestD = Infinity;
          for (const n of nodes) {
            const dd = Math.hypot(n.x - tx, n.y - ty);
            if (dd < bestD) { bestD = dd; best = n; }
          }
          if (best && bestD < reach) ping(now, best, wave.hops - 1);
        }
      }
      waves = waves.filter((w) => now - w.start < WAVE_MS);
    };

    // punctele de sub cursor se dau la o parte și se aprind; regiunea din stratul de bază se șterge și se redesenează
    const drawMouse = () => {
      const { x: cx, y: cy, s: strength } = mouse;
      context.save();
      context.beginPath();
      context.arc(cx, cy, MOUSE_R, 0, Math.PI * 2);
      context.clip();
      context.clearRect(cx - MOUSE_R, cy - MOUSE_R, MOUSE_R * 2, MOUSE_R * 2);
      const i0 = Math.max(0, Math.floor((cx - MOUSE_R) / GRID)), i1 = Math.min(cols - 1, Math.floor((cx + MOUSE_R) / GRID));
      const j0 = Math.max(0, Math.floor((cy - MOUSE_R) / GRID)), j1 = Math.min(rows - 1, Math.floor((cy + MOUSE_R) / GRID));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const d = cells[j * cols + i];
          if (!d) continue;
          const dx = d.x - cx, dy = d.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist > MOUSE_R) continue;
          const f = (1 - dist / MOUSE_R) ** 2 * strength;
          const push = (f * MOUSE_PUSH) / (dist || 1);
          const size = (1 + d.v * 2.6) * (1 + f * 0.6);
          const tint = f * 0.8;
          const alpha = Math.min(1, 0.16 + d.v * 0.62 + f * 0.6);
          context.fillStyle = `rgba(${190 + (CYAN[0] - 190) * tint}, ${190 + (CYAN[1] - 190) * tint}, ${210 + (CYAN[2] - 210) * tint}, ${alpha})`;
          context.fillRect(d.x + dx * push - size / 2, d.y + dy * push - size / 2, size, size);
        }
      }
      context.restore();
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = element.getBoundingClientRect();
      mouse.tx = event.clientX - rect.left;
      mouse.ty = event.clientY - rect.top;
      const inside = mouse.tx >= 0 && mouse.ty >= 0 && mouse.tx <= rect.width && mouse.ty <= rect.height;
      if (inside && !mouse.active && mouse.s < 0.01) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
      mouse.active = inside;
    };
    const onLeave = (event: PointerEvent) => { if (!event.relatedTarget) mouse.active = false; };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      if (now > nextPing) {
        ping(now);
        nextPing = now + 2600 + Math.random() * 1800;
      }
      const moved = Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > 0.1;
      mouse.x += (mouse.tx - mouse.x) * 0.18;
      mouse.y += (mouse.ty - mouse.y) * 0.18;
      mouse.s += ((mouse.active ? 1 : 0) - mouse.s) * 0.12;
      const effect = mouse.s > 0.002;
      // fără unde și fără cursor nu redesenăm nimic, doar o dată ca să curățăm urma cursorului
      if (!waves.length && !(effect && (moved || mouse.s < 0.999)) && !(mouseDrawn && !effect)) return;
      mouseDrawn = effect;
      draw(now);
    };

    image.onload = () => {
      build();
      if (!reduce) {
        nextPing = performance.now() + 900;
        frame = requestAnimationFrame(loop);
      }
    };
    const resize = new ResizeObserver(() => build());
    resize.observe(element);
    if (!reduce) {
      addEventListener("pointermove", onPointer, { passive: true });
      document.addEventListener("pointerout", onLeave);
    }
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    io.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerout", onLeave);
      resize.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={canvas} aria-hidden className={`h-full w-full ${className}`} />;
}
