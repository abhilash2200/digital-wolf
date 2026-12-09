"use client";

import { useEffect, useRef, type ReactNode } from "react";
import NextImage from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type Frame = { readonly src: string; readonly tone: string };
type Vec = [number, number, number];

/**
 * The train's route in 3D (draft: scripts/drafts/work-ribbon/index.html).
 * x and z are in stage widths, y in stage heights (down is +), z > 0 is away
 * from the viewer. In low from the bottom left, up and away on the right,
 * small along the back, round the left towards the viewer, a big near pass
 * by the centre, then out through the top right.
 */
const ROUTE: Vec[] = [
  [-0.62, 0.8, 0.15],
  [-0.32, 0.44, 0.05],
  [-0.02, 0.27, 0.16],
  [0.3, 0.14, 0.36],
  [0.44, -0.04, 0.76],
  [0.16, -0.22, 1.3],
  [-0.34, -0.18, 1.12],
  [-0.46, -0.01, 0.46],
  [-0.2, 0.04, -0.16],
  [0.1, -0.14, 0.04],
  [0.34, -0.44, 0.34],
  [0.5, -0.86, 0.6],
  [0.6, -1.35, 0.8],
];

/** Card bitmaps (4:3). */
const CARD_W = 800;
const CARD_H = 600;
const CARD_R = 28;
/** Slices per card along the path. */
const SLICES = 26;
/** Tilt of each end-screen tile as it drops (radians, from the draft). */
const DROP_TILT = [-0.22, 0.15, -0.1, 0.19, -0.16, 0.12];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function cardCanvas() {
  const c = document.createElement("canvas");
  c.width = CARD_W;
  c.height = CARD_H;
  return c;
}

/** A card's silhouette filled with one colour (its back, or its shade). */
function silhouette(fill: string) {
  const c = cardCanvas();
  const g = c.getContext("2d");
  if (g) {
    g.beginPath();
    g.roundRect(0, 0, CARD_W, CARD_H, CARD_R);
    g.fillStyle = fill;
    g.fill();
  }
  return c;
}

/** Front of a card: the frame's image cover-fitted on its tone, hairline edge. */
function renderCard(frame: Frame, img: HTMLImageElement | null) {
  const c = cardCanvas();
  const g = c.getContext("2d");
  if (!g) return c;
  g.beginPath();
  g.roundRect(1.5, 1.5, CARD_W - 3, CARD_H - 3, CARD_R);
  g.save();
  g.clip();
  g.fillStyle = frame.tone;
  g.fillRect(0, 0, CARD_W, CARD_H);
  if (img?.naturalWidth) {
    const s = Math.max(CARD_W / img.naturalWidth, CARD_H / img.naturalHeight);
    const iw = img.naturalWidth * s;
    const ih = img.naturalHeight * s;
    g.drawImage(img, (CARD_W - iw) / 2, (CARD_H - ih) / 2, iw, ih);
  }
  g.restore();
  g.lineWidth = 3;
  g.strokeStyle = "rgba(17,17,17,0.12)";
  g.stroke();
  return c;
}

type Route = {
  w: number;
  h: number;
  /** Focal length (px): mild perspective. */
  f: number;
  pts: Vec[];
  acc: number[];
  length: number;
  /** Card width along the path (px, at depth 0). */
  cw: number;
  gap: number;
};

/** Catmull-Rom through the route, sampled densely, with arc lengths. */
function buildRoute(w: number, h: number): Route {
  const p = ROUTE.map(([x, y, z]) => [x * w, y * h, z * w] as Vec);
  const pts: Vec[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[Math.min(p.length - 1, i + 2)];
    for (let s = 0; s < 40; s++) {
      const t = s / 40;
      const t2 = t * t;
      const t3 = t2 * t;
      const at = (d: number) =>
        0.5 *
        (2 * p1[d] +
          (-p0[d] + p2[d]) * t +
          (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 +
          (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3);
      pts.push([at(0), at(1), at(2)]);
    }
  }
  pts.push(p[p.length - 1]);
  const acc = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[i - 1];
    acc.push(acc[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  }
  // Narrow (portrait) boxes get relatively bigger cards so they still read.
  const cw = (w / h > 1.15 ? 0.22 : 0.4) * w;
  return { w, h, f: 1.15 * w, pts, acc, length: acc[acc.length - 1], cw, gap: 0.055 * cw };
}

/** Point, unit tangent and in-plane "up" at arc length s. */
function sample(r: Route, s: number) {
  const { acc, pts } = r;
  let lo = 0;
  let hi = acc.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (acc[m] < s) lo = m;
    else hi = m;
  }
  const a = pts[lo];
  const b = pts[hi];
  const t = (s - acc[lo]) / (acc[hi] - acc[lo] || 1);
  const p: Vec = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const tl = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
  const T: Vec = [(b[0] - a[0]) / tl, (b[1] - a[1]) / tl, (b[2] - a[2]) / tl];
  // Screen-up (−y) with the tangent component removed: cards stay upright.
  const dot = -T[1];
  const u: Vec = [-dot * T[0], -1 - dot * T[1], -dot * T[2]];
  const ul = Math.hypot(u[0], u[1], u[2]) || 1;
  return { p, T, U: [u[0] / ul, u[1] / ul, u[2] / ul] as Vec };
}

const project = (r: Route, [x, y, z]: Vec) => {
  const k = r.f / (r.f + z);
  return [r.w / 2 + x * k, r.h / 2 + y * k] as const;
};

/** Offset of an element within the stage (layout box, ignores transforms). */
function offsetIn(el: HTMLElement, stage: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== stage) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight };
}

/**
 * Selected work stage: the project cards travel on scroll as one bent train
 * along an invisible 3D route, in perspective: in low from the bottom left,
 * up and away on the right, round the back and the left, a big near pass by
 * the centre, out through the top right. Cards stay upright, bend with the
 * curve, darken as they turn and show a plain back when facing away; they
 * are painted far to near.
 *
 * Desktop (≥1024px, motion allowed): the poster headline's two lines
 * ([data-work-line], slices of the approved heading) slide in from opposite
 * sides as the section arrives; the stage then pins and scrubs: the train
 * runs over the type while the lines drift apart and fade, six tiles drop in
 * tilted and settle into a 3×2 end screen, a hairline draws between the rows,
 * and the top-middle tile opens like a window to fill the screen. Below
 * desktop the train scrubs as the box passes (no pin) and the tiles pop in
 * once. Reduced motion: no scroll link — desktop shows heading and grid;
 * below desktop the train rests mid-route above the grid. Canvas, tiles and
 * window are decorative (aria-hidden); the project list carries the content.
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
    const rule = grid.querySelector<HTMLElement>("[data-work-rule]");
    const lines = gsap.utils.toArray<HTMLElement>("[data-work-line]", head);
    const captions = gsap.utils.toArray<HTMLElement>("[data-work-cap]", head);

    gsap.registerPlugin(ScrollTrigger);

    let dpr = 1;
    let route: Route | null = null;
    const back = silhouette("#d8d8d3");
    const shadow = silhouette("#111111");
    let cards = frames.map((f) => renderCard(f, null));
    const state = { head: 0 }; // px along the route: the front of the train
    let still = false; // reduced motion: resting composition
    let frame = 0;

    const stripLength = () => (route ? frames.length * (route.cw + route.gap) : 0);
    /** Head travel: from entering until the last card has left. */
    const headEnd = () => (route ? route.length + stripLength() : 1);

    /** One card laid along the route from arc length s0, slice by slice. */
    const drawCard = (r: Route, img: HTMLCanvasElement, s0: number) => {
      const { cw } = r;
      const ch = cw * 0.75;
      const hh = ch / 2;
      const sw = cw / SLICES;
      const unit = CARD_W / SLICES;
      for (let j = 0; j < SLICES; j++) {
        const a = s0 + j * sw;
        // Slices overlap their neighbour so the bend shows no seams.
        const len = Math.min(sw * 1.6, cw - j * sw);
        if (a < 0 || a + len > r.length) continue;
        const A = sample(r, a);
        const B = sample(r, a + len);
        const off = (q: ReturnType<typeof sample>, k: number): Vec => [
          q.p[0] + q.U[0] * k,
          q.p[1] + q.U[1] * k,
          q.p[2] + q.U[2] * k,
        ];
        const tl = project(r, off(A, hh));
        const bl = project(r, off(A, -hh));
        const tr = project(r, off(B, hh));
        const sx = j * unit;
        const sp = (len / cw) * CARD_W;
        ctx.setTransform(
          (dpr * (tr[0] - tl[0])) / sp,
          (dpr * (tr[1] - tl[1])) / sp,
          (dpr * (bl[0] - tl[0])) / CARD_H,
          (dpr * (bl[1] - tl[1])) / CARD_H,
          dpr * tl[0],
          dpr * tl[1],
        );
        // Facing: card normal against the view ray (camera at z = −f); the
        // printed side faces the viewer when they oppose.
        const { T, U, p } = A;
        const n: Vec = [T[1] * U[2] - T[2] * U[1], T[2] * U[0] - T[0] * U[2], T[0] * U[1] - T[1] * U[0]];
        const v: Vec = [p[0], p[1], p[2] + r.f];
        const cos = (n[0] * v[0] + n[1] * v[1] + n[2] * v[2]) / (Math.hypot(v[0], v[1], v[2]) || 1);
        ctx.drawImage(cos < 0 ? img : back, sx, 0, sp, CARD_H, 0, 0, sp, CARD_H);
        // Darker as the card turns edge-on. Covers the whole slice: the next
        // slice repaints the overlap, so the shade never doubles or gaps.
        const shade = 0.3 * (1 - Math.abs(cos));
        if (shade > 0.01) {
          ctx.globalAlpha = shade;
          ctx.drawImage(shadow, sx, 0, sp, CARD_H, 0, 0, sp, CARD_H);
          ctx.globalAlpha = 1;
        }
      }
    };

    const draw = () => {
      frame = 0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const r = route;
      if (!r) return;
      const head = still ? headEnd() * 0.55 : state.head;
      if (head <= 0 || head >= headEnd()) return;
      const pitch = r.cw + r.gap;
      // Far cards first, so near ones pass over them.
      cards
        .map((img, i) => {
          const s0 = head - i * pitch - r.cw;
          return { img, s0, z: sample(r, Math.min(r.length, Math.max(0, s0 + r.cw / 2))).p[2] };
        })
        .filter((c) => c.s0 + r.cw > 0 && c.s0 < r.length)
        .sort((a, b) => b.z - a.z)
        .forEach((c) => drawCard(r, c.img, c.s0));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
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
      route = buildRoute(width, height);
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
          cards = cards.map((c, k) => (k === i ? renderCard(f, img) : c));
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

    const vw = (n: number) => () => (window.innerWidth / 100) * n;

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

        if (desktop) {
          // The headline's lines slide in from opposite sides as the section
          // scrolls up to the pin.
          const [first, second] = lines;
          const entry = gsap.timeline({
            scrollTrigger: {
              trigger: stage,
              start: "top bottom",
              end: "top top",
              scrub: 0.6,
              refreshPriority: 1,
              invalidateOnRefresh: true,
            },
          });
          if (first) entry.fromTo(first, { x: vw(-74) }, { x: 0, ease: "power2.out" }, 0);
          if (second) entry.fromTo(second, { x: vw(74) }, { x: 0, ease: "power2.out" }, 0);

          // One pinned, scrubbed sequence (positions follow the draft's
          // beats); reverses on scroll up.
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: stage,
              start: "top top",
              end: "+=700%",
              pin: true,
              scrub: 0.8,
              anticipatePin: 1,
              // After the Problems pin (2), before plain triggers further down (0).
              refreshPriority: 1,
              invalidateOnRefresh: true,
            },
          });
          // The train runs the route.
          tl.fromTo(state, { head: 0 }, { head: () => headEnd(), ease: "none", duration: 0.6, onUpdate: schedule }, 0);
          // Meanwhile the headline lines drift apart and off, then fade.
          if (first) tl.fromTo(first, { x: 0 }, { x: vw(110), ease: "power2.inOut", duration: 0.5, immediateRender: false }, 0.06);
          if (second) tl.fromTo(second, { x: 0 }, { x: vw(-110), ease: "power2.inOut", duration: 0.5, immediateRender: false }, 0.06);
          tl.to(lines, { opacity: 0, ease: "none", duration: 0.09 }, 0.51);
          tl.to(captions, { opacity: 0, ease: "none", duration: 0.1 }, 0.46);

          // End screen: the tiles fall from above, tilted, one after another,
          // and settle flat into the grid.
          tiles.forEach((tile, i) => {
            const row = Math.floor(i / 3);
            const col = i % 3;
            const at = 0.58 + i * 0.035;
            tl.set(tile, { opacity: 1 }, at);
            tl.fromTo(
              tile,
              { y: () => -(offsetIn(tile, stage).top + tile.offsetHeight * (1.4 + row)) },
              { y: 0, ease: "back.out(1.5)", duration: 0.12, immediateRender: false },
              at,
            );
            tl.fromTo(
              tile,
              { x: () => (col - 1) * tile.offsetWidth * 0.25, rotation: (DROP_TILT[i] ?? 0) * (180 / Math.PI), scale: 0.86 },
              { x: 0, rotation: 0, scale: 1, ease: "power2.inOut", duration: 0.12, immediateRender: false },
              at,
            );
          });
          // A hairline draws between the rows, then a short hold.
          if (rule) tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, ease: "power2.inOut", duration: 0.08 }, 0.82);
          tl.to({}, { duration: 0.06 }, 0.9);

          // Window opening: the top-middle tile grows from its place to fill
          // the screen; the rest fall back. A stand-in window takes over from
          // the tile at its exact layout rect (read on every refresh).
          const source = tiles[1];
          if (source) {
            const rect = () => offsetIn(source, stage);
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
                duration: 0.3,
                ease: "power3.inOut",
                immediateRender: false,
              },
              at,
            );
            tl.to(
              [...tiles.filter((t) => t !== source), ...(rule ? [rule] : [])],
              { opacity: 0, scale: 0.92, duration: 0.2, ease: "power2.in", stagger: { each: 0.01, from: 1 } },
              at,
            );
            // Settle "inside" the window: its foot fades into the tone the rest
            // of the page sits on (WorkWindow), the label and shadow go.
            tl.to(win.querySelector("[data-window-foot]"), { opacity: 1, duration: 0.1 }, at + 0.25);
            tl.to(win.querySelector("[data-window-label]"), { opacity: 0, duration: 0.06 }, at + 0.25);
            tl.to(win, { boxShadow: "0 0px 0px 0px rgba(17,17,17,0)", duration: 0.08 }, at + 0.27);
            tl.to({}, { duration: 0.08 }); // hold on the open window before release
          }
          schedule();
          return () => {
            entry.scrollTrigger?.kill();
            entry.kill();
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
        const tilesIn = gsap.fromTo(
          tiles,
          { opacity: 0, scale: 0.82, y: 36 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            ease: "back.out(1.5)",
            duration: 0.7,
            stagger: 0.07,
            scrollTrigger: { trigger: grid, start: "top 85%", once: true },
          },
        );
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
      className="relative pt-(--section-y) lg:flex lg:h-svh lg:min-h-[640px] lg:flex-col lg:overflow-clip lg:pt-[calc(var(--header-h)+56px)]"
    >
      {/* Desktop: the poster headline fills the stage, under the train. */}
      <div
        ref={headRef}
        className="relative z-10 lg:motion-safe:absolute lg:motion-safe:inset-0 lg:motion-safe:z-0"
      >
        {children}
      </div>
      <div
        ref={boxRef}
        aria-hidden="true"
        className="relative mt-8 h-[min(118vw,78svh)] md:mt-12 lg:absolute lg:inset-0 lg:z-[5] lg:mt-0 lg:h-auto lg:motion-reduce:hidden"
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
        <div className="relative grid h-full grid-cols-2 gap-3 md:grid-cols-3 lg:grid-rows-2 lg:gap-4">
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
          {/* Hairline between the rows, drawn once the tiles settle. */}
          <span
            data-work-rule
            className="pointer-events-none absolute inset-x-0 top-1/2 hidden h-px origin-left scale-x-0 bg-[#cfcfca] lg:motion-safe:block"
          />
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
