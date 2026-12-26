// Reads what a chatbot wrote and turns it into a clean scene, or a list of things to fix.
import { LETTERS } from "./font.js";
export class RecipeError extends Error { constructor(problems) { super(problems.join("\n")); this.problems = problems; } }
const COLOR = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
export const SHAPES = ["box", "cylinder", "cone", "ball", "roof", "pyramid", "cup", "word"];
export const PATTERNS = ["none", "stripes", "bars", "checks", "bricks", "dots"];
export const PAPERS = ["grid", "lines", "blank"];

// Every whole { ... } in the text, newest first: a copied chat starts with the request, and the example in it is not the answer.
// Small ones are left out, because an AI may quote a piece of its recipe afterwards. An object that never ends means the answer was cut off.
function objects(text) {
  const all = []; let start = -1, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (depth && c === '"') quoted = true;
    else if (c === "{") { if (depth || /^\{\s*["\u201c\u201d]/.test(text.slice(i, i + 80))) { if (!depth++) start = i; } }
    else if (c === "}" && depth && !--depth) all.push(text.slice(start, i + 1));
  }
  const keys = (t) => { try { return Object.keys(JSON.parse(t)); } catch { return []; } }, most = all.reduce((a, t) => (t.length > a.length ? t : a), ""), like = keys(most);
  return { whole: all.filter((t) => t.length > most.length * 0.3 || keys(t).filter((k) => like.includes(k)).length > 2).reverse(), cut: depth > 0 && all.length > 0 && text.length - start > 40 };
}
function readJson(input) {
  if (input && typeof input === "object") return input;
  const text = String(input ?? "");
  if (text.length > 200000) throw new RecipeError(["That is far too long to be a drawing."]);
  const { whole, cut } = objects(text), tries = [text, ...(cut ? [] : [...whole, ...[...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((m) => m[1]).reverse(), text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)])];
  for (const t of tries) for (const fix of [(x) => x, (x) => x.replace(/[\u201c\u201d]/g, '"').replace(/,(\s*[}\]])/g, "$1")]) {
    try { const v = JSON.parse(fix(t.trim())); if (v && typeof v === "object") return v; } catch { /* try the next one */ }
  }
  throw new RecipeError([text.includes("{") ? "The answer is cut off or has a typing mistake in it. Ask your AI to send the whole recipe again as one JSON code block." : "There is no drawing in this text. Copy your AI's whole answer, with the part between { and }."]);
}
const text = (v, max) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, max) : "");

export function parseRecipe(input) {
  const raw = readJson(input), problems = [], obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
  const num = (v, what, min, max, usual) => { if (v === undefined || v === null) return usual; const n = Number(v); if (!Number.isFinite(n) || typeof v === "object") { problems.push(`${what} should be a number.`); return usual; } return Math.round(Math.min(max, Math.max(min, n)) * 1000) / 1000; };
  const list = (v, what, n, min, max, usual) => { if (v === undefined || v === null) return [...usual]; if (!Array.isArray(v) || v.length !== n) { problems.push(`${what} should be a list of ${n} numbers.`); return [...usual]; } return v.map((x, i) => num(x, what, min, max, usual[i])); };
  const color = (v, what, usual) => { if (v === undefined || v === null) return usual; if (COLOR(v)) return v.toLowerCase(); problems.push(`${what} should look like "#e09f3e".`); return usual; };
  const one = (v, what, all, usual) => { if (v === undefined || v === null) return usual; const t = text(v, 20).toLowerCase(); if (all.includes(t)) return t; problems.push(`${what} should be one of: ${all.join(", ")}.`); return usual; };
  const recipe = { name: text(raw.name, 40) || "Something on paper", line: text(raw.line, 120), paper: one(raw.paper, '"paper"', PAPERS, "grid"), paper_color: color(raw.paper_color, '"paper_color"', "#ffffff"), cut: raw.cut !== false, parts: [], holes: [] };
  const many = (key, most) => { const l = raw[key] ?? []; if (!Array.isArray(l)) { problems.push(`"${key}" should be a list.`); return []; } if (l.length > most) problems.push(`"${key}" can hold at most ${most}. Use "repeat" for things that come in rows.`); return l.slice(0, most); };
  many("parts", 40).forEach((l, i) => {
    const o = obj(l); if (!o) { problems.push(`Part ${i + 1} should look like { "shape": "box", "size": [3, 3, 5], "at": [0, 6, 0] }.`); return; }
    const name = text(o.name, 30) || `part ${i + 1}`, w = `"${name}"`, shape = one(o.shape, `${w}: "shape"`, SHAPES, "box"), base = color(o.color, `${w}: "color"`, "#e09f3e");
    const part = { name, shape, size: list(o.size, `${w}: "size"`, 3, 0.05, 40, [3, 3, 3]), at: list(o.at, `${w}: "at"`, 3, -40, 40, [0, 6, 0]), turn: num(o.turn, `${w}: "turn"`, -360, 360, 0), tilt: num(o.tilt, `${w}: "tilt"`, -360, 360, 0), lean: num(o.lean, `${w}: "lean"`, -360, 360, 0), color: base, pattern: one(o.pattern, `${w}: "pattern"`, PATTERNS, "none"), pattern_color: color(o.pattern_color, `${w}: "pattern_color"`, "#ffffff"), floats: o.floats === true };
    if (shape === "cup") part.filled = o.filled === undefined ? null : color(o.filled, `${w}: "filled"`, null);
    if (shape === "word") { part.text = [...text(o.text, 40).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")].filter((c) => c === " " || LETTERS.includes(c)).join("").trim(); if (!part.text) problems.push(`${w}: "text" needs at least one letter from A to Z.`); if (part.text.length > 10) problems.push(`${w}: "text" can be at most 10 letters long, so they stay big enough to read.`); part.text = part.text.slice(0, 10); }
    const r = obj(o.repeat); if (r) part.repeat = { count: Math.round(num(r.count, `${w}: "count"`, 1, 24, 2)), step: list(r.step, `${w}: "step"`, 3, -40, 40, [0, 0, 0]), turn: num(r.turn, `${w}: repeat "turn"`, -360, 360, 0) };
    recipe.parts.push(part);
  });
  many("holes", 4).forEach((l, i) => {
    const o = obj(l), w = `Hole ${i + 1}`; if (!o) { problems.push(`${w} should look like { "at": [0, 6], "size": [6, 5], "depth": 6 }.`); return; }
    const wall = color(o.color, `${w}: "color"`, "#8a6f5a"); recipe.holes.push({ shape: one(o.shape, `${w}: "shape"`, ["square", "round"], "square"), at: list(o.at, `${w}: "at"`, 2, -40, 40, [0, 6]), size: list(o.size, `${w}: "size"`, 2, 0.5, 40, [6, 5]), depth: num(o.depth, `${w}: "depth"`, 0.5, 60, 6), color: wall, floor: color(o.floor, `${w}: "floor"`, wall), pattern: one(o.pattern, `${w}: "pattern"`, PATTERNS, "none"), pattern_color: color(o.pattern_color, `${w}: "pattern_color"`, "#ffffff") });
  });
  if (!recipe.parts.length && !recipe.holes.length && !problems.length) problems.push('The recipe needs "parts", for example "parts": [{ "shape": "box", "size": [3, 3, 5], "at": [0, 6, 0] }].');
  if (recipe.parts.reduce((a, p) => a + (p.repeat?.count ?? 1) * (p.shape === "word" ? 8 * p.text.length : 1), 0) > 160) problems.push("There are too many pieces. Keep it under 160, counting repeats, with a letter counting as 8.");
  if (problems.length) throw new RecipeError(problems);
  return recipe;
}
