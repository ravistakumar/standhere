# standhere

**Make somebody's name stand up off the paper. It is a flat drawing, and it only works from one spot. Send it to them and let them find it, or print it.**

**[Open standhere](https://ravistakumar.github.io/standhere/)** on your phone or computer. Nothing to install, no account.

[![A stretched drawing of the name Oscar lies on a table. The view walks around it until the name stands up with a fox, a penguin and a cake on it, and a message from Grandpa appears: You always find a way. Then someone presses Make one, types Oscar, picks the friends, writes the message, picks the colors and presses Send it. A friend opens the link, drags to walk around the drawing, and finds the spot where it stands up. Then someone asks an AI for a duck that lives under their paper, copies its answer and pastes it back, and the printed sheet slides in.](docs/film.gif)](docs/film.mp4)

<sub>61 seconds, no sound. [Sharper video](docs/film.mp4). The page is real. The chats are mock-ups, and the AI's answer is [one of the examples](examples/duck.json).</sub>

## Make one for somebody

1. [Open standhere](https://ravistakumar.github.io/standhere/) and press **Make one**. Type their name, up to 12 letters.
2. Pick up to three friends to sit on it: a fox, a penguin, a cake, a rocket and eight more.
3. Write a message, pick the colors and press **Done**.
4. Press **Send it**. On a phone, pick who gets it. On a computer the link is copied, so paste it into a message. The link holds the whole drawing. Your own copy stays in your browser.

Your friend sees a stretched drawing on a table and walks around it with a finger. When they find the spot, the name stands up and your message appears. **Print it** gives the same drawing on paper.

## Ask your AI for any other one

1. [Open standhere](https://ravistakumar.github.io/standhere/). On a computer, press **Or ask an AI for one**. On a phone, scroll down.
2. Say what should stand there and tap **ChatGPT**, **Claude** or **Gemini**. Your request is copied and the chat opens: paste it there and send it. Any other chatbot works too. The answer looks like code. That is right: copy all of it.
3. Come back and press **Paste the answer**. Drag the picture on the screen until it pops into shape, or press **Take me there**.
4. Press **Print it**, cut along the dashed line and any dashed windows, fold the strip under and lay it flat. Hold your phone 30 cm (12 in) up and 23.5 cm (9 in) in front of the paper, and look at its screen. Nobody has tried this on real paper yet, so tell us how it goes.

The whole app is one file, so you can also keep it: open [`standhere.html`](standhere.html) here on GitHub, press the download button, and open the saved file on your computer. It works offline. standhere itself sends nothing anywhere: the only thing that sees your idea is the chatbot you paste it into.

![A flat sheet of paper with a stretched robot on it. The view moves around the table until the robot seems to stand on the paper](docs/demo.gif)

## How it works

It is one flat print. The picture is stretched so exactly that from one spot your eye sees a solid thing standing on the table, or a hole going down into it. You type a name, or your AI designs a whole scene. standhere works out the stretching, the shadows and the cutting line, and checks that the trick works.

Your name in block letters. Your dog on a pile of stolen socks. A duck that lives under your homework.

```mermaid
flowchart TD
    A[Your idea] --> B[Your AI writes<br/>a small recipe]
    B --> C[standhere<br/>stretches the picture and checks the trick]
    C -->|good| D[Print it, find the spot]
    C -->|a problem| E[A message to paste<br/>back to your AI]
    E --> B
```

## Where to look from

Hold the phone **30 cm (12 in) above the table** and **23.5 cm (9 in) in front of the paper**. An A4 sheet is almost exactly 30 cm long, so a second one can be your ruler. The steps are also printed on a strip at the bottom of the page, which you fold under.

- Print at 100%, not "fit to page". A line at the bottom should be 5 cm long. A4 and Letter both work.
- A phone camera works best, because it has one eye. Without a phone, close one of yours.
- Put a real thing next to it, such as a pencil or a cup. It makes the drawing look more real.

## Let your AI agent do all of it

You need [Node.js](https://nodejs.org) 20 or newer and a copy of this repository. There is nothing else to install.

**Apps that support MCP** (Claude Desktop, Cursor and many others): add this to the app's MCP settings, with your own path.

```json
{
  "mcpServers": {
    "standhere": { "command": "node", "args": ["/path/to/standhere/bin/standhere.mjs", "mcp"] }
  }
}
```

Then say "make a drawing of my name that stands up off the paper". The AI gets a preview picture of what you will see from the right spot, so it can look at its own drawing and improve it. The page lands in a `standhere` folder in your home folder.

**Coding agents** (Claude Code, Codex and others that read skills): point the agent at [`skills/standhere/SKILL.md`](skills/standhere/SKILL.md).

**Scripts:**

```bash
node bin/standhere.mjs make examples/duck.json --picture
```

It writes the page and a preview picture, and exits with 0 when the trick works and 1 when the recipe needs changes, and says which. `--json` prints the same as data.

## What a recipe looks like

<details>
<summary>See a complete example</summary>

The AI only writes simple shapes, in centimetres. This is a complete drawing:

```json
{
  "name": "A very small house",
  "line": "Two rooms, no view.",
  "paper": "grid",
  "parts": [
    { "name": "walls", "shape": "box", "size": [5, 4, 4], "at": [0, 6, 0], "color": "#ffe0a3" },
    { "name": "roof", "shape": "roof", "size": [6, 5, 3], "at": [0, 6, 4], "color": "#e4572e" },
    { "name": "door", "shape": "box", "size": [1.2, 0.2, 2.2], "at": [0, 3.9, 0], "color": "#2e6f95" }
  ]
}
```

There are boxes, balls, cylinders, cones, pyramids, roofs, cups and letters, with patterns, and holes in the paper to put things in. The full format is in the [guide the AI reads](skills/standhere/SKILL.md), and there are six drawings to start from in [`examples`](examples).

</details>

## Good to know

- **Why does it look wrong from everywhere else?** Because it is flat. For each dot on the paper, standhere follows a straight line from your eye through the paper and draws what that line would hit. From any other place, the lines no longer fit. Artists call this anamorphosis.
- **What does it check?** That nothing hangs in the air by accident, that every part can be seen, and that the scene is tall or deep enough to fool you. If something is wrong, the page writes a fix request for your AI.
- **Can it use a photo?** No. It only draws scenes made of simple shapes.
- **How sure is it?** The tests check that every drawn point lies on the straight line from your eye to the thing you should see. Nobody has looked at a printed name or scene through a phone yet. So far only the PDF has been checked. If yours goes wrong, please [open an issue](https://github.com/ravistakumar/standhere/issues) with a photo.

## Licence

[MIT](LICENSE). The drawings you make are yours.
