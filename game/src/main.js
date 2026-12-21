// main.js — UI, input, panels and HUD for The Ninth Bell.
// Rules live in puzzle.js, drawing in room.js, sound in audio.js.
import {
  createState, startGame, interact, pressDigit, clearEntry, turnDial,
  objective, hint, grade, ITEMS, NOTE_TEXT, DIAL_SYMBOLS,
} from "./puzzle.js";
import { drawRoom, drawSymbol, HOTSPOTS, STAGE_W, STAGE_H } from "./room.js";
import { sfx } from "./audio.js";

const $ = (id) => document.getElementById(id);
const canvas = $("stage");
const ctx = canvas.getContext("2d");
let state = createState();
let hoverId = null;
let openPanel = null;      // panel element id currently shown, or null
let frozenClock = null;    // screenshot poses pin the timer display

const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
const elapsed = () => state.startedAt
  ? ((state.finishedAt ?? Date.now()) - state.startedAt) / 1000 : 0;

function say(msg, kind = "") {
  const el = $("message");
  el.textContent = msg;
  el.className = kind;
}

function refreshHud(popItem = null) {
  $("objective").textContent = objective(state);
  const inv = $("inventory");
  inv.innerHTML = "";
  for (const id of state.inventory) {
    const item = ITEMS[id];
    const slot = document.createElement("button");
    slot.className = "slot" + (state.selected === id ? " selected" : "") + (popItem === id ? " pop" : "");
    slot.title = `${item.name} — ${item.blurb}`;
    slot.innerHTML = `<span class="icon">${item.icon}</span><span class="name">${item.name}</span>`;
    slot.addEventListener("click", () => clickItem(id));
    inv.appendChild(slot);
  }
  $("satchel-empty").style.display = state.inventory.length ? "none" : "";
}

function showPanel(id) {
  for (const p of document.querySelectorAll(".overlay")) p.hidden = p.id !== id;
  openPanel = id;
  if (id === "panel-keypad") refreshKeypad();
  if (id === "panel-cabinet") refreshDials();
}
function closePanels() { showPanel(null); }

function soundFor(event) {
  const map = {
    pickup: "pickup", unlock: "unlock", deny: "deny", beep: "beep", buzz: "buzz",
    power: "power", safe: "safe", click: "dial", hint: "hint", win: "win", start: "start",
  };
  (sfx[map[event]] || sfx.click)();
}

// Apply a puzzle result: message, sound, HUD, and any panel it asks for.
function apply(result, before = []) {
  const gained = state.inventory.find((i) => !before.includes(i)) || null;
  say(result.msg, result.ok ? (gained || result.event === "win" || result.event === "safe" ? "good" : "") : "bad");
  soundFor(result.event);
  refreshHud(gained);
  if (result.event === "openKeypad") showPanel("panel-keypad");
  if (result.event === "openCabinet") showPanel("panel-cabinet");
  if (result.event === "openBooks") showPanel("panel-books");
  if (result.event === "win") setTimeout(showWin, 650);
  return result;
}

function clickItem(id) {
  if (id === "note") { sfx.click(); showPanel("panel-note"); return; }
  state.selected = state.selected === id ? null : id;
  sfx.click();
  say(state.selected
    ? `You hold up the ${ITEMS[id].name.toLowerCase()}. ${ITEMS[id].blurb} Now click where it belongs.`
    : `${ITEMS[id].name} back in the satchel.`);
  refreshHud();
}

function clickHotspot(id) {
  if (state.phase !== "playing" || openPanel) return;
  const before = [...state.inventory];
  // Holding the wrong item up earns a gentle, specific refusal.
  const wants = { drawer: "brassKey", vent: "screwdriver", keypad: "fuse", chain: "chainKey", door: state.chainOff ? "moonKey" : "chainKey" };
  if (state.selected && wants[id] && state.selected !== wants[id]) {
    say(`The ${ITEMS[state.selected].name.toLowerCase()} does not belong there. Try just clicking — your hands know the satchel.`, "bad");
    sfx.deny();
    return;
  }
  state.selected = null;
  apply(interact(state, id), before);
}

function stagePoint(evt) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - r.left) * (STAGE_W / r.width),
    y: (evt.clientY - r.top) * (STAGE_H / r.height),
    cssX: evt.clientX - r.left, cssY: evt.clientY - r.top, rect: r,
  };
}
function hotspotAt(x, y) {
  let found = null;
  for (const h of HOTSPOTS) if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) found = h;
  return found;
}

canvas.addEventListener("mousemove", (evt) => {
  const p = stagePoint(evt);
  const spot = state.phase === "playing" && !openPanel ? hotspotAt(p.x, p.y) : null;
  hoverId = spot ? spot.id : null;
  canvas.style.cursor = spot ? "pointer" : "default";
  const label = $("hover-label");
  if (spot) {
    label.hidden = false;
    label.textContent = spot.label;
    const wrap = $("stage-wrap").getBoundingClientRect();
    label.style.left = `${p.rect.left - wrap.left + p.cssX}px`;
    label.style.top = `${p.rect.top - wrap.top + p.cssY}px`;
  } else label.hidden = true;
});
canvas.addEventListener("mouseleave", () => { hoverId = null; $("hover-label").hidden = true; });
canvas.addEventListener("click", (evt) => {
  const p = stagePoint(evt);
  const spot = hotspotAt(p.x, p.y);
  if (spot) clickHotspot(spot.id);
  else if (state.phase === "playing" && !openPanel) { say("Shadow, dust, good joinery. The named things are the interesting ones."); sfx.click(); }
});

/* ---------- Keypad panel ---------- */
function refreshKeypad() {
  const disp = $("keypad-display");
  if (state.safeOpen) { disp.textContent = "OPEN"; disp.className = "open"; }
  else { disp.textContent = state.keypadEntry.padEnd(4, "·"); disp.className = ""; }
  const hasNote = state.inventory.includes("note");
  $("keypad-note").hidden = !hasNote;
  if (hasNote) $("keypad-note-text").textContent = NOTE_TEXT.join("\n");
}
function buildKeypad() {
  const grid = $("keypad-grid");
  for (const key of ["1","2","3","4","5","6","7","8","9","C","0","⌫"]) {
    const b = document.createElement("button");
    b.textContent = key;
    b.addEventListener("click", () => keypadKey(key));
    grid.appendChild(b);
  }
}
function keypadKey(key) {
  const before = [...state.inventory];
  let result;
  if (key === "C" || key === "⌫") result = clearEntry(state);
  else result = pressDigit(state, key);
  apply(result, before);
  refreshKeypad();
  if (result.event === "buzz") {
    const card = $("keypad-card");
    card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
  }
  if (result.event === "safe") setTimeout(closePanels, 900);
}

/* ---------- Cabinet dials ---------- */
function refreshDials() {
  const row = $("dial-row");
  row.innerHTML = "";
  state.dials.forEach((d, i) => {
    const b = document.createElement("button");
    b.className = "dial";
    b.title = `Dial ${i + 1}: ${DIAL_SYMBOLS[d]} — click to turn`;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 84;
    drawSymbol(cv.getContext("2d"), DIAL_SYMBOLS[d], 42, 42, 27, "#4a2c17");
    b.appendChild(cv);
    b.addEventListener("click", (evt) => {
      const before = [...state.inventory];
      apply(turnDial(state, i, evt.shiftKey ? -1 : 1), before);
      refreshDials();
      if (state.cabinetOpen) setTimeout(closePanels, 900);
    });
    row.appendChild(b);
  });
  $("dial-names").textContent = state.dials.map((d) => DIAL_SYMBOLS[d]).join(" · ")
    + (state.cabinetOpen ? " — open!" : "");
}

/* ---------- Books close-up ---------- */
function buildBooks() {
  const row = $("book-row");
  const books = [["moon", "crescent moon", "#274b73"], ["bell", "bell", "#6e2f35"], ["star", "star", "#2c5e46"]];
  for (const [sym, name, color] of books) {
    const div = document.createElement("div");
    div.className = "book-spine";
    div.style.background = `linear-gradient(180deg, ${color}, #1c1428)`;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 76;
    drawSymbol(cv.getContext("2d"), sym, 38, 38, 25, "#e8bc5e");
    div.appendChild(cv);
    const span = document.createElement("span");
    span.textContent = name;
    div.appendChild(span);
    row.appendChild(div);
  }
}

/* ---------- Win / reset / help ---------- */
function showWin() {
  const secs = elapsed();
  const g = grade(secs, state.hintsUsed, state.mistakes);
  $("win-stats").innerHTML = `
    <div class="stat grade"><div class="v">${g.letter}</div><div class="k">${g.title}</div></div>
    <div class="stat"><div class="v">${fmt(secs)}</div><div class="k">escape time</div></div>
    <div class="stat"><div class="v">${state.hintsUsed}</div><div class="k">hints used</div></div>
    <div class="stat"><div class="v">${g.score}</div><div class="k">score</div></div>`;
  showPanel("panel-win");
}
function reset(toTitle = false) {
  state = createState();
  frozenClock = null;
  refreshHud();
  if (toTitle) { showPanel("panel-title"); say("The study waits, lamplit and locked."); }
  else { closePanels(); apply(startGame(state)); }
}

$("btn-start").addEventListener("click", () => { closePanels(); apply(startGame(state)); });
$("btn-again").addEventListener("click", () => reset(false));
$("btn-reset").addEventListener("click", () => { sfx.creak(); reset(false); });
$("btn-help").addEventListener("click", () => { sfx.click(); showPanel("panel-help"); });
$("btn-hint").addEventListener("click", () => {
  if (state.phase !== "playing") return;
  apply(hint(state));
});
for (const b of document.querySelectorAll("[data-close]"))
  b.addEventListener("click", () => { sfx.click(); closePanels(); });

document.addEventListener("keydown", (evt) => {
  if (evt.key === "Escape") { closePanels(); return; }
  if (openPanel === "panel-keypad" && /^[0-9]$/.test(evt.key)) { keypadKey(evt.key); return; }
  if (openPanel === "panel-keypad" && (evt.key === "Backspace" || evt.key.toLowerCase() === "c")) { keypadKey("C"); return; }
  if (state.phase !== "playing") return;
  if (evt.key.toLowerCase() === "h") apply(hint(state));
  if (evt.key === "?") showPanel("panel-help");
});

/* ---------- Screenshot poses (?shot=title|room|keypad|win) ----------
   Deterministic staged states so the game's own screenshots show it whole:
   the room mid-escape, the powered keypad beside the note, the way out. */
function pose(name) {
  const play = (fn) => fn(state);
  if (name === "title") { showPanel("panel-title"); say("The study waits, lamplit and locked."); return; }
  startGame(state, Date.now() - 1000);
  play(() => interact(state, "rug"));
  play(() => interact(state, "drawer"));
  play(() => interact(state, "vent"));
  if (name === "room") {
    frozenClock = "02:47";
    say("Drawer open, vent bare, fuse in hand. The keypad by the door is dark — and the note knows its numbers.");
    refreshHud(); return;
  }
  play(() => interact(state, "keypad"));       // seat the fuse
  pressDigit(state, "9"); pressDigit(state, "1");
  if (name === "keypad") {
    frozenClock = "03:12";
    say("The keypad glows amber. Hour nine, circled day seventeen, five painted bells…");
    refreshHud(); showPanel("panel-keypad"); return;
  }
  if (name === "win") {
    pressDigit(state, "7"); pressDigit(state, "5");       // safe -> moon key
    state.dials = [0, 0, 0];
    turnDial(state, 1); turnDial(state, 2); turnDial(state, 2); // moon, bell, star
    interact(state, "chain");
    state.hintsUsed = 1;
    state.startedAt = Date.now() - 214000;                // 3:34 on the clock
    interact(state, "door");
    frozenClock = "03:34";
    say("The moon key turns like it was poured for this lock. The door opens on cold, clean night air.", "good");
    refreshHud(); showWin();
  }
}

/* ---------- Boot + render loop ---------- */
buildKeypad();
buildBooks();
$("note-text").textContent = NOTE_TEXT.join("\n");
const shot = new URLSearchParams(location.search).get("shot");
if (shot) pose(shot);
else { showPanel("panel-title"); say("The study waits, lamplit and locked."); }
refreshHud();

function frame(t) {
  drawRoom(ctx, state, t, hoverId);
  $("timer").textContent = frozenClock ?? (state.phase === "title" ? "00:00" : fmt(elapsed()));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
