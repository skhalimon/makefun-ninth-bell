// puzzle.js — pure state machine for The Ninth Bell. No DOM, no timers:
// every rule of the room lives here so the whole solve chain can be unit-tested.

export const KEYPAD_CODE = "9175"; // hour 9 · circled day 17 · five painted bells
export const DIAL_SYMBOLS = ["moon", "bell", "star", "gear", "eye"];
export const DIAL_SOLUTION = ["moon", "bell", "star"]; // gold symbols on the book spines, left to right

export const ITEMS = {
  brassKey:   { name: "Brass key",   icon: "🗝", blurb: "Small and warm. It was hiding under the rug." },
  screwdriver:{ name: "Screwdriver", icon: "🪛", blurb: "Flat-head, well used. Screws fear it." },
  note:       { name: "Torn note",   icon: "✉",  blurb: "The clockmaker's handwriting. Click to read." },
  fuse:       { name: "Glass fuse",  icon: "⚡", blurb: "A fat glass fuse, filament intact." },
  chainKey:   { name: "Chain key",   icon: "🔑", blurb: "Heavy iron key with a bell-shaped bow." },
  moonKey:    { name: "Moon key",    icon: "🌙", blurb: "Silver key, crescent bow. It hums faintly." },
};

export const NOTE_TEXT = [
  "“If you are reading this, the ninth bell never rang",
  "and the study has locked itself against the night.",
  "",
  "The keypad by the door wants four numbers,",
  "and the room already knows them. Read it in order:",
  "",
  "  1 · the hour the clock stopped",
  "  2 · the day I circled on the calendar",
  "  3 · the bells I painted, counted one by one",
  "",
  "The cabinet keeps its own counsel —",
  "ask the bookshelf, spine by spine, left to right.",
  "",
  "— E. Vane, clockmaker”",
];

export function createState() {
  return {
    phase: "title",            // title | playing | won
    inventory: [],             // item ids, in the order found
    selected: null,            // item id the player is holding up
    rugLifted: false,
    drawerOpen: false,
    ventOpen: false,
    fuseIn: false,             // fuse seated in the keypad panel
    keypadEntry: "",
    safeOpen: false,
    dials: [2, 4, 0],          // indices into DIAL_SYMBOLS (star, eye, moon) — never the solution
    cabinetOpen: false,
    chainOff: false,
    doorUnlocked: false,
    hintsUsed: 0,
    mistakes: 0,
    startedAt: null,
    finishedAt: null,
  };
}

const has = (s, item) => s.inventory.includes(item);
function give(s, item) { if (!has(s, item)) s.inventory.push(item); }
const say = (msg, event = "info") => ({ ok: true, msg, event });
const deny = (msg, event = "deny") => ({ ok: false, msg, event });

export function startGame(s, now = Date.now()) {
  s.phase = "playing";
  s.startedAt = now;
  return say("The door clicks shut behind you. Somewhere, a bell that never rang is waiting.", "start");
}

export function liftRug(s) {
  if (s.rugLifted) return say("The rug's corner stays curled back. Nothing else under there but dust and a faint ring stain.");
  s.rugLifted = true;
  give(s, "brassKey");
  return say("Under the rug's corner: a small brass key, still warm. Taken.", "pickup");
}

export function openDrawer(s) {
  if (s.drawerOpen) return say("The drawer stands open: gear sketches, a stopped pocket watch, nothing more to take.");
  if (!has(s, "brassKey")) return deny("The desk drawer is locked. The keyhole is small and brass-rimmed — a small brass key would fit.");
  s.drawerOpen = true;
  give(s, "screwdriver");
  give(s, "note");
  return say("The brass key turns with a sigh. Inside: a screwdriver and a torn note. Both taken — read the note.", "unlock");
}

export function openVent(s) {
  if (s.ventOpen) return say("The vent gapes open. Cool air, dust, and the ghost of a fuse-shaped hollow.");
  if (!has(s, "screwdriver")) return deny("Four slotted screws hold the vent grille. You need a flat-head screwdriver.");
  s.ventOpen = true;
  give(s, "fuse");
  return say("Four screws, four soft ticks. Behind the grille, taped to the duct: a glass fuse. Taken.", "pickup");
}

export function seatFuse(s) {
  if (s.fuseIn) return say("The fuse sits snug in its clips. The keypad glows amber, awake.");
  if (!has(s, "fuse")) return deny("The keypad is dark. Its fuse socket is empty — the panel needs a fuse before it will listen.");
  s.fuseIn = true;
  return say("The fuse clicks into its clips. The keypad wakes with an amber glow: four empty squares.", "power");
}

export function pressDigit(s, digit) {
  if (!s.fuseIn) return deny("The keypad is dark and dead. No power, no numbers.");
  if (s.safeOpen) return say("The safe already stands open. The keypad has done its work.");
  if (!/^[0-9]$/.test(String(digit))) return deny("That is not a digit.");
  if (s.keypadEntry.length >= 4) return deny("Four squares, four numbers. Clear it or let it judge.");
  s.keypadEntry += String(digit);
  if (s.keypadEntry.length < 4) return say(`Entered ${s.keypadEntry}…`, "beep");
  return judgeCode(s);
}

export function clearEntry(s) {
  s.keypadEntry = "";
  return say("Entry cleared. Four empty squares again.", "beep");
}

export function judgeCode(s) {
  if (s.keypadEntry === KEYPAD_CODE) {
    s.keypadEntry = "";
    s.safeOpen = true;
    give(s, "moonKey");
    return say("A deep clunk — the wall safe swings open. Inside, on blue velvet: the silver moon key. Taken.", "safe");
  }
  s.keypadEntry = "";
  s.mistakes += 1;
  return deny("Buzz. The panel shakes its head. The room knows the numbers — hour, circled day, painted bells.", "buzz");
}

export function turnDial(s, index, step = 1) {
  if (s.cabinetOpen) return say("The cabinet stands open, its dials at rest on moon, bell, star.");
  const n = DIAL_SYMBOLS.length;
  s.dials[index] = ((s.dials[index] + step) % n + n) % n;
  const shown = s.dials.map((d) => DIAL_SYMBOLS[d]);
  if (shown.join() === DIAL_SOLUTION.join()) {
    s.cabinetOpen = true;
    give(s, "chainKey");
    return say("Moon, bell, star — the cabinet door springs open. Inside hangs the heavy chain key. Taken.", "unlock");
  }
  return say(`Dial ${index + 1} clicks to ${DIAL_SYMBOLS[s.dials[index]]}. The cabinet stays shut.`, "click");
}

export function removeChain(s) {
  if (s.chainOff) return say("The chain hangs loose from its hook, padlock open. Only the door's own lock remains.");
  if (!has(s, "chainKey")) return deny("A heavy chain and padlock bar the door. The padlock wants a heavy iron key — bell-shaped bow, by the look of the keyway.");
  s.chainOff = true;
  return say("The chain key turns; the padlock drops open and the chain slithers to the floor. One lock left.", "unlock");
}

export function unlockDoor(s, now = Date.now()) {
  if (s.phase === "won") return say("You are already out. The night air has never tasted better.");
  if (!s.chainOff) return deny("The chain still bars the door. Chain first, then the lock itself.");
  if (!has(s, "moonKey")) return deny("The door's keyhole is crescent-shaped. It wants a silver key with a moon for a bow.");
  s.doorUnlocked = true;
  s.phase = "won";
  s.finishedAt = now;
  return say("The moon key turns like it was poured for this lock. The door opens on cold, clean night air.", "win");
}

// One entry point for every clickable thing in the room. The right item is
// auto-used when you click its target; selecting an item first also works.
export function interact(s, target) {
  switch (target) {
    case "rug": return liftRug(s);
    case "drawer": return openDrawer(s);
    case "vent": return openVent(s);
    case "keypad": return s.fuseIn ? say("The keypad glows amber. Four numbers: hour, circled day, painted bells.", "openKeypad")
                                    : seatFuse(s);
    case "cabinet": return s.cabinetOpen ? say("The cabinet stands open and empty, dials resting on moon, bell, star.")
                                         : say("Three symbol dials guard the cabinet. The bookshelf knows the order.", "openCabinet");
    case "safe": return s.safeOpen ? say("The wall safe stands open, blue velvet bare. The moon key is yours.")
                                   : say("A wall safe, shut tight, wired to the keypad beside the door. Feed the keypad its four numbers.");
    case "door": return !s.chainOff ? removeChain(s) : unlockDoor(s);
    case "chain": return removeChain(s);
    case "clock": return say("The grandfather clock stopped at nine exactly — both hands married at the top, pendulum still. The ninth bell never rang.");
    case "calendar": return say("October. One day is circled three times in red ink: the 17th. Whatever happened, it happened then.");
    case "painting": return say("A painting of bells over a harbour at dusk. Count them: five bells, each painted with a gold rim.");
    case "books": return say("Three fat volumes with gold symbols on their spines, left to right: a crescent moon, a bell, a star. The rest are gear tables.", "openBooks");
    case "window": return say("Moonlight, rooftops, a harbour far below. The window is painted shut — of course it is.");
    case "desk": return say("Gear sketches, calipers, a cup gone cold. The drawer is the interesting part.");
    case "lamp": return say("The oil lamp burns steady and gold. It is the only warm thing in the room, besides you.");
    default: return say("Nothing there but shadow and good joinery.");
  }
}

export function objective(s) {
  if (s.phase === "won") return "You escaped the clockmaker's study.";
  if (!s.rugLifted) return "Search the room. Something small is hidden in plain sight.";
  if (!s.drawerOpen) return "The brass key must fit something. Try the desk drawer.";
  if (!s.ventOpen && !s.fuseIn) return "Read the note. Then find what the screwdriver opens.";
  if (!s.fuseIn) return "The keypad by the door is dark. It needs power.";
  if (!s.safeOpen && !s.cabinetOpen) return "Two locks left: the keypad's four numbers, and the cabinet's three symbols.";
  if (!s.safeOpen) return "The keypad wants four numbers: hour, circled day, painted bells.";
  if (!s.cabinetOpen) return "The cabinet dials want the bookshelf's order, spine by spine.";
  if (!s.chainOff) return "Chain key in hand. The padlocked chain on the door is next.";
  return "One lock left. The moon key, then the night.";
}

const HINTS = [
  "Look low. Rugs hide small, warm, brass things.",
  "A small brass key, a small brass-rimmed keyhole — the desk drawer.",
  "Read the torn note in your inventory. It explains the whole room.",
  "Slotted screws fear a flat-head screwdriver. Check the vent grille.",
  "A dark keypad with an empty fuse socket wants the fuse from the vent.",
  "Four numbers, in the note's order: the hour the clock stopped (9), the circled day (17), the painted bells (5).",
  "Cabinet dials, left to right, copy the gold book spines: moon, bell, star.",
  "The chain key takes the padlock; the moon key takes the door. Chain first.",
];

export function hint(s) {
  let i = 0;
  if (s.rugLifted) i = 1;
  if (s.drawerOpen) i = 2;
  if (has(s, "note") && s.drawerOpen) i = 3;
  if (s.ventOpen) i = 4;
  if (s.fuseIn) i = 5;
  if (s.safeOpen) i = 6;
  if (s.cabinetOpen && s.safeOpen) i = 7;
  s.hintsUsed += 1;
  return { ok: true, msg: "Hint: " + HINTS[i], event: "hint" };
}

export function grade(seconds, hintsUsed, mistakes) {
  const score = Math.max(100, Math.round(1000 - seconds * 1.2 - hintsUsed * 50 - mistakes * 25));
  const letter = score >= 850 ? "S" : score >= 700 ? "A" : score >= 550 ? "B" : score >= 400 ? "C" : "D";
  const title = { S: "Master of the Ninth Bell", A: "Clockmaker's Equal", B: "Steady Hand", C: "Out, Eventually", D: "The Room Took Pity" }[letter];
  return { score, letter, title };
}
