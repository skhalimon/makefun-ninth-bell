// room.js — the clockmaker's study, drawn entirely on canvas.
// Logical stage is 1280x620; main.js scales it to fit and maps clicks back.

export const STAGE_W = 1280;
export const STAGE_H = 620;

// Clickable regions, back-to-front order matters for overlap (last wins).
export const HOTSPOTS = [
  { id: "window",   label: "Moonlit window",        x: 188, y: 62,  w: 172, h: 248 },
  { id: "clock",    label: "Grandfather clock — stopped", x: 398, y: 48, w: 112, h: 368 },
  { id: "painting", label: "Painting of bells",     x: 545, y: 58,  w: 232, h: 152 },
  { id: "calendar", label: "Calendar — October",    x: 792, y: 62,  w: 92,  h: 138 },
  { id: "safe",     label: "Wall safe",             x: 898, y: 66,  w: 72,  h: 96 },
  { id: "books",    label: "Bookshelf",             x: 538, y: 242, w: 258, h: 308 },
  { id: "cabinet",  label: "Cabinet — three symbol dials", x: 816, y: 282, w: 122, h: 268 },
  { id: "vent",     label: "Vent grille",           x: 196, y: 322, w: 96,  h: 66 },
  { id: "desk",     label: "Clockmaker's desk",     x: 172, y: 412, w: 348, h: 142 },
  { id: "drawer",   label: "Desk drawer",           x: 330, y: 452, w: 150, h: 62 },
  { id: "lamp",     label: "Oil lamp",              x: 301, y: 348, w: 58,  h: 72 },
  { id: "rug",      label: "Worn rug",              x: 452, y: 508, w: 392, h: 92 },
  { id: "keypad",   label: "Keypad panel",          x: 906, y: 196, w: 56,  h: 92 },
  { id: "door",     label: "The door out",          x: 982, y: 84,  w: 152, h: 470 },
  { id: "chain",    label: "Chain and padlock",     x: 982, y: 268, w: 152, h: 92 },
];

const INK = "#1a120b";
function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function box(c, x, y, w, h, fill, stroke = INK, lw = 3) {
  rect(c, x, y, w, h, fill);
  c.strokeStyle = stroke; c.lineWidth = lw; c.strokeRect(x, y, w, h);
}
function poly(c, pts, fill, stroke = null) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke(); }
}
function circle(c, x, y, r, fill, stroke = null) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke(); }
}
function line(c, x1, y1, x2, y2, stroke, lw = 3) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = lw; c.lineCap = "round"; c.stroke();
}
function text(c, str, x, y, size, fill, align = "center", font = "Georgia, serif", weight = "bold") {
  c.fillStyle = fill; c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align; c.textBaseline = "middle"; c.fillText(str, x, y);
}

export function drawSymbol(c, name, x, y, r, color) {
  c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = Math.max(2, r / 5); c.lineCap = "round";
  if (name === "moon") {
    c.beginPath(); c.arc(x, y, r, Math.PI * 0.35, Math.PI * 1.65); c.stroke();
    c.beginPath(); c.arc(x + r * 0.55, y, r * 0.78, Math.PI * 1.5, Math.PI * 0.5, true); c.stroke();
  } else if (name === "bell") {
    c.beginPath();
    c.moveTo(x - r * 0.75, y + r * 0.55);
    c.quadraticCurveTo(x - r * 0.7, y - r * 0.5, x, y - r * 0.85);
    c.quadraticCurveTo(x + r * 0.7, y - r * 0.5, x + r * 0.75, y + r * 0.55);
    c.closePath(); c.fill();
    circle(c, x, y + r * 0.82, r * 0.22, color);
    circle(c, x, y - r * 0.95, r * 0.16, color);
  } else if (name === "star") {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fill();
  } else if (name === "gear") {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      line(c, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, x + Math.cos(a) * r, y + Math.sin(a) * r, color, r / 3.2);
    }
    circle(c, x, y, r * 0.58, color);
    circle(c, x, y, r * 0.26, "#2b1d12");
  } else { // eye
    c.beginPath(); c.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2); c.stroke();
    circle(c, x, y, r * 0.34, color);
  }
  c.restore();
}

function drawShell(c, t) {
  // Back wall, side walls, ceiling, floor — one-point perspective.
  const grad = c.createLinearGradient(0, 0, 0, STAGE_H);
  grad.addColorStop(0, "#241a2e"); grad.addColorStop(1, "#171021");
  rect(c, 0, 0, STAGE_W, STAGE_H, grad);
  poly(c, [[150, 40], [1148, 40], [1148, 470], [150, 470]], "#3d2c46");            // back wall
  poly(c, [[0, 0], [150, 40], [150, 470], [0, 620]], "#2c1f38");                    // left wall
  poly(c, [[1280, 0], [1148, 40], [1148, 470], [1280, 620]], "#241831");            // right wall
  poly(c, [[0, 0], [1280, 0], [1148, 40], [150, 40]], "#1d1428");                   // ceiling
  poly(c, [[0, 620], [150, 470], [1148, 470], [1280, 620]], "#4a3220");             // floor
  // Wallpaper stripes + wainscot on the back wall.
  c.save(); c.beginPath(); c.rect(150, 40, 998, 430); c.clip();
  for (let x = 168; x < 1148; x += 44) rect(c, x, 40, 18, 430, "rgba(255,214,150,0.045)");
  rect(c, 150, 398, 998, 72, "#33241c");
  line(c, 150, 398, 1148, 398, "#5a4030", 5);
  for (let x = 190; x < 1120; x += 92) { c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = 3; c.strokeRect(x, 410, 68, 48); }
  c.restore();
  // Floor planks converging to the vanishing point.
  for (let i = -6; i <= 6; i++) line(c, 649 + i * 150, 620, 649 + i * 62, 470, "rgba(0,0,0,0.4)", 3);
  for (const [y, a] of [[492, .25], [522, .3], [560, .35], [600, .4]]) line(c, 60, y, 1220, y, `rgba(0,0,0,${a})`, 3);
  // Skirting.
  line(c, 150, 470, 1148, 470, "#20140d", 8);
}

function drawWindow(c, t) {
  const x = 188, y = 62, w = 172, h = 248;
  box(c, x - 8, y - 8, w + 16, h + 16, "#2b1d12");
  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#0d1b3d"); sky.addColorStop(0.7, "#1d3263"); sky.addColorStop(1, "#2c4a7c");
  rect(c, x, y, w, h, sky);
  // Stars (fixed pattern, gentle twinkle).
  for (let i = 0; i < 42; i++) {
    const sx = x + ((i * 53) % (w - 12)) + 6, sy = y + ((i * 37) % 150) + 8;
    c.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t / 900 + i));
    circle(c, sx, sy, i % 5 === 0 ? 2.2 : 1.3, "#dfe9ff");
  }
  c.globalAlpha = 1;
  circle(c, x + 118, y + 58, 30, "#f4ead0");                    // moon
  circle(c, x + 106, y + 50, 6, "#ddd0ae"); circle(c, x + 128, y + 70, 4.5, "#ddd0ae");
  const glow = c.createRadialGradient(x + 118, y + 58, 10, x + 118, y + 58, 110);
  glow.addColorStop(0, "rgba(220,232,255,0.35)"); glow.addColorStop(1, "rgba(220,232,255,0)");
  rect(c, x, y, w, h, glow);
  poly(c, [[x, y + h], [x + 46, y + h - 42], [x + 92, y + h - 18], [x + 130, y + h - 52], [x + w, y + h - 26], [x + w, y + h]], "#0a1226"); // rooftops
  for (let i = 0; i < 7; i++) rect(c, x + 16 + i * 22, y + h - 34 + (i % 3) * 7, 6, 8, "#ffca7a");
  line(c, x + w / 2, y, x + w / 2, y + h, "#2b1d12", 8);
  line(c, x, y + h / 2, x + w, y + h / 2, "#2b1d12", 8);
  // Curtains.
  poly(c, [[x - 8, y - 8], [x + 34, y - 8], [x + 18, y + h * 0.62], [x - 8, y + h * 0.8]], "#5e2130");
  poly(c, [[x + w + 8, y - 8], [x + w - 34, y - 8], [x + w - 18, y + h * 0.62], [x + w + 8, y + h * 0.8]], "#5e2130");
  rect(c, x - 14, y - 16, w + 28, 10, "#8a6a35");
  // Moonbeam spilling into the room.
  poly(c, [[x + 30, y + h], [x + w - 10, y + h], [x + w + 190, 560], [x + 120, 580]], "rgba(170,200,255,0.07)");
}

function drawClock(c) {
  const x = 398, y = 48, w = 112, h = 368;
  box(c, x, y + 40, w, h - 40, "#4a2c17");
  poly(c, [[x - 6, y + 44], [x + w / 2, y], [x + w + 6, y + 44]], "#5a3820", INK);
  circle(c, x + w / 2, y + 16, 9, "#c9a24d", INK);
  box(c, x + 10, y + 52, w - 20, 104, "#2b1d12");
  circle(c, x + w / 2, y + 104, 44, "#f0e3c2", "#8a6a35");
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    line(c, x + w / 2 + Math.sin(a) * 36, y + 104 - Math.cos(a) * 36,
            x + w / 2 + Math.sin(a) * 41, y + 104 - Math.cos(a) * 41, "#5a4632", i % 3 ? 2 : 4);
  }
  text(c, "12", x + w / 2, y + 76, 15, "#5a4632");
  text(c, "9", x + w / 2 - 30, y + 104, 16, "#8c2f2f");
  text(c, "3", x + w / 2 + 30, y + 104, 15, "#5a4632");
  text(c, "6", x + w / 2, y + 133, 15, "#5a4632");
  // Stopped at nine exactly: hour hand on 9, minute hand on 12.
  line(c, x + w / 2, y + 104, x + w / 2 - 26, y + 104, "#241a10", 6);
  line(c, x + w / 2, y + 104, x + w / 2, y + 68, "#241a10", 4);
  circle(c, x + w / 2, y + 104, 5, "#8a6a35", INK);
  box(c, x + 14, y + 168, w - 28, 168, "rgba(20,26,44,0.85)", "#8a6a35", 3); // glass door
  line(c, x + w / 2, y + 176, x + w / 2, y + 300, "#c9a24d", 4);              // still pendulum
  circle(c, x + w / 2, y + 312, 17, "#c9a24d", INK);
  rect(c, x + 22, y + 186, 10, 92, "#7a5a30"); rect(c, x + w - 32, y + 186, 10, 92, "#7a5a30"); // weights
  box(c, x - 4, y + h - 26, w + 8, 26, "#3a2212");
}

function drawPainting(c) {
  const x = 545, y = 58, w = 232, h = 152;
  box(c, x - 8, y - 8, w + 16, h + 16, "#8a6a35");
  box(c, x - 3, y - 3, w + 6, h + 6, "#5e451f", null, 0);
  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, "#2c2a55"); sky.addColorStop(0.62, "#7c4a63"); sky.addColorStop(1, "#c97e4e");
  rect(c, x, y, w, h, sky);
  circle(c, x + 186, y + 34, 15, "#f4ead0");
  poly(c, [[x, y + h], [x, y + 104], [x + 70, y + 88], [x + 150, y + 102], [x + w, y + 92], [x + w, y + h]], "#1c2438");
  rect(c, x, y + h - 26, w, 26, "#16263f"); // harbour water
  for (let i = 0; i < 9; i++) line(c, x + 12 + i * 25, y + h - 18 + (i % 3) * 6, x + 26 + i * 25, y + h - 18 + (i % 3) * 6, "rgba(255,202,122,0.55)", 2);
  // Five bells on a harbour beam — count them.
  line(c, x + 18, y + 44, x + w - 18, y + 44, "#241a10", 6);
  line(c, x + 26, y + 44, x + 26, y + 108, "#241a10", 6);
  line(c, x + w - 26, y + 44, x + w - 26, y + 108, "#241a10", 6);
  const sizes = [17, 23, 29, 23, 17];
  sizes.forEach((r, i) => {
    const bx = x + 42 + i * 37;
    line(c, bx, y + 44, bx, y + 56, "#241a10", 3);
    drawSymbol(c, "bell", bx, y + 56 + r * 0.8, r, i === 2 ? "#e8bc5e" : "#c9a24d");
  });
  text(c, "“five bells, harbour dusk”", x + w / 2, y + h + 22, 14, "#cbb98f", "center", "Georgia, serif", "italic");
}

function drawCalendar(c) {
  const x = 792, y = 62, w = 92, h = 138;
  box(c, x, y, w, h, "#e9dfc8");
  rect(c, x, y, w, 26, "#8c2f2f");
  text(c, "OCTOBER", x + w / 2, y + 14, 15, "#f6ecd6", "center", "Georgia, serif");
  const days = ["1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16","17","18","19","20","21"];
  days.forEach((d, i) => {
    const dx = x + 15 + (i % 7) * 11.5, dy = y + 42 + Math.floor(i / 7) * 17;
    text(c, d, dx, dy, 10.5, d === "17" ? "#8c2f2f" : "#6a5a44", "center", "Georgia, serif", d === "17" ? "bold" : "normal");
  });
  // The 17th, circled three times in red.
  const cx = x + 15 + (16 % 7) * 11.5, cy = y + 42 + 2 * 17;
  for (const r of [10, 12.5, 15]) {
    c.beginPath(); c.ellipse(cx, cy, r, r * 0.78, -0.15, 0, Math.PI * 2);
    c.strokeStyle = "rgba(160,40,40,0.85)"; c.lineWidth = 2.2; c.stroke();
  }
  text(c, "the day it stopped", x + w / 2, y + h - 16, 11.5, "#8c2f2f", "center", "Georgia, serif", "italic");
  circle(c, x + w / 2, y - 2, 4, "#c9a24d", INK);
}

function drawSafe(c, s) {
  const x = 898, y = 66, w = 72, h = 96;
  box(c, x, y, w, h, "#333a44");
  if (s.safeOpen) {
    box(c, x + 6, y + 6, w - 12, h - 12, "#10141c", "#59636f", 3);
    rect(c, x + 12, y + h - 30, w - 24, 16, "#24365e"); // blue velvet, now bare
    poly(c, [[x + w, y], [x + w + 26, y + 12], [x + w + 26, y + h - 12], [x + w, y + h]], "#454f5c", INK); // swung door
    circle(c, x + w + 13, y + h / 2, 10, "#c9a24d", INK);
  } else {
    box(c, x + 7, y + 7, w - 14, h - 14, "#3d4653", "#59636f", 3);
    circle(c, x + w / 2, y + h / 2 - 8, 15, "#59636f", INK);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.5;
      line(c, x + w / 2, y + h / 2 - 8, x + w / 2 + Math.cos(a) * 15, y + h / 2 - 8 + Math.sin(a) * 15, "#c9a24d", 4);
    }
    text(c, "SAFE", x + w / 2, y + h - 16, 12, "#aeb8c4", "center", "Georgia, serif");
  }
}

const BOOK_COLORS = ["#6e2f35", "#2f4d6e", "#3d6142", "#7a5a30", "#4d3566", "#8c4a2f", "#2f6e63", "#5e2130", "#35506e", "#6e5a2f"];
function drawBookshelf(c, s) {
  const x = 538, y = 242, w = 258, h = 308;
  box(c, x, y, w, h, "#3a2212");
  box(c, x + 10, y + 10, w - 20, h - 20, "#241610", null, 0);
  const shelfYs = [y + 96, y + 190, y + h - 14];
  // Top shelf: the three gold-symbol volumes, then ordinary gear tables.
  const symbols = ["moon", "bell", "star"];
  let bx = x + 22;
  symbols.forEach((sym, i) => {
    box(c, bx, y + 22, 40, 74, ["#274b73", "#6e2f35", "#2c5e46"][i]);
    rect(c, bx + 4, y + 30, 32, 3, "#c9a24d"); rect(c, bx + 4, y + 84, 32, 3, "#c9a24d");
    drawSymbol(c, sym, bx + 20, y + 59, 13, "#e8bc5e");
    bx += 46;
  });
  for (let i = 0; i < 4; i++) {
    const bw = 24 + (i * 7) % 10;
    box(c, bx, y + 30 + (i % 2) * 6, bw, 66 - (i % 2) * 6, BOOK_COLORS[(i * 3 + 1) % 10]);
    bx += bw + 4;
  }
  // Middle and bottom shelves: rows of books, one leaning, a gear orrery.
  for (const [row, base] of [[1, shelfYs[1]], [2, shelfYs[2]]]) {
    let px = x + 20;
    let i = 0;
    while (px < x + w - 52) {
      const bw = 18 + ((i * 11 + row * 5) % 13);
      const bh = 62 + ((i * 7 + row * 3) % 20);
      if (row === 1 && i === 5) { // leaning book
        c.save(); c.translate(px + 8, base); c.rotate(-0.22);
        box(c, -8, -bh, bw, bh, BOOK_COLORS[(i + row) % 10]); c.restore();
      } else {
        box(c, px, base - bh, bw, bh, BOOK_COLORS[(i * 2 + row * 3) % 10]);
        rect(c, px + 3, base - bh + 8, bw - 6, 2.5, "rgba(232,188,94,0.7)");
      }
      px += bw + 3.5; i++;
    }
    if (row === 2) { // brass orrery at the end of the bottom shelf
      const ox = x + w - 36, oy = base - 34;
      line(c, ox, base, ox, oy + 16, "#8a6a35", 4);
      circle(c, ox, oy, 9, "#e8bc5e", INK);
      c.beginPath(); c.ellipse(ox, oy, 24, 9, -0.35, 0, Math.PI * 2);
      c.strokeStyle = "#c9a24d"; c.lineWidth = 2.5; c.stroke();
      circle(c, ox + 21, oy - 8, 5, "#7fb0d8", INK);
    }
  }
  for (const sy of shelfYs) rect(c, x + 10, sy, w - 20, 9, "#4a2c17");
}

function drawCabinet(c, s) {
  const x = 816, y = 282, w = 122, h = 268;
  box(c, x, y, w, h, "#4a2c17");
  poly(c, [[x - 5, y], [x + w / 2, y - 20], [x + w + 5, y]], "#5a3820", INK);
  if (s.cabinetOpen) {
    box(c, x + 12, y + 16, w - 24, h - 90, "#1c1109", "#8a6a35", 3);
    rect(c, x + 20, y + 96, w - 40, 6, "#4a2c17");
    text(c, "empty now", x + w / 2, y + 64, 14, "#8a7a5e", "center", "Georgia, serif", "italic");
    poly(c, [[x + w - 12, y + 16], [x + w + 24, y + 34], [x + w + 24, y + h - 96], [x + w - 12, y + h - 74]], "#5a3820", INK);
  } else {
    box(c, x + 12, y + 16, w - 24, h - 90, "#54331c", "#2b1d12", 3);
    c.strokeStyle = "rgba(0,0,0,0.4)"; c.lineWidth = 3;
    c.strokeRect(x + 24, y + 30, w - 48, 62); c.strokeRect(x + 24, y + 106, w - 48, 62);
    circle(c, x + w - 24, y + 100, 5, "#c9a24d", INK);
  }
  // The three symbol dials along the cabinet's plinth.
  const names = ["moon", "bell", "star", "gear", "eye"];
  rect(c, x + 8, y + h - 66, w - 16, 54, "#2b1d12");
  s.dials.forEach((d, i) => {
    const cx = x + 30 + i * 32, cy = y + h - 39;
    circle(c, cx, cy, 15, s.cabinetOpen ? "#3d6142" : "#e9dfc8", "#8a6a35");
    drawSymbol(c, names[d], cx, cy, 9, s.cabinetOpen ? "#e8f2e2" : "#4a2c17");
  });
  text(c, "three dials", x + w / 2, y + h + 16, 13, "#cbb98f", "center", "Georgia, serif", "italic");
}

function drawVent(c, s) {
  const x = 196, y = 322, w = 96, h = 66;
  box(c, x, y, w, h, "#20242c");
  if (s.ventOpen) {
    rect(c, x + 6, y + 6, w - 12, h - 12, "#07090e");
    poly(c, [[x + w, y], [x + w + 30, y + 16], [x + w + 30, y + h + 26], [x + w, y + h]], "#39414e", INK); // grille swung aside
    for (let i = 0; i < 4; i++) line(c, x + w + 4, y + 14 + i * 15, x + w + 27, y + 24 + i * 15, "#14181f", 4);
    text(c, "fuse was here", x + w / 2, y + h / 2, 12, "#5e6a78", "center", "Georgia, serif", "italic");
  } else {
    for (let i = 0; i < 4; i++) rect(c, x + 10, y + 10 + i * 13, w - 20, 6, "#454f5c");
    for (const [sx, sy] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) {
      circle(c, sx, sy, 4.5, "#aeb8c4", INK);
      line(c, sx - 3, sy, sx + 3, sy, "#333a44", 2);
    }
  }
}

function drawDesk(c, s, t) {
  const x = 172, y = 412, w = 348, h = 142;
  poly(c, [[x, y + 34], [x + 26, y], [x + w - 10, y], [x + w, y + 34]], "#6b4426", INK); // desktop
  box(c, x + 6, y + 34, w - 12, h - 34, "#4a2c17");
  // Papers, calipers, cold cup on top.
  c.save(); c.translate(x + 196, y + 16); c.rotate(-0.08);
  rect(c, -42, -12, 84, 26, "#e9dfc8");
  for (let i = 0; i < 3; i++) line(c, -34, -5 + i * 7, 30 - i * 9, -5 + i * 7, "#8a7a5e", 2);
  c.restore();
  circle(c, x + 258, y + 14, 13, "#7fb0d8", INK); circle(c, x + 258, y + 14, 9, "#3a2415");
  line(c, x + 118, y + 24, x + 142, y + 4, "#c9a24d", 3); line(c, x + 142, y + 4, x + 158, y + 24, "#c9a24d", 3);
  // Drawer (right), cupboard (left).
  box(c, x + 22, y + 52, 118, 74, "#54331c", "#2b1d12", 3);
  circle(c, x + 81, y + 89, 6, "#c9a24d", INK);
  const dx = 330, dy = 452;
  if (s.drawerOpen) {
    poly(c, [[dx, dy + 62], [dx + 150, dy + 62], [dx + 168, dy + 92], [dx + 18, dy + 92]], "#6b4426", INK); // pulled out
    rect(c, dx + 16, dy + 66, 128, 20, "#2b1d12");
    circle(c, dx + 52, dy + 76, 9, "#c9a24d", INK); // pocket watch left behind
    line(c, dx + 52, dy + 76, dx + 52, dy + 69, "#241a10", 2);
    box(c, dx, dy, 150, 62, "#3a2212", "#2b1d12", 3);
    rect(c, dx + 8, dy + 8, 134, 46, "#241610");
    rect(c, dx + 70, dy + 16, 56, 30, "#e9dfc8");
  } else {
    box(c, dx, dy, 150, 62, "#5e3a20", "#2b1d12", 3);
    c.strokeStyle = "rgba(0,0,0,0.4)"; c.lineWidth = 3; c.strokeRect(dx + 12, dy + 10, 126, 42);
    circle(c, dx + 75, dy + 26, 7, "#c9a24d", INK);           // brass-rimmed keyhole
    rect(c, dx + 72.5, dy + 26, 5, 12, "#241a10");
    line(c, dx + 48, dy + 50, dx + 102, dy + 50, "#c9a24d", 5); // handle
  }
  rect(c, x + 6, y + h - 10, w - 12, 10, "#33200f");
  // Oil lamp with breathing glow.
  const lx = 330, ly = 412;
  const flicker = 0.92 + 0.08 * Math.sin(t / 160) * Math.sin(t / 57);
  const glow = c.createRadialGradient(lx, ly - 34, 6, lx, ly - 34, 210 * flicker);
  glow.addColorStop(0, "rgba(255,190,90,0.42)"); glow.addColorStop(1, "rgba(255,190,90,0)");
  rect(c, lx - 220, ly - 250, 440, 300, glow);
  poly(c, [[lx - 20, ly], [lx + 20, ly], [lx + 12, ly - 14], [lx - 12, ly - 14]], "#8a6a35", INK);
  rect(c, lx - 5, ly - 30, 10, 18, "#6e5527");
  poly(c, [[lx - 11, ly - 28], [lx - 7, ly - 62], [lx + 7, ly - 62], [lx + 11, ly - 28]], "rgba(255,220,150,0.35)", "rgba(255,230,180,0.8)");
  c.beginPath(); c.ellipse(lx, ly - 44, 6, 13 * flicker, 0, 0, Math.PI * 2);
  c.fillStyle = "#ffca7a"; c.fill();
  c.beginPath(); c.ellipse(lx, ly - 40, 3, 7, 0, 0, Math.PI * 2);
  c.fillStyle = "#fff3d6"; c.fill();
}

function drawRug(c, s) {
  const pts = [[452, 600], [512, 508], [782, 508], [844, 600]];
  poly(c, pts, "#5e2130", "#2b0f16");
  poly(c, [[478, 592], [528, 518], [768, 518], [818, 592]], "#6e2a3a");
  poly(c, [[540, 584], [572, 530], [724, 530], [756, 584]], "#7c3547");
  drawSymbol(c, "bell", 648, 557, 17, "rgba(232,188,94,0.85)");
  for (let i = 0; i < 7; i++) line(c, 470 + i * 58, 600, 462 + i * 58, 612, "#cbb98f", 2.5); // fringe
  if (s.rugLifted) {
    poly(c, [[452, 600], [512, 508], [566, 540], [520, 600]], "#8c4a58", "#2b0f16"); // curled corner
    poly(c, [[452, 600], [520, 600], [566, 540]], "#3d2c1e");
    text(c, "key was here", 508, 586, 12.5, "#d8c9a8", "center", "Georgia, serif", "italic");
  }
}

function drawKeypad(c, s, t) {
  const x = 906, y = 196, w = 56, h = 92;
  box(c, x, y, w, h, "#22262e");
  const screen = s.fuseIn ? (s.safeOpen ? "#2c5e46" : "#3d2c10") : "#101216";
  box(c, x + 7, y + 8, w - 14, 24, screen, "#454f5c", 2);
  if (s.fuseIn) {
    const shown = s.safeOpen ? "OPEN" : (s.keypadEntry.padEnd(4, "·"));
    text(c, shown, x + w / 2, y + 21, s.safeOpen ? 13 : 16, s.safeOpen ? "#b8f0c8" : "#ffca7a", "center", "monospace");
  } else {
    text(c, "dark", x + w / 2, y + 21, 12, "#4a5462", "center", "Georgia, serif", "italic");
  }
  for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) {
    circle(c, x + 15 + col * 13, y + 46 + r * 14, 5, s.fuseIn ? "#aeb8c4" : "#454f5c", INK);
  }
  // Fuse socket under the panel.
  box(c, x + 14, y + h + 6, 28, 12, "#171a20", "#454f5c", 2);
  if (s.fuseIn) { rect(c, x + 19, y + h + 8, 18, 8, "#ffca7a"); }
  else if (Math.sin(t / 500) > 0.2) text(c, "no fuse", x + w / 2, y + h + 30, 12, "#c98a8a", "center", "Georgia, serif", "italic");
}

function drawDoor(c, s, t) {
  const x = 982, y = 84, w = 152, h = 470;
  box(c, x - 10, y - 10, w + 20, h + 10, "#2b1d12");
  if (s.phase === "won") {
    const light = c.createLinearGradient(x, y, x + w, y + h);
    light.addColorStop(0, "#ffe9b8"); light.addColorStop(0.55, "#cfe0ff"); light.addColorStop(1, "#8fb0e0");
    rect(c, x, y, w, h, light);
    circle(c, x + 104, y + 66, 24, "#fff6da");
    poly(c, [[x, y + h], [x + 40, y + h - 90], [x + 96, y + h - 46], [x + w, y + h - 110], [x + w, y + h]], "#5e7ca8");
    poly(c, [[x, y], [x + 34, y + 26], [x + 34, y + h - 20], [x, y + h]], "#4a2c17", INK); // door swung wide
    const spill = c.createRadialGradient(x + w / 2, y + h, 20, x + w / 2, y + h, 340);
    spill.addColorStop(0, "rgba(255,233,184,0.4)"); spill.addColorStop(1, "rgba(255,233,184,0)");
    poly(c, [[x - 300, 620], [x + 10, y + h - 6], [x + w, y + h - 6], [x + w + 110, 620]], spill);
    return;
  }
  box(c, x, y, w, h, "#4a2c17", null, 0);
  for (let i = 0; i < 4; i++) line(c, x + 30 + i * 32, y + 6, x + 30 + i * 32, y + h - 6, "rgba(0,0,0,0.35)", 3);
  c.strokeStyle = "rgba(0,0,0,0.45)"; c.lineWidth = 4;
  c.strokeRect(x + 20, y + 30, w - 40, 150); c.strokeRect(x + 20, y + 330, w - 40, 110);
  rect(c, x, y + 196, w, 16, "#33200f"); rect(c, x, y + 452, w, 16, "#33200f"); // iron straps
  // Crescent keyhole plate + handle.
  circle(c, x + 26, y + 300, 17, "#8a6a35", INK);
  drawSymbol(c, "moon", x + 26, y + 300, 10, "#241a10");
  circle(c, x + 26, y + 252, 11, "none", "#c9a24d");
  c.beginPath(); c.arc(x + 26, y + 252, 11, 0, Math.PI * 2);
  c.strokeStyle = "#c9a24d"; c.lineWidth = 5; c.stroke();
  if (!s.chainOff) {
    // Heavy chain slung across, padlock at its heart.
    const sag = (px) => y + 222 + Math.sin(((px - x) / w) * Math.PI) * 34;
    for (let px = x - 4; px <= x + w + 4; px += 15) {
      c.save(); c.translate(px, sag(px)); c.rotate(Math.cos(((px - x) / w) * Math.PI) * 0.5 + ((px / 15) % 2 ? 0.5 : -0.5));
      c.beginPath(); c.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2);
      c.strokeStyle = "#9aa4b2"; c.lineWidth = 4.5; c.stroke();
      c.strokeStyle = "rgba(20,24,32,0.7)"; c.lineWidth = 1.6; c.stroke();
      c.restore();
    }
    const lx = x + w / 2, ly = y + 262;
    c.beginPath(); c.arc(lx, ly - 14, 15, Math.PI, 0);
    c.strokeStyle = "#aeb8c4"; c.lineWidth = 7; c.stroke();
    box(c, lx - 23, ly - 14, 46, 42, "#8a6a35");
    box(c, lx - 23, ly - 14, 46, 10, "#a8843f", null, 0);
    circle(c, lx, ly + 4, 6.5, "#241a10");
    rect(c, lx - 3, ly + 4, 6, 13, "#241a10");
    drawSymbol(c, "bell", lx, ly + 24, 0.1, "transparent");
  } else {
    // Chain pooled on the floor, padlock open beside it.
    for (let i = 0; i < 8; i++) {
      c.beginPath(); c.ellipse(x + 22 + i * 15, y + h - 14 + (i % 2) * 7, 9, 5.5, i * 0.4, 0, Math.PI * 2);
      c.strokeStyle = "#9aa4b2"; c.lineWidth = 4; c.stroke();
    }
    box(c, x + w - 34, y + h - 34, 30, 26, "#8a6a35");
    c.beginPath(); c.arc(x + w - 19, y + h - 36, 10, Math.PI * 1.05, Math.PI * 2.15);
    c.strokeStyle = "#aeb8c4"; c.lineWidth = 5; c.stroke();
  }
}

function drawDust(c, t) {
  for (let i = 0; i < 36; i++) {
    const x = ((i * 173 + t * 0.008 * (1 + (i % 3))) % STAGE_W);
    const y = 70 + ((i * 97 + Math.sin(t / 1400 + i) * 22) % 460);
    c.globalAlpha = 0.1 + 0.14 * Math.abs(Math.sin(t / 1100 + i * 1.7));
    circle(c, x, y, 1.6, "#ffe9c4");
  }
  c.globalAlpha = 1;
  // Vignette.
  const v = c.createRadialGradient(640, 300, 340, 640, 310, 860);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(5,2,10,0.55)");
  rect(c, 0, 0, STAGE_W, STAGE_H, v);
}

export function drawRoom(c, s, t, hoverId = null) {
  drawShell(c, t);
  drawWindow(c, t);
  drawClock(c);
  drawPainting(c);
  drawCalendar(c);
  drawSafe(c, s);
  drawBookshelf(c, s);
  drawCabinet(c, s);
  drawVent(c, s);
  drawDesk(c, s, t);
  drawRug(c, s);
  drawKeypad(c, s, t);
  drawDoor(c, s, t);
  drawDust(c, t);
  if (hoverId && s.phase === "playing") {
    const spot = HOTSPOTS.find((h) => h.id === hoverId);
    if (spot) {
      c.save();
      c.strokeStyle = "rgba(255,202,122,0.9)"; c.lineWidth = 3;
      c.setLineDash([9, 6]); c.lineDashOffset = -t / 40;
      c.strokeRect(spot.x - 4, spot.y - 4, spot.w + 8, spot.h + 8);
      c.restore();
    }
  }
}
