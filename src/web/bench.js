// "Make one for somebody": who it is for, who sits on the letters, a message, and the colors.
import { MOST, PAINTS, SHEETS, clean, spelled } from "../core/yours.js";
import { PALS } from "../core/pals.js";
const TABS = { who: ["👤", "Who"], pals: ["🦊", "Friends"], note: ["✉️", "Message"], colors: ["🎨", "Colors"] };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
export function maker({ box, show, full }) {
  let d = clean({}), tab = "who", typing; const order = Object.keys(TABS);
  const change = (next, slow = false) => { d = { ...d, ...next }; clearTimeout(typing); if (slow) typing = setTimeout(() => { typing = 0; show(d, tab); }, 120); else { typing = 0; show(d, tab); } };
  const field = (label, key, hold) => { const long = key === "note", f = el(long ? "textarea" : "input", { ...(long ? { rows: 2 } : { type: "text" }), maxLength: MOST[key], value: d[key], placeholder: hold, autocomplete: "off", enterKeyHint: "done", oninput: () => { if (key === "to") tell(f.value); change({ [key]: f.value }, true); }, onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); f.blur(); } } }); f.setAttribute("aria-label", label); return f; };
  const why = el("p", { className: "why" }), tell = (v) => { why.textContent = v.trim() && !spelled(v) ? "I can't build these letters yet, but their name goes on top." : `Up to ${MOST.to} letters fit on the paper.`; };
  const pick = (on, label, act, ...kids) => { const b = el("button", { type: "button", className: "pick", title: label, onclick: act }, ...kids); b.setAttribute("aria-label", label); if (on !== null) b.setAttribute("aria-pressed", String(on)); return b; };
  const rows = {
    who: () => { tell(d.to); return [el("div", { className: "row who" }, el("label", {}, "For", field("Who is it for?", "to", "Maya")), el("label", {}, "from", field("Who is it from?", "by", "you"))), why]; },
    // Tap a friend to put them on, tap again to take them off.
    pals: () => [el("div", { className: "pals" }, ...Object.entries(PALS).map(([k, [face]]) => pick(d.pals.includes(k), k, () => { const on = d.pals.includes(k); if (!on && d.pals.length >= MOST.pals) { full(); return; } change({ pals: on ? d.pals.filter((p) => p !== k) : [...d.pals, k] }); draw(); }, face)))],
    note: () => [field("Your message", "note", "You found it! I'm so proud of you."), el("div", { className: "row ideas" }, ...["Happy birthday!", "I miss you.", "You always find a way."].map((t) => pick(d.note === t, t, () => { change({ note: t }); draw(); }, t)))],
    colors: () => [el("div", { className: "row paints" }, ...Object.entries(PAINTS).map(([k, l]) => pick(d.paint === k, `${k} letters`, () => { change({ paint: k }); draw(); }, ...l.map((c) => { const i = el("b"); i.style.background = c; return i; })))), el("div", { className: "row sheets" }, ...Object.entries(SHEETS).map(([k, [kind, c]]) => { const b = pick(d.sheet === k, `${k} paper`, () => { change({ sheet: k }); draw(); }); b.classList.add(`on-${kind}`); b.style.backgroundColor = c; return b; }))],
  };
  function draw() {
    const tabs = el("div", { className: "tabs" }); tabs.setAttribute("role", "tablist");
    for (const [k, [icon, name]] of Object.entries(TABS)) { const b = el("button", { type: "button", onclick: () => go(k) }, el("span", { textContent: icon }), name); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(tab === k)); tabs.append(b); }
    box.replaceChildren(tabs, el("div", { className: `tray at-${tab}` }, ...rows[tab]()));
  }
  const now = () => { if (typing) { clearTimeout(typing); typing = 0; show(d, tab); } }, go = (k) => { now(); tab = k; draw(); show(d, tab); };
  return {
    // Every step leads on to the next one, so nobody misses a part.
    next() { const to = order[order.indexOf(tab) + 1]; if (!to) return false; go(to); return true; }, get last() { return tab === order.at(-1); },
    start(old) { d = clean(old ?? { pals: ["fox"] }); tab = "who"; box.hidden = false; draw(); show(d, tab); },
    done() { now(); box.hidden = true; return clean(d); }, leave() { clearTimeout(typing); typing = 0; box.hidden = true; },
  };
}
