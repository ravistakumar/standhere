// Looks at a finished drawing and says whether the trick will work.
import { compile, holds, skin } from "./solids.js";
import { drawNow, project, stage } from "./draw.js";

export function judge(recipe) {
  const problems = [], solids = compile(recipe), names = recipe.parts.map((p) => p.name), st = stage(recipe), f = st.fit;
  // Every part has to stand on the paper, or touch something that does.
  const points = solids.map((s) => skin(s, 6)), low = points.map((p) => Math.min(...p.map((q) => q[2]))), held = solids.map((s, i) => low[i] <= 0.12 || s.look.floats === true), slack = 0.12 / Math.min(1, Math.max(0.2, f.scale));
  const inside = (q) => recipe.holes.some((h) => Math.abs(q[0] - h.at[0]) <= h.size[0] / 2 && Math.abs(q[1] - h.at[1]) <= h.size[1] / 2);
  solids.forEach((s, i) => { if (low[i] < -0.12 && s.look.floats !== true) held[i] = !inside(s.c) || recipe.holes.some((h) => low[i] <= -h.depth + 0.3); });
  const apart = (a, b) => Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]) > a.far + b.far + slack * 2;
  const touch = (i, j) => !apart(solids[i], solids[j]) && (points[i].some((p) => holds(solids[j], p, slack)) || points[j].some((p) => holds(solids[i], p, slack)));
  for (let again = true; again;) { again = false; for (let i = 0; i < solids.length; i++) if (!held[i]) for (let j = 0; j < solids.length; j++) if (held[j] && touch(i, j)) { held[i] = again = true; break; } }
  const loose = [...new Set(solids.filter((_, i) => !held[i]).map((s) => s.id))];
  for (const id of loose.slice(0, 5)) { const z = Math.min(...low.filter((_, i) => solids[i].id === id)); problems.push(`"${names[id]}" hangs in the air${z > 0 ? `, ${z.toFixed(1)} cm above the paper` : ""}, and touches nothing. Move it until it rests on something, or add "floats": true if that is the idea.`); }
  // Every part has to be visible from the right spot.
  const sheet = drawNow(st, 260), hidden = names.map((n, id) => [n, sheet.seen.get(id) ?? 0]).filter(([, n]) => n < 4);
  for (const [n] of hidden.slice(0, 5)) problems.push(`"${n}" can't be seen from the right spot. It is behind, below or inside something else. Move it, make it bigger or leave it out.`);
  // It has to go up or down far enough to fool anybody.
  const tall = Math.max(0, ...points.flat().map((p) => p[2])) * f.scale, deep = Math.max(0, ...st.holes.map((h) => h.deep));
  if (tall < 2.5 && deep < 2.5) problems.push(`The scene is too flat to fool anybody: on paper it is only ${Math.max(tall, deep).toFixed(1)} cm high. Make it taller compared with its width.`);
  const tops = points.flat().filter((p) => p[2] > 0).map((p) => { const q = [p[0] * f.scale + f.dx, p[1] * f.scale + f.dy, p[2] * f.scale], a = project(q); return Math.hypot(a[0] - q[0], a[1] - q[1]); });
  return { name: recipe.name, works: !problems.length, tall: Math.round(tall * 10) / 10, deep: Math.round(deep * 10) / 10, stretch: Math.round(Math.max(0, ...tops) * 10) / 10, scale: f.scale, cut: !!sheet.cut, problems };
}
