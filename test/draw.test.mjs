import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { EYE, PAPER, drawNow, project, stage } from "../src/core/draw.js";
import { parseRecipe } from "../src/core/recipe.js";
import { judge } from "../src/core/report.js";
import { EXAMPLE } from "../src/core/prompt.js";

const files = fs.readdirSync(new URL("../examples/", import.meta.url)), read = (f) => JSON.parse(fs.readFileSync(new URL(`../examples/${f}`, import.meta.url), "utf8"));
test("a drawn point lies on the straight line from the eye through the real point", () => {
  for (const p of [[0, 6, 9], [4, 8, 3], [-5, 3, 12], [2, 9, -7]]) {
    const q = project(p), a = p.map((v, i) => v - EYE[i]), b = [q[0], q[1], 0].map((v, i) => v - EYE[i]);
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    assert.ok(Math.hypot(...c) < 1e-6, `${p}`);
  }
});
for (const f of files) test(`${f} works, and every part of it can be seen`, () => {
  const r = judge(parseRecipe(read(f))); assert.deepEqual(r.problems, []); assert.ok(r.works); assert.ok(Math.max(r.tall, r.deep) >= 5);
});
test("the guide's own example works", () => assert.ok(judge(parseRecipe(EXAMPLE)).works));
test("the sheet has the shape of A4, and paper is cut away only behind the scene", () => {
  const s = drawNow(stage(parseRecipe(read("robot.json"))), 300), alpha = (x, y) => s.data[(y * s.width + x) * 4 + 3];
  assert.ok(Math.abs(s.height / s.width - PAPER[1] / PAPER[0]) < 0.01);
  assert.ok(s.cut); assert.equal(alpha(3, 3), 0); assert.equal(alpha(3, s.height - 4), 255); assert.equal(alpha(s.width >> 1, s.height - 4), 255);
});
test("the same recipe always gives the same picture", () => {
  const go = () => Buffer.from(drawNow(stage(parseRecipe(read("cactus.json"))), 200).data); assert.ok(go().equals(go()));
});
test("hanging, hidden and flat things are found", () => {
  const box = (name, size, at, more) => ({ name, shape: "box", size, at, ...more }), say = (...parts) => judge(parseRecipe({ parts })).problems.join(" ");
  assert.match(say(box("tower", [4, 4, 9], [0, 6, 0]), box("hat", [2, 2, 1], [0, 6, 13])), /hat/);
  assert.equal(say(box("tower", [4, 4, 9], [0, 6, 0]), box("cloud", [2, 2, 1], [0, 6, 13], { floats: true })), "");
  assert.match(say(box("wall", [8, 2, 9], [0, 4, 0]), box("mouse", [1, 1, 1], [0, 6, 0])), /mouse/);
  assert.notEqual(say(box("rug", [8, 8, 0.3], [0, 6, 0])), "");
});
