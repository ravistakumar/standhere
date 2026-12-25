# Contributing

New example drawings, shapes and patterns are the most welcome contributions. So are photos of printed ones.

- No dependencies. You need Node.js 20 or newer and nothing else.
- `src/core/solids.js` holds the shapes: where a line enters each one, and which way its skin faces. `src/core/draw.js` follows a line from the eye through every dot of the paper, and works out the shadows and the cutting line.
- `src/core/report.js` checks that the trick works. `src/core/recipe.js` reads what an AI wrote and explains mistakes.
- `src/core/prompt.js` is what every AI reads. If you add a shape, explain it there.
- `src/web` is the page, and `src/web/view.js` is the table you walk around. `npm run build` joins everything into `standhere.html` and refreshes `skills/standhere/SKILL.md`. Commit both.
- `npm test` runs all the checks.

If a drawing looks wrong from the right spot, please open an issue with the recipe.
