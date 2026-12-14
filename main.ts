// Loaf Achieved: A Flour-Dusted Robot's First Sourdough — make.fun entry.
//
// A small earnest kitchen robot, clearly losing to the flour bag, hoists
// its first sourdough overhead on a tilted board. Face and apron are
// splattered white, one glowing eye squints with pride, and the lopsided
// loaf has slid to one side, its end drooping over the board's edge.
// Flour clouds, a handprint on the apron, a tipped flour sack and warm
// window light finish the joke. No text: robot, flour and wonky loaf read
// in three seconds.
//
// Drawn from scratch in code with a tiny rasteriser (rects, ellipses,
// polygons, thick strokes, alpha shading), rendered at 2x and
// box-downsampled for smooth edges, then encoded as a PNG with node:zlib.
// No dependencies, no network, no randomness: two runs are byte-identical.
// Writes entry.png (1024x1024, well under 1 MiB) to $MAKEFUN_OUTPUT_DIR
// or /output.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const SS = 2;
const RW = W * SS;

type RGB = [number, number, number];
const buf = new Uint8ClampedArray(RW * RW * 3);

function px(x: number, y: number, c: RGB, a = 1): void {
  if (x < 0 || y < 0 || x >= RW || y >= RW) return;
  const i = (y * RW + x) * 3;
  if (a >= 1) {
    buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
  } else {
    buf[i] = buf[i] * (1 - a) + c[0] * a;
    buf[i + 1] = buf[i + 1] * (1 - a) + c[1] * a;
    buf[i + 2] = buf[i + 2] * (1 - a) + c[2] * a;
  }
}
const S = (v: number) => Math.round(v * SS);

function rect(x: number, y: number, w: number, h: number, c: RGB, a = 1): void {
  for (let j = S(y); j < S(y + h); j++)
    for (let i = S(x); i < S(x + w); i++) px(i, j, c, a);
}

// Vertical gradient band (warm wall / counter shading).
function gradY(x: number, y: number, w: number, h: number, top: RGB, bot: RGB): void {
  for (let j = S(y); j < S(y + h); j++) {
    const t = (j / SS - y) / h;
    const c: RGB = [
      top[0] + (bot[0] - top[0]) * t,
      top[1] + (bot[1] - top[1]) * t,
      top[2] + (bot[2] - top[2]) * t,
    ];
    for (let i = S(x); i < S(x + w); i++) px(i, j, c);
  }
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1): void {
  for (let j = S(cy - ry); j <= S(cy + ry); j++)
    for (let i = S(cx - rx); i <= S(cx + rx); i++) {
      const dx = (i / SS - cx) / rx;
      const dy = (j / SS - cy) / ry;
      if (dx * dx + dy * dy <= 1) px(i, j, c, a);
    }
}
function circle(cx: number, cy: number, r: number, c: RGB, a = 1): void {
  ellipse(cx, cy, r, r, c, a);
}

function ellipseRot(cx: number, cy: number, rx: number, ry: number, deg: number, c: RGB, a = 1): void {
  const th = (deg * Math.PI) / 180;
  const cos = Math.cos(th);
  const sin = Math.sin(th);
  const ext = Math.max(rx, ry) + 2;
  for (let j = S(cy - ext); j <= S(cy + ext); j++)
    for (let i = S(cx - ext); i <= S(cx + ext); i++) {
      const x = i / SS - cx;
      const y = j / SS - cy;
      const u = (x * cos + y * sin) / rx;
      const v = (-x * sin + y * cos) / ry;
      if (u * u + v * v <= 1) px(i, j, c, a);
    }
}

function poly(pts: [number, number][], c: RGB, a = 1): void {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  for (let j = S(Math.min(...ys)); j <= S(Math.max(...ys)); j++)
    for (let i = S(Math.min(...xs)); i <= S(Math.max(...xs)); i++) {
      const x = i / SS;
      const y = j / SS;
      let inside = false;
      for (let k = 0, l = pts.length - 1; k < pts.length; l = k++) {
        const [xk, yk] = pts[k];
        const [xl, yl] = pts[l];
        if (yk > y !== yl > y && x < ((xl - xk) * (y - yk)) / (yl - yk) + xk)
          inside = !inside;
      }
      if (inside) px(i, j, c, a);
    }
}

// Thick round-capped stroke through a list of points.
function stroke(pts: [number, number][], width: number, c: RGB, a = 1): void {
  for (let k = 0; k < pts.length - 1; k++) {
    const [x0, y0] = pts[k];
    const [x1, y1] = pts[k + 1];
    const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let s = 0; s <= steps; s++)
      circle(x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps, width / 2, c, a);
  }
}

// Arc stroke (squint eye, proud smile).
function arc(cx: number, cy: number, r: number, a0: number, a1: number, width: number, c: RGB, alpha = 1): void {
  const pts: [number, number][] = [];
  for (let t = 0; t <= 32; t++) {
    const th = ((a0 + ((a1 - a0) * t) / 32) * Math.PI) / 180;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  stroke(pts, width, c, alpha);
}

// Irregular flour splat: deterministic cluster of white blobs.
function splat(cx: number, cy: number, s: number, a = 0.96): void {
  const blobs: [number, number, number][] = [
    [0, 0, 1], [-0.8, 0.25, 0.62], [0.85, 0.2, 0.58], [-0.35, -0.6, 0.55],
    [0.45, -0.55, 0.5], [0.1, 0.75, 0.55], [-1.35, -0.15, 0.34], [1.4, -0.3, 0.3],
  ];
  for (const [dx, dy, r] of blobs) circle(cx + dx * s, cy + dy * s, r * s, FLOUR, a);
}

// Soft flour cloud puff.
function cloud(cx: number, cy: number, s: number, a = 0.4): void {
  circle(cx, cy, s, FLOUR, a);
  circle(cx - s * 0.8, cy + s * 0.25, s * 0.7, FLOUR, a);
  circle(cx + s * 0.85, cy + s * 0.2, s * 0.75, FLOUR, a);
  circle(cx + s * 0.1, cy - s * 0.45, s * 0.65, FLOUR, a);
}

// Four-point pride sparkle.
function sparkle(cx: number, cy: number, s: number, c: RGB): void {
  poly([[cx, cy - s], [cx + s * 0.22, cy - s * 0.22], [cx + s, cy],
        [cx + s * 0.22, cy + s * 0.22], [cx, cy + s],
        [cx - s * 0.22, cy + s * 0.22], [cx - s, cy],
        [cx - s * 0.22, cy - s * 0.22]], c);
}

// ---- palette (warm cinematic kitchen) ----
const INK: RGB = [74, 46, 32];
const CREAM: RGB = [250, 238, 214];
const CREAM_SH: RGB = [232, 204, 164];
const TEAL: RGB = [58, 140, 140];
const TEAL_DK: RGB = [38, 104, 108];
const FACE: RGB = [34, 48, 64];
const GLOW: RGB = [120, 232, 230];
const APRON: RGB = [92, 122, 168];
const APRON_DK: RGB = [70, 96, 138];
const FLOUR: RGB = [255, 252, 244];
const CRUST: RGB = [206, 128, 52];
const CRUST_DK: RGB = [164, 88, 34];
const CRUST_LT: RGB = [240, 176, 92];
const WOOD: RGB = [168, 110, 62];
const WOOD_DK: RGB = [128, 78, 40];
const GOLD: RGB = [250, 196, 64];
const PINK: RGB = [246, 150, 138];

// ---- kitchen: warm wall, window light, shelf, counter ----
gradY(0, 0, W, 868, [252, 226, 182], [240, 196, 144]);
// arched window, upper left, morning light
ellipse(178, 210, 118, 118, [255, 240, 196]);
rect(60, 210, 236, 250, [255, 240, 196]);
ellipse(178, 210, 118, 118, [255, 240, 196], 0); // keep shape order simple
stroke([[60, 460], [60, 210]], 14, WOOD);
stroke([[296, 460], [296, 210]], 14, WOOD);
arc(178, 210, 118, 180, 360, 14, WOOD);
stroke([[178, 96], [178, 460]], 10, WOOD);
stroke([[60, 320], [296, 320]], 10, WOOD);
circle(120, 170, 34, [255, 214, 110]); // sun blob
// light shaft falling across the robot
poly([[110, 460], [300, 460], [760, 868], [420, 868]], [255, 244, 200], 0.16);
// shelf with soft, out-of-focus jars, upper right
rect(724, 300, 252, 16, WOOD, 0.85);
rect(724, 478, 252, 16, WOOD, 0.85);
const jars: [number, number, number, number, RGB][] = [
  [748, 226, 44, 74, [214, 150, 96]], [806, 244, 38, 56, [150, 176, 150]],
  [856, 218, 48, 82, [226, 196, 140]], [918, 240, 40, 60, [196, 120, 96]],
  [752, 414, 40, 64, [170, 190, 200]], [808, 428, 46, 50, [232, 170, 110]],
  [872, 406, 42, 72, [210, 160, 130]], [928, 424, 38, 54, [156, 180, 146]],
];
for (const [x, y, w, h, c] of jars) {
  rect(x, y, w, h, c, 0.75);
  ellipse(x + w / 2, y, w / 2, 9, c, 0.75);
  rect(x + 4, y - 12, w - 8, 12, WOOD_DK, 0.6);
}
// hanging utensils, far left edge (soft)
stroke([[44, 540], [44, 640]], 9, [150, 120, 92], 0.7);
ellipse(44, 668, 20, 30, [190, 150, 104], 0.7);
stroke([[44, 730], [44, 812]], 9, [150, 120, 92], 0.7);
circle(44, 838, 22, [190, 150, 104], 0.7);

// wooden counter
gradY(0, 868, W, W - 868, [186, 126, 72], [146, 90, 48]);
rect(0, 868, W, 10, [214, 156, 96]);
for (const y of [916, 962]) rect(0, y, W, 5, WOOD_DK, 0.45);
ellipse(512, 902, 330, 42, [90, 52, 28], 0.35); // robot ground shadow

// ---- open flour sack, bottom left: the opponent, still winning ----
ellipse(168, 900, 124, 32, FLOUR, 0.95); // spilled flour pool
ellipse(116, 888, 72, 22, FLOUR, 0.9);
// sack body: soft trapezoid, leaning, rounded bottom
poly([[96, 726], [238, 712], [252, 856], [104, 876]], INK);
poly([[106, 734], [230, 721], [242, 848], [112, 866]], [226, 196, 148]);
ellipse(177, 862, 66, 20, [226, 196, 148]);
poly([[106, 734], [230, 721], [234, 762], [108, 774]], [204, 168, 116]); // folded cuff
poly([[104, 736], [72, 762], [108, 782]], [204, 168, 116]); // cuff flaps
poly([[232, 724], [262, 748], [234, 770]], [204, 168, 116]);
ellipseRot(168, 726, 64, 20, -4, INK); // open mouth
ellipseRot(168, 722, 56, 16, -4, FLOUR); // flour heaped inside
circle(150, 706, 22, FLOUR);
circle(186, 710, 17, FLOUR);
// wheat emblem stamped on the sack (no text needed)
stroke([[176, 848], [176, 782]], 7, [168, 116, 58]);
for (const dy of [0, 20, 40]) {
  ellipseRot(160, 800 + dy * 0.6, 16, 8, -38, [196, 142, 72]);
  ellipseRot(192, 800 + dy * 0.6, 16, 8, 38, [196, 142, 72]);
}
ellipseRot(176, 782, 9, 18, 0, [206, 154, 80]);
splat(126, 830, 20, 0.9); // flour smeared down the sack front
splat(222, 820, 15, 0.8);
cloud(282, 856, 32, 0.5);
cloud(308, 814, 22, 0.4);
// rolling pin resting, bottom right
stroke([[806, 916], [946, 886]], 34, INK);
stroke([[806, 916], [946, 886]], 26, [226, 182, 128]);
stroke([[782, 922], [810, 914]], 14, WOOD_DK);
stroke([[942, 888], [972, 880]], 14, WOOD_DK);
splat(876, 900, 18, 0.8);

// ---- robot legs and feet (small, earnest, slightly apart) ----
rect(430, 816, 52, 66, INK);
rect(542, 816, 52, 66, INK);
rect(437, 816, 38, 60, TEAL_DK);
rect(549, 816, 38, 60, TEAL_DK);
ellipse(448, 890, 56, 24, INK);
ellipse(576, 890, 56, 24, INK);
ellipse(448, 885, 48, 19, TEAL);
ellipse(576, 885, 48, 19, TEAL);
splat(448, 880, 14, 0.85);

// ---- torso: round cream body, dusty-blue apron ----
ellipse(512, 706, 178, 188, INK);
ellipse(512, 700, 168, 180, CREAM);
ellipse(606, 736, 96, 150, CREAM_SH, 0.55); // side shade
ellipse(428, 618, 66, 96, FLOUR, 0.35); // window-side sheen
// apron: bib + skirt, straps over shoulders
poly([[430, 588], [594, 588], [640, 856], [384, 856]], APRON_DK);
poly([[440, 596], [584, 596], [628, 846], [396, 846]], APRON);
stroke([[446, 596], [428, 540]], 20, APRON_DK);
stroke([[578, 596], [596, 540]], 20, APRON_DK);
rect(404, 700, 216, 14, APRON_DK, 0.8); // waistband
// apron pocket with a wooden spoon peeking out
stroke([[586, 764], [612, 700]], 13, WOOD);
ellipseRot(616, 688, 15, 24, 24, [226, 182, 128]);
poly([[548, 760], [622, 760], [614, 828], [556, 828]], APRON_DK);
poly([[556, 768], [614, 768], [607, 820], [563, 820]], [104, 136, 182]);
// flour all over the apron: splats + one clear handprint
splat(452, 656, 30);
splat(590, 640, 22);
splat(478, 806, 34);
splat(606, 812, 20);
splat(430, 742, 18);
// handprint (palm + four fingers), centre-left of apron
ellipseRot(512, 748, 27, 33, -8, FLOUR, 0.95);
for (const [dx, dy, deg] of [[-27, -36, -18], [-10, -44, -6], [9, -44, 6], [26, -35, 18]] as [number, number, number][])
  ellipseRot(512 + dx, 748 + dy, 9, 20, deg, FLOUR, 0.95);
ellipseRot(476, 760, 9, 19, 42, FLOUR, 0.95); // thumb

// ---- arms raised high, framing the head, hoisting the board ----
const armL: [number, number][] = [[368, 624], [284, 470], [288, 302]];
const armR: [number, number][] = [[656, 624], [748, 504], [754, 392]];
stroke(armL, 62, INK);
stroke(armR, 62, INK);
stroke(armL, 48, TEAL);
stroke(armR, 48, TEAL);
stroke([[368, 624], [284, 470]], 48, TEAL_DK, 0.4);
circle(368, 624, 34, INK); circle(368, 624, 27, TEAL_DK); // shoulder joints
circle(656, 624, 34, INK); circle(656, 624, 27, TEAL_DK);
splat(300, 408, 19); // flour up the arms
splat(736, 448, 17);
splat(292, 536, 15);

// ---- head: big round cream helmet, dark glowing face ----
circle(330, 446, 42, INK); circle(694, 446, 42, INK); // ear discs
circle(330, 446, 34, TEAL); circle(694, 446, 34, TEAL);
circle(330, 446, 15, GOLD); circle(694, 446, 15, GOLD);
ellipse(512, 442, 192, 178, INK);
ellipse(512, 436, 182, 168, CREAM);
ellipse(618, 486, 104, 128, CREAM_SH, 0.5); // side shade
ellipse(414, 348, 74, 52, FLOUR, 0.5); // top sheen
// face plate
ellipse(512, 452, 142, 118, FACE);
ellipse(512, 452, 142, 118, [90, 140, 170], 0.18);
ellipse(452, 392, 62, 34, FLOUR, 0.14); // glass sheen
// eyes: left round and glowing, right squinted shut in pride
circle(456, 436, 34, GLOW, 0.35); // glow halo
circle(456, 436, 25, GLOW);
circle(456, 436, 12, [230, 255, 252]);
circle(464, 426, 6, FLOUR);
arc(568, 448, 27, 195, 345, 15, GLOW, 0.4); // squint glow
arc(568, 448, 27, 195, 345, 10, GLOW);
// proud open smile + rosy cheeks
arc(512, 486, 34, 25, 155, 11, GLOW);
ellipse(512, 516, 20, 12, [255, 170, 150], 0.85); // tongue-ish warmth
ellipse(404, 500, 26, 15, PINK, 0.65);
ellipse(620, 500, 26, 15, PINK, 0.65);
// flour dusted all over the face (never over the eyes)
splat(612, 392, 24);
splat(408, 392, 18);
splat(512, 352, 20);
splat(630, 528, 16);
splat(396, 536, 14);
splat(556, 548, 13, 0.85);
// ---- the board, tilted: left high, right low, loaf sliding ----
poly([[252, 238], [788, 342], [782, 380], [246, 276]], INK);
poly([[258, 241], [782, 343], [777, 372], [252, 270]], WOOD);
poly([[258, 241], [782, 343], [780, 356], [256, 254]], [202, 148, 88]);
splat(330, 252, 15, 0.9); // flour dusting on the board
splat(540, 300, 12, 0.85);
// hands gripping under the board ends (three finger bumps each)
circle(288, 292, 34, INK); circle(288, 292, 27, CREAM);
circle(754, 382, 34, INK); circle(754, 382, 27, CREAM);
for (const dx of [-20, 0, 20]) {
  circle(288 + dx, 262, 12, CREAM);
  circle(754 + dx, 358, 12, CREAM);
}
splat(288, 292, 14);
splat(754, 382, 13);

// ---- the loaf: golden, lopsided, slid right, end drooping ----
// One shared silhouette: every ink shape first, then every crust shape,
// so no outline crosses the junction between loaf body and drooping end
// (it must read as the same dough flopping over, not a second bun).
ellipseRot(536, 202, 214, 92, 11, INK); // body outline
ellipseRot(700, 248, 78, 42, 38, INK); // stretched neck outline
ellipseRot(734, 294, 52, 100, 14, INK); // drooping end outline (narrower, lower)
ellipseRot(536, 196, 204, 84, 11, CRUST); // body
ellipseRot(700, 248, 70, 35, 38, CRUST); // stretched dough neck
ellipseRot(734, 294, 44, 92, 14, CRUST); // drooping end
ellipseRot(488, 164, 146, 54, 11, CRUST_LT, 0.75); // baked top light
ellipseRot(716, 262, 26, 62, 14, CRUST_LT, 0.55); // light down the droop
ellipseRot(612, 240, 118, 44, 11, CRUST_DK, 0.45); // underside shade
// fold crease where the dough bends over the board edge + stretch shadow
stroke([[682, 230], [708, 260], [726, 290]], 11, CRUST_DK, 0.38);
stroke([[698, 220], [722, 252]], 7, CRUST_DK, 0.25);
ellipse(742, 372, 24, 16, CRUST_DK, 0.5); // shaded tip
// scoring slashes opening pale on top
for (const [x, y] of [[416, 156], [508, 172], [600, 190]] as [number, number][]) {
  ellipseRot(x, y, 42, 13, 32, [250, 226, 178]);
  ellipseRot(x, y, 30, 7, 32, [255, 240, 204]);
}
// flour dusting still clinging to the crust
splat(380, 198, 17, 0.9);
splat(656, 172, 14, 0.85);
splat(536, 130, 13, 0.8);

// ---- flour clouds + falling specks + pride sparkles ----
cloud(300, 238, 40, 0.45);
cloud(806, 176, 30, 0.35);
cloud(512, 128, 30, 0.32);
cloud(252, 560, 30, 0.35);
cloud(782, 580, 32, 0.35);
const specks: [number, number, number][] = [
  [352, 180, 6], [428, 140, 5], [620, 120, 6], [700, 160, 5], [268, 340, 5],
  [790, 330, 6], [330, 640, 5], [700, 660, 5], [240, 700, 6], [800, 720, 5],
  [470, 96, 5], [580, 84, 6], [180, 560, 5], [860, 620, 6],
];
for (const [x, y, r] of specks) circle(x, y, r, FLOUR, 0.85);
sparkle(330, 150, 26, GOLD);
sparkle(716, 118, 20, GOLD);
sparkle(812, 262, 16, GOLD);
sparkle(238, 428, 15, GOLD);
// warm vignette corners
ellipse(0, W, 460, 260, [120, 64, 32], 0.1);
ellipse(W, W, 460, 260, [120, 64, 32], 0.1);

// ---- downsample 2x -> 1024 and encode PNG ----
const out = new Uint8Array(W * W * 3);
for (let y = 0; y < W; y++)
  for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let dy = 0; dy < SS; dy++)
      for (let dx = 0; dx < SS; dx++) {
        const i = ((y * SS + dy) * RW + x * SS + dx) * 3;
        r += buf[i]; g += buf[i + 1]; b += buf[i + 2];
      }
    const o = (y * W + x) * 3;
    out[o] = Math.round(r / (SS * SS));
    out[o + 1] = Math.round(g / (SS * SS));
    out[o + 2] = Math.round(b / (SS * SS));
  }

const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++)
    c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, data.length);
  const body = new Uint8Array(4 + data.length);
  body.set(new TextEncoder().encode(type), 0);
  body.set(data, 4);
  const crc = new Uint8Array(4);
  new DataView(crc.buffer).setUint32(0, crc32(body));
  const all = new Uint8Array(4 + body.length + 4);
  all.set(len, 0);
  all.set(body, 4);
  all.set(crc, 4 + body.length);
  return all;
}

const ihdr = new Uint8Array(13);
const dv = new DataView(ihdr.buffer);
dv.setUint32(0, W);
dv.setUint32(4, W);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // truecolour RGB
const raw = new Uint8Array(W * (W * 3 + 1));
for (let y = 0; y < W; y++) {
  raw[y * (W * 3 + 1)] = 0; // filter: none
  raw.set(out.subarray(y * W * 3, (y + 1) * W * 3), y * (W * 3 + 1) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", new Uint8Array(0)),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
