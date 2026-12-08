"use client";

import { useEffect, useRef, type ReactNode } from "react";
import NextImage from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type Frame = { readonly src: string; readonly tone: string };
type Pt = readonly [number, number];

/**
 * Card paths in box-relative coordinates (0–1 of the canvas box). The path
 * enters off the left edge, waves low, rises into one loop that crosses back
 * over itself, and leaves off the right edge.
 */
const WIDE_PATH: Pt[] = [
  [-0.1, 0.64],
  [0.08, 0.6],
  [0.25, 0.74],
  [0.44, 0.86],
  [0.64, 0.82],
  [0.8, 0.66],
  [0.875, 0.46],
  [0.84, 0.3],
  [0.74, 0.215],
  [0.63, 0.24],
  [0.575, 0.37],
  [0.6, 0.55],
  [0.7, 0.7],
  [0.82, 0.8],
  [0.95, 0.78],
  [1.14, 0.66],
];

const TALL_PATH: Pt[] = [
  [-0.15, 0.5],
  [0.08, 0.58],
  [0.3, 0.8],
  [0.55, 0.82],
  [0.76, 0.62],
  [0.8, 0.36],
  [0.68, 0.16],
  [0.46, 0.12],
  [0.28, 0.24],
  [0.28, 0.46],
  [0.46, 0.62],
  [0.7, 0.74],
  [0.9, 0.8],
  [1.18, 0.7],
];


/** Twist along the path (u = 0–1 of its length): the cards turn over in the loop. */
const twist = (u: number) => Math.PI * (-0.15 + 2.05 * u) + 0.3 * Math.sin(u * 8);

type Geometry = {
  n: number;
  length: number;
  x: Float32Array;
  y: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  cos: Float32Array;
  /** Satin light over the printed strip, as an opaque multiply colour. */
  shade: string[];
  /** Arc length between samples (px). */
  step: number;
  width: number;
};

/** Uniform Catmull-Rom through the points, densely sampled. */
function spline(points: Pt[], w: number, h: number) {
  const out: number[] = [];
  const p = points.map(([x, y]) => [x * w, y * h] as const);
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[Math.min(p.length - 1, i + 2)];
    for (let s = 0; s < 64; s++) {
      const t = s / 64;
      const t2 = t * t;
      const t3 = t2 * t;
      for (let k = 0; k < 2; k++) {
        out.push(
          0.5 *
            (2 * p1[k] +
              (-p0[k] + p2[k]) * t +
              (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
              (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3),
        );
      }
    }
  }
  const last = p[p.length - 1];
  out.push(last[0], last[1]);
  return out;
}

function buildGeometry(w: number, h: number): Geometry {
  const wide = w / h > 1.15;
  const dense = spline(wide ? WIDE_PATH : TALL_PATH, w, h);
  const m = dense.length / 2;
  const cum = new Float32Array(m);
  for (let i = 1; i < m; i++) {
    cum[i] = cum[i - 1] + Math.hypot(dense[i * 2] - dense[i * 2 - 2], dense[i * 2 + 1] - dense[i * 2 - 1]);
  }
  const length = cum[m - 1];
  // ~3px per sample: smooth curves, and fine enough slices that the print
  // stays continuous round the tight inside of the loop.
  const n = Math.min(1400, Math.max(240, Math.round(length / 3)));
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const target = (i / (n - 1)) * length;
    while (j < m - 2 && cum[j + 1] < target) j++;
    const seg = cum[j + 1] - cum[j] || 1;
    const t = (target - cum[j]) / seg;
    x[i] = dense[j * 2] + (dense[j * 2 + 2] - dense[j * 2]) * t;
    y[i] = dense[j * 2 + 1] + (dense[j * 2 + 3] - dense[j * 2 + 1]) * t;
  }

  const nx = new Float32Array(n);
  const ny = new Float32Array(n);
  const cos = new Float32Array(n);
  const shadeStyle: string[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const tx = x[b] - x[a];
    const ty = y[b] - y[a];
    const len = Math.hypot(tx, ty) || 1;
    nx[i] = -ty / len;
    ny[i] = tx / len;

    const u = i / (n - 1);
    const th = twist(u);
    const c = Math.cos(th);
    cos[i] = c;
    // Light on the bending cards: darker as they turn edge-on or show their
    // back, lifted where a soft highlight passes.
    const sheen = Math.pow(Math.max(0, Math.cos(th * 2 - 0.9 + 0.7 * Math.sin(u * 11))), 10) * (c >= 0 ? 0.55 : 0.3);
    const m = Math.min(1, 1 - (c < 0 ? 0.12 : 0) - (1 - Math.abs(c)) * 0.4 + sheen * 0.2);
    shadeStyle[i] = `rgb(${Math.round(255 * m)},${Math.round(247 * m)},${Math.round(240 * m)})`;
  }

  const short = Math.min(w, h);
  // Card height (cards are 4:3, laid along the path).
  const width = wide ? Math.min(184, Math.max(116, short * 0.185)) : Math.min(120, Math.max(72, w * 0.23));
  return {
    n,
    length,
    x,
    y,
    nx,
    ny,
    cos,
    shade: shadeStyle,
    step: length / (n - 1),
    width,
  };
}

/** Card aspect along the path: length = height × this (4:3 cards). */
const FRAME_ASPECT = 4 / 3;

/**
 * The project cards side by side with a tight gap, as one strip to lay along
 * the path: each cover-fits its image into a rounded 4:3 card on its tone
 * ground, with a hairline edge so white cards hold against the page.
 */
function renderStrip(images: (HTMLImageElement | null)[], frames: readonly Frame[], height: number, scale: number) {
  const fw = height * FRAME_ASPECT;
  const gap = Math.max(4, height * 0.06);
  const radius = Math.max(4, height * 0.05);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(fw * frames.length * scale);
  canvas.height = Math.ceil(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.scale(scale, scale);
  frames.forEach((f, k) => {
    const x0 = k * fw + gap / 2;
    const cw = fw - gap;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x0, 0.5, cw, height - 1, radius);
    ctx.fillStyle = f.tone;
    ctx.fill();
    ctx.clip();
    const img = images[k];
    if (img?.naturalWidth) {
      const s2 = Math.max(cw / img.naturalWidth, height / img.naturalHeight);
      const iw = img.naturalWidth * s2;
      const ih = img.naturalHeight * s2;
      ctx.drawImage(img, x0 + (cw - iw) / 2, (height - ih) / 2, iw, ih);
    }
    ctx.restore();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(17,17,17,0.12)";
    ctx.stroke();
  });
  return canvas;
}

/**
 * Selected work stage: the project cards travel on scroll as one flexible,
 * tightly spaced train along an invisible ribbon path — in from the left,
 * waving low, round one loop that crosses back over itself, out to the right.
 * The cards bend with the path and twist (narrowing, shading) as it turns.
 *
 * When the train has left, the heading steps aside and six project tiles pop
 * in full screen as an end screen (like suggested videos at the end of a
 * video); then the top-middle tile opens like a window to fill the screen.
 *
 * Desktop (≥1024px) pins the stage and scrubs both; below it the cards scrub
 * as the box scrolls past (no pin) and the tiles pop in once. Reduced motion:
 * no scroll link — desktop shows the end screen as it is; below desktop the
 * train rests over the loop above it. The canvas is decorative (aria-hidden); the project list
 * after it carries the content.
 */
export function WorkRibbon({
  frames,
  tileNote,
  children,
}: {
  frames: readonly Frame[];
  /** Label on each end-screen tile until real project titles exist. */
  tileNote: string;
  children: ReactNode;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const grid = gridRef.current;
    const head = headRef.current;
    const win = windowRef.current;
    const ctx = canvas?.getContext("2d");
    if (!stage || !box || !canvas || !grid || !head || !win || !ctx) return;
    const tiles = gsap.utils.toArray<HTMLElement>("[data-end-tile]", grid);

    gsap.registerPlugin(ScrollTrigger);

    let dpr = 1;
    let geo: Geometry | null = null;
    let strip: HTMLCanvasElement | null = null;
    // The printed run is composed off-screen: opaque, overlapping image slices
    // on one layer, opaque light on another, multiplied together — so neither
    // shows seams — then laid onto the canvas.
    const printLayer = document.createElement("canvas");
    const lightLayer = document.createElement("canvas");
    const pctx = printLayer.getContext("2d");
    const lctx = lightLayer.getContext("2d");
    const images: (HTMLImageElement | null)[] = frames.map(() => null);
    const state = { head: 0 }; // px along the path: the front of the train
    let still = false; // reduced motion: resting composition
    let frame = 0;

    const stripLength = () => (geo ? geo.width * FRAME_ASPECT * frames.length : 0);
    /** Head travel: in from the left until the last card is off the right. */
    const headEnd = () => (geo ? geo.length + stripLength() : 1);

    const rebuildStrip = () => {
      if (geo) strip = renderStrip(images, frames, geo.width, Math.min(2, dpr * 1.25));
    };

    const draw = () => {
      frame = 0;
      if (!geo || !pctx || !lctx) return;
      const g = geo;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      const ls = stripLength();
      // The strip's front rides the drawing tip; at rest it sits over the loop.
      const front = still ? Math.min(g.length, Math.max(ls, g.length * 0.86)) : state.head;
      const back = front - ls;
      const end = Math.floor(Math.min(g.length, still ? g.length : state.head) / g.step);
      const hw = g.width / 2;
      const half = (i: number) => Math.max(0.06, Math.abs(g.cos[i])) * hw;

      const edges = (i: number) => {
        const c = half(i);
        return [g.x[i] - g.nx[i] * c, g.y[i] - g.ny[i] * c, g.x[i] + g.nx[i] * c, g.y[i] + g.ny[i] * c] as const;
      };
      /** Fill samples i → k as one quad: top edge then bottom edge back. */
      const quad = (target: CanvasRenderingContext2D, i: number, k: number, style: string) => {
        const [tix, tiy, bix, biy] = edges(i);
        const [tkx, tky, bkx, bky] = edges(k);
        target.beginPath();
        target.moveTo(tix, tiy);
        target.lineTo(tkx, tky);
        target.lineTo(bkx, bky);
        target.lineTo(bix, biy);
        target.closePath();
        target.fillStyle = style;
        target.fill();
      };
      // Card run [pb, pf), painted in order along the path, so where the loop
      // crosses itself the later cards pass over the earlier ones.
      const pb = Math.max(0, Math.ceil(back / g.step));
      const pf = Math.min(end, Math.ceil(front / g.step));
      if (!strip || pf <= pb) return;

      // Bounds of the printed run, so the layers only touch that area.
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (let i = pb; i <= pf; i++) {
        x0 = Math.min(x0, g.x[i]);
        x1 = Math.max(x1, g.x[i]);
        y0 = Math.min(y0, g.y[i]);
        y1 = Math.max(y1, g.y[i]);
      }
      const pad = hw + 4;
      const W = canvas.width / dpr;
      const H = canvas.height / dpr;
      x0 = Math.max(0, Math.floor(x0 - pad));
      y0 = Math.max(0, Math.floor(y0 - pad));
      x1 = Math.min(W, Math.ceil(x1 + pad));
      y1 = Math.min(H, Math.ceil(y1 + pad));

      if (x1 > x0 && y1 > y0) {
        for (const layer of [pctx, lctx]) {
          layer.setTransform(dpr, 0, 0, dpr, 0, 0);
          layer.globalCompositeOperation = "source-over";
          layer.clearRect(x0, y0, x1 - x0, y1 - y0);
        }
        const sw = (g.step / ls) * strip.width;
        for (let i = pb; i < pf; i++) {
          const j = Math.min(end, i + 1);
          const [tix, tiy, bix, biy] = edges(i);
          // One slice of the strip mapped onto this piece of ribbon (affine:
          // x along its centre line, y across it), two steps long so slices
          // overlap. Following the centre splits the curve's inner/outer
          // length difference evenly between the edges.
          const ax = g.x[j] - g.x[i];
          const ay = g.y[j] - g.y[i];
          const sx = ((i * g.step - back) / ls) * strip.width;
          const units = sx + sw * 2 <= strip.width ? 2 : 1;
          const srcW = Math.min(sw * units, strip.width - sx);
          if (srcW > 0) {
            pctx.setTransform(
              dpr * ax,
              dpr * ay,
              dpr * (bix - tix),
              dpr * (biy - tiy),
              dpr * tix,
              dpr * tiy,
            );
            pctx.drawImage(strip, sx, 0, srcW, strip.height, 0, 0, (srcW / sw), 1);
          }
          quad(lctx, i, Math.min(pf, i + 2), g.shade[i]);
        }
        pctx.setTransform(1, 0, 0, 1, 0, 0);
        lctx.setTransform(1, 0, 0, 1, 0, 0);
        const r = [x0 * dpr, y0 * dpr, (x1 - x0) * dpr, (y1 - y0) * dpr] as const;
        // Keep the light only where there is card, so gaps and rounded
        // corners stay clear after the multiply.
        lctx.globalCompositeOperation = "destination-in";
        lctx.drawImage(printLayer, ...r, ...r);
        pctx.globalCompositeOperation = "multiply";
        pctx.drawImage(lightLayer, ...r, ...r);
        pctx.globalCompositeOperation = "source-over";
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(printLayer, ...r, ...r);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const resize = () => {
      const { width, height } = box.getBoundingClientRect();
      if (!width || !height) return;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      for (const layer of [printLayer, lightLayer]) {
        layer.width = canvas.width;
        layer.height = canvas.height;
      }
      geo = buildGeometry(width, height);
      rebuildStrip();
      schedule();
    };

    // Load the frame images only as the section approaches.
    let loading = false;
    const load = () => {
      if (loading) return;
      loading = true;
      frames.forEach((f, i) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          images[i] = img;
          rebuildStrip();
          schedule();
        };
        img.src = f.src;
      });
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          load();
          io.disconnect();
        }
      },
      { rootMargin: "150% 0px" },
    );
    io.observe(box);

    const ro = new ResizeObserver(resize);
    ro.observe(box);
    resize();

    const mm = gsap.matchMedia();
    mm.add(
      {
        desktop: "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        mobile: "(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)",
        reduce: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const { desktop, reduce } = context.conditions as { desktop: boolean; reduce: boolean };
        if (reduce) {
          still = true;
          schedule();
          return () => {
            still = false;
          };
        }
        state.head = 0;
        // End screen pop (like suggested videos at the end of a video): tiles
        // rise and scale in from a little below, staggered across the grid.
        const pop = { opacity: 0, scale: 0.82, y: 36 };
        const popped = { opacity: 1, scale: 1, y: 0, ease: "back.out(1.5)" };

        if (desktop) {
          // One pinned, scrubbed sequence: the card train runs through, then
          // the end screen pops in. Reverses on scroll up.
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: stage,
              start: "top top",
              end: "+=480%",
              pin: true,
              scrub: 0.8,
              anticipatePin: 1,
              // After the Problems pin (2), before plain triggers further down (0).
              refreshPriority: 1,
              invalidateOnRefresh: true,
            },
          });
          tl.fromTo(state, { head: 0 }, { head: () => headEnd(), ease: "none", duration: 1, onUpdate: schedule });
          // The heading steps aside: the end screen takes the full screen.
          tl.to(head, { opacity: 0, y: -48, duration: 0.14, ease: "power2.in" }, 0.84);
          // Starts as the last cards leave, so the hand-off is continuous.
          tl.fromTo(tiles, pop, { ...popped, duration: 0.22, stagger: 0.05 }, 0.9);
          tl.to({}, { duration: 0.1 }); // a beat on the full end screen

          // Window opening: the top-middle tile grows from its place to fill
          // the screen — corners flatten, shadow deepens, the rest fall back.
          // A stand-in window takes over from the tile at its exact layout
          // rect (read on every refresh), so the image reframes smoothly.
          const source = tiles[1];
          if (source) {
            const rect = () => {
              let x = 0;
              let y = 0;
              let el: HTMLElement | null = source;
              while (el && el !== stage) {
                x += el.offsetLeft;
                y += el.offsetTop;
                el = el.offsetParent as HTMLElement | null;
              }
              return { left: x, top: y, width: source.offsetWidth, height: source.offsetHeight };
            };
            const at = tl.duration();
            tl.set(win, { opacity: 1 }, at);
            tl.set(source, { opacity: 0 }, at);
            tl.fromTo(
              win,
              {
                left: () => rect().left,
                top: () => rect().top,
                width: () => rect().width,
                height: () => rect().height,
                borderRadius: 8,
                boxShadow: "0 18px 40px -24px rgba(17,17,17,0.35)",
              },
              {
                left: 0,
                top: 0,
                width: () => stage.offsetWidth,
                height: () => stage.offsetHeight,
                borderRadius: 0,
                boxShadow: "0 40px 120px -30px rgba(17,17,17,0.45)",
                duration: 0.6,
                ease: "power3.inOut",
                immediateRender: false,
              },
              at,
            );
            tl.to(
              tiles.filter((t) => t !== source),
              { opacity: 0, scale: 0.92, duration: 0.4, ease: "power2.in", stagger: { each: 0.02, from: 1 } },
              at,
            );
            // Settle "inside" the window: its foot fades into the tone the rest
            // of the page sits on (WorkWindow), the label and shadow go.
            tl.to(win.querySelector("[data-window-foot]"), { opacity: 1, duration: 0.2 }, at + 0.5);
            tl.to(win.querySelector("[data-window-label]"), { opacity: 0, duration: 0.12 }, at + 0.5);
            tl.to(win, { boxShadow: "0 0px 0px 0px rgba(17,17,17,0)", duration: 0.15 }, at + 0.55);
            tl.to({}, { duration: 0.15 }); // hold on the open window before release
          }
          schedule();
          return () => {
            tl.scrollTrigger?.kill();
            tl.kill();
          };
        }

        const tween = gsap.fromTo(
          state,
          { head: 0 },
          {
            head: () => headEnd(),
            ease: "none",
            onUpdate: schedule,
            scrollTrigger: { trigger: box, start: "top 85%", end: "bottom top", scrub: 0.5, invalidateOnRefresh: true },
          },
        );
        // Mobile: the end screen pops in once as it scrolls into view.
        const tilesIn = gsap.fromTo(tiles, pop, {
          ...popped,
          duration: 0.7,
          stagger: 0.07,
          scrollTrigger: { trigger: grid, start: "top 85%", once: true },
        });
        schedule();
        return () => {
          tween.scrollTrigger?.kill();
          tween.kill();
          tilesIn.scrollTrigger?.kill();
          tilesIn.kill();
          gsap.set(tiles, { clearProps: "opacity,transform" });
        };
      },
    );
    ScrollTrigger.sort();

    return () => {
      mm.revert();
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
    };
  }, [frames]);

  return (
    <div
      ref={stageRef}
      className="relative pt-(--section-y) lg:flex lg:h-svh lg:min-h-[640px] lg:flex-col lg:pt-[calc(var(--header-h)+56px)]"
    >
      <div ref={headRef} className="relative z-10">
        {children}
      </div>
      <div
        ref={boxRef}
        aria-hidden="true"
        className="relative mt-8 h-[min(118vw,78svh)] md:mt-12 lg:absolute lg:inset-0 lg:mt-0 lg:h-auto lg:motion-reduce:hidden"
      >
        <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      </div>

      {/* End screen: six project tiles. Decorative, like the train: the
          numbered list after the stage carries the project content. */}
      <div
        ref={gridRef}
        aria-hidden="true"
        className="container-dw relative z-10 mt-6 lg:mt-10 lg:min-h-0 lg:flex-1 lg:pb-10 lg:motion-safe:absolute lg:motion-safe:inset-0 lg:motion-safe:mx-auto lg:motion-safe:mt-0 lg:motion-safe:pt-[calc(var(--header-h)+32px)]"
      >
        <div className="grid h-full grid-cols-2 gap-3 md:grid-cols-3 lg:grid-rows-2 lg:gap-4">
          {frames.slice(0, 6).map((frame, i) => (
            <div
              key={`${frame.src}-${i}`}
              data-end-tile
              className="relative aspect-[4/3] overflow-hidden rounded-[8px] shadow-[0_18px_40px_-24px_rgb(17_17_17/0.35),inset_0_0_0_1px_rgb(17_17_17/0.08)] will-change-transform lg:aspect-auto lg:motion-safe:opacity-0"
              style={{ backgroundColor: frame.tone }}
            >
              <NextImage
                src={frame.src}
                alt=""
                fill
                sizes="(min-width: 1024px) 30vw, (min-width: 768px) 33vw, 50vw"
                className="object-cover"
              />
              <span className="absolute bottom-2 left-2 rounded-full bg-paper/85 px-2.5 py-1 text-[0.75rem] text-ink tabular-nums md:bottom-3 md:left-3">
                {String(i + 1).padStart(2, "0")} · {tileNote}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* The opening window (desktop): stands in for the top-middle tile and
          grows to the full screen. Positioned and sized by the timeline. */}
      {frames[1] && (
        <div
          ref={windowRef}
          aria-hidden="true"
          className="pointer-events-none absolute z-20 hidden overflow-hidden opacity-0 lg:motion-safe:block"
          style={{ backgroundColor: frames[1].tone }}
        >
          <NextImage src={frames[1].src} alt="" fill sizes="100vw" className="object-cover" />
          {/* Same label, same place as on the tile: the hand-off is invisible. */}
          <span
            data-window-label
            className="absolute bottom-3 left-3 rounded-full bg-paper/85 px-2.5 py-1 text-[0.75rem] text-ink tabular-nums"
          >
            02 · {tileNote}
          </span>
          {/* Foot: fades the open window into its tone, continuous with the
              surface the following sections sit on. */}
          <div
            data-window-foot
            className="absolute inset-x-0 bottom-0 h-[55%] opacity-0"
            style={{ backgroundImage: `linear-gradient(to bottom, transparent, ${frames[1].tone} 92%)` }}
          />
        </div>
      )}
    </div>
  );
}
