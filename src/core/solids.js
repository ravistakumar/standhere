// The shapes, and what a straight line of sight hits first. Units are centimetres: x to the right, y away from you, z up.
import { strokes } from "./font.js";
const RAD = Math.PI / 180;
const PLANES = {
  box: [[1, 0, 0, 0.5], [-1, 0, 0, 0.5], [0, 1, 0, 0.5], [0, -1, 0, 0.5], [0, 0, 1, 0.5], [0, 0, -1, 0.5]],
  roof: [[1, 0, 0, 0.5], [-1, 0, 0, 0.5], [0, 1, 0.5, 0.25], [0, -1, 0.5, 0.25], [0, 0, -1, 0.5]],
  pyramid: [[1, 0, 0.5, 0.25], [-1, 0, 0.5, 0.25], [0, 1, 0.5, 0.25], [0, -1, 0.5, 0.25], [0, 0, -1, 0.5]],
};
const mul = (a, b) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]));
function turned(turn, tilt, lean) { // local to world
  const [a, b, c] = [turn * RAD, tilt * RAD, lean * RAD], [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  return mul([[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]], mul([[1, 0, 0], [0, cb, -sb], [0, sb, cb]], [[cc, 0, sc], [0, 1, 0], [-sc, 0, cc]]));
}
const solid = (id, kind, center, size, W, look) => ({ id, kind, c: center, s: size, W, look, far: Math.sqrt(size[0] ** 2 + size[1] ** 2 + size[2] ** 2) / 2 });

// Turns the parts of a recipe into solids, scaled and moved to where they belong on the paper.
export function compile(recipe, scale = 1, dx = 0, dy = 0) {
  const solids = [];
  recipe.parts.forEach((p, id) => {
    const { count, step, turn: spin } = p.repeat ?? { count: 1, step: [0, 0, 0], turn: 0 };
    for (let i = 0; i < count; i++) {
      const W = turned(p.turn + spin * i, p.tilt, p.lean), base = [0, 1, 2].map((k) => p.at[k] + step[k] * i), size = p.size;
      const put = (kind, local, dims, w = W) => { // local is measured from the middle of the part
        const o = [0, 1, 2].map((k) => base[k] + (k === 2 ? size[2] / 2 : 0) + W[k][0] * local[0] + W[k][1] * local[1] + W[k][2] * local[2]);
        solids.push(solid(id, kind, [o[0] * scale + dx, o[1] * scale + dy, o[2] * scale], dims.map((v) => v * scale), w, p));
      };
      if (p.shape !== "word") put(p.shape, [0, 0, 0], size);
      else for (const s of strokes(p.text, size[0], size[2])) { // letters are bars with round ends
        const [x1, z1, x2, z2] = s.line, long = Math.hypot(x2 - x1, z2 - z1), turnY = turned(0, 0, -Math.atan2(z2 - z1, x2 - x1) / RAD);
        if (long > 0) put("box", [(x1 + x2) / 2, 0, (z1 + z2) / 2], [long, size[1], s.thick], mul(W, turnY));
        for (const [x, z] of long > 0 ? [[x1, z1], [x2, z2]] : [[x1, z1]]) put("cylinder", [x, 0, z], [s.thick, s.thick, size[1]], mul(W, turned(0, 90, 0)));
      }
    }
  });
  return solids;
}

// The nearest place where the line o + t·d enters a solid. Leaves the normal and the spot in `at`, measured in the solid's own directions.
export const at = { n: [0, 0, 0], p: [0, 0, 0], inside: false };
export function hit(S, ox, oy, oz, dx, dy, dz, tMin = 1e-6) {
  const X = ox - S.c[0], Y = oy - S.c[1], Z = oz - S.c[2], dd = dx * dx + dy * dy + dz * dz, b0 = X * dx + Y * dy + Z * dz;
  if (X * X + Y * Y + Z * Z - (b0 * b0) / dd > S.far * S.far) return Infinity;
  const { W, s } = S, ax = (W[0][0] * X + W[1][0] * Y + W[2][0] * Z) / s[0], ay = (W[0][1] * X + W[1][1] * Y + W[2][1] * Z) / s[1], az = (W[0][2] * X + W[1][2] * Y + W[2][2] * Z) / s[2];
  const bx = (W[0][0] * dx + W[1][0] * dy + W[2][0] * dz) / s[0], by = (W[0][1] * dx + W[1][1] * dy + W[2][1] * dz) / s[1], bz = (W[0][2] * dx + W[1][2] * dy + W[2][2] * dz) / s[2];
  let t = Infinity, nx = 0, ny = 0, nz = 0, inside = false;
  const planes = PLANES[S.kind];
  if (planes) {
    let enter = -Infinity, leave = Infinity, best = null;
    for (const q of planes) { const den = q[0] * bx + q[1] * by + q[2] * bz, num = q[3] - (q[0] * ax + q[1] * ay + q[2] * az); if (Math.abs(den) < 1e-12) { if (num < 0) return Infinity; continue; } const u = num / den; if (den < 0) { if (u > enter) { enter = u; best = q; } } else if (u < leave) leave = u; }
    if (enter > leave || enter < tMin || !best) return Infinity; t = enter; [nx, ny, nz] = best;
  } else if (S.kind === "ball") {
    const A = bx * bx + by * by + bz * bz, B = ax * bx + ay * by + az * bz, D = B * B - A * (ax * ax + ay * ay + az * az - 0.25); if (D < 0) return Infinity;
    t = (-B - Math.sqrt(D)) / A; if (t < tMin) return Infinity; nx = ax + t * bx; ny = ay + t * by; nz = az + t * bz;
  } else { // cylinder, cup and cone
    const cone = S.kind === "cone", k = cone ? 0.25 : 0, h = 0.5 - az, A = bx * bx + by * by - k * bz * bz, B = ax * bx + ay * by + k * h * bz, C = ax * ax + ay * ay - (cone ? k * h * h : 0.25), D = B * B - A * C;
    if (D >= 0 && Math.abs(A) > 1e-12) for (const u of [(-B - Math.sqrt(D)) / A, (-B + Math.sqrt(D)) / A]) { const z = az + u * bz; if (u >= tMin && u < t && z >= -0.5 && z <= 0.5) { const x = ax + u * bx, y = ay + u * by; if (x * bx + y * by + (cone ? 0.25 * (0.5 - z) * bz : 0) < 0) { t = u; nx = x; ny = y; nz = cone ? 0.25 * (0.5 - z) : 0; } } }
    if (Math.abs(bz) > 1e-12) for (const cap of cone ? [-0.5] : [-0.5, 0.5]) { const u = (cap - az) / bz; if (u < tMin || u >= t || cap * bz > 0) continue; const x = ax + u * bx, y = ay + u * by; if (x * x + y * y > 0.25) continue; t = u; nx = ny = 0; nz = cap * 2; inside = S.kind === "cup" && cap > 0 && x * x + y * y < 0.185; }
    if (inside) { // looking into a cup: its far wall, or what it is filled with
      const level = S.look.filled ? 0.28 : -0.42, down = (level - az) / bz, D2 = Math.max(0, (ax * bx + ay * by) ** 2 - (bx * bx + by * by) * (ax * ax + ay * ay - 0.185)), wall = (-(ax * bx + ay * by) + Math.sqrt(D2)) / (bx * bx + by * by || 1e-12);
      if (wall < down) { t = wall; nx = -(ax + t * bx); ny = -(ay + t * by); nz = 0; inside = "wall"; } else { t = down; nx = ny = 0; nz = 1; inside = "floor"; }
    }
  }
  if (t === Infinity) return t;
  const lx = nx / s[0], ly = ny / s[1], lz = nz / s[2], x = W[0][0] * lx + W[0][1] * ly + W[0][2] * lz, y = W[1][0] * lx + W[1][1] * ly + W[1][2] * lz, z = W[2][0] * lx + W[2][1] * ly + W[2][2] * lz, len = Math.sqrt(x * x + y * y + z * z) || 1;
  at.n[0] = x / len; at.n[1] = y / len; at.n[2] = z / len; at.p[0] = (ax + t * bx) * s[0]; at.p[1] = (ay + t * by) * s[1]; at.p[2] = (az + t * bz) * s[2]; at.inside = inside;
  return t;
}
// Is a point inside a solid, or within `slack` centimetres of it?
export function holds(S, p, slack = 0) {
  const X = p[0] - S.c[0], Y = p[1] - S.c[1], Z = p[2] - S.c[2], { W, s } = S, q = [0, 1, 2].map((k) => (W[0][k] * X + W[1][k] * Y + W[2][k] * Z) / (s[k] + 2 * slack));
  if (PLANES[S.kind]) return PLANES[S.kind].every((n) => n[0] * q[0] + n[1] * q[1] + n[2] * q[2] <= n[3] + 1e-9);
  if (S.kind === "ball") return q[0] ** 2 + q[1] ** 2 + q[2] ** 2 <= 0.25;
  const r2 = q[0] ** 2 + q[1] ** 2, reach = S.kind === "cone" ? 0.5 * (0.5 - q[2]) : 0.5; return Math.abs(q[2]) <= 0.5 && r2 <= reach * reach + 1e-9;
}
// Points spread over the surface of a solid.
export function skin(S, n = 5) {
  const out = [], put = (x, y, z) => out.push([0, 1, 2].map((k) => S.c[k] + S.W[k][0] * x * S.s[0] + S.W[k][1] * y * S.s[1] + S.W[k][2] * z * S.s[2]));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const u = i / n - 0.5, v = j / n - 0.5;
    if (S.kind === "box") { for (const e of [-0.5, 0.5]) { put(u, v, e); put(u, e, v); put(e, u, v); } }
    else if (S.kind === "roof" || S.kind === "pyramid") { const r = 0.5 - v, m = S.kind === "roof" ? 1 : r; put(u * m, 0.5 * r, v); put(u * m, -0.5 * r, v); put(0.5 * m, u * r, v); put(-0.5 * m, u * r, v); put(u, v, -0.5); }
    else { const a = (i / (n + 1)) * 2 * Math.PI, c = Math.cos(a) / 2, q = Math.sin(a) / 2; if (S.kind === "ball") { const b = v * Math.PI; put(c * Math.cos(b), q * Math.cos(b), Math.sin(b) / 2); } else { const r = S.kind === "cone" ? 0.5 - v : 1; put(c * r, q * r, v); put(c * (v + 0.5), q * (v + 0.5), -0.5); if (S.kind !== "cone") put(c * (v + 0.5), q * (v + 0.5), 0.5); } }
  }
  return out;
}
