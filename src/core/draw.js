// Draws a scene the way it has to be printed. For every dot on the paper it asks: standing at the right spot, what would I see through here?
import { compile, hit, at, skin } from "./solids.js";

export const PAPER = [21, 29.7];
export const EYE = [0, -21, 30]; // where to look from: 21 cm in front of the paper and 30 cm above the table
const ROOM = { side: 9.4, near: 3.2, far: 26.6 }; // the part of the paper that every printer can reach
export const project = (p) => { const k = EYE[2] / (EYE[2] - p[2]); return [EYE[0] + (p[0] - EYE[0]) * k, EYE[1] + (p[1] - EYE[1]) * k]; };

// Finds the largest size and the best place at which the whole scene still fits on the paper.
export function fit(recipe) {
  const points = compile(recipe).flatMap((s) => skin(s, 4)).filter((p) => p[2] > -0.01);
  for (const h of recipe.holes) for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) points.push([h.at[0] + a * h.size[0], h.at[1] + b * h.size[1], 0]);
  if (!points.length) return { scale: 1, dx: 0, dy: 12 };
  const place = (s) => {
    let dx = 0, dy = 0, box; if (Math.max(...points.map((p) => p[2])) * s > 17) return null;
    for (let i = 0; i < 12; i++) { const q = points.map((p) => project([p[0] * s + dx, p[1] * s + dy, p[2] * s])); box = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of q) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); } dx -= (box[0] + box[2]) / 2; dy -= box[1] - ROOM.near; }
    return box[2] - box[0] <= ROOM.side * 2 && box[3] - box[1] <= ROOM.far - ROOM.near ? { scale: s, dx, dy, spare: ROOM.far - ROOM.near - (box[3] - box[1]) } : null;
  };
  let lo = 0.02, hi = 8; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (place(m)) lo = m; else hi = m; }
  const best = place(lo) ?? { scale: lo, dx: 0, dy: 8, spare: 0 }; return { ...best, dy: best.dy + Math.min(3, best.spare * 0.35) };
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), INK = [0.1, 0.09, 0.14];
const LIGHT = (() => { const v = [-0.6, -0.78, 1], l = Math.hypot(...v); return v.map((x) => x / l); })();
const mod = (a, b) => ((a % b) + b) % b;
function pattern(kind, x, y, z, n, scale) { // is this spot painted in the second colour? n says which way the surface faces
  const size = 1.1 * scale, [u, v] = Math.abs(n[2]) > 0.8 ? [x, y] : Math.abs(n[0]) > Math.abs(n[1]) ? [y, z] : [x, z];
  if (kind === "stripes") return mod(v, size) < size / 2;
  if (kind === "bars") return mod(u, size) < size / 2;
  if (kind === "checks") return mod(Math.floor(u / size) + Math.floor(v / size), 2) === 1;
  if (kind === "bricks") { const row = Math.floor(v / (size * 0.6)); return mod(v, size * 0.6) < size * 0.09 || mod(u + (row % 2) * size * 0.6, size * 1.2) < size * 0.09; }
  if (kind === "dots") { const a = mod(u, size) - size / 2, b = mod(v, size) - size / 2; return a * a + b * b < size * size * 0.09; }
  return false;
}
const inHole = (h, x, y) => { const a = (x - h.x) / h.w, b = (y - h.y) / h.d; return h.round ? a * a + b * b < 0.25 : Math.abs(a) < 0.5 && Math.abs(b) < 0.5; };

export function stage(recipe) { // everything that is needed to look at the scene
  const f = fit(recipe), solids = compile(recipe, f.scale, f.dx, f.dy), holes = recipe.holes.map((h, i) => ({ id: 500 + i, x: h.at[0] * f.scale + f.dx, y: h.at[1] * f.scale + f.dy, w: h.size[0] * f.scale, d: h.size[1] * f.scale, deep: h.depth * f.scale, round: h.shape === "round", wall: rgb(h.color), floor: rgb(h.floor), second: rgb(h.pattern_color), pattern: h.pattern }));
  for (const s of solids) { s.color = rgb(s.look.color); s.second = rgb(s.look.pattern_color); s.fill = s.look.filled ? rgb(s.look.filled) : null; const q = corners(s); s.view = around(q.map(project)); s.shade = around(q.map((p) => [p[0] - (p[2] * LIGHT[0]) / LIGHT[2], p[1] - (p[2] * LIGHT[1]) / LIGHT[2]])); } // which part of the paper it covers, and which part it shades
  return { recipe, fit: f, solids, holes, paper: rgb(recipe.paper_color) };
}
function lit(st, x, y, z) { // does the light reach this point?
  const [dx, dy, dz] = LIGHT;
  if (z < -0.01) { const k = -z / dz, h = st.holes.find((q) => inHole(q, x, y)); if (!h || !inHole(h, x + dx * k, y + dy * k)) return 0; }
  const u = x - (z * dx) / dz, v = y - (z * dy) / dz;
  for (const s of st.solids) if (u > s.shade[0] && u < s.shade[2] && v > s.shade[1] && v < s.shade[3] && hit(s, x, y, z, dx, dy, dz, 1e-3) < Infinity) return 0;
  return 1;
}
const around = (points) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of points) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
const corners = (s) => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [0, 1, 2].map((k) => s.c[k] + (s.W[k][0] * a * s.s[0] + s.W[k][1] * b * s.s[1] + s.W[k][2] * c * s.s[2]) * 0.505))));
// What is seen along the line from the eye through (px, py) on the paper. Fills `out` with colour, part and direction of the surface.
export function see(st, px, py, out) {
  const [ex, ey, ez] = EYE, dx = px - ex, dy = py - ey, dz = -ez, hole = st.holes.find((h) => inHole(h, px, py)); let t = hole ? 9 : 1, S = null, n = [0, 0, 1], spot = null, inside = false;
  for (const s of st.solids) { if (px < s.view[0] || px > s.view[2] || py < s.view[1] || py > s.view[3]) continue; const u = hit(s, ex, ey, ez, dx, dy, dz); if (u < t) { t = u; S = s; n = [...at.n]; spot = [...at.p]; inside = at.inside; } }
  let color, id, light = 1;
  if (hole) { // the walls and the floor of a hole
    let u = 1 + hole.deep / ez, m = [0, 0, 1], floor = true; const ax = px - hole.x, ay = py - hole.y;
    if (hole.round) { const A = (dx / hole.w) ** 2 + (dy / hole.d) ** 2, B = (ax * dx) / hole.w ** 2 + (ay * dy) / hole.d ** 2, C = (ax / hole.w) ** 2 + (ay / hole.d) ** 2 - 0.25, k = 1 + (-B + Math.sqrt(Math.max(0, B * B - A * C))) / (A || 1e-12); if (k < u) { u = k; floor = false; const X = -(ax + (k - 1) * dx) / hole.w ** 2, Y = -(ay + (k - 1) * dy) / hole.d ** 2, l = Math.hypot(X, Y); m = [X / l, Y / l, 0]; } }
    else for (const [q, d, w, i] of [[ax, dx, hole.w, 0], [ay, dy, hole.d, 1]]) if (d) { const k = 1 + ((d > 0 ? w / 2 : -w / 2) - q) / d; if (k < u) { u = k; floor = false; m = [0, 0, 0]; m[i] = d > 0 ? -1 : 1; } }
    if (u < t) { t = u; S = null; n = m; const z = ez + dz * t, x = ex + dx * t, y = ey + dy * t; id = hole.id; color = floor ? hole.floor : hole.pattern !== "none" && pattern(hole.pattern, hole.round ? Math.atan2(y - hole.y, x - hole.x) * hole.w / 2 : x, hole.round ? 0 : y, z, hole.round ? [0, 1, 0] : m, st.fit.scale) ? hole.second : hole.wall; light = 1 - 0.55 * Math.min(1, -z / Math.max(hole.deep, 0.1)); }
  }
  const x = ex + dx * t, y = ey + dy * t, z = ez + dz * t;
  if (S) { id = S.id; color = inside === "floor" && S.fill ? S.fill : S.look.pattern !== "none" && !inside && pattern(S.look.pattern, spot[0], spot[1], spot[2], (() => { const a = [0, 1, 2].map((k) => S.W[0][k] * n[0] + S.W[1][k] * n[1] + S.W[2][k] * n[2]); return a; })(), st.fit.scale) ? S.second : S.color; if (inside) id += 1000; }
  if (color) {
    const face = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2], sun = face > 0 ? face * lit(st, x + n[0] * 0.02, y + n[1] * 0.02, z + n[2] * 0.02) : 0, k = (0.54 + 0.1 * n[2] - 0.08 * n[0] + 0.52 * sun) * (S && z < 0 ? 0.8 : light);
    for (let i = 0; i < 3; i++) out.c[i] = Math.min(1, color[i] * k + (i === 2 ? 0.02 : 0)); out.id = id; out.n = n; out.z = z; return out;
  }
  const p = st.recipe.paper; let q = st.paper, a = 0; // plain paper, its lines, and the shadow on it
  if (p === "grid" && (mod(px + 0.5, 1) < 0.045 || mod(py, 1) < 0.045)) a = 0.4; if (p === "lines" && mod(py, 0.8) < 0.04) a = 0.5;
  const line = [0.45, 0.62, 0.86]; for (let i = 0; i < 3; i++) out.c[i] = q[i] * (1 - a) + line[i] * a; if (p === "lines" && Math.abs(px + 8) < 0.025) { out.c[0] = 0.9; out.c[1] = out.c[2] = 0.45; }
  out.sun = lit(st, px, py, 0);
  out.id = -1; out.n = [0, 0, 1]; out.z = 0; return out;
}

// Draws the whole sheet. Yields after every row, so a page can stay responsive. Row 0 is the far edge of the paper.
export function* draw(st, width) {
  const w = width, h = Math.round((width * PAPER[1]) / PAPER[0]), cm = w / PAPER[0], data = new Uint8ClampedArray(w * h * 4), ids = new Int16Array(w * h), nor = new Float32Array(w * h * 3), out = { c: [0, 0, 0], id: 0, n: null, z: 0 }, seen = new Map(), sun = new Float32Array(w * h).fill(-1);
  const X = (i) => (i + 0.5) / cm - PAPER[0] / 2, Y = (j) => PAPER[1] - (j + 0.5) / cm;
  for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) { const k = j * w + i; see(st, X(i), Y(j), out); ids[k] = out.id; if (out.id < 0) sun[k] = out.sun; nor.set(out.n, k * 3); for (let c = 0; c < 3; c++) data[k * 4 + c] = out.c[c] * 255; data[k * 4 + 3] = 255; seen.set(out.id % 1000, (seen.get(out.id % 1000) ?? 0) + 1); } yield j / h; }
  soften(sun, w, h, Math.max(1, Math.round(cm * 0.16)));
  for (let k = 0; k < w * h; k++) if (sun[k] >= 0) for (let c = 0; c < 3; c++) data[k * 4 + c] *= (c === 2 ? 0.7 : 0.62) + (c === 2 ? 0.3 : 0.38) * sun[k];
  // ink along the edges
  const r = Math.max(1, Math.round(cm * 0.022)), edge = new Uint8Array(w * h);
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const k = j * w + i; for (const m of [k + 1, k + w]) if (ids[k] !== ids[m] || (ids[k] >= 0 && nor[k * 3] * nor[m * 3] + nor[k * 3 + 1] * nor[m * 3 + 1] + nor[k * 3 + 2] * nor[m * 3 + 2] < 0.8)) edge[k] = 1; }
  const ink = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (edge[j * w + i]) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + 0.5 && j + b >= 0 && j + b < h && i + a >= 0 && i + a < w) ink[(j + b) * w + i + a] = 1;
  for (let k = 0; k < w * h; k++) if (ink[k]) for (let c = 0; c < 3; c++) data[k * 4 + c] = data[k * 4 + c] * 0.12 + INK[c] * 255 * 0.88;
  const cut = scissors(st, ids, w, h, cm); if (cut) for (let k = 0; k < w * h; k++) { if (cut.away[k] > cut.margin) data[k * 4 + 3] = 0; }
  return { width: w, height: h, data, ids, seen, cut: cut ? { away: cut.away, margin: cut.margin, y: cut.y } : null };
}
function soften(sun, w, h, r) { // blurs the shadow on the paper, without letting it creep over the drawing
  for (let turn = 0; turn < 2; turn++) for (const [n, m, a, b] of [[h, w, w, 1], [w, h, 1, w]]) for (let j = 0; j < n; j++) {
    const row = new Float32Array(m); let sum = 0, count = 0; for (let i = 0; i < m; i++) row[i] = sun[j * a + i * b];
    for (let i = -r; i < m; i++) { const add = i + r, drop = i - r - 1; if (add < m && row[add] >= 0) { sum += row[add]; count++; } if (drop >= 0 && row[drop] >= 0) { sum -= row[drop]; count--; } if (i >= 0 && row[i] >= 0) sun[j * a + i * b] = Math.max(0, sum / count); }
  }
}
// Cutting off the paper behind the scene makes tall things stick out over the edge. Only if they all stay attached.
function scissors(st, ids, w, h, cm) {
  if (!st.recipe.cut || !st.solids.length) return null;
  const feet = st.solids.flatMap((s) => skin(s, 3)), back = Math.max(...feet.filter((p) => p[2] < 0.6 * st.fit.scale + 0.2).map((p) => p[1]), ...st.holes.map((q) => q.y + q.d / 2), 0) + 1.2, top = Math.max(...feet.map((p) => project(p)[1])); if (!(top > back + 2.5) || back < 4) return null;
  const row = Math.round((PAPER[1] - back) * cm), margin = cm * 0.2, away = new Float32Array(w * h).fill(1e6); if (row <= 0) return null;
  for (let k = 0; k < w * h; k++) if (k >= row * w || ids[k] >= 0) away[k] = 0;
  const near = (k, m, d) => { if (away[m] + d < away[k]) away[k] = away[m] + d; }; // distance to the drawing, in two sweeps
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; if (i) near(k, k - 1, 1); if (j) { near(k, k - w, 1); if (i) near(k, k - w - 1, 1.414); if (i < w - 1) near(k, k - w + 1, 1.414); } }
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { const k = j * w + i; if (i < w - 1) near(k, k + 1, 1); if (j < h - 1) { near(k, k + w, 1); if (i < w - 1) near(k, k + w + 1, 1.414); if (i) near(k, k + w - 1, 1.414); } }
  const joined = new Uint8Array(w * h), stack = []; for (let i = 0; i < w; i++) { stack.push(row * w + i); joined[row * w + i] = 1; }
  while (stack.length) { const k = stack.pop(), i = k % w; for (const [m, ok] of [[k - w, k >= w], [k + 1, i < w - 1], [k - 1, i > 0], [k + w, k + w < row * w]]) if (ok && !joined[m] && away[m] <= margin) { joined[m] = 1; stack.push(m); } }
  for (let k = 0; k < row * w; k++) if (ids[k] >= 0 && !joined[k]) return null;
  return { away, margin, y: back };
}
export function drawNow(st, width) { const g = draw(st, width); for (;;) { const { done, value } = g.next(); if (done) return value; } }

// A photo of the sheet on a table, from any place. Used to show an AI what its drawing looks like.
export function photo(sheet, width, height, eye = EYE, aim = [0, 10, 0], zoom = 1.25) {
  const out = new Uint8ClampedArray(width * height * 4), sub = (a, b) => a.map((v, i) => v - b[i]), unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = unit(sub(aim, eye)), r = unit(cross(f, [0, 0, 1])), u = cross(r, f), cm = sheet.width / PAPER[0];
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const a = ((i + 0.5) / width - 0.5) * (width / height) / zoom, b = (0.5 - (j + 0.5) / height) / zoom, d = [0, 1, 2].map((k) => f[k] + r[k] * a + u[k] * b), k = (j * width + i) * 4, t = d[2] < 0 ? -eye[2] / d[2] : Infinity; let c = [36, 71, 201];
    if (t < 1e4) { const x = Math.floor((eye[0] + d[0] * t + PAPER[0] / 2) * cm), y = Math.floor((PAPER[1] - eye[1] - d[1] * t) * cm); if (x >= 0 && y >= 0 && x < sheet.width && y < sheet.height) { const m = (y * sheet.width + x) * 4; if (sheet.data[m + 3]) c = sheet.data.subarray(m, m + 3); } }
    out[k] = c[0]; out[k + 1] = c[1]; out[k + 2] = c[2]; out[k + 3] = 255;
  }
  return { width, height, data: out };
}
