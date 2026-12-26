import { parseRecipe, RecipeError } from "../core/recipe.js";
import { stage, draw, EYE, PAPER } from "../core/draw.js";
import { judge } from "../core/report.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { viewer, frame, AIM } from "./view.js";
import { wake, mute, isMuted, tape, found, lost, music } from "./sound.js";
import { copyNow, send, shelfOf, chatTrip } from "./trip.js";
import { EXAMPLES } from "./examples.js";
import { design, clean, hello, SAMPLE, MOST } from "../core/yours.js";
import { maker } from "./bench.js";

const $ = (id) => document.getElementById(id), canvas = $("stage"), online = location.protocol.startsWith("http"), D = Math.PI / 180;
const eyes = viewer(canvas), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let current = null, sheet = null, problems = [], failed = null, link = "", film = null, here = false, glow = 0, trip = null, busy = 0, points = [], windows = false, deep = false, yours = null, sway = null, seat = null;

function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3200); }
const copy = async (value, done) => toast((await copyNow(value)) ? done : "Your browser didn't allow copying."), kept = shelfOf("standhere");
function trouble(title, list, { fixable = true } = {}) { const again = /^That isn/.test(title); if (again) list = ["This looks like ordinary chat. If your AI asked you something, answer it there first. Then copy its whole answer and paste it here. If it only chatted, send my request again."]; $("fix").textContent = again ? "Copy my request again" : "Copy a fix request for my AI"; $("fix").dataset.again = again ? "1" : "";
  problems = list; $("fix").hidden = !fixable; $("trouble").hidden = !list.length; $("trouble").querySelector("h3").textContent = title;
  $("trouble").querySelector("ul").replaceChildren(...list.map((p) => Object.assign(document.createElement("li"), { textContent: p.replace(/, or add "floats": true if that is the idea/, "") })));
}

// Where you stand: an angle around the table, an angle above it, and a distance.
const R = Math.hypot(EYE[0] - AIM[0], EYE[1] - AIM[1], EYE[2] - AIM[2]), SPOT = { a: 0, b: Math.asin((EYE[2] - AIM[2]) / R) / D }, SIDE = { a: -64, b: 58 }, me = { ...SIDE };
const place = ({ a, b }) => [AIM[0] + R * Math.cos(b * D) * Math.sin(a * D), AIM[1] - R * Math.cos(b * D) * Math.cos(a * D), AIM[2] + R * Math.sin(b * D)];
const off = ({ a, b }) => Math.acos(Math.min(1, Math.sin(b * D) * Math.sin(SPOT.b * D) + Math.cos(b * D) * Math.cos(SPOT.b * D) * Math.cos((a - SPOT.a) * D))) / D;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), mix = (p, q, t) => ({ a: p.a + (q.a - p.a) * t, b: p.b + (q.b - p.b) * t });
function arrive() { if (here) return; here = true; if (yours && yours.phase !== "gift") return; if (yours) { yours.phase = "found"; party(); } glow = 1; found(); words(); }
function leave() { if (!here) return; here = false; if (yours) return; lost(); words(); }
function words() {
  yoursWords(); if (yours) return;
  document.body.classList.toggle("there", here);  if (!current) return; if (problems.length && !here) { $("title").textContent = "Almost there"; $("line").textContent = "Copy the fix request and paste it into your AI."; $("go").textContent = "Take me there"; $("heat").hidden = true; return; }
  const own = !$("shelf").querySelector("[aria-current=true]:not([data-mine])"); $("title").textContent = here || own ? current.name : deep ? "From one spot, this is a deep hole" : "This drawing stands up"; $("line").textContent = here ? current.line : own ? "Drag to find the one spot where it comes alive." : "Drag to walk around the table and find it."; $("go").textContent = here ? "Walk away" : "Take me there"; $("heat").hidden = here;
}
function heat() { const d = off(me), [t, n] = d > 38 ? ["Cold", 1] : d > 24 ? ["Warmer", 2] : d > 11 ? ["Hot", 3] : ["Very hot", 4]; if ($("heat").textContent !== t) { $("heat").textContent = t; $("heat").dataset.n = n; } }
const walk = (to, long = 1.7) => { trip = { from: { ...me }, to, t: 0, long: calm ? 0.01 : long }; };
$("go").onclick = () => { if (film) return; wake(); if (yours) { $("hand").hidden = true; if (yours.phase === "found") { here = false; yours.phase = "gift"; words(); walk({ ...SIDE }); } else walk(SPOT, 2.6); return; } if (here) { leave(); walk({ ...SIDE }); } else walk(SPOT); };

let grab = null;
canvas.addEventListener("pointerdown", (e) => { if (film) return; wake(); $("hand").hidden = true; clearTimeout(rested); sway = trip = null; grab = { x: e.clientX, y: e.clientY, ...me }; canvas.setPointerCapture(e.pointerId); });
// A finger moves you sideways only, because up and down scrolls the page.
canvas.addEventListener("pointermove", (e) => { if (!grab) return; const k = 0.32; me.a = Math.max(-170, Math.min(170, grab.a - (e.clientX - grab.x) * k)); me.b = e.pointerType === "touch" ? SPOT.b + (SIDE.b - SPOT.b) * Math.min(1, Math.abs(me.a) / 45) : Math.max(16, Math.min(84, grab.b + (e.clientY - grab.y) * k * 0.7)); near(); });
for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { grab = null; back(); });
function near() { const d = off(me); if (!here && d < 4) { grab = null; walk(SPOT, 0.25); } else if (here && d > 7) leave(); }
canvas.addEventListener("keydown", (e) => { const s = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] }[e.key]; if (!s || film) return; e.preventDefault(); wake(); $("hand").hidden = true; sway = trip = null; back(); me.a = Math.max(-170, Math.min(170, me.a + s[0])); me.b = Math.max(16, Math.min(84, me.b + s[1])); near(); });

// While you make one, and on the first screen, you always come back to the spot after looking around.
let rested; function back() { clearTimeout(rested); if (yours && !/^(gift|found)$/.test(yours.phase)) rested = setTimeout(() => { if (!grab && yours && !film) { walk(SPOT, 0.9); if (yours.phase !== "make") sway = { t: -0.9 }; } }, 1400); }
// Shows the trick by itself: it stands, you walk away, it is flat, you come back.
function swing(dt) { sway.t += dt; if (sway.t < 0) return; const t = sway.t % 8.6, k = t < 2.8 ? 0 : t < 4.8 ? ease((t - 2.8) / 2) : t < 6 ? 1 : ease(1 - Math.min(1, (t - 6) / 2)); Object.assign(me, mix(SPOT, SIDE, k)); }
let last = 0;
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  if (trip && !film) { trip.t += dt; const k = Math.min(1, trip.t / trip.long); Object.assign(me, mix(trip.from, trip.to, ease(k))); if (k === 1) { const done = trip.to === SPOT; trip = null; if (done) arrive(); } }
  if (sway && !film && !grab && !trip) swing(dt); glow = Math.max(0, glow - dt * 1.6); heat();
  if (film) film.tick(dt);
  else if (sheet && eyes) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const wide = innerWidth > 820, area = yours ? roomFor(wide) : wide ? [372 + 40, 158, canvas.clientWidth - 40, canvas.clientHeight - 176] : [14, Math.max(160, $("words").getBoundingClientRect().bottom + scrollY + 10), canvas.clientWidth - 14, canvas.clientHeight - 162];
    const f = frame(place(me), yours && !wide ? points.slice(2) : points, area, canvas.clientWidth, canvas.clientHeight); if (yours && seat) { const k = calm ? 1 : 1 - Math.exp(-dt * 9); f.zoom = seat.zoom + (f.zoom - seat.zoom) * k; f.shift = f.shift.map((v, i) => seat.shift[i] + (v - seat.shift[i]) * k); } seat = f;
    eyes.show(place(me), { ...f, glow, pen: wide || !yours });
  }
  requestAnimationFrame(tick);
}

// Points on the part of the sheet that is left after cutting, and the two ends of the pencil. They have to stay in view.
function visible(s) { const p = [[12.6, -1, 0], [14.4, 15.2, 0]], n = 24; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = Math.round((i / n) * (s.width - 1)), y = Math.round((j / n) * (s.height - 1)); if (s.data[(y * s.width + x) * 4 + 3]) p.push([(i / n - 0.5) * PAPER[0], (1 - j / n) * PAPER[1], 0]); } return p; }
// Is there a piece to cut out that doesn't touch the edge of the paper, such as between the rungs of a ladder?
function hasWindows(s) {
  if (!s.cut) return false; const w = s.width, n = w * s.height, open = (k) => s.cut.away[k] > s.cut.margin, seen = new Uint8Array(n), todo = []; const add = (k) => { if (!seen[k] && open(k)) { seen[k] = 1; todo.push(k); } };
  for (let i = 0; i < w; i++) { add(i); add(n - 1 - i); } for (let k = 0; k < n; k += w) { add(k); add(k + w - 1); }
  while (todo.length) { const k = todo.pop(); if (k % w) add(k - 1); if (k % w < w - 1) add(k + 1); if (k >= w) add(k - w); if (k < n - w) add(k + w); }
  let left = 0; for (let k = 0; k < n; k++) if (!seen[k] && open(k)) left++; return left > (w / PAPER[0]) ** 2 * 0.2;
}
const rest = () => new Promise((r) => setTimeout(r));
// Draws in short turns, so that the page never freezes. Stops when "drop" says so.
async function slowly(g, drop, tell) { for (let until = performance.now() + 30; ;) { const { done, value } = g.next(); if (done) return value; if (performance.now() > until) { tell?.(value); await rest(); if (drop?.()) return null; until = performance.now() + 30; } } }
async function open(input, { key = null, shared = false } = {}) {
  let recipe; if (typeof input === "string" && input.startsWith('{"stand":')) try { showYours(clean(JSON.parse(input).stand), "done", key); return true; } catch { /* then it is read like any other answer */ }
  try { recipe = parseRecipe(input); } catch (e) {
    if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input;
    trouble(typeof input === "string" && !/\{\s*["\u201c\u201d]/.test(input) ? "That isn't a drawing yet" : "Your AI slipped up. Send it this:", e instanceof RecipeError ? e.problems : ["standhere couldn't draw this. Ask your AI for a simpler scene."], { fixable: !shared }); return false;
  }
  if (yours) leaveYours(); current = recipe; failed = null; link = ""; const job = ++busy; trouble("", []); for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key));
  here = false; trip = null; Object.assign(me, SIDE); words(); document.title = `${recipe.name}, a standhere drawing`; canvas.setAttribute("aria-label", `A sheet of paper on a table. From the right spot you see: ${recipe.name}. ${recipe.line}`);
  await rest(); const s = await slowly(draw(stage(recipe), 1000), () => job !== busy); if (!s) return false; sheet = s; eyes?.load(s); points = visible(s); windows = hasWindows(s);
  const report = judge(recipe); deep = report.deep > report.tall; if (!report.works) trouble("The trick doesn't quite work yet", report.problems); words();
  $("facts").textContent = report.deep > report.tall ? `It seems to go ${report.deep} cm down into the paper.` : `It seems to stand ${report.tall} cm tall.`; makeLink(); return true;
}

const mode = () => document.querySelector("[name=mode]:checked").value, hints = { new: "Our dog Biscuit, sitting on a pile of stolen socks", change: "Give it a tiny hat and make it look guilty" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = hints[mode()]; })); $("wish").placeholder = hints.new;
const travel = chatTrip({ shelf: kept, say: toast, request: () => mode() === "change" && current ? changePrompt($("wish").value, current) : chatPrompt($("wish").value), answer: async (t) => { $("answer").value = t; await readAnswer(); if (!$("trouble").hidden) $("trouble").scrollIntoView({ block: "center" }); } });
$("fix").onclick = () => travel.leave($("fix").dataset.again ? chatPrompt($("wish").value) : fixPrompt(problems, failed ?? current));
let typing;
async function readAnswer() {
  if (film) return; if (!$("answer").value.trim()) { trouble("", []); return; }
  if (travel.own($("answer").value)) return;
  if (await open($("answer").value)) { travel.home(!problems.length); if (!problems.length) { kept.keep({ name: String(current?.name ?? current?.recipe?.name ?? document.title), text: $("answer").value }); showMine("mine0"); } history.replaceState(null, "", location.pathname + location.search); if (innerWidth <= 820) scrollTo({ top: 0, behavior: "smooth" }); toast(problems.length ? "Almost. Copy the fix request for your AI." : "It's on the table. Find the spot."); }
}
$("answer").addEventListener("paste", () => setTimeout(readAnswer));
$("answer").addEventListener("input", (e) => { clearTimeout(typing); if (e.inputType !== "insertFromPaste") typing = setTimeout(readAnswer, 700); });
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${d}"/></svg>`, ON = SVG("M16.5 8.5a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"), OFF = SVG("m17 9 5 6m0-6-5 6");
$("sound").innerHTML = ON;
$("sound").onclick = () => { const m = !isMuted(); mute(m); $("sound").innerHTML = m ? OFF : ON; $("sound").setAttribute("aria-label", m ? "Turn the sound on" : "Turn the sound off"); };

// The sheet for the printer, in real size: 200 dots per inch.
function forPrint(s) {
  const c = document.createElement("canvas"); c.width = s.width; c.height = s.height; const x = c.getContext("2d"), im = new ImageData(new Uint8ClampedArray(s.data), s.width, s.height), cm = s.width / PAPER[0];
  if (s.cut) for (let k = 0; k < s.width * s.height; k++) { const d = s.cut.away[k] - s.cut.margin; if (d > 0) { const dash = d < cm * 0.035 + 1 && ((k % s.width) + Math.floor(k / s.width)) % Math.round(cm * 0.5) < cm * 0.3; im.data[k * 4] = im.data[k * 4 + 1] = im.data[k * 4 + 2] = dash ? 120 : 255; im.data[k * 4 + 3] = 255; } }
  x.putImageData(im, 0, 0); return c;
}
$("print").onclick = async () => {
  if (film || !current || $("print").disabled) return; $("print").disabled = true; const recipe = current;
  try {
    const s = await slowly(draw(stage(recipe), 1654), null, (part) => { $("print").textContent = `Drawing ${Math.round(part * 100)}%`; $("sheet").textContent = `${Math.round(part * 100)}%`; });
    const img = $("paper").querySelector("img"); img.src = forPrint(s).toDataURL("image/png"); await img.decode(); $("paper").querySelector(".cut").textContent = !s.cut ? "" : windows ? "Cut along the dashes, windows too. " : "Cut along the dashed line. "; print();
  } finally { $("print").disabled = false; $("print").textContent = $("sheet").textContent = "Print it"; }
};

// Films the reveal in a square, with sound, right here in the browser.
const kind = typeof MediaRecorder === "undefined" ? null : ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
if (!kind || !canvas.captureStream || !eyes) $("film").hidden = true;
const slug = (n) => n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "drawing";
function save(url, name) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
const FONT = '"Avenir Next", "Nunito Sans", "Segoe UI", system-ui, sans-serif';
function caption(x, text, y, size, color = "#fff") { x.font = `800 ${size}px ${FONT}`; x.textAlign = "center"; const l = [""]; for (const w of text.split(" ")) { const t = `${l.at(-1)} ${w}`.trim(); if (x.measureText(t).width > 940 && l.at(-1)) l.push(w); else l[l.length - 1] = t; } x.fillStyle = color; l.forEach((t, i) => x.fillText(t, 540, y + i * size * 1.2)); }
$("film").onclick = () => {
  if (film) { film.cancel(); return; } if (!sheet) return; wake(); const c = document.createElement("canvas"); c.width = c.height = 1080; const x = c.getContext("2d"), sound = tape(), chunks = [], recipe = current; canvas.width = canvas.height = 1080;
  const rec = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: kind, videoBitsPerSecond: 8e6 }); let dropped = false, t = 0, begun = false, there = false, gone = false;
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => { film = null; music(null); sound.stop(); $("film").textContent = "Save a video"; document.body.classList.remove("filming"); here = false; Object.assign(me, SIDE); words(); if (dropped) return; save(URL.createObjectURL(new Blob(chunks, { type: kind.split(";")[0] })), `${slug(recipe.name)}.${kind.includes("mp4") ? "mp4" : "webm"}`); toast("Your video is saved."); };
  const path = [[0, { a: -64, b: 62 }], [1.4, { a: -56, b: 58 }], [3.4, SPOT], [5.6, SPOT], [7, { a: 56, b: 58 }], [7.4, { a: 58, b: 58 }], [9, SPOT], [9.1, SPOT]], print = forPrint(sheet);
  film = {
    cancel() { dropped = true; rec.stop(); toast("Filming stopped."); },
    tick(dt) {
      t += dt; const i = Math.max(1, path.findIndex(([s]) => s >= t)), [[s0, p], [s1, q]] = t >= path.at(-1)[0] ? [path.at(-2), path.at(-1)] : [path[i - 1], path[i]], k = Math.min(1, (t - s0) / (s1 - s0)), pos = mix(p, q, i === 1 ? k : ease(k));
      if (!there && t >= 3.3) { there = true; found(); } if (!gone && t > 6) { gone = true; lost(); } music(!there ? "sneaky" : t < 11 ? "happy" : null);
      eyes.show(place(pos), { ...frame(place(pos), points, [50, 160, 1030, 900], 1080, 1080), glow }); x.drawImage(canvas, 0, 0, 1080, 1080);
      if (t < 1.4) { x.globalAlpha = Math.min(1, (1.4 - t) * 5); x.fillStyle = "#2447c9"; x.fillRect(0, 0, 1080, 1080); x.drawImage(print, 260, 170, 560, 792); x.globalAlpha = 1; }
      if (t < 1.3) caption(x, "Print this flat picture.", 110, 58); else if (t < 3.3) caption(x, "Now look at it from here.", 110, 58); else if (t < 6.1 || t > 8.6) { caption(x, recipe.name, 110, 62, "#ffd23f"); if (recipe.line && t < 6.1) caption(x, recipe.line, 968, 38); } else if (t > 6.3) caption(x, "Still flat.", 110, 58);
      if (t > 8.6) { x.fillStyle = "#1a1833"; x.fillRect(0, 930, 1080, 150); caption(x, "Ask any AI for yours, then print it: standhere", 1019, 40, "#ffd23f"); }
      if (!begun) { rec.start(500); begun = true; } $("film").textContent = `Stop filming (${Math.ceil(Math.max(0, 11.4 - t))} s)`; if (t > 11.4 && rec.state === "recording") rec.stop();
    },
  };
  trip = null; document.body.classList.add("filming"); toast("Filming. Keep this page open.");
};

// A link holds the whole recipe after the #, which browsers never send to a server.
const squeeze = async (stream, bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function pack(data) { const z = await squeeze(new CompressionStream("deflate-raw"), new TextEncoder().encode(JSON.stringify(data))); return btoa(String.fromCharCode(...z)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
async function unpack(s) {
  const bytes = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decoder = new TextDecoder(); let out = "";
  for (let part; !(part = await reader.read()).done;) { out += decoder.decode(part.value, { stream: true }); if (out.length > 60000) { reader.cancel(); throw new Error("too long"); } }
  return out + decoder.decode();
}
// The link is made as soon as a drawing opens, because Safari only allows copying right at the click.
function makeLink() { const r = current, d = yours?.d; if (online) pack(d ?? r).then((z) => { if (r === current) link = `${location.origin}${location.pathname}#${d ? "name" : "paper"}=${z}`; }, () => {}); }
if (!online) $("share").textContent = "Copy to share";
$("share").onclick = () => { if (link) send({ title: document.title, url: link, copied: "Link copied. Can they find the spot?", say: toast }); else if (current) send({ title: document.title, text: JSON.stringify(current, null, 2), copied: "Copied. Your friend can paste it into step 2.", say: toast }); };
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new drawing."], { fixable: false });
async function fromLink() {
  if (location.hash.startsWith("#name=")) { const h = location.hash.match(/^#name=([\w-]{1,4000})$/); try { const d = clean(JSON.parse(await unpack(h[1]))); if (!d.to && !d.pals.length) throw new Error("empty"); showYours(d, "gift"); return true; } catch { brokenLink(); return false; } }
  if (!location.hash.startsWith("#paper=")) return false; const m = location.hash.match(/^#paper=([\w-]+)$/) ?? [];
  try { if (!m[1] || m[1].length > 20000) throw new Error("too long"); return await open(JSON.parse(await unpack(m[1])), { shared: true }); } catch { brokenLink(); return false; }
}
addEventListener("hashchange", fromLink);

const FACES = { robot: "🤖", duck: "🦆", castle: "🏰", cactus: "🌵", ufo: "🛸", hello: "👋" };
// Your own come first. They are kept in this browser only.
function showMine(now = "") {
  $("shelf").querySelectorAll("[data-mine]").forEach((b) => b.remove()); $("forget").hidden = !kept.list().length && !kept.wish;
  const at = $("shelf").querySelector("button:not(#begin)"); if (now) for (const b of $("shelf").querySelectorAll("button")) b.setAttribute("aria-current", "false");
  kept.list().filter((o) => typeof o.text === "string" && typeof o.name === "string").forEach((o, i) => {
    const b = document.createElement("button"); b.dataset.key = b.dataset.mine = `mine${i}`; b.title = o.name; b.setAttribute("aria-label", o.name); b.append(Object.assign(document.createElement("span"), { textContent: "⭐" })); b.append(false ? o.name : Object.assign(document.createElement("small"), { textContent: o.name }));
    b.setAttribute("aria-current", String(b.dataset.key === now)); b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(o.text, { key: b.dataset.key }); scrollTo({ top: 0 }); }; $("shelf").insertBefore(b, at);
  });
}
$("forget").onclick = () => { kept.clear(); $("wish").value = ""; travel.home(); showMine(); travel.clean(); toast("Forgotten. Nothing of yours is kept here now."); };
{ const b = document.createElement("button"); b.dataset.key = "name"; b.title = "A name"; b.setAttribute("aria-label", "A name that stands up"); b.textContent = "👧"; b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; showYours(SAMPLE, "sample", "name"); scrollTo({ top: 0 }); }; $("shelf").append(b); }
for (const [key, r] of Object.entries(EXAMPLES)) {
  const b = document.createElement("button"); b.dataset.key = key; b.setAttribute("aria-label", r.name); b.title = r.name; b.textContent = FACES[key];
  b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(r, { key }); if (innerWidth <= 820) scrollTo({ top: 0, behavior: "smooth" }); }; $("shelf").append(b);
}
if (!eyes) toast("This browser can't show the table, but printing works.");
// On a phone the first screen starts with a way to make your own.
{ const b = document.createElement("button"); b.id = "begin"; b.setAttribute("aria-label", "Make your own"); b.append(Object.assign(document.createElement("span"), { textContent: "+" }), Object.assign(document.createElement("small"), { textContent: "Make your own" })); b.onclick = () => { $("wish").scrollIntoView({ block: "center" }); $("wish").focus({ preventScroll: true }); }; $("shelf").prepend(b); }
showMine();
// A name for somebody, made by hand. It is drawn roughly while you type and finely when you stop.
const bench = maker({ box: $("bench"), full: () => say(`${MOST.pals} friends is all it can carry.`, "Tap one again to take them off."), show: (d, tab) => { showYours(d, "make"); say(...{ who: ["Who is it for?", "Their name gets up off the paper."], pals: ["Who sits on it?", `Pick up to ${MOST.pals} friends.`], note: [d.note.trim() || "What do you want to tell them?", d.note.trim() ? "They read this when they find the spot." : ""], colors: ["Pick the colors.", ""] }[tab]); $("mine").textContent = bench.last ? "Done" : "Next"; } });
function say(a, b) { $("title").textContent = a; $("line").textContent = b; $("title").classList.toggle("long", a.length > 44); }
function leaveYours() { yours = sway = seat = null; clearTimeout(rested); bench.leave(); words(); }
const put = (s) => { sheet = s; eyes?.load(s); points = visible(s); };
async function sketch(recipe) {
  const job = ++busy, st = stage(recipe), drop = () => job !== busy; await rest(); const busyNow = yours?.phase === "make", rough = await slowly(draw(st, busyNow ? 460 : 680), drop); if (!rough) return; put(rough);
  if (busyNow) await new Promise((r) => setTimeout(r, 240)); if (drop()) return; const fine = await slowly(draw(st, 1000), drop); if (fine) { put(fine); windows = hasWindows(fine); }
}
function showYours(d, phase, key = null) {
  const made = design(d), was = yours; if (!was) { trouble("", []); seat = null; } const same = JSON.stringify([current?.parts, current?.paper, current?.paper_color]) === JSON.stringify([made.recipe.parts, made.recipe.paper, made.recipe.paper_color]);
  current = made.recipe; yours = { d: made.made, phase }; failed = null; link = ""; deep = false; clearTimeout(rested);
  if (phase === "gift") { here = false; sway = trip = null; Object.assign(me, SIDE); } else if (phase === "make") { sway = null; if (off(me) > 0.5 && !trip) walk(SPOT, 0.8); } else { if (was) walk(SPOT, 0.8); else { trip = null; Object.assign(me, SPOT); } sway = calm ? null : { t: 0 }; }
  if (!same || !sheet || !was) sketch(made.recipe); if (phase !== "make") bench.leave();
  canvas.setAttribute("aria-label", `A sheet of paper on a table${yours.d.to ? ` with the name ${yours.d.to}` : ""}. Press the arrow keys to walk around it.`);
  if (key !== null) for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key)); document.title = phase === "gift" ? hello(yours.d) : "standhere: make a name stand up off the paper"; $("facts").textContent = ""; words(); if (phase !== "make") makeLink();
}
// The part of the screen between the words and the buttons.
function roomFor(wide) { const top = $("words").getBoundingClientRect().bottom + (getComputedStyle($("words")).position === "fixed" ? 0 : scrollY) + (wide ? 34 : 22), low = yours.phase === "make" ? 284 : yours.phase === "found" ? 116 + canvas.clientHeight * (wide ? 0.05 : 0.1) : yours.phase === "gift" ? 116 : 162; return [wide ? (document.body.classList.contains("solo") ? 60 : 412) : 24, Math.min(top, canvas.clientHeight - low - 120), canvas.clientWidth - (wide ? 60 : 24), canvas.clientHeight - low]; }
// What the page says, and which buttons are there.
function yoursWords() {
  const p = yours?.phase, d = yours?.d, B = document.body.classList; B.toggle("solo", !!yours && !B.contains("open")); B.toggle("yours", !!yours); B.toggle("making", p === "make"); B.toggle("alone", /^(make|gift|found)$/.test(p)); B.toggle("gift", /^(gift|found)$/.test(p)); if (!yours) { $("whole").hidden = $("edit").hidden = $("sheet").hidden = $("hand").hidden = true; $("go").hidden = $("mine").hidden = false; $("mine").textContent = "Make one"; return; }
  B.remove("there"); $("whole").hidden = !/^(sample|done)$/.test(p) || B.contains("open"); $("go").hidden = !/^(gift|found)$/.test(p); $("go").textContent = p === "found" ? "Again" : "Take me there"; $("edit").hidden = $("sheet").hidden = p !== "done"; $("mine").hidden = p === "gift"; $("heat").hidden = p !== "gift"; $("hand").hidden = p !== "gift";
  $("mine").textContent = p === "done" ? "Send it" : p === "found" ? "Make one back" : p === "make" ? (bench.last ? "Done" : "Next") : "Make one";
  if (p === "sample") say("Make a name stand up.", "Hide a message in it and send it to someone."); if (p === "done") say(d.to ? `Ready for ${d.to}.` : "Ready to send.", "They have to find the spot to read your message."); if (p === "gift") say(hello(d), "Drag to walk around the table, until it stands up."); if (p === "found") say(d.note || (d.to ? `You found it, ${d.to}!` : "You found it!"), d.by);
}
$("mine").onclick = () => {
  if (film) return; wake(); const p = yours?.phase;
  if (p === "make") { if (!bench.next()) { const d = bench.done(); kept.keep({ name: d.to || "Yours", text: JSON.stringify({ stand: d }) }); showMine("mine0"); showYours(d, "done", "mine0"); } return; }
  if (p === "done") { sendYours(); return; }
  history.replaceState(null, "", location.pathname + location.search); document.body.classList.remove("open"); scrollTo({ top: 0 }); bench.start(p === "found" ? { to: yours.d.by, by: yours.d.to, pals: ["bunny"] } : null);
};
$("edit").onclick = () => { if (!film && yours) bench.start(yours.d); }; $("sheet").onclick = () => $("print").click();
$("whole").onclick = () => { document.body.classList.add("open"); words(); if (innerWidth <= 820) $("panel").scrollIntoView({ behavior: calm ? "auto" : "smooth" }); };
function sendYours() {
  const b = $("mine"), done = (t) => { b.textContent = t; if (t === "Copied" && yours?.phase === "done") say("Link copied.", `Now paste it in a chat${yours.d.to ? ` with ${yours.d.to}` : ""}.`); clearTimeout(sendYours.timer); sendYours.timer = setTimeout(() => { if (yours?.phase === "done") b.textContent = "Send it"; }, 3000); };
  if (link) send({ title: hello(yours.d), url: link, copied: "Copied", say: done }); else send({ title: hello(yours.d), text: JSON.stringify(current), copied: "Copied", say: done });
}
// Bits of paper when a friend finds the spot.
function party() { if (calm) return; const box = document.createElement("div"); box.className = "party"; for (let i = 0; i < 44; i++) { const b = document.createElement("i"), a = Math.random() * 6.28, r = 90 + Math.random() * Math.min(innerWidth, 620) * 0.42; b.style.cssText = `background:${["#ff5d8f", "#ffd23f", "#2ec4b6", "#ffffff", "#a06cf0"][i % 5]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r * 0.8 - 60}px;--r:${Math.random() * 900 - 450}deg;animation-delay:${Math.random() * 0.12}s`; box.append(b); } document.body.append(box); setTimeout(() => box.remove(), 2600); }
const given = $("drawing-recipe"); // set when an AI agent saved this page with a drawing inside
if (!(await fromLink())) { if (!(given && (await open(given.textContent, { shared: true })))) { if (kept.away) { const [key, r] = Object.entries(EXAMPLES)[0]; await open(r, { key }); } else showYours(SAMPLE, "sample", "name"); } if (/^#(paper|name)=/.test(location.hash)) brokenLink(); }
requestAnimationFrame(tick);
window.standhere = { me, get here() { return here; }, get sheet() { return sheet; } };
