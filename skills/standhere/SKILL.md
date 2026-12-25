---
name: standhere
description: Design a printable drawing that seems to stand up off the paper, or sink into it, when seen from one spot (an anamorphic 3D illusion). Use when someone asks for a 3D drawing on paper, an optical illusion to print, a name that stands on the page, a hole in the paper, a card or desk decoration that pops up without folding.
license: MIT
---

# standhere

You describe a small scene as solid shapes in a JSON recipe. The standhere program draws the stretched picture, checks it, and makes a page to look at and print. Don't try to draw the stretched picture yourself.

## Steps

1. Write the recipe to a file such as `drawing.json`, following the guide below.
2. Run `node <standhere folder>/bin/standhere.mjs make drawing.json --picture`. The standhere folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With `--picture` it also saves a PNG of what people see from the right spot. Look at it if you can. Fix anything that looks wrong or unclear.
5. Give the user the HTML page. Tell them to print it at 100%, cut along the dashed line, and look through a phone camera 30 cm above the table and 23.5 cm in front of the paper.

## Recipe guide

standhere prints a picture that is stretched so cleverly that, seen from one spot, a scene seems to stand up on the paper. You design the scene as simple solid shapes. standhere does the stretching, the shadows and the outlines, and checks that the trick works.

THE SPACE
- Numbers are centimetres. x goes to the right (0 is the middle of the paper), y goes away from the viewer, z goes up. The paper is z = 0.
- The viewer stands in front (y is negative there) and looks down at about 45 degrees. They see the FRONT side (small y) and the TOP of everything. Put faces, doors and labels on the front.
- Build around x = 0, y = 6. A good scene is 6 to 14 wide, 4 to 9 deep and 6 to 12 high. standhere resizes and moves the whole scene so that it fits the paper, so only the proportions matter.

THE RECIPE is one JSON object:
- "name": up to 40 characters. "line": one short funny caption, up to 120 characters.
- "paper": grid, lines, blank. "paper_color": usually "#ffffff".
- "cut": true (usual) lets people cut off the paper behind the scene, so tall things stick out over the edge. That makes the trick much stronger.
- "parts": up to 40 shapes. "holes": up to 4 holes in the paper that you can look down into.

EACH PART:
- "name": what it is, such as "left ear". It is used to tell you what to fix.
- "shape": box, cylinder, cone, ball, roof, pyramid, cup, word.
- "size": [width in x, depth in y, height in z]. A ball can be squashed. A cylinder, cone and cup stand upright. A roof has its ridge from left to right.
- "at": [x, y, z] of the middle of its BOTTOM. A box on top of a 3 cm high box has z = 3.
- "color": like "#e09f3e". Bright, clearly different colors work best. "pattern": none, stripes, bars, checks, bricks, dots, with "pattern_color".
- "turn": degrees around the upright axis. "lean": degrees to the right (90 lays a cylinder on its side). "tilt": degrees around the left-right axis (90 points a cylinder's top at the viewer). A part turns around its own middle.
- "filled": color of the drink or soil in a cup. "text": for the shape word, up to 10 letters A to Z, 0 to 9, ! ? & - . ' ♥; size is then the size of the whole word.
- "repeat": { "count": 5, "step": [1, 0, 0], "turn": 0 } makes a row, a stair or a fence out of one part.
- "floats": true, only for things that should hang in the air on purpose.

EACH HOLE: { "shape": "square" or "round", "at": [x, y], "size": [width, depth], "depth": 8, "color": wall color, "floor": floor color, "pattern", "pattern_color" }. Things inside it have a negative z: the bottom of a hole that is 8 deep is z = -8. The front of a hole's floor can't be seen from the spot, so put things near its back or let them stand tall.

WHAT MAKES IT WORK
- Tall things and deep holes. Flat scenes fool nobody.
- One clear thing with a simple outline, not many small ones. Eyes give anything a personality: a white ball partly sunk into the front of the face, and a smaller dark ball partly sunk into the front of that.
- Every part must rest on the paper or touch another part, and must be visible from the front and above. standhere checks both.
- Work out where parts touch. For a face at the front of a box with depth 3 at y = 6, the front is at y = 4.5.

## Example

```json
{
  "name": "Night cactus",
  "line": "It only stands up when you look at it properly.",
  "paper": "grid",
  "parts": [
    { "name": "pot", "shape": "cup", "size": [4, 4, 3], "at": [0, 6, 0], "color": "#d1603d", "filled": "#5b3a21" },
    { "name": "rim", "shape": "cup", "size": [4.6, 4.6, 0.8], "at": [0, 6, 2.6], "color": "#e07a50", "filled": "#5b3a21" },
    { "name": "trunk", "shape": "cylinder", "size": [1.8, 1.8, 6], "at": [0, 6, 2.6], "color": "#4f9d5d", "pattern": "bars", "pattern_color": "#438a50" },
    { "name": "top", "shape": "ball", "size": [1.8, 1.8, 1.8], "at": [0, 6, 7.7], "color": "#4f9d5d" },
    { "name": "arm", "shape": "cylinder", "size": [0.9, 0.9, 2], "at": [1.5, 6, 4.4], "lean": 90, "color": "#4f9d5d" },
    { "name": "arm end", "shape": "cylinder", "size": [0.9, 0.9, 2.2], "at": [2.4, 6, 5], "color": "#4f9d5d" },
    { "name": "flower", "shape": "ball", "size": [1.2, 1.2, 0.9], "at": [0, 5.7, 9.3], "color": "#ff5d8f" },
    { "name": "eyes", "shape": "ball", "size": [0.6, 0.4, 0.7], "at": [-0.4, 5.1, 6.6], "color": "#fffdf4", "repeat": { "count": 2, "step": [0.8, 0, 0] } },
    { "name": "pupils", "shape": "ball", "size": [0.28, 0.2, 0.34], "at": [-0.36, 4.88, 6.7], "color": "#1f1a24", "repeat": { "count": 2, "step": [0.8, 0, 0] } }
  ]
}
```
