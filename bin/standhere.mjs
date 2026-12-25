#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { RecipeError } from "../src/core/recipe.js";
import { chatPrompt } from "../src/core/prompt.js";
import { saveDrawing, version } from "../src/node.js";

const HELP = `standhere ${version}: ask any AI for a drawing that stands up off the paper

  standhere make drawing.json           check the drawing, and write a page to look at and print
  standhere prompt "our dog on a chair"  print the text to paste into any chatbot
  standhere mcp                          run as an MCP server, for apps that support it

Options for make
  --out FOLDER   where to write the page (default: this folder)
  --picture      also save a PNG of what people see from the right spot
  --json         print the result as JSON, for scripts and agents

Use "-" instead of a file name to read the recipe from standard input.
Exit codes: 0 the trick works, 1 the recipe needs changes, 2 wrong command.`;

function wrong(message) { console.error(`${message}\nRun "standhere help" to see what it can do.`); process.exit(2); }

const [command, ...rest] = process.argv.slice(2);
if (!command || ["help", "--help", "-h"].includes(command) || rest.includes("--help")) console.log(HELP);
else if (["--version", "-v", "version"].includes(command)) console.log(version);
else if (command === "prompt") console.log(chatPrompt(rest.join(" ")));
else if (command === "mcp") (await import("../src/mcp.js")).serve();
else if (command === "make") make(rest);
else wrong(`standhere has no command called "${command}".`);

function make(args) {
  const files = [];
  let json = false, withPicture = false, folder = process.cwd();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--json") json = true;
    else if (a === "--picture") withPicture = true;
    else if (a === "--out") { if (!args[i + 1]) wrong("--out needs a folder."); folder = path.resolve(args[++i]); }
    else if (a.startsWith("--")) wrong(`make has no option called "${a}".`);
    else files.push(a);
  }
  if (files.length !== 1) wrong("make needs one recipe file, for example: standhere make drawing.json");
  let text, result;
  try { text = fs.readFileSync(files[0] === "-" ? 0 : files[0], "utf8"); } catch (e) { wrong(e.code === "ENOENT" ? `There is no file called ${files[0]}.` : `Can't read ${files[0]}: ${e.message}`); }
  try { result = saveDrawing(text, folder, { withPicture }); } catch (e) {
    if (!(e instanceof RecipeError)) { if (["EACCES", "EPERM", "EEXIST", "ENOTDIR", "ENOSPC", "EROFS"].includes(e.code)) wrong(`Can't write to ${folder}: ${e.message}`); throw e; }
    result = { works: false, problems: e.problems };
  }
  if (json) console.log(JSON.stringify(result, null, 2));
  else if (!result.works) console.log(`The trick doesn't quite work yet. Change the recipe and run this again:\n${result.problems.map((p) => `  - ${p}`).join("\n")}`);
  else {
    console.log(`${result.name}: from the right spot it seems to ${result.deep > result.tall ? `go ${result.deep} cm down into` : `stand ${result.tall} cm tall on`} the paper.`);
    console.log(`  Open and print: ${result.html}`);
    if (result.picture) console.log(`  What people see: ${result.picture}`);
  }
  process.exitCode = result.works ? 0 : 1;
}
