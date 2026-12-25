import test from "node:test";
import assert from "node:assert/strict";
import { parseRecipe, RecipeError, SHAPES } from "../src/core/recipe.js";
import { chatPrompt, changePrompt, fixPrompt, EXAMPLE } from "../src/core/prompt.js";

const part = { name: "a", shape: "box", size: [3, 3, 5], at: [0, 6, 0] };
test("finds the recipe inside a chatty answer", () => {
  assert.equal(parseRecipe(`Sure! Here it is:\n\`\`\`json\n${EXAMPLE}\n\`\`\`\nEnjoy!`).name, "Night cactus");
  assert.equal(parseRecipe(EXAMPLE).parts.length, JSON.parse(EXAMPLE).parts.length);
});
test("reading a recipe twice changes nothing", () => { const r = parseRecipe(EXAMPLE); assert.deepEqual(parseRecipe(JSON.parse(JSON.stringify(r))), r); });
test("every shape in the guide can be read", () => { for (const shape of SHAPES) assert.ok(parseRecipe({ parts: [{ ...part, shape, text: "HI" }] })); });
test("mistakes are explained, never crash", () => {
  for (const bad of ["", "hello", "{", '{"parts":', null, undefined, 7, [], {}, { parts: [] }, { parts: "x" }, { parts: [null] }, { parts: [{ ...part, shape: "blob" }] }, { parts: Array(41).fill(part) }]) {
    assert.throws(() => parseRecipe(bad), (e) => e instanceof RecipeError && e.problems.length > 0 && e.problems.every((p) => typeof p === "string" && p), JSON.stringify(bad)?.slice(0, 60));
  }
});
test("wild numbers either get an explanation or a finite scene", () => {
  for (const v of [1e9, -1e9, 0, "7", NaN, null, {}]) for (const key of ["size", "at"]) {
    try { const r = parseRecipe({ parts: [{ ...part, [key]: [v, v, v] }] }); assert.ok(r.parts[0][key].every(Number.isFinite)); } catch (e) { assert.ok(e instanceof RecipeError, e.stack); }
  }
});
test("the prompts carry the wish, the guide and the drawing", () => {
  assert.match(chatPrompt("a llama"), /a llama[^]*THE SPACE[^]*Night cactus/);
  assert.match(changePrompt("add a hat", parseRecipe(EXAMPLE)), /add a hat[^]*Night cactus/);
  assert.match(fixPrompt(["the hat hangs"], "{ broken"), /the hat hangs[^]*\{ broken/);
});
