"use client";

import { useEffect, useRef } from "react";

/**
 * Full-bleed pointillist wave. Each dot's size follows the brightness of two
 * slowly drifting interference waves, and its gray is jittered a step lighter or
 * darker so the field reads as stippled rather than a flat gradient.
 */

const SHADES = ["#3a3a3a", "#626262", "#8e8e8e", "#bdbdbd", "#ececec"];
const MIN_SPACING = 10; // px between dots
const MAX_DOTS = 16000; // keeps very large screens smooth

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Brightness at pixel (x, y); v is the vertical position from 0 (top) to 1 (bottom).
function wave(x: number, y: number, v: number, t: number) {
  const a = Math.sin(x * 0.0065 - t * 0.5 + Math.sin(y * 0.0064 + t * 0.35) * 1.6);
  const b = Math.sin(x * 0.0027 + y * 0.0108 + t * 0.3);
  const fade = smooth(0, 0.14, v) * (1 - smooth(0.86, 1, v));
  const L = (0.12 + 0.55 * (0.5 + 0.5 * a) * (0.6 + 0.4 * b)) * fade;
  const crest = smooth(0.82, 1, 0.5 + 0.5 * a) * smooth(0.6, 1, 0.5 + 0.5 * b) * fade;
  return Math.min(1, Math.max(L, crest));
}

type Dot = { x: number; y: number; v: number; h: number; phase: number; ox: number; oy: number; delay: number };

export default function WaveField({ className }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    const pointer = { x: -9999, y: -9999 };
    let dots: Dot[] = [];
    let spacing = MIN_SPACING;
    let width = 0;
    let height = 0;
    let raf = 0;

    const build = () => {
      const rect = wrap.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      spacing = Math.max(MIN_SPACING, Math.sqrt((width * height) / (MAX_DOTS * 0.866)));
      const rowH = spacing * 0.866; // hex packing reads as hand-placed rather than a grid
      dots = [];
      let row = 0;
      for (let y = rowH / 2; y < height; y += rowH, row++) {
        const shift = row % 2 ? spacing / 2 : 0;
        for (let x = spacing / 2 + shift; x < width; x += spacing) {
          const h = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
          const jx = (Math.abs(Math.sin(h * 91.7) * 1000) % 1) - 0.5;
          const jy = (Math.abs(Math.sin(h * 37.3) * 1000) % 1) - 0.5;
          const py = y + jy * spacing * 0.22;
          dots.push({
            x: x + jx * spacing * 0.22,
            y: py,
            v: py / height,
            h,
            phase: h * Math.PI * 2,
            ox: jx * 92,
            oy: jy * 92,
            delay: (py / height) * 0.7 + h * 0.35,
          });
        }
      }
    };

    const draw = (now: number) => {
      const t = reduceMotion ? 10 : (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);
      const paths = SHADES.map(() => new Path2D());
      const maxR = spacing * 0.5;

      for (const d of dots) {
        const b = wave(d.x, d.y, d.v, t);
        // Intro: dots drift in from scattered positions.
        const p = Math.min(1, Math.max(0, (t - d.delay) / 1.1));
        const e = 1 - Math.pow(1 - p, 3);
        let x = d.x + d.ox * (1 - e);
        let y = d.y + d.oy * (1 - e);
        let r = maxR * Math.pow(b, 0.85) * e * (1 + 0.1 * Math.sin(t * 1.6 + d.phase));

        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 80 && dist > 0.001) {
          const f = (1 - dist / 80) ** 2;
          x += (dx / dist) * f * 12;
          y += (dy / dist) * f * 12;
          r *= 1 + f * 0.5;
        }
        if (r < 0.3) continue;

        const jitter = d.h < 0.2 ? -1 : d.h > 0.85 ? 1 : 0;
        const shade = Math.min(SHADES.length - 1, Math.max(0, Math.floor(b * SHADES.length) + jitter));
        paths[shade].moveTo(x + r, y);
        paths[shade].arc(x, y, r, 0, Math.PI * 2);
      }

      paths.forEach((path, i) => {
        ctx.fillStyle = SHADES[i];
        ctx.fill(path);
      });
    };

    const loop = (now: number) => {
      if (!document.hidden) draw(now);
      raf = requestAnimationFrame(loop);
    };

    build();
    if (reduceMotion) draw(performance.now());
    else raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(() => {
      build();
      if (reduceMotion) draw(performance.now());
    });
    ro.observe(wrap);

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };
    if (!reduceMotion) {
      window.addEventListener("pointermove", onMove);
      document.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={wrapRef} className={className} aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
