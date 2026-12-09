"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { REVEAL_START, SCRUB, SCRUB_TOUCH } from "@/lib/scroll";

/*
 * Ported as is from the approved draft scripts/drafts/work-ribbon/understood.html
 * (reference: trionn.com, "Design in Motion"). One scroll progress p (0–1)
 * drives everything, with the draft's beats:
 *   PRE–0.6  headline lines cross the stage, one each way; they start while
 *            the stage is still scrolling up into view (p < 0), so it never
 *            arrives empty
 *   0–0.5    a train of 12 cards slides along a fixed rising spiral (WebGL)
 *   0–0.5    faint orbit hairlines sweep round (2D canvas, 1×)
 *   0.44–0.8 six tiles fly in tilted and slightly bent (the first big, from
 *            the top left) and land flat as a 3×2 grid; a hairline draws
 *   –0.86    hold; the pin ends here
 *   exit     seven slats close over the stage, lowest first, while it scrolls
 *            away (done when it is 60% off screen); the dark project list
 *            (.theme-dark) rides in directly underneath, so no empty dark
 *            screen is ever held
 * The draft's own code sets the transforms (no GSAP tweens on these
 * elements), so they carry no Tailwind translate/scale classes.
 */

type Vec = [number, number, number];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;

/* ---------- placeholder concept cards (landscape, labelled) ---------- */
const BW = 640;
const BH = 456;
const SCALE = 2; // drawn at 2× so near cards stay sharp
const CW = BW * SCALE;
const CH = BH * SCALE;
const NCARDS = 12;
const CARD_BG = [
  "#111111", "#F2F1EC", "#FF5A1F", "#E4E2DC", "#1d1d20", "#FFFFFF",
  "#2b2b2e", "#EAEAE7", "#FF5A1F", "#F8F8F6", "#1d1d20", "#E4E2DC",
] as const;
const isDark = (c: string) => ["#111111", "#1d1d20", "#2b2b2e"].includes(c);

/** What a card shows: its service, numbered 01–06 (the train repeats them). */
export type WorkCard = { title: string; note: string };

/** Breaks text into lines no wider than max (canvas has no wrapping). */
function wrap(g: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && g.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function paintCard(k: number, cards: WorkCard[], font: string) {
  const n = cards.length ? k % cards.length : 0;
  const card = cards[n] ?? { title: "", note: "" };
  const num = String(n + 1).padStart(2, "0");
  const c = document.createElement("canvas");
  c.width = CW;
  c.height = CH;
  const g = c.getContext("2d");
  if (!g) return c;
  g.scale(SCALE, SCALE);
  const bg = CARD_BG[k];
  const ink = isDark(bg) ? "#F8F8F6" : "#111111";
  const acc = bg === "#FF5A1F" ? "#111111" : "#FF5A1F";
  g.beginPath();
  g.roundRect(0, 0, BW, BH, 8);
  g.save();
  g.clip();
  g.fillStyle = bg;
  g.fillRect(0, 0, BW, BH);
  g.lineCap = "round";
  switch (k % 5) {
    case 0:
      g.fillStyle = acc;
      g.beginPath();
      g.arc(430, 200, 120, 0, 7);
      g.fill();
      g.fillStyle = ink;
      g.beginPath();
      g.arc(470, 190, 62, 0, 7);
      g.fill();
      break;
    case 1:
      for (let i = 0; i < 9; i++) {
        g.fillStyle = i % 3 === 1 ? acc : ink;
        g.fillRect(300 + i * 30, 70, 14, 260);
      }
      break;
    case 2:
      g.strokeStyle = ink;
      g.lineWidth = 40;
      g.beginPath();
      g.moveTo(-20, 300);
      g.bezierCurveTo(180, 40, 380, 420, 660, 120);
      g.stroke();
      g.strokeStyle = acc;
      g.beginPath();
      g.moveTo(-20, 360);
      g.bezierCurveTo(180, 100, 380, 480, 660, 180);
      g.stroke();
      break;
    case 3:
      g.strokeStyle = ink;
      g.lineWidth = 3;
      for (let r = 0; r < 9; r++) {
        g.beginPath();
        g.ellipse(420, 200, 30 + r * 22, 18 + r * 13, -0.35, 0, 7);
        g.stroke();
      }
      g.fillStyle = acc;
      g.beginPath();
      g.arc(420, 200, 22, 0, 7);
      g.fill();
      break;
    default:
      g.fillStyle = ink;
      g.font = `600 190px ${font}`;
      g.textBaseline = "alphabetic";
      g.fillText(num, 250, 300);
      g.fillStyle = acc;
      g.fillRect(250, 326, 300, 10);
  }
  // Label, top left: number and category, then the service name.
  g.fillStyle = ink;
  g.textBaseline = "top";
  g.globalAlpha = 0.62;
  g.font = `400 20px ${font}`;
  g.fillText(`${num} · ${card.note}`, 34, 34);
  g.globalAlpha = 1;
  g.font = `500 30px ${font}`;
  wrap(g, card.title, 230).forEach((l, i) => g.fillText(l, 34, 66 + i * 36));
  g.restore();
  if (!isDark(bg) && bg !== "#FF5A1F") {
    g.lineWidth = 1.5;
    g.strokeStyle = "rgba(17,17,17,.1)";
    g.stroke();
  }
  return c;
}

/* ---------- the path: a fixed rising spiral ----------
   The camera and the path never move; only the cards slide along it, like a
   conveyor. About one and a half turns: in low from the bottom left heading
   away, along the back to the right, round the right edge toward the viewer,
   big along the front to the left, round the left edge away, along the back
   again (higher), then up and out top right. x and z in stage widths, y in
   stage heights (down is +), z > 0 away. One formula, so no joins to kink. */
const NCARDS_TRAIN = 12;
const GAPW = 0.006;
const RX = 0.4;
const RZ = 0.43;
const ZC = 0.1;
const FOCAL = 0.9;
const PHI_START = -0.15 * Math.PI;
const PHI_END = 3 * Math.PI;
const PHI_IN = 0.5 * Math.PI; // before: drops away below
const PHI_OUT = 2.4 * Math.PI; // after: climbs off the top

type Path = { W: number; H: number; F: number; pts: Vec[]; acc: number[]; L: number };

function spiral(W: number, H: number, phi: number, k = 1, ends = true): Vec {
  const x = -RX * k * Math.cos(phi);
  const z = ZC + RZ * k * Math.sin(phi);
  const drop = ends ? Math.max(0, (PHI_IN - phi) / Math.PI) : 0;
  const climb = ends ? Math.max(0, (phi - PHI_OUT) / Math.PI) : 0;
  const y =
    0.32 - (0.35 * (phi - 0.5 * Math.PI)) / Math.PI + 0.07 * (x / RX) + 0.9 * drop * drop - 1.4 * climb * climb;
  return [x * W, y * H, z * W];
}

function buildPath(W: number, H: number): Path {
  const pts: Vec[] = [];
  const N = 900;
  for (let i = 0; i <= N; i++) pts.push(spiral(W, H, lerp(PHI_START, PHI_END, i / N)));
  const acc = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[i - 1];
    acc.push(acc[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  }
  return { W, H, F: FOCAL * W, pts, acc, L: acc[acc.length - 1] };
}

/** Point and upright "up" (world up made perpendicular to the tangent) at arc length s. */
function at(path: Path, s: number) {
  const { acc, pts } = path;
  s = clamp(s, 0, path.L);
  let lo = 0;
  let hi = acc.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (acc[m] < s) lo = m;
    else hi = m;
  }
  const t = (s - acc[lo]) / (acc[hi] - acc[lo] || 1);
  const a = pts[lo];
  const b = pts[hi];
  const p: Vec = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  let tx = b[0] - a[0];
  let ty = b[1] - a[1];
  let tz = b[2] - a[2];
  const tl = Math.hypot(tx, ty, tz) || 1;
  tx /= tl;
  ty /= tl;
  tz /= tl;
  const ux = ty * tx;
  const uy = -1 + ty * ty;
  const uz = ty * tz;
  const ul = Math.hypot(ux, uy, uz) || 1;
  return { p, u: [ux / ul, uy / ul, uz / ul] as Vec };
}

const proj = (path: Path, v: Vec) => {
  const s = path.F / (path.F + v[2]);
  return [path.W / 2 + v[0] * s, path.H / 2 + v[1] * s] as const;
};

/* ---------- WebGL card renderer ----------
   Each card is a strip of SL segments laid along the path in 3D; the vertex
   shader does the same perspective as proj(), so the curve matches exactly.
   Mipmapped, anisotropic textures; depth test; MSAA off (it cost ~8ms/frame). */
const SL = 32;
/** Most device pixels the card canvas may hold (≈1440×900 at 1.75×). */
const GL_PIXELS = 4_000_000;
const VS = `attribute vec3 aPos;attribute vec2 aUv;uniform vec3 uView;varying vec2 vUv;
void main(){float w=uView.x+aPos.z;vUv=aUv;
gl_Position=vec4(aPos.x*uView.x/uView.y,-aPos.y*uView.x/uView.z,(w/(2.0*uView.x)-1.0)*w,w);}`;
const FS = `precision mediump float;uniform sampler2D uTex;varying vec2 vUv;
void main(){vec4 c=texture2D(uTex,vUv);if(c.a<0.02)discard;gl_FragColor=c;}`;

type GLState = {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  buf: WebGLBuffer;
  pos: number;
  uv: number;
  view: WebGLUniformLocation | null;
  tex: WebGLTexture[];
  vbuf: Float32Array;
};

function glInit(gl: WebGL2RenderingContext, cards: HTMLCanvasElement[]): GLState | null {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const vs = sh(gl.VERTEX_SHADER, VS);
  const fs = sh(gl.FRAGMENT_SHADER, FS);
  const prog = gl.createProgram();
  const buf = gl.createBuffer();
  const idxBuf = gl.createBuffer();
  if (!vs || !fs || !prog || !buf || !idxBuf) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  const idx: number[] = [];
  for (let j = 0; j < SL; j++) {
    const a = j * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const tex: WebGLTexture[] = [];
  for (const c of cards) {
    const t = gl.createTexture();
    if (!t) return null;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    tex.push(t);
  }
  return {
    gl,
    prog,
    buf,
    pos: gl.getAttribLocation(prog, "aPos"),
    uv: gl.getAttribLocation(prog, "aUv"),
    view: gl.getUniformLocation(prog, "uView"),
    tex,
    vbuf: new Float32Array((SL + 1) * 2 * 5),
  };
}

/** list: cards sorted far to near; cw/ch card size in px. */
function glRender(st: GLState, path: Path, list: { i: number; s0: number }[], cw: number, ch: number) {
  const { gl, vbuf } = st;
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.clearColor(0, 0, 0, 0);
  gl.clearDepth(1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (!list.length) return;
  gl.useProgram(st.prog);
  gl.uniform3f(st.view, path.F, path.W / 2, path.H / 2);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindBuffer(gl.ARRAY_BUFFER, st.buf);
  gl.enableVertexAttribArray(st.pos);
  gl.enableVertexAttribArray(st.uv);
  const hh = ch / 2;
  for (const o of list) {
    // Art always reads left-to-right on screen.
    const flip = proj(path, at(path, o.s0 + cw).p)[0] < proj(path, at(path, o.s0).p)[0];
    for (let j = 0; j <= SL; j++) {
      const A = at(path, o.s0 + (cw * j) / SL);
      const u = flip ? 1 - j / SL : j / SL;
      const k = j * 10;
      vbuf[k] = A.p[0] + A.u[0] * hh;
      vbuf[k + 1] = A.p[1] + A.u[1] * hh;
      vbuf[k + 2] = A.p[2] + A.u[2] * hh;
      vbuf[k + 3] = u;
      vbuf[k + 4] = 0;
      vbuf[k + 5] = A.p[0] - A.u[0] * hh;
      vbuf[k + 6] = A.p[1] - A.u[1] * hh;
      vbuf[k + 7] = A.p[2] - A.u[2] * hh;
      vbuf[k + 8] = u;
      vbuf[k + 9] = 1;
    }
    gl.bufferData(gl.ARRAY_BUFFER, vbuf, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(st.pos, 3, gl.FLOAT, false, 20, 0);
    gl.vertexAttribPointer(st.uv, 2, gl.FLOAT, false, 20, 12);
    gl.bindTexture(gl.TEXTURE_2D, st.tex[o.i % NCARDS]);
    gl.drawElements(gl.TRIANGLES, SL * 6, gl.UNSIGNED_SHORT, 0);
  }
}

/** Where each tile comes from: top row from above, bottom row from below,
 *  the last from the bottom-right corner. [x vw, y vh, rotX, rotY, rotZ, scale] */
const FROM = [
  [-30, -75, 40, -28, -10, 1.7], // big and close, from the top left

  [0, -85, 62, 8, 5, 1.3],
  [14, -80, 55, 24, 10, 1.35],
  [-14, 85, -55, -20, 8, 1.35],
  [0, 90, -60, 6, -5, 1.3],
  [40, 80, -40, 34, -12, 1.5],
];

/** Slats in the closing theme transition. */
const BLINDS = 7;

/** Progress where the pin ends (after the grid hold). The pinned scroll is
 *  the draft's 520% scaled to it, so the beats keep their speed. */
const END = 0.86;
const PIN_VH = 5.2 * END;
/** p while the stage scrolls up into view: one screen before the pin. */
const PRE = -END / PIN_VH;

/** Strips per tile; a tile's bend (radians across its width) as it sets off. */
const STRIPS = 12;
const BEND = 1.1;

/**
 * While a tile flies in it is bent like a card on the spiral: its art is cut
 * into vertical strips laid on a cylinder whose axis is in front of the card
 * (edges toward the viewer). arc = 0 shows the flat canvas again.
 */
function bend(tile: HTMLElement, arc: number) {
  const cv = tile.querySelector<HTMLElement>("canvas");
  const st = tile.querySelector<HTMLElement>("[data-tile-strips]");
  if (!cv || !st) return;
  if (arc < 0.004) {
    cv.style.visibility = "";
    st.style.display = "";
    tile.style.backgroundColor = "";
    return;
  }
  cv.style.visibility = "hidden";
  st.style.display = "block";
  tile.style.backgroundColor = "transparent"; // a flat fill would show behind the curve
  const w = tile.offsetWidth;
  const sw = w / STRIPS;
  const R = w / arc;
  const a = arc / STRIPS;
  Array.from(st.children as HTMLCollectionOf<HTMLElement>).forEach((el, j) => {
    const k = j - (STRIPS - 1) / 2;
    const phi = k * a;
    el.style.transform = `translate3d(${R * Math.sin(phi) - k * sw}px,0,${R * (1 - Math.cos(phi))}px) rotateY(${-phi}rad)`;
  });
}

/** The header follows the page into the dark theme (globals.css). */
const setHeaderDark = (on: boolean) => document.documentElement.classList.toggle("header-on-dark", on);

/**
 * Selected work stage. Desktop (≥1024px, motion allowed): pinned for 447% of
 * the viewport (the draft's track up to the end of the grid hold), everything
 * driven by one scrubbed progress, as listed above, plus a screen before the
 * pin (headline) and one after it (slats). Below desktop: no pin;
 * the train scrubs through its box as it passes, tiles pop in once, no slats.
 * Reduced motion: desktop shows heading and grid only; below desktop the
 * train rests mid-run. Canvases, tiles and slats are decorative
 * (aria-hidden); the numbered project list carries the content.
 */
export function WorkRibbon({ cards: workCards, children }: { cards: WorkCard[]; children: ReactNode }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const head = headRef.current;
    const box = boxRef.current;
    const orbitCv = orbitRef.current;
    const glCv = glRef.current;
    const grid = gridRef.current;
    const rule = ruleRef.current;
    const ctx = orbitCv?.getContext("2d");
    if (!stage || !head || !box || !orbitCv || !glCv || !grid || !rule || !ctx) return;
    const tiles = gsap.utils.toArray<HTMLElement>("[data-end-tile]", grid);
    const lines = gsap.utils.toArray<HTMLElement>("[data-work-line]", head);
    const caps = gsap.utils.toArray<HTMLElement>("[data-work-cap]", head);
    const slats = gsap.utils.toArray<HTMLElement>("[data-work-blind]", stage);

    gsap.registerPlugin(ScrollTrigger);

    let path: Path | null = null;
    let glState: GLState | null = null;
    let disposed = false;
    const gl = glCv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    const state = { p: 0, pre: 0, x: 0 }; // pin progress; scroll-in (0–1); scroll-out in screens (0–1)
    let mode: "desktop" | "mobile" | "still" = "mobile";
    let frame = 0;

    // Paint the cards once the site font is ready, then upload them.
    let cards: HTMLCanvasElement[] = [];
    const boot = () => {
      if (disposed) return;
      const font = getComputedStyle(document.body).fontFamily;
      cards = Array.from({ length: NCARDS }, (_, k) => paintCard(k, workCards, font));
      tiles.forEach((t, i) => {
        const c = t.querySelector("canvas");
        const g = c?.getContext("2d");
        if (c && g && cards[i]) {
          c.width = CW;
          c.height = CH;
          g.drawImage(cards[i], 0, 0);
          const url = `url(${cards[i].toDataURL()})`;
          t.querySelectorAll<HTMLElement>("[data-tile-strips] > i").forEach((el) => (el.style.backgroundImage = url));
        }
      });
      if (gl) glState = glInit(gl, cards);
      schedule();
    };
    document.fonts.ready.then(boot);

    const onLost = (e: Event) => {
      e.preventDefault();
      glState = null;
    };
    const onRestored = () => {
      if (gl && cards.length) glState = glInit(gl, cards);
      schedule();
    };
    glCv.addEventListener("webglcontextlost", onLost);
    glCv.addEventListener("webglcontextrestored", onRestored);

    /** Faint orbit hairlines: partial loops just outside the spiral, sweeping round. */
    const orbit = (r: Path, p: number, alpha: number) => {
      orbitCv.style.visibility = alpha > 0 ? "visible" : "hidden";
      if (alpha <= 0) return;
      ctx.lineWidth = 1;
      for (const [k, ph] of [
        [1.12, 0.6],
        [1.28, 1.7],
      ]) {
        const start = ph + p * 3 * Math.PI;
        const span = 1.1 * Math.PI;
        const steps = 90;
        for (let i = 0; i < steps; i++) {
          const u = i / steps;
          const f = Math.sin(u * Math.PI);
          const a = start + span * u;
          const A = proj(r, spiral(r.W, r.H, a, k, false));
          const B = proj(r, spiral(r.W, r.H, a + span / steps, k, false));
          ctx.strokeStyle = `rgba(17,17,17,${0.2 * f * alpha})`;
          ctx.beginPath();
          ctx.moveTo(A[0], A[1]);
          ctx.lineTo(B[0], B[1]);
          ctx.stroke();
        }
      }
    };

    const draw = () => {
      frame = 0;
      const r = path;
      if (!r) return;
      const p = mode === "still" ? 0.275 : state.p;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, orbitCv.width, orbitCv.height);
      orbit(r, p, seg(p, 0, 0.06) * (1 - seg(p, 0.42, 0.5)));

      // The train: cards sliding along the fixed spiral, far to near.
      const cw = (r.W / r.H > 1.15 ? 0.2 : 0.38) * r.W; // portrait boxes: bigger cards
      const ch = (cw * CH) / CW;
      const gap = GAPW * r.W;
      const len = NCARDS_TRAIN * (cw + gap);
      const headS = lerp(0, r.L + len, seg(p, 0, 0.5));
      const list: { i: number; s0: number; z: number }[] = [];
      if (p < 0.5) {
        for (let i = 0; i < NCARDS_TRAIN; i++) {
          const s0 = headS - i * (cw + gap) - cw;
          if (s0 + cw > 0 && s0 < r.L) list.push({ i, s0, z: at(r, s0 + cw / 2).p[2] });
        }
        list.sort((a, b) => b.z - a.z);
      }
      if (glState) glRender(glState, r, list, cw, ch);

      if (mode !== "desktop") return;
      const vw = window.innerWidth / 100;
      // Headline: one continuous pass each way, crossing over. It starts while
      // the stage scrolls into view (p runs PRE → 0 before the pin).
      const hx = seg(p > 0 ? p : lerp(PRE, 0, state.pre), PRE, 0.6);
      const [first, second] = lines;
      if (first) first.style.transform = `translateX(${lerp(-95, 95, hx) * vw}px)`;
      if (second) second.style.transform = `translateX(${lerp(95, -95, hx) * vw}px)`;
      caps.forEach((c) => (c.style.opacity = String(1 - seg(p, 0.46, 0.54))));
      // Landing grid.
      tiles.forEach((t, i) => {
        const q = seg(p, 0.44 + i * 0.045, 0.44 + i * 0.045 + 0.12);
        const e = out(q);
        const f = FROM[i] ?? FROM[0];
        t.style.opacity = q > 0 ? "1" : "0";
        t.style.transform = `translate3d(${f[0] * (1 - e)}vw,${f[1] * (1 - e)}vh,0) rotateX(${f[2] * (1 - e)}deg) rotateY(${f[3] * (1 - e)}deg) rotateZ(${f[4] * (1 - e)}deg) scale(${lerp(f[5], 1, e)})`;
        bend(t, q > 0 ? BEND * (1 - e) : 0);
      });
      rule.style.transform = `scaleX(${ease(seg(p, 0.46, 0.68))})`;
      // Slats: slat i (0 = top) fills from its top edge down; the lowest first.
      // They close while the stage scrolls away, done at 60% off screen.
      const q = seg(state.x, 0, 0.6);
      const n = slats.length;
      const stag = 0.45;
      const fillOf = (i: number) => ease(clamp(q * (1 + (n - 1) * stag) - (n - 1 - i) * stag));
      slats.forEach((el, i) => (el.style.transform = `scaleY(${fillOf(i)})`));
      // The header turns dark once the slat passing under it is half closed,
      // and stays dark once the stage has gone (the dark list is under it).
      const under = Math.floor(clamp(state.x, 0, 0.999) * n);
      setHeaderDark(state.x >= 1 || fillOf(under) > 0.5);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    /** The hairline sits in the gap between the grid's rows. */
    const placeRule = () => {
      const t = tiles[0];
      const inner = grid.firstElementChild;
      if (!t || !inner) return;
      const g = grid.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(inner).rowGap) || 0;
      rule.style.top = `${g.top - stage.getBoundingClientRect().top + t.offsetHeight + gap / 2}px`;
    };

    const resize = () => {
      const W = box.clientWidth;
      const H = box.clientHeight;
      if (!W || !H) return;
      // Pixel budget for the card layer: fill rate, not JS, is the cost
      // (measured: a 9M px canvas held scrolling near 30fps).
      const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(GL_PIXELS / (W * H)));
      orbitCv.width = Math.round(W); // hairlines at 1×: faint lines, half the cost
      orbitCv.height = Math.round(H);
      glCv.width = Math.round(W * dpr);
      glCv.height = Math.round(H * dpr);
      path = buildPath(W, H);
      if (mode === "desktop") placeRule();
      schedule();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    resize();

    const clearInline = () => {
      [...lines, ...tiles, ...slats].forEach((el) => (el.style.transform = ""));
      tiles.forEach((t) => bend(t, 0));
      rule.style.transform = "scaleX(0)";
      [...caps, ...tiles].forEach((el) => (el.style.opacity = ""));
    };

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
          mode = "still";
          schedule();
          return;
        }
        state.p = 0;
        state.pre = 0;
        state.x = 0;
        if (desktop) {
          mode = "desktop";
          resize();
          const tween = gsap.to(state, {
            p: END,
            ease: "none",
            onUpdate: schedule,
            scrollTrigger: {
              trigger: stage,
              start: "top top",
              end: `+=${PIN_VH * 100}%`,
              pin: true,
              scrub: SCRUB,
              anticipatePin: 1,
              // After the Problems pin (2), before plain triggers further down (0).
              refreshPriority: 1,
              invalidateOnRefresh: true,
              onRefresh: placeRule,
            },
          });
          // The screen before the pin (headline already sliding in) and the
          // screen after it (slats closing as the stage leaves). Measured from
          // the pin's own start/end, so its spacing is accounted for.
          const pinST = tween.scrollTrigger;
          const vh = () => window.innerHeight;
          const scrollIn = ScrollTrigger.create({
            start: () => (pinST?.start ?? 0) - vh(),
            end: () => pinST?.start ?? 0,
            onUpdate: (self) => {
              state.pre = self.progress;
              schedule();
            },
          });
          const scrollOut = ScrollTrigger.create({
            start: () => pinST?.end ?? 0,
            end: () => (pinST?.end ?? 0) + vh(),
            onUpdate: (self) => {
              state.x = self.progress;
              schedule();
            },
          });
          schedule();
          return () => {
            scrollIn.kill();
            scrollOut.kill();
            tween.scrollTrigger?.kill();
            tween.kill();
            setHeaderDark(false);
            clearInline();
            mode = "mobile";
          };
        }
        mode = "mobile";
        const tween = gsap.fromTo(
          state,
          { p: 0 },
          {
            p: 0.5,
            ease: "none",
            onUpdate: schedule,
            scrollTrigger: { trigger: box, start: REVEAL_START, end: "bottom top", scrub: SCRUB_TOUCH, invalidateOnRefresh: true },
          },
        );
        // The end screen pops in once as it scrolls into view.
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
            scrollTrigger: { trigger: grid, start: REVEAL_START, once: true },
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

    // Without the pinned transition (below desktop, reduced motion) the
    // header turns dark when the dark project list reaches it.
    const darkStart = document.querySelector<HTMLElement>("[data-dark-start]");
    if (darkStart) {
      mm.add("(max-width: 1023.98px), (prefers-reduced-motion: reduce)", () => {
        const st = ScrollTrigger.create({
          trigger: darkStart,
          start: () => `top ${document.querySelector("header")?.offsetHeight ?? 0}px`,
          end: "max",
          invalidateOnRefresh: true,
          // Enter/leave-back only: onToggle also fires at the end of the page
          // (scroll = max), which turned the header light over the footer.
          onEnter: () => setHeaderDark(true),
          onLeaveBack: () => setHeaderDark(false),
          onRefresh: (self) => setHeaderDark(self.progress > 0 || self.isActive),
        });
        return () => {
          st.kill();
          setHeaderDark(false);
        };
      });
    }
    ScrollTrigger.sort();

    return () => {
      disposed = true;
      mm.revert();
      ro.disconnect();
      glCv.removeEventListener("webglcontextlost", onLost);
      glCv.removeEventListener("webglcontextrestored", onRestored);
      cancelAnimationFrame(frame);
      frame = 0;
    };
  }, [workCards]);

  return (
    <div
      ref={stageRef}
      className="relative pt-(--section-y) lg:motion-safe:h-svh lg:motion-safe:min-h-[640px] lg:motion-safe:overflow-clip lg:motion-safe:pt-0"
    >
      {/* Desktop: the poster headline fills the stage, under the train. */}
      <div
        ref={headRef}
        className="relative z-10 lg:motion-safe:absolute lg:motion-safe:inset-0 lg:motion-safe:z-[1]"
      >
        {children}
      </div>

      {/* Orbit hairlines (2D, 1×) under the cards (WebGL). */}
      <div
        ref={boxRef}
        aria-hidden="true"
        className="pointer-events-none relative mt-8 h-[min(118vw,78svh)] md:mt-12 lg:motion-safe:absolute lg:motion-safe:inset-0 lg:motion-safe:z-[2] lg:motion-safe:mt-0 lg:motion-safe:h-auto lg:motion-reduce:hidden"
      >
        <canvas ref={orbitRef} className="absolute inset-0 size-full" />
        <canvas ref={glRef} className="absolute inset-0 size-full" />
      </div>

      {/* The hairline between the grid's rows (desktop). */}
      <span
        ref={ruleRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[max(5vw,16px)] z-[3] hidden h-px origin-left bg-[#cfcfca] lg:motion-safe:block"
        style={{ transform: "scaleX(0)" }}
      />

      {/* End screen: six concept cards, the same art as the train. Decorative:
          the numbered list after the stage carries the project content. */}
      <div
        ref={gridRef}
        aria-hidden="true"
        className="container-dw pointer-events-none relative z-[3] mt-6 lg:mt-10 lg:motion-safe:absolute lg:motion-safe:top-[48%] lg:motion-safe:left-1/2 lg:motion-safe:mt-0 lg:motion-safe:w-[min(74vw,1300px)] lg:motion-safe:max-w-none lg:motion-safe:-translate-x-1/2 lg:motion-safe:-translate-y-1/2 lg:motion-safe:px-0"
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-[1.1vw] lg:motion-safe:perspective-[1400px]">
          {CARD_BG.slice(0, 6).map((bg, i) => (
            <div
              key={i}
              data-end-tile
              className="relative aspect-[640/456] overflow-hidden rounded-[6px] shadow-[0_1px_0_rgb(17_17_17/0.06)] will-change-transform lg:motion-safe:overflow-visible lg:motion-safe:opacity-0 lg:motion-safe:transform-3d"
              style={{ backgroundColor: bg }}
            >
              <canvas className="block size-full rounded-[6px]" />
              {/* The bent copy shown while the tile flies in (desktop). */}
              <span data-tile-strips className="absolute inset-0 hidden transform-3d">
                {Array.from({ length: STRIPS }, (_, j) => (
                  <i
                    key={j}
                    className="absolute top-0 h-full bg-no-repeat"
                    style={{
                      left: `${(j * 100) / STRIPS}%`,
                      width: `calc(${100 / STRIPS}% + 1px)`,
                      backgroundSize: `${STRIPS * 100}% 100%`,
                      backgroundPosition: `${(j / (STRIPS - 1)) * 100}% 0`,
                    }}
                  />
                ))}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Theme transition (desktop, motion allowed): slats that close over
          the end screen into the dark the rest of the page sits on. ink is
          the dark theme's paper (#111), so the hand-off has no seam. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 hidden lg:motion-safe:block">
        {Array.from({ length: BLINDS }, (_, i) => (
          <span
            key={i}
            data-work-blind
            className="absolute inset-x-0 origin-top bg-ink"
            style={{ top: `${(i * 100) / BLINDS}%`, height: `calc(${100 / BLINDS}% + 1px)`, transform: "scaleY(0)" }}
          />
        ))}
      </div>
    </div>
  );
}
