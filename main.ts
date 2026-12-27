// High Noon on the Rug: a robot vacuum in a western standoff with one
// stubborn sock. Node standard library only; the picture is drawn
// procedurally by a supersampled software rasteriser (ellipses, rounded
// rects, polygons, thick strokes, alpha) and written by a hand-rolled
// PNG encoder. No assets, no base64, no text anywhere in the image.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = 1024, SS = 2, W = OUT * SS;
const px = new Uint8ClampedArray(W * W * 4);
type Col = [number, number, number];
const C = (h: number): Col => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

function paint(x: number, y: number, c: Col, a: number): void {
  if (x < 0 || y < 0 || x >= W || y >= W || a <= 0) return;
  const i = (y * W + x) * 4, ia = 1 - a;
  px[i] = c[0] * a + px[i] * ia;
  px[i + 1] = c[1] * a + px[i + 1] * ia;
  px[i + 2] = c[2] * a + px[i + 2] * ia;
  px[i + 3] = 255;
}
function fill(x0: number, y0: number, x1: number, y1: number,
  inside: (x: number, y: number) => boolean, c: Col, a = 1): void {
  const ix0 = Math.max(0, Math.floor(x0 * SS)), iy0 = Math.max(0, Math.floor(y0 * SS));
  const ix1 = Math.min(W - 1, Math.ceil(x1 * SS)), iy1 = Math.min(W - 1, Math.ceil(y1 * SS));
  for (let y = iy0; y <= iy1; y++)
    for (let x = ix0; x <= ix1; x++)
      if (inside((x + 0.5) / SS, (y + 0.5) / SS)) paint(x, y, c, a);
}
function ell(cx: number, cy: number, rx: number, ry: number, c: Col, a = 1, rot = 0): void {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const ex = Math.hypot(rx * cs, ry * sn), ey = Math.hypot(rx * sn, ry * cs);
  fill(cx - ex, cy - ey, cx + ex, cy + ey, (x, y) => {
    const dx = x - cx, dy = y - cy;
    const u = (dx * cs + dy * sn) / rx, v = (-dx * sn + dy * cs) / ry;
    return u * u + v * v <= 1;
  }, c, a);
}
const circ = (cx: number, cy: number, r: number, c: Col, a = 1) => ell(cx, cy, r, r, c, a);
function rrect(x: number, y: number, w: number, h: number, r: number, c: Col, a = 1): void {
  fill(x, y, x + w, y + h, (qx, qy) => {
    const dx = Math.max(x + r - qx, 0, qx - (x + w - r));
    const dy = Math.max(y + r - qy, 0, qy - (y + h - r));
    return dx * dx + dy * dy <= r * r;
  }, c, a);
}
function poly(pts: [number, number][], c: Col, a = 1): void {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  fill(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => {
    let ins = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  }, c, a);
}
function capsule(x1: number, y1: number, x2: number, y2: number, w: number, c: Col, a = 1): void {
  const r = w / 2, dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
  fill(Math.min(x1, x2) - r, Math.min(y1, y2) - r, Math.max(x1, x2) + r, Math.max(y1, y2) + r,
    (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l2));
      const ex = x1 + t * dx - x, ey = y1 + t * dy - y;
      return ex * ex + ey * ey <= r * r;
    }, c, a);
}
function stroke(pts: [number, number][], w: number, c: Col, a = 1): void {
  for (let i = 0; i + 1 < pts.length; i++)
    capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, c, a);
}
// Smooth curve through points (quadratic segments via midpoint trick).
function curve(pts: [number, number][], w: number, c: Col, a = 1): void {
  const fine: [number, number][] = [pts[0]];
  for (let i = 1; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx2, cy2] = pts[i + 1];
    for (let t = 0.25; t <= 1; t += 0.25) {
      const mx = (ax + bx) / 2, my = (ay + by) / 2, nx = (bx + cx2) / 2, ny = (by + cy2) / 2;
      fine.push([(1 - t) * (1 - t) * mx + 2 * (1 - t) * t * bx + t * t * nx,
                 (1 - t) * (1 - t) * my + 2 * (1 - t) * t * by + t * t * ny]);
    }
  }
  fine.push(pts[pts.length - 1]);
  stroke(fine, w, c, a);
}
let seed = 20261227;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

// ------------------------------------------------------------- backdrop --
// Living-room wall at golden hour: warm gradient, low sun through blinds.
for (let y = 0; y < 640; y += 4) {
  const t = y / 640;
  rrect(0, y, OUT, 4.5, 0, [244 - 40 * t, 196 - 46 * t, 140 - 40 * t]);
}
// Big low sun disc dead centre — the duel is staged against it.
circ(512, 430, 252, C(0xf7b733), 0.5);
circ(512, 430, 216, C(0xf9c74f));
circ(512, 430, 216, C(0xffffff), 0.12);
// Window-blind shadows raking across the wall.
for (let i = 0; i < 9; i++)
  poly([[0, 60 + i * 74], [OUT, 6 + i * 74], [OUT, 30 + i * 74], [0, 84 + i * 74]],
    C(0x8a4b2a), 0.16);
// Sofa silhouette along the back, cushions and one arm each side.
rrect(-30, 486, 1084, 190, 46, C(0x6d4c5e));
rrect(-30, 486, 1084, 54, 46, C(0x7d5a6e));
for (const x of [196, 512, 828]) capsule(x, 510, x, 650, 7, C(0x593d4d), 0.8);
rrect(28, 528, 120, 148, 38, C(0x7d5a6e));
rrect(876, 528, 120, 148, 38, C(0x7d5a6e));
ell(300, 566, 76, 52, C(0xc96f4a), 1, -0.14);          // throw cushion
// Floorboards, then the rug: tonight's dusty main street.
rrect(0, 640, OUT, 384, 0, C(0x9a6a42));
for (let i = 0; i < 6; i++) capsule(0, 692 + i * 58, OUT, 692 + i * 58, 4, C(0x7d5433), 0.7);
ell(512, 836, 496, 168, C(0xa63d40));
ell(512, 836, 452, 146, C(0xb84a4e));
ell(512, 836, 392, 120, C(0xa63d40), 0.75);
for (let i = 0; i < 26; i++) {                          // rug fringe dashes
  const a = (i / 26) * Math.PI * 2;
  capsule(512 + Math.cos(a) * 452, 836 + Math.sin(a) * 146,
          512 + Math.cos(a) * 486, 836 + Math.sin(a) * 160, 5, C(0xe8d8b0), 0.8);
}
// Houseplant standing in for a cactus, far left.
rrect(56, 596, 76, 84, 10, C(0xb85c38));
rrect(48, 584, 92, 26, 8, C(0x9c4a2c));
capsule(94, 590, 94, 452, 30, C(0x3e7d4e));
capsule(94, 520, 52, 478, 22, C(0x3e7d4e));
capsule(52, 478, 52, 430, 22, C(0x3e7d4e));
capsule(94, 496, 138, 452, 22, C(0x478a57));
capsule(138, 452, 138, 404, 22, C(0x478a57));
for (let i = 0; i < 14; i++)                            // spines
  circ(60 + rnd() * 76, 420 + rnd() * 160, 2.6, C(0xd8e8c8), 0.9);

// ---------------------------------------------------------- the duelists --
// Long evening shadows stretching toward the viewer.
poly([[180, 800], [470, 800], [560, 1006], [210, 1006]], C(0x4a2430), 0.3);
poly([[700, 812], [806, 812], [900, 1006], [740, 1006]], C(0x4a2430), 0.3);

// --- Left: the sheriff. A round robot vacuum that skidded to a halt. ---
// Skid tracks in the rug pile and a fan of dust behind it.
for (const dy of [-26, 26])
  curve([[66, 806 + dy], [150, 792 + dy], [238, 788 + dy]], 9, C(0x7e2f33), 0.85);
for (let i = 0; i < 22; i++) {
  const a = Math.PI + (rnd() - 0.5) * 1.5, d = 120 + rnd() * 130;
  circ(322 + Math.cos(a) * d, 776 + Math.sin(a) * d * 0.42, 7 + rnd() * 17,
    C(0xe8c9a0), 0.34);
}
// Body: squat disc in three-quarter view, dark bumper, pale shell.
ell(330, 806, 196, 44, C(0x000000), 0.24);              // contact shadow
ell(330, 748, 192, 96, C(0x2e3440));                    // bumper band
ell(330, 726, 192, 96, C(0xe8ecf2));                    // shell
ell(330, 712, 168, 80, C(0xf4f7fb));
ell(330, 726, 192, 96, C(0x000000), 0);                 // (keeps painter honest)
curve([[150, 736], [330, 800], [510, 736]], 10, C(0xc9d2de)); // shell seam
// Dustbin window with its little haul of crumbs.
rrect(238, 742, 150, 44, 20, C(0x39424f));
for (let i = 0; i < 9; i++) circ(256 + rnd() * 116, 756 + rnd() * 20, 3.4, C(0xd8b878));
// Lidar turret, swivelled toward the sock like a gunslinger's gaze.
ell(392, 646, 62, 30, C(0xd5dce6));
rrect(334, 612, 116, 40, 18, C(0xeef2f8));
ell(392, 614, 58, 20, C(0xf8fafc));
rrect(420, 622, 44, 22, 10, C(0x22282f));               // sensor eye slit
circ(446, 633, 6, C(0xff5347));                         // one red, narrowed eye
circ(448, 631, 2.2, C(0xffffff));
// Angry LED brow on the shell front, aimed right at the sock.
stroke([[436, 692], [478, 704]], 11, C(0xff5347));
stroke([[436, 692], [478, 704]], 4, C(0xffb3ab));
// Sheriff star badge pinned to the shell.
{
  const star: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 13 : 30;
    star.push([252 + Math.cos(a) * r, 700 + Math.sin(a) * r * 0.82]);
  }
  poly(star, C(0xf2b134));
  circ(252, 700, 8, C(0xd9930d));
}
// Cowboy hat, tilted low over the turret. It means business.
ell(330, 604, 150, 34, C(0x8a5a33), 1, -0.1);           // brim
ell(330, 598, 150, 34, C(0xa06a3c), 1, -0.1);
poly([[258, 600], [276, 516], [330, 496], [386, 518], [404, 602]], C(0xa06a3c));
curve([[276, 528], [330, 556], [386, 530]], 16, C(0x8a5a33)); // crown crease
rrect(262, 578, 140, 24, 10, C(0x5d3a1e));              // hat band
circ(330, 590, 9, C(0xf2b134));
// Side brush fanned like fingers hovering over a holster, bristles twitching.
for (let i = 0; i < 7; i++) {
  const a = -0.5 + i * 0.24;
  capsule(512, 786, 512 + Math.cos(a) * 84, 786 + Math.sin(a) * 66, 8, C(0xf2b134));
}
circ(512, 786, 19, C(0x39424f));
circ(512, 786, 9, C(0xe8ecf2));
// One nervous sweat drop: even sheriffs get the shakes.
poly([[512, 606], [496, 644], [528, 644]], C(0x7fc4e8));
circ(512, 646, 16, C(0x7fc4e8));
circ(506, 640, 5, C(0xffffff), 0.85);

// --- Right: the outlaw. One striped sock, standing its ground. ----------
// It stands upright on its toe, cuff folded like a bandana, utterly calm.
ell(752, 824, 104, 26, C(0x000000), 0.24);
// Classic sock silhouette: tall leg, then the foot juts left at the base,
// toe pointed straight at the vacuum like a duellist's boot.
poly([[706, 818], [700, 520], [718, 452], [784, 452], [800, 540], [802, 818]],
  C(0xf3ead8));
ell(806, 756, 34, 58, C(0xf3ead8), 1, -0.15);           // heel bulge, right
rrect(612, 752, 196, 72, 34, C(0xf3ead8));              // foot, toe to the left
ell(640, 788, 42, 36, C(0xc0392b));                     // red toe cap
curve([[668, 756], [656, 788], [668, 820]], 6, C(0xd8cbb2)); // toe-cap seam
// Stripes: two red bands up the leg, the outlaw's colours.
poly([[696, 640], [804, 640], [806, 684], [698, 684]], C(0xc0392b));
poly([[695, 566], [803, 566], [804, 600], [696, 600]], C(0xc0392b));
// Ribbed cuff folded down at the top, knot of loose thread at the side.
rrect(696, 422, 112, 58, 18, C(0xe4d6bc));
for (let x = 712; x < 800; x += 15) capsule(x, 430, x, 472, 5, C(0xc9b896), 0.8);
curve([[816, 448], [852, 470], [846, 508]], 7, C(0xc0392b)); // loose thread
circ(846, 512, 7, C(0xc0392b));
// Face: half-lidded, unimpressed, staring the vacuum down. No fear here.
for (const ex of [726, 776]) {
  ell(ex, 522, 21, 24, C(0xffffff));
  circ(ex - 7, 528, 10, C(0x2b2118));                  // pupils locked left
  circ(ex - 10, 524, 3.4, C(0xffffff));
  poly([[ex - 23, 498], [ex + 23, 498], [ex + 23, 518], [ex - 23, 512]],
    C(0xf3ead8));                                       // heavy lids
}
stroke([[704, 492], [748, 502]], 9, C(0x8a7a5c));       // flat, bored brows
stroke([[756, 502], [798, 492]], 9, C(0x8a7a5c));
curve([[736, 572], [752, 566], [768, 572]], 7, C(0x8a7a5c)); // tiny smirk
ell(700, 556, 17, 10, C(0xe88a7a), 0.5);
ell(804, 556, 17, 10, C(0xe88a7a), 0.5);
// Arms crossed: two loose-thread arms folded tight. It will not be moved.
curve([[700, 636], [660, 676], [700, 706]], 17, C(0xe4d6bc));
curve([[806, 636], [848, 672], [808, 704]], 17, C(0xe4d6bc));
capsule(700, 700, 806, 664, 20, C(0xf3ead8));
capsule(806, 700, 700, 664, 20, C(0xeadfc6));
circ(700, 700, 15, C(0xf3ead8));
circ(806, 700, 15, C(0xf3ead8));
// A second, smaller sweat drop — on the vacuum's side of the rug only.
// (The sock, pointedly, is not sweating.)

// --- Centre: a dust bunny tumbleweed rolls between them. ----------------
ell(508, 936, 58, 13, C(0x000000), 0.2);
for (let i = 0; i < 46; i++) {
  const a = rnd() * Math.PI * 2, d = rnd() * 40;
  circ(508 + Math.cos(a) * d * 0.85, 892 + Math.sin(a) * d * 0.68, 8 + rnd() * 13,
    C(i % 3 ? 0xb8a888 : 0x9c8c70), 0.5);
}
for (let i = 0; i < 12; i++) {                          // stray hairs
  const a = rnd() * Math.PI * 2;
  capsule(508 + Math.cos(a) * 30, 892 + Math.sin(a) * 23,
          508 + Math.cos(a) * 50, 892 + Math.sin(a) * 38, 3, C(0x8a7a5c), 0.7);
}
curve([[392, 926], [442, 916], [478, 922]], 5, C(0xe8c9a0), 0.55); // its trail
// Dust motes hanging in the sunbeam; nobody moves. Nobody blinks.
for (let i = 0; i < 40; i++)
  circ(120 + rnd() * 784, 140 + rnd() * 560, 2 + rnd() * 3.4, C(0xfff2d0), 0.5);

// ------------------------------------------------------------- PNG out ---
function crc32(data: Uint8Array): number {
  let table = crc32.table;
  if (!table) {
    table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    crc32.table = table;
  }
  let crc = -1;
  for (let i = 0; i < data.length; i++)
    crc = (crc >>> 8) ^ table[(crc ^ data[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}
crc32.table = undefined as Int32Array | undefined;
function chunk(type: string, data: Uint8Array): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  out.set(data, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function encodePng(): Buffer {
  const raw = Buffer.alloc(OUT * (OUT * 4 + 1));
  for (let y = 0; y < OUT; y++) {
    const row = y * (OUT * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < OUT; x++) {
      let r = 0, g = 0, b = 0;
      for (let dy = 0; dy < SS; dy++)
        for (let dx = 0; dx < SS; dx++) {
          const i = ((y * SS + dy) * W + x * SS + dx) * 4;
          r += px[i]; g += px[i + 1]; b += px[i + 2];
        }
      const o = row + 1 + x * 4, n = SS * SS;
      raw[o] = r / n; raw[o + 1] = g / n; raw[o + 2] = b / n; raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(OUT, 0);
  ihdr.writeUInt32BE(OUT, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ]);
}
const dir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(dir, { recursive: true });
const png = encodePng();
writeFileSync(join(dir, "entry.png"), png);
console.log(`entry.png ${OUT}x${OUT} ${png.length} bytes -> ${join(dir, "entry.png")}`);
