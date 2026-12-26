// Somebody's name that stands up off the paper, with friends sitting on it and a message for whoever finds the spot.
import { PALS } from "./pals.js";
import { LETTERS, strokes, wide } from "./font.js";
import { parseRecipe } from "./recipe.js";
export const MOST = { to: 12, by: 20, note: 120, pals: 3 };
export const PAINTS = { party: ["#ff5d8f", "#ffb703", "#2ec4b6", "#5b7cfa", "#a06cf0"], sun: ["#ffb703", "#fb8500"], pink: ["#ff5d8f", "#ff97b7"], mint: ["#19b394", "#57d3b3"], snow: ["#ffffff", "#dde5ff"], red: ["#e63946", "#ff7a68"] };
export const SHEETS = { grid: ["grid", "#ffffff"], lines: ["lines", "#ffffff"], plain: ["blank", "#ffffff"], cream: ["blank", "#fff1d0"], rose: ["blank", "#ffdbe6"], mint: ["grid", "#d9f5e6"] };
const neat = (v, most) => [...String(v ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g, " ").replace(/ +/g, " ").trim()].slice(0, most).join("").trim();
export const spelled = (v) => [...neat(v, MOST.to).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")].filter((c) => c === " " || LETTERS.includes(c)).slice(0, MOST.to).join("").trim();
// Whatever a link says, this makes something that can stand.
export function clean(d) {
  const o = d && typeof d === "object" ? d : {}; return { to: neat(o.to, MOST.to), by: neat(o.by, MOST.by), note: neat(o.note, MOST.note), pals: (Array.isArray(o.pals) ? o.pals : []).filter((p) => typeof p === "string" && Object.hasOwn(PALS, p)).slice(0, MOST.pals), paint: typeof o.paint === "string" && Object.hasOwn(PAINTS, o.paint) ? o.paint : "party", sheet: typeof o.sheet === "string" && Object.hasOwn(SHEETS, o.sheet) ? o.sheet : "grid" };
}
const GAP = 2.1, Y = 6; // as in font.js, so letters that stand alone line up like a word
export function design(input) {
  const d = clean(input), word = spelled(d.to), chars = [...word], total = chars.reduce((a, c) => a + (c === " " ? 1.6 : wide(c)) + GAP, -GAP), n = chars.length, high = n > 7 ? 4.4 : n > 4 ? 5.2 : 6, sx = n ? Math.min(high / 7.1, 17 / (total + 1.1)) : 1, parts = [], seats = [];
  let x = -total / 2, k = 0;
  for (const c of chars) {
    const w = c === " " ? 1.6 : wide(c), size = [(w + 1.1) * sx, 1.7, high], mid = (x + w / 2) * sx;
    if (c !== " ") {
      parts.push({ name: `letter ${++k}`, shape: "word", text: c, size, at: [mid, Y, 0], color: PAINTS[d.paint][(k - 1) % PAINTS[d.paint].length], floats: "-'".includes(c) });
      // The best seat on a letter is its highest point, as near to the middle as there is one.
      const tops = strokes(c, size[0], high).flatMap((s) => { const [x1, z1, x2, z2] = s.line; return [[x1, z1], [x2, z2], [(x1 + x2) / 2, (z1 + z2) / 2]].map(([a, z]) => ({ x: mid + a, z: z + high / 2 + s.thick / 2, off: Math.abs(a) })); }), top = Math.max(...tops.map((t) => t.z));
      if (!"-'.".includes(c) || !/[^-'. ]/.test(word)) seats.push(tops.filter((t) => t.z > top - 0.05).sort((a, b) => a.off - b.off)[0]);
    }
    x += w + GAP;
  }
  const big = !n ? 1.6 : n > 7 ? 0.72 : 0.85, m = d.pals.length, room = 3 * big, spots = [];
  // Friends share the letters: the first one at the start, the last one at the end. On a short name some stand beside it.
  if (!n) for (let i = 0; i < m; i++) spots.push({ x: (i - (m - 1) / 2) * 3.6 * big, z: 0, y: Y });
  else {
    const order = m === 1 ? [n === 1 ? 0 : seats.length - 1] : m === 2 ? [0, seats.length - 1] : [0, Math.floor((seats.length - 1) / 2), seats.length - 1], half = (total / 2 + 0.55) * sx;
    for (const s of order) { const q = seats[s]; if (spots.every((p) => p.z === 0 || Math.abs(p.x - q.x) >= room)) spots.push({ x: q.x, z: q.z - 0.22, y: Y }); else spots.push({ x: (spots.some((p) => p.z === 0) ? -1 : 1) * (half + room * 0.62), z: 0, y: Y }); }
  }
  d.pals.forEach((p, i) => { const s = spots[i]; PALS[p][1].forEach((q, j) => parts.push({ ...q, name: `${p} ${i + 1}, piece ${j + 1}`, size: q.size.map((v) => v * big), at: [s.x + q.at[0] * big, s.y + q.at[1] * big, s.z + q.at[2] * big], ...(q.repeat ? { repeat: { ...q.repeat, step: q.repeat.step.map((v) => v * big) } } : {}) })); });
  if (!parts.length) return design({ ...d, pals: ["fox"] });
  return { made: d, recipe: parseRecipe({ name: d.to || "For you", line: d.note, paper: SHEETS[d.sheet][0], paper_color: SHEETS[d.sheet][1], parts }) };
}
export const hello = (d) => `${d.to ? `${d.to}, ` : ""}${d.by || (d.to ? "somebody" : "Somebody")} drew you something.`;
export const SAMPLE = { to: "Maya", by: "Dad", note: "You found it! I'm so proud of you.", pals: ["fox", "bunny"], paint: "party", sheet: "grid" };
