import test from "node:test";
import assert from "node:assert/strict";
import { design, clean, spelled, hello, SAMPLE, MOST, PAINTS, SHEETS } from "../src/core/yours.js";
import { PALS } from "../src/core/pals.js";
import { judge } from "../src/core/report.js";
const K = Object.keys(PALS), works = (d) => { const { recipe } = design(d), r = judge(recipe); assert.ok(r.works, `${JSON.stringify(d)}: ${r.problems}`); return { recipe, r }; };

test("every friend stands by itself, and sits well on a letter", () => { for (const k of K) { works({ pals: [k] }); works({ to: "Mia", pals: [k] }); } });
test("every letter carries a friend", () => { const all = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"; [...all].forEach((c, i) => works({ to: c, pals: [K[i % K.length]] })); });
test("names of every length stand up with none, one, two and three friends", () => {
  let n = 0; for (const to of ["J", "Jo", "Mia", "Li Wu", "Oscar", "Grandma", "Zoë", "J.-P.", "Bartholomew", "Christopher", "WWWWWWWWWWWW", "IIIIIIIIIIII"]) for (let m = 0; m <= 3; m++) { const pals = Array.from({ length: m }, (_, i) => K[(n++ * 5 + i * 7) % K.length]), { r } = works({ to, pals }); assert.ok(r.tall >= 4, `${to} is only ${r.tall} cm tall`); }
});
test("a name is spelled in the letters there are", () => { const read = (to) => design({ to, pals: [] }).recipe.parts.filter((p) => p.shape === "word").map((p) => p.text).join(""); assert.equal(read("Zoë"), "ZOE"); assert.equal(read("Al Bo"), "ALBO"); assert.equal(spelled("美咲"), ""); assert.ok(design({ to: "美咲" }).recipe.parts.length > 0); });
test("whatever a link says, something stands there", () => {
  for (const d of [null, 4, [], {}, { to: 5, pals: "fox" }, { pals: ["toString", "__proto__", ["fox"], "fox"] }, { to: "x".repeat(99), by: "\u202e", note: "🎂".repeat(400), pals: Array(50).fill("bear") }, { paint: "constructor", sheet: ["grid"] }]) { const c = clean(d); works(d); assert.ok([...c.to].length <= MOST.to && [...c.note].length <= MOST.note && c.pals.length <= MOST.pals); assert.ok(Object.hasOwn(PAINTS, c.paint) && Object.hasOwn(SHEETS, c.sheet)); }
});
test("the first one, what a friend reads, and the same choices give the same drawing", () => { works(SAMPLE); assert.equal(hello({ to: "Maya", by: "Dad" }), "Maya, Dad drew you something."); assert.equal(hello({ to: "", by: "" }), "Somebody drew you something."); assert.deepEqual(design(SAMPLE).recipe, design(SAMPLE).recipe); });
