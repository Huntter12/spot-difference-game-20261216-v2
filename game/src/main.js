// The Twin Festivals — Spot the Difference.
// Three festival postcards, each painted twice by the same procedural code:
// the ORIGINAL and THE TWIN differ in exactly twelve fair, findable ways.
// Panels fill the 1280x800 frame under one slim HUD bar, so the game reads
// at thumbnail size: two pictures, coral rings on found differences, a big
// REMAINING counter. Tools: blink comparator (hold B), magnifier lens (L),
// three hints, streak scoring, keyboard crosshair, synthesized sound.

const W = 1280, H = 800;
const PANEL_W = 624, PANEL_H = 716;
const PANEL_X = [8, 648], PANEL_Y = 76;
const DIFFS_PER_SCENE = 12;
const TIME_PER_SCENE = 240;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

// ---------- small drawing helpers (panel-local coordinates) ----------
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function seg(c, x1, y1, x2, y2, color, width) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.stroke();
}
function txt(c, s, x, y, font, color, align = 'center') {
  c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
function grad(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [t, col] of stops) g.addColorStop(t, col);
  return g;
}
// Deterministic scatter so both twins share every deco detail.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function cloud(c, x, y, s, color = '#ffffff') {
  c.fillStyle = color;
  ell(c, x, y, 46 * s, 20 * s, color);
  ell(c, x - 34 * s, y + 6 * s, 32 * s, 15 * s, color);
  ell(c, x + 36 * s, y + 6 * s, 34 * s, 16 * s, color);
  ell(c, x + 2 * s, y - 13 * s, 30 * s, 18 * s, color);
}
function bird(c, x, y, s, color) {
  c.beginPath();
  c.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95);
  c.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85);
  c.strokeStyle = color; c.lineWidth = 3 * s; c.lineCap = 'round'; c.stroke();
}
function sunFace(c, x, y, r, twin, shades) {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    seg(c, x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4),
      x + Math.cos(a) * (r + 20), y + Math.sin(a) * (r + 20), '#ffb703', 7);
  }
  circ(c, x, y, r, '#ffd60a');
  circ(c, x, y, r - 5, '#ffe45e');
  ell(c, x - r * 0.45, y + r * 0.28, r * 0.2, r * 0.13, '#ffb4a2');
  ell(c, x + r * 0.45, y + r * 0.28, r * 0.2, r * 0.13, '#ffb4a2');
  if (twin === shades) {
    rr(c, x - r * 0.72, y - r * 0.34, r * 0.62, r * 0.42, 8); c.fillStyle = '#14213d'; c.fill();
    rr(c, x + r * 0.1, y - r * 0.34, r * 0.62, r * 0.42, 8); c.fillStyle = '#14213d'; c.fill();
    seg(c, x - r * 0.1, y - r * 0.2, x + r * 0.1, y - r * 0.2, '#14213d', 5);
    seg(c, x - r * 0.55, y - r * 0.26, x - r * 0.3, y - r * 0.05, '#8ecae6', 5);
    seg(c, x + r * 0.28, y - r * 0.26, x + r * 0.53, y - r * 0.05, '#8ecae6', 5);
  } else {
    circ(c, x - r * 0.34, y - r * 0.12, r * 0.09, '#5a3a00');
    circ(c, x + r * 0.34, y - r * 0.12, r * 0.09, '#5a3a00');
  }
  c.beginPath(); c.arc(x, y + r * 0.08, r * 0.42, Math.PI * 0.15, Math.PI * 0.85);
  c.strokeStyle = '#5a3a00'; c.lineWidth = 4.5; c.lineCap = 'round'; c.stroke();
}
function bunting(c, x1, y1, x2, y2, sag, colors, flipIndex = -1, flipColor = '') {
  const n = 9;
  c.beginPath(); c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  c.strokeStyle = 'rgba(20,33,61,.55)'; c.lineWidth = 2.5; c.stroke();
  for (let i = 0; i < n; i++) {
    const t0 = (i + 0.12) / n, t1 = (i + 0.88) / n;
    const px = (t) => (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const py = (t) => (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    const col = i === flipIndex ? flipColor : colors[i % colors.length];
    poly(c, [[px(t0), py(t0)], [px(t1), py(t1)], [(px(t0) + px(t1)) / 2, (py(t0) + py(t1)) / 2 + 30]], col);
  }
}
function tree(c, x, y, s, leaf, fruit) {
  seg(c, x, y, x, y - 52 * s, '#6f4518', 13 * s);
  circ(c, x, y - 92 * s, 46 * s, leaf);
  circ(c, x - 36 * s, y - 66 * s, 32 * s, leaf);
  circ(c, x + 36 * s, y - 66 * s, 32 * s, leaf);
  circ(c, x - 14 * s, y - 108 * s, 30 * s, leaf);
  if (fruit) {
    const spots = [[-28, -96], [8, -118], [30, -82], [-6, -74], [22, -104], [-38, -70], [0, -92]];
    for (const [dx, dy] of spots) circ(c, x + dx * s, y + dy * s, 7 * s, fruit);
  }
}
function signBoard(c, x, y, w, h, label, bg, fg) {
  seg(c, x - w / 2 + 14, y + h / 2, x - w / 2 + 14, y + h / 2 + 34, '#6f4518', 8);
  seg(c, x + w / 2 - 14, y + h / 2, x + w / 2 - 14, y + h / 2 + 34, '#6f4518', 8);
  rr(c, x - w / 2, y - h / 2, w, h, 10); c.fillStyle = bg; c.fill();
  c.strokeStyle = '#ffd60a'; c.lineWidth = 3; c.stroke();
  txt(c, label, x, y + 2, `bold ${Math.round(h * 0.52)}px Georgia, serif`, fg);
}
function balloon(c, x, y, r, stripes, basketFlag) {
  ell(c, x, y + r * 1.72, r * 0.42, r * 0.1, 'rgba(20,33,61,.16)');
  c.save();
  c.beginPath(); c.ellipse(x, y, r * 0.86, r, 0, 0, Math.PI * 2); c.clip();
  const n = stripes.length;
  for (let i = 0; i < n; i++) {
    c.fillStyle = stripes[i];
    c.fillRect(x - r + (2 * r * i) / n, y - r, (2 * r) / n + 1, 2 * r);
  }
  const sheen = c.createLinearGradient(x - r, y, x + r, y);
  sheen.addColorStop(0, 'rgba(255,255,255,.34)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(20,33,61,.20)');
  c.fillStyle = sheen; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
  c.beginPath(); c.ellipse(x, y, r * 0.86, r, 0, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(20,33,61,.28)'; c.lineWidth = 3; c.stroke();
  poly(c, [[x - r * 0.3, y + r * 0.92], [x + r * 0.3, y + r * 0.92], [x + r * 0.2, y + r * 1.18], [x - r * 0.2, y + r * 1.18]], '#8a5a2b');
  seg(c, x - r * 0.42, y + r * 0.8, x - r * 0.2, y + r * 1.18, '#5a3a00', 3);
  seg(c, x + r * 0.42, y + r * 0.8, x + r * 0.2, y + r * 1.18, '#5a3a00', 3);
  rr(c, x - r * 0.24, y + r * 1.16, r * 0.48, r * 0.34, 5); c.fillStyle = '#a9713a'; c.fill();
  c.strokeStyle = '#6f4518'; c.lineWidth = 3; c.stroke();
  seg(c, x - r * 0.24, y + r * 1.33, x + r * 0.24, y + r * 1.33, '#6f4518', 3);
  if (basketFlag) {
    seg(c, x + r * 0.24, y + r * 1.16, x + r * 0.24, y + r * 0.82, '#5a3a00', 4);
    poly(c, [[x + r * 0.24, y + r * 0.82], [x + r * 0.62, y + r * 0.92], [x + r * 0.24, y + r * 1.02]], '#ef476f');
  }
}

// ---------- Scene 1: Sunrise Balloon Fiesta ----------
function paintFiesta(c, twin) {
  c.fillStyle = grad(c, 0, PANEL_H, [[0, '#38b6e3'], [0.42, '#a8e6f5'], [0.62, '#fff3c4'], [1, '#ffe8a3']]);
  c.fillRect(0, 0, PANEL_W, PANEL_H);
  sunFace(c, 92, 96, 46, twin, true); // diff 0: sunglasses in the twin
  cloud(c, 268, 74, 0.9); cloud(c, 520, 60, 0.75); cloud(c, 430, 140, 0.6, 'rgba(255,255,255,.85)');
  // bird flock — diff 11: one bird missing in the twin
  const flock = [[330, 118], [366, 100], [402, 122], [350, 142], [388, 146]];
  flock.forEach(([x, y], i) => { if (!(twin && i === 2)) bird(c, x, y, 1, '#17557a'); });
  // distant violet ridge
  poly(c, [[0, 392], [90, 322], [180, 378], [280, 308], [380, 382], [480, 318], [560, 372], [624, 330], [624, 716], [0, 716]], '#8e7cc3');
  poly(c, [[0, 430], [120, 372], [260, 424], [400, 366], [520, 420], [624, 384], [624, 716], [0, 716]], '#5fae6e');
  // patchwork fields
  const fields = ['#7bc950', '#f4d35e', '#ee964b', '#95d5b2', '#f28482', '#a7c957'];
  for (let i = 0; i < 6; i++) {
    const y = 470 + i * 42;
    c.fillStyle = fields[i];
    c.beginPath(); c.moveTo(0, y);
    c.quadraticCurveTo(312, y - 26, 624, y + 6);
    c.lineTo(624, y + 46); c.quadraticCurveTo(312, y + 20, 0, y + 46);
    c.closePath(); c.fill();
  }
  const r = rng(7101);
  c.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 130; i++) { const x = r() * 624, y = 486 + r() * 220; circ(c, x, y, 2.4, 'rgba(255,255,255,.55)'); }
  // river ribbon + boat — diff 8: boat missing in the twin
  c.beginPath(); c.moveTo(0, 636);
  c.bezierCurveTo(180, 600, 330, 668, 624, 622);
  c.lineTo(624, 664); c.bezierCurveTo(340, 706, 170, 640, 0, 676);
  c.closePath(); c.fillStyle = '#2ec4b6'; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3; c.stroke();
  if (!twin) {
    poly(c, [[306, 646], [362, 646], [348, 664], [318, 664]], '#9d4edd');
    seg(c, 334, 646, 334, 612, '#5a3a00', 4);
    poly(c, [[336, 614], [336, 644], [358, 644]], '#ffffff');
    poly(c, [[332, 618], [332, 644], [316, 644]], '#ffd60a');
  }
  // hero balloon — diff 1: centre stripe; diff 2: basket flag
  balloon(c, 196, 238, 104,
    ['#ef476f', '#ff8fa3', twin ? '#06d6a0' : '#ffd60a', '#ff8fa3', '#ef476f'], !twin);
  // teal balloon — diff 3: dots become stripes in the twin
  balloon(c, 472, 196, 72, twin
    ? ['#118ab2', '#ffffff', '#118ab2', '#ffffff', '#118ab2']
    : ['#118ab2', '#118ab2', '#118ab2', '#118ab2', '#118ab2'], true);
  if (!twin) {
    const dots = [[440, 160], [472, 142], [504, 162], [448, 204], [496, 206], [472, 232], [428, 186], [516, 188]];
    for (const [x, y] of dots) circ(c, x, y, 10, '#ffd60a');
  }
  // small violet balloon — diff 4: gone in the twin
  if (!twin) balloon(c, 552, 338, 40, ['#9d4edd', '#c77dff', '#9d4edd', '#c77dff', '#9d4edd'], false);
  else cloud(c, 552, 330, 0.62, 'rgba(255,255,255,.9)');
  balloon(c, 66, 330, 34, ['#fb8500', '#ffb703', '#fb8500', '#ffb703', '#fb8500'], false);
  // barn — diff 7: door heart becomes a star in the twin
  ell(c, 108, 590, 74, 12, 'rgba(20,33,61,.15)');
  rr(c, 52, 500, 112, 88, 4); c.fillStyle = '#d62828'; c.fill();
  poly(c, [[42, 504], [108, 456], [174, 504]], '#7f1d1d');
  rr(c, 88, 532, 42, 56, 4); c.fillStyle = '#8a5a2b'; c.fill();
  seg(c, 88, 532, 130, 588, '#5a3a00', 4); seg(c, 130, 532, 88, 588, '#5a3a00', 4);
  if (!twin) {
    c.beginPath();
    c.moveTo(109, 556);
    c.bezierCurveTo(96, 540, 82, 552, 92, 564);
    c.bezierCurveTo(98, 571, 109, 578, 109, 578);
    c.bezierCurveTo(109, 578, 120, 571, 126, 564);
    c.bezierCurveTo(136, 552, 122, 540, 109, 556);
    c.fillStyle = '#ffd60a'; c.fill();
  } else {
    txt(c, '★', 109, 560, '34px Georgia, serif', '#ffd60a');
  }
  circ(c, 70, 522, 9, '#fff3c4'); circ(c, 146, 522, 9, '#fff3c4');
  // windmill — diff 6: four blades become three
  seg(c, 528, 592, 528, 500, '#8a5a2b', 10);
  poly(c, [[504, 592], [552, 592], [540, 540], [516, 540]], '#f1fa8c');
  const blades = twin ? 3 : 4;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + 0.5;
    const bx = 528 + Math.cos(a) * 44, by = 486 + Math.sin(a) * 44;
    seg(c, 528, 486, bx, by, '#5a3a00', 5);
    poly(c, [[bx, by], [bx + Math.cos(a + 1.2) * 20, by + Math.sin(a + 1.2) * 20],
      [bx + Math.cos(a) * 16, by + Math.sin(a) * 16]], '#ffffff');
  }
  circ(c, 528, 486, 8, '#d62828');
  // sign — diff 5: FIESTA misspelled in the twin
  signBoard(c, 318, 470, 168, 46, twin ? 'FEISTA' : 'FIESTA', '#14532d', '#ffe45e');
  // apple tree — diff 9: red fruit turns orange
  tree(c, 452, 606, 0.92, '#2d9d4e', twin ? '#fb8500' : '#e63946');
  tree(c, 238, 612, 0.7, '#38b000', '#e63946');
  // picnic umbrella — diff 10: stripe colours swap
  seg(c, 168, 700, 168, 640, '#5a3a00', 5);
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI + (i / 6) * Math.PI, a1 = Math.PI + ((i + 1) / 6) * Math.PI;
    c.beginPath(); c.moveTo(168, 646);
    c.arc(168, 646, 54, a0, a1); c.closePath();
    c.fillStyle = (i % 2 === 0) !== twin ? '#ef476f' : '#ffffff'; c.fill();
  }
  rr(c, 122, 694, 92, 16, 4); c.fillStyle = '#ffffff'; c.fill();
  for (let i = 0; i < 4; i++) { c.fillStyle = '#ef476f'; c.fillRect(122 + i * 24, 694, 12, 16); }
  bunting(c, 196, 406, 452, 406, 34, ['#ef476f', '#ffd60a', '#06d6a0', '#118ab2', '#9d4edd']);
}

// ---------- Scene 2: Harbor Kite Festival ----------
function kite(c, x, y, s, cols, face, tailColor) {
  poly(c, [[x, y - 74 * s], [x + 54 * s, y], [x, y + 84 * s], [x - 54 * s, y]], cols[0]);
  poly(c, [[x, y - 74 * s], [x + 54 * s, y], [x, y]], cols[1]);
  poly(c, [[x, y + 84 * s], [x - 54 * s, y], [x, y]], cols[1]);
  seg(c, x, y - 74 * s, x, y + 84 * s, 'rgba(20,33,61,.35)', 3);
  seg(c, x - 54 * s, y, x + 54 * s, y, 'rgba(20,33,61,.35)', 3);
  if (face === 'wink') {
    circ(c, x - 16 * s, y - 16 * s, 5 * s, '#14213d');
    seg(c, x + 8 * s, y - 16 * s, x + 24 * s, y - 16 * s, '#14213d', 4 * s);
  } else if (face === 'open') {
    circ(c, x - 16 * s, y - 16 * s, 5 * s, '#14213d');
    circ(c, x + 16 * s, y - 16 * s, 5 * s, '#14213d');
  }
  if (face) {
    c.beginPath(); c.arc(x, y + 2 * s, 18 * s, Math.PI * 0.15, Math.PI * 0.85);
    c.strokeStyle = '#14213d'; c.lineWidth = 4 * s; c.lineCap = 'round'; c.stroke();
    ell(c, x - 28 * s, y + 4 * s, 9 * s, 6 * s, 'rgba(255,120,150,.75)');
    ell(c, x + 28 * s, y + 4 * s, 9 * s, 6 * s, 'rgba(255,120,150,.75)');
  }
  c.beginPath(); c.moveTo(x, y + 84 * s);
  c.bezierCurveTo(x - 30 * s, y + 130 * s, x + 34 * s, y + 160 * s, x - 8 * s, y + 212 * s);
  c.strokeStyle = 'rgba(20,33,61,.6)'; c.lineWidth = 2.5; c.stroke();
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const bx = x + Math.sin(t * 5.2) * 24 * s * (1 - t * 0.4);
    const by = y + (100 + t * 104) * s;
    poly(c, [[bx, by], [bx - 16 * s, by - 8 * s], [bx - 16 * s, by + 8 * s]], tailColor);
    poly(c, [[bx, by], [bx + 16 * s, by - 8 * s], [bx + 16 * s, by + 8 * s]], tailColor);
  }
}
function sailboat(c, x, y, s, sail, flag) {
  ell(c, x, y + 30 * s, 52 * s, 8 * s, 'rgba(255,255,255,.35)');
  poly(c, [[x - 52 * s, y], [x + 52 * s, y], [x + 34 * s, y + 26 * s], [x - 34 * s, y + 26 * s]], '#7f1d1d');
  seg(c, x, y, x, y - 92 * s, '#5a3a00', 5 * s);
  poly(c, [[x + 4 * s, y - 90 * s], [x + 4 * s, y - 6 * s], [x + 46 * s, y - 6 * s]], sail);
  poly(c, [[x - 4 * s, y - 80 * s], [x - 4 * s, y - 6 * s], [x - 38 * s, y - 6 * s]], '#ffffff');
  if (flag) poly(c, [[x, y - 92 * s], [x + 26 * s, y - 84 * s], [x, y - 76 * s]], '#ef476f');
}
function paintHarbor(c, twin) {
  c.fillStyle = grad(c, 0, PANEL_H, [[0, '#4cc9f0'], [0.4, '#b8f1ff'], [0.58, '#fff3c4']]);
  c.fillRect(0, 0, PANEL_W, 430);
  sunFace(c, 84, 88, 42, twin, 'never'); // same sun on both twins
  cloud(c, 300, 66, 0.85); cloud(c, 512, 118, 0.65, 'rgba(255,255,255,.9)');
  // gulls — diff 8: one gull missing in the twin
  const gulls = [[210, 150], [252, 128], [296, 156], [238, 182]];
  gulls.forEach(([x, y], i) => { if (!(twin && i === 1)) bird(c, x, y, 1.1, '#ffffff'); });
  // sea
  c.fillStyle = grad(c, 420, PANEL_H, [[0, '#06a8b5'], [1, '#05668d']]);
  c.fillRect(0, 420, PANEL_W, PANEL_H - 420);
  const r = rng(4207);
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = 16 + r() * 590, y = 446 + r() * 240, w = 18 + r() * 30;
    c.beginPath(); c.arc(x, y, w / 2, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  }
  // hero kite — diff 2: winking face; diff 3: tail bows turn teal
  kite(c, 168, 218, 1.15, ['#ef476f', '#ffd60a'], twin ? 'wink' : 'open', twin ? '#06d6a0' : '#9d4edd');
  kite(c, 372, 168, 0.72, ['#118ab2', '#ffffff'], null, '#ef476f');
  kite(c, 96, 408, 0.5, ['#fb8500', '#ffe45e'], null, '#118ab2');
  // lighthouse — diff 0: middle stripe; diff 1: lamp lit only in the twin
  ell(c, 528, 486, 66, 12, 'rgba(20,33,61,.18)');
  poly(c, [[492, 540], [564, 540], [552, 268], [504, 268]], '#ffffff');
  c.save();
  poly(c, [[492, 540], [564, 540], [552, 268], [504, 268]], '#ffffff'); c.clip();
  c.fillStyle = '#e63946'; c.fillRect(488, 300, 84, 40);
  c.fillStyle = twin ? '#118ab2' : '#e63946'; c.fillRect(488, 378, 84, 42);
  c.fillStyle = '#e63946'; c.fillRect(488, 452, 84, 88);
  c.restore();
  rr(c, 500, 224, 56, 48, 6); c.fillStyle = '#14213d'; c.fill();
  if (twin) {
    const glow = c.createRadialGradient(528, 248, 4, 528, 248, 74);
    glow.addColorStop(0, 'rgba(255,230,120,.95)'); glow.addColorStop(1, 'rgba(255,230,120,0)');
    c.fillStyle = glow; c.fillRect(448, 168, 160, 160);
    circ(c, 528, 248, 17, '#ffe45e');
  } else circ(c, 528, 248, 17, '#8ecae6');
  poly(c, [[492, 228], [528, 192], [564, 228]], '#14213d');
  circ(c, 528, 186, 7, '#e63946');
  rr(c, 516, 486, 24, 44, 10); c.fillStyle = '#5a3a00'; c.fill();
  // beach huts — diff 6: one roof turns violet
  const huts = [['#ffd60a', '#e63946'], ['#06d6a0', '#14532d'], ['#ff8fa3', twin ? '#9d4edd' : '#118ab2'], ['#8ecae6', '#7f1d1d']];
  huts.forEach(([wall, roof], i) => {
    const x = 36 + i * 88;
    rr(c, x, 470, 72, 66, 4); c.fillStyle = wall; c.fill();
    poly(c, [[x - 6, 474], [x + 36, 438], [x + 78, 474]], roof);
    rr(c, x + 24, 496, 24, 40, 3); c.fillStyle = '#5a3a00'; c.fill();
    circ(c, x + 36, 484, 8, '#ffffff');
  });
  // sand strip + sign — diff 7: KITES misspelled
  c.fillStyle = '#f7dc9a'; c.fillRect(0, 532, 624, 34);
  c.fillStyle = '#e8c87a'; c.fillRect(0, 560, 624, 6);
  signBoard(c, 300, 600, 170, 46, twin ? 'K1TES' : 'KITES', '#7f1d1d', '#ffe45e');
  // sailboats — diff 4: big sail stripe; diff 5: flag missing
  sailboat(c, 150, 652, 0.92, twin ? '#06d6a0' : '#ffd60a', !twin);
  sailboat(c, 462, 642, 0.66, '#ffffff', true);
  sailboat(c, 548, 668, 0.5, '#ff8fa3', true);
  // ice-cream cart — diff 9: three scoops become two
  rr(c, 452, 486, 96, 54, 8); c.fillStyle = '#ffffff'; c.fill();
  c.strokeStyle = '#e63946'; c.lineWidth = 4; c.stroke();
  for (let i = 0; i < 5; i++) {
    poly(c, [[452 + i * 20, 486], [472 + i * 20, 486], [462 + i * 20, 462]], i % 2 ? '#ffffff' : '#ef476f');
  }
  circ(c, 472, 552, 13, '#14213d'); circ(c, 528, 552, 13, '#14213d');
  poly(c, [[492, 486], [512, 486], [502, 522]], '#e0aa6e');
  circ(c, 502, 480, 15, '#ff8fa3');
  circ(c, 502, 460, 13, '#8ecae6');
  if (!twin) circ(c, 502, 442, 11, '#ffd60a');
  // bunting — diff 10: centre flag flips colour
  bunting(c, 24, 356, 452, 356, 44, ['#ef476f', '#ffd60a', '#06d6a0', '#118ab2', '#9d4edd'],
    twin ? 4 : -1, '#14213d');
  // anchor buoy — diff 11: heart becomes a star
  circ(c, 330, 664, 24, '#e63946');
  circ(c, 330, 664, 16, '#ffffff');
  txt(c, twin ? '★' : '♥', 330, 666, '24px Georgia, serif', '#e63946');
}

// ---------- Scene 3: Autumn Harvest Fair ----------
function pumpkin(c, x, y, r, face) {
  ell(c, x, y + r * 0.82, r * 0.95, r * 0.2, 'rgba(20,33,61,.16)');
  for (const [dx, col] of [[-0.55, '#e76f1f'], [0, '#fb8500'], [0.55, '#e76f1f']]) {
    ell(c, x + dx * r, y, r * 0.52, r * 0.8, col);
  }
  seg(c, x, y - r * 0.78, x + r * 0.14, y - r * 1.05, '#386641', r * 0.16);
  if (face === 'grin') {
    poly(c, [[x - r * 0.42, y - r * 0.28], [x - r * 0.14, y - r * 0.28], [x - r * 0.28, y - r * 0.02]], '#5a2a00');
    poly(c, [[x + r * 0.14, y - r * 0.28], [x + r * 0.42, y - r * 0.28], [x + r * 0.28, y - r * 0.02]], '#5a2a00');
    c.beginPath(); c.arc(x, y + r * 0.12, r * 0.46, Math.PI * 0.12, Math.PI * 0.88);
    c.strokeStyle = '#5a2a00'; c.lineWidth = r * 0.11; c.lineCap = 'round'; c.stroke();
  } else if (face === 'sleepy') {
    seg(c, x - r * 0.44, y - r * 0.18, x - r * 0.14, y - r * 0.18, '#5a2a00', r * 0.1);
    seg(c, x + r * 0.14, y - r * 0.18, x + r * 0.44, y - r * 0.18, '#5a2a00', r * 0.1);
    circ(c, x, y + r * 0.3, r * 0.13, '#5a2a00');
  }
}
function paintHarvest(c, twin) {
  c.fillStyle = grad(c, 0, PANEL_H, [[0, '#ff9e5e'], [0.36, '#ffc98b'], [0.56, '#ffe8b3']]);
  c.fillRect(0, 0, PANEL_W, 440);
  // low sun — diff 10: ray count drops in the twin
  const rays = twin ? 8 : 12;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    seg(c, 96 + Math.cos(a) * 52, 118 + Math.sin(a) * 52,
      96 + Math.cos(a) * 72, 118 + Math.sin(a) * 72, '#ff8500', 8);
  }
  circ(c, 96, 118, 48, '#ffb703');
  circ(c, 96, 118, 42, '#ffd60a');
  circ(c, 80, 110, 5, '#7c3f00'); circ(c, 112, 110, 5, '#7c3f00');
  c.beginPath(); c.arc(96, 122, 20, Math.PI * 0.15, Math.PI * 0.85);
  c.strokeStyle = '#7c3f00'; c.lineWidth = 4.5; c.lineCap = 'round'; c.stroke();
  cloud(c, 320, 76, 0.8, 'rgba(255,240,220,.95)');
  cloud(c, 540, 140, 0.6, 'rgba(255,240,220,.85)');
  // crow — diff 11: gone in the twin
  if (!twin) {
    ell(c, 452, 96, 22, 13, '#1d2440');
    circ(c, 472, 86, 10, '#1d2440');
    poly(c, [[480, 86], [494, 90], [480, 94]], '#ffb703');
    poly(c, [[432, 100], [410, 112], [434, 110]], '#1d2440');
    circ(c, 475, 84, 2.6, '#ffffff');
  }
  bird(c, 250, 140, 1, '#7c3f00'); bird(c, 292, 118, 0.85, '#7c3f00');
  poly(c, [[0, 430], [140, 366], [300, 424], [460, 362], [624, 420], [624, 716], [0, 716]], '#b5651d');
  poly(c, [[0, 486], [180, 440], [380, 482], [624, 448], [624, 716], [0, 716]], '#7a4a21');
  c.fillStyle = grad(c, 520, PANEL_H, [[0, '#5c8a3c'], [1, '#386641']]);
  c.fillRect(0, 520, PANEL_W, PANEL_H - 520);
  const r = rng(9911);
  for (let i = 0; i < 90; i++) {
    const x = r() * 624, y = 536 + r() * 168;
    circ(c, x, y, 3, ['#ffd60a', '#fb8500', '#e63946', '#ffffff'][i % 4]);
  }
  // ferris wheel — diff 0: one cabin colour; diff 1: centre star/heart
  const fx = 452, fy = 300, fr = 132;
  seg(c, fx - 62, 520, fx, fy, '#5a3a00', 10);
  seg(c, fx + 62, 520, fx, fy, '#5a3a00', 10);
  c.beginPath(); c.arc(fx, fy, fr, 0, Math.PI * 2);
  c.strokeStyle = '#7f1d1d'; c.lineWidth = 9; c.stroke();
  c.beginPath(); c.arc(fx, fy, fr - 26, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(127,29,29,.55)'; c.lineWidth = 4; c.stroke();
  const cabinCols = ['#ef476f', '#ffd60a', '#06d6a0', '#118ab2', '#9d4edd', '#fb8500', '#ff8fa3', '#2ec4b6'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    const x = fx + Math.cos(a) * fr, y = fy + Math.sin(a) * fr;
    seg(c, fx, fy, x, y, 'rgba(90,58,0,.6)', 4);
    const col = twin && i === 2 ? '#14213d' : cabinCols[i];
    rr(c, x - 21, y - 6, 42, 34, 9); c.fillStyle = col; c.fill();
    c.strokeStyle = 'rgba(20,33,61,.35)'; c.lineWidth = 3; c.stroke();
    rr(c, x - 12, y + 2, 24, 14, 4); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
  }
  circ(c, fx, fy, 26, '#ffd60a');
  txt(c, twin ? '♥' : '★', fx, fy + 2, '34px Georgia, serif', '#e63946');
  // barn — diff 8: window lit only in the twin
  ell(c, 104, 528, 82, 12, 'rgba(20,33,61,.16)');
  rr(c, 40, 428, 128, 100, 4); c.fillStyle = '#b91c1c'; c.fill();
  poly(c, [[28, 434], [104, 376], [180, 434]], '#5a2a00');
  rr(c, 82, 468, 46, 60, 4); c.fillStyle = '#8a5a2b'; c.fill();
  seg(c, 82, 468, 128, 528, '#5a3a00', 4); seg(c, 128, 468, 82, 528, '#5a3a00', 4);
  rr(c, 88, 428, 34, 30, 4); c.fillStyle = twin ? '#ffe45e' : '#334155'; c.fill();
  seg(c, 105, 428, 105, 458, '#5a2a00', 4); seg(c, 88, 443, 122, 443, '#5a2a00', 4);
  // scarecrow — diff 2: hat colour
  seg(c, 252, 560, 252, 452, '#6f4518', 8);
  seg(c, 206, 486, 298, 478, '#6f4518', 7);
  poly(c, [[228, 560], [276, 560], [266, 478], [238, 478]], '#118ab2');
  circ(c, 252, 452, 24, '#f4d35e');
  circ(c, 244, 448, 3.4, '#5a2a00'); circ(c, 260, 448, 3.4, '#5a2a00');
  c.beginPath(); c.arc(252, 454, 11, Math.PI * 0.15, Math.PI * 0.85);
  c.strokeStyle = '#5a2a00'; c.lineWidth = 3.5; c.stroke();
  ell(c, 252, 432, 40, 9, twin ? '#9d4edd' : '#e76f1f');
  rr(c, 230, 398, 44, 36, 6); c.fillStyle = twin ? '#9d4edd' : '#e76f1f'; c.fill();
  circ(c, 206, 486, 10, '#f4d35e'); circ(c, 298, 478, 10, '#f4d35e');
  // apple trees — diff 4: fruit colour
  tree(c, 356, 548, 0.86, '#d97706', twin ? '#ffd60a' : '#e63946');
  tree(c, 150, 640, 0.72, '#b45309', '#e63946');
  // sign — diff 5: HARVEST misspelled
  signBoard(c, 312, 612, 196, 46, twin ? 'HARVFST' : 'HARVEST', '#14532d', '#ffe45e');
  // string lights — diff 7: one bulb dark in the twin
  c.beginPath(); c.moveTo(16, 330);
  c.quadraticCurveTo(200, 392, 392, 336);
  c.strokeStyle = 'rgba(90,58,0,.7)'; c.lineWidth = 3; c.stroke();
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = (1 - t) * (1 - t) * 16 + 2 * (1 - t) * t * 200 + t * t * 392;
    const y = (1 - t) * (1 - t) * 330 + 2 * (1 - t) * t * 392 + t * t * 336;
    const dark = twin && i === 4;
    if (!dark) {
      const glow = c.createRadialGradient(x, y + 12, 2, x, y + 12, 26);
      glow.addColorStop(0, 'rgba(255,230,120,.8)'); glow.addColorStop(1, 'rgba(255,230,120,0)');
      c.fillStyle = glow; c.fillRect(x - 26, y - 14, 52, 52);
    }
    circ(c, x, y + 12, 9, dark ? '#475569' : ['#ffd60a', '#ef476f', '#06d6a0', '#8ecae6'][i % 4]);
  }
  // hay bale — diff 6: spiral becomes plain rings
  circ(c, 540, 586, 44, '#f4d35e');
  circ(c, 540, 586, 32, '#eec643');
  if (!twin) {
    c.beginPath();
    for (let a = 0; a < Math.PI * 6; a += 0.25) {
      const rad = 3 + a * 2.1;
      const x = 540 + Math.cos(a) * rad, y = 586 + Math.sin(a) * rad;
      if (a === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.strokeStyle = '#b45309'; c.lineWidth = 4; c.stroke();
  } else {
    for (const rad of [24, 14]) {
      c.beginPath(); c.arc(540, 586, rad, 0, Math.PI * 2);
      c.strokeStyle = '#b45309'; c.lineWidth = 4; c.stroke();
    }
  }
  // apple cart — diff 9: wheel spokes
  rr(c, 428, 640, 104, 34, 6); c.fillStyle = '#8a5a2b'; c.fill();
  for (let i = 0; i < 6; i++) circ(c, 446 + i * 16, 636, 10, i % 2 ? '#e63946' : '#ffd60a');
  const spokes = twin ? 4 : 8;
  circ(c, 452, 688, 20, '#f4d35e');
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    seg(c, 452, 688, 452 + Math.cos(a) * 18, 688 + Math.sin(a) * 18, '#6f4518', 4);
  }
  circ(c, 512, 688, 20, '#f4d35e');
  seg(c, 532, 656, 574, 640, '#6f4518', 6);
  // hero pumpkin — diff 3: grin becomes sleepy
  pumpkin(c, 104, 652, 54, twin ? 'sleepy' : 'grin');
  pumpkin(c, 212, 678, 34, null);
  pumpkin(c, 588, 672, 38, null);
}

// ---------- scene catalogue: twelve fair differences each ----------
const SCENES = [
  {
    name: 'Sunrise Balloon Fiesta', paint: paintFiesta,
    diffs: [
      { x: 92, y: 96, r: 52, label: 'the sun put its sunglasses on' },
      { x: 196, y: 238, r: 58, label: 'the hero balloon changed its centre stripe' },
      { x: 238, y: 332, r: 34, label: 'the basket flag vanished' },
      { x: 472, y: 196, r: 56, label: 'polka dots became stripes' },
      { x: 552, y: 338, r: 46, label: 'the violet balloon drifted away' },
      { x: 318, y: 470, r: 52, label: 'the sign misspells FIESTA' },
      { x: 528, y: 486, r: 50, label: 'the windmill lost a blade' },
      { x: 109, y: 560, r: 36, label: 'the barn heart became a star' },
      { x: 334, y: 638, r: 40, label: 'the little boat sailed off' },
      { x: 452, y: 520, r: 48, label: 'the apples turned into oranges' },
      { x: 168, y: 622, r: 46, label: 'the picnic umbrella swapped its stripes' },
      { x: 402, y: 122, r: 30, label: 'one bird left the flock' },
    ],
  },
  {
    name: 'Harbor Kite Festival', paint: paintHarbor,
    diffs: [
      { x: 528, y: 399, r: 40, label: 'the lighthouse stripe turned blue' },
      { x: 528, y: 248, r: 34, label: 'the lighthouse lamp lit up' },
      { x: 168, y: 202, r: 40, label: 'the big kite winked' },
      { x: 168, y: 393, r: 45, label: 'the kite tail bows turned teal' },
      { x: 172, y: 606, r: 42, label: 'the sail changed colour' },
      { x: 150, y: 565, r: 30, label: 'the boat flag vanished' },
      { x: 248, y: 456, r: 36, label: 'a beach-hut roof turned violet' },
      { x: 300, y: 600, r: 48, label: 'the sign misspells KITES' },
      { x: 252, y: 128, r: 30, label: 'one gull flew away' },
      { x: 502, y: 460, r: 36, label: 'an ice-cream scoop melted away' },
      { x: 238, y: 393, r: 34, label: 'the middle bunting flag went dark' },
      { x: 330, y: 664, r: 32, label: 'the buoy heart became a star' },
    ],
  },
  {
    name: 'Autumn Harvest Fair', paint: paintHarvest,
    diffs: [
      { x: 401, y: 422, r: 36, label: 'a ferris cabin went midnight blue' },
      { x: 452, y: 300, r: 36, label: 'the wheel star became a heart' },
      { x: 252, y: 418, r: 40, label: 'the scarecrow changed hats' },
      { x: 104, y: 652, r: 52, label: 'the pumpkin fell asleep' },
      { x: 356, y: 469, r: 48, label: 'the apples turned golden' },
      { x: 312, y: 612, r: 52, label: 'the sign misspells HARVEST' },
      { x: 540, y: 586, r: 46, label: 'the hay bale lost its spiral' },
      { x: 202, y: 374, r: 30, label: 'one string-light bulb went dark' },
      { x: 105, y: 443, r: 32, label: 'the barn window lit up' },
      { x: 452, y: 688, r: 30, label: 'the cart wheel lost spokes' },
      { x: 96, y: 118, r: 50, label: 'the sun shed some rays' },
      { x: 452, y: 96, r: 36, label: 'the crow flew off' },
    ],
  },
];

// ---------- state ----------
const state = {
  mode: 'playing', // playing | paused | clear | won | timeout
  scene: 0,
  found: new Set(),
  score: 0,
  streak: 0,
  mistakes: 0,
  hintsLeft: 3,
  hintIndex: -1,
  timeLeft: TIME_PER_SCENE,
  blink: false,
  lens: false,
  muted: false,
  toast: '',
  toastUntil: 0,
  cleared: [false, false, false],
  shot: null,
};
const mouse = { x: 960, y: 330, panel: 1 };
const crosshair = { panel: 0, x: 312, y: 358, visible: false };
const panelCanvas = [document.createElement('canvas'), document.createElement('canvas')];
panelCanvas.forEach((cv) => { cv.width = PANEL_W; cv.height = PANEL_H; });
let panelsDirty = true;

function remaining() { return DIFFS_PER_SCENE - state.found.size; }
function announce(msg) { statusEl.textContent = msg; }
function toast(msg, ms = 2600) {
  state.toast = msg;
  state.toastUntil = performance.now() + ms;
  announce(msg);
}

// ---------- tiny synthesized sound ----------
let audioCtx = null;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.06, when = 0) {
  if (state.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch (e) { /* sound is decoration; never break the game */ }
}
const sfx = {
  found: () => { beep(880, 0.1); beep(1318, 0.16, 'sine', 0.06, 0.07); },
  wrong: () => beep(196, 0.18, 'triangle', 0.07),
  hint: () => beep(1174, 0.14, 'sine', 0.05),
  clear: () => [659, 880, 1108, 1318].forEach((f, i) => beep(f, 0.2, 'sine', 0.06, i * 0.1)),
};

// ---------- game flow ----------
function startLevel(i, warmUp = false) {
  state.scene = i;
  state.mode = 'playing';
  state.found = new Set(warmUp ? [0, 1, 7] : []);
  state.streak = 0;
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.hintIndex = -1;
  state.timeLeft = TIME_PER_SCENE;
  state.blink = false;
  panelsDirty = true;
  toast(warmUp
    ? 'Three warm-up finds are ringed — 9 differences still hide. Click one!'
    : `Scene ${i + 1}: ${SCENES[i].name} — find all 12 differences.`);
}
function mark(panel, x, y) {
  if (state.mode !== 'playing') return -1;
  const diffs = SCENES[state.scene].diffs;
  let best = -1, bestDist = Infinity;
  diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= d.r && dist < bestDist) { best = i; bestDist = dist; }
  });
  if (best >= 0) {
    state.found.add(best);
    state.streak += 1;
    const pts = 200 + 25 * Math.min(state.streak, 8);
    state.score += pts;
    if (state.hintIndex === best) state.hintIndex = -1;
    sfx.found();
    if (remaining() === 0) {
      state.cleared[state.scene] = true;
      const bonus = Math.round(state.timeLeft) * 2;
      state.score += bonus;
      state.mode = state.cleared.every(Boolean) ? 'won' : 'clear';
      sfx.clear();
      toast(state.mode === 'won'
        ? `Every festival solved! Final score ${state.score}.`
        : `Scene clear! Time bonus +${bonus}. Press Enter for the next scene.`, 6000);
    } else {
      toast(`Found — ${diffs[best].label}. +${pts} · ${remaining()} to go`);
    }
    return best;
  }
  state.mistakes += 1;
  state.streak = 0;
  state.score = Math.max(0, state.score - 50);
  state.timeLeft = Math.max(0, state.timeLeft - 5);
  sfx.wrong();
  toast('Not a difference — minus 5 seconds. Keep looking!');
  return -1;
}
function useHint() {
  if (state.mode !== 'playing' || state.hintsLeft <= 0) return -1;
  const open = SCENES[state.scene].diffs
    .map((d, i) => i).filter((i) => !state.found.has(i));
  if (!open.length) return -1;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 150);
  state.timeLeft = Math.max(0, state.timeLeft - 10);
  state.hintIndex = open[Math.floor(open.length / 2)];
  sfx.hint();
  toast(`Hint: look inside the dashed gold ring. ${state.hintsLeft} hints left.`);
  return state.hintIndex;
}
function togglePause() {
  if (state.mode === 'playing') { state.mode = 'paused'; toast('Paused — press P to resume.'); }
  else if (state.mode === 'paused') { state.mode = 'playing'; toast('Back to the hunt!'); }
}
function nextScene() {
  const next = SCENES.findIndex((s, i) => !state.cleared[i]);
  startLevel(next >= 0 ? next : (state.scene + 1) % 3);
}

// ---------- rendering ----------
function paintPanels() {
  const scene = SCENES[state.scene];
  scene.paint(panelCanvas[0].getContext('2d'), state.blink);
  scene.paint(panelCanvas[1].getContext('2d'), true);
  panelsDirty = false;
}
function marker(c, x, y, r, pulse) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.stroke();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = '#ff2e63'; c.lineWidth = 4; c.stroke();
  const bx = x + r * 0.72, by = y - r * 0.72;
  circ(c, bx, by, 15 + pulse, '#ffffff');
  circ(c, bx, by, 12.5 + pulse, '#ff2e63');
  c.beginPath();
  c.moveTo(bx - 6, by); c.lineTo(bx - 1.5, by + 5); c.lineTo(bx + 7, by - 5.5);
  c.strokeStyle = '#ffffff'; c.lineWidth = 3.6; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
const BUTTONS = [
  { id: 'hint', x: 884, w: 92, label: () => `HINT ×${state.hintsLeft}` },
  { id: 'blink', x: 984, w: 104, label: () => (state.blink ? 'BLINK ●' : 'BLINK ▸') },
  { id: 'lens', x: 1096, w: 84, label: () => 'LENS' },
  { id: 'pause', x: 1188, w: 40, label: () => (state.mode === 'paused' ? '▶' : '❚❚') },
  { id: 'sound', x: 1234, w: 40, label: () => (state.muted ? '✕' : '♪') },
];
function drawHud(now) {
  ctx.fillStyle = grad(ctx, 0, 76, [[0, '#123a6d'], [1, '#0b1e3a']]);
  ctx.fillRect(0, 0, W, 76);
  ctx.fillStyle = '#ffd60a'; ctx.fillRect(0, 74, W, 2);
  txt(ctx, 'THE TWIN FESTIVALS', 16, 27, 'bold 27px Georgia, serif', '#ffe45e', 'left');
  txt(ctx, `Scene ${state.scene + 1}/3 · ${SCENES[state.scene].name}`, 16, 56,
    'italic 16px Georgia, serif', '#b8d8f8', 'left');
  for (let i = 0; i < 3; i++) {
    const x = 352 + i * 46;
    rr(ctx, x, 16, 40, 44, 9);
    ctx.fillStyle = i === state.scene ? '#ffd60a' : 'rgba(255,255,255,.14)'; ctx.fill();
    txt(ctx, state.cleared[i] ? '✓' : String(i + 1), x + 20, 39, 'bold 20px Georgia, serif',
      i === state.scene ? '#14213d' : '#dceeff');
  }
  // the counter the whole game is about
  rr(ctx, 512, 7, 158, 62, 14);
  ctx.fillStyle = '#081426'; ctx.fill();
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 2.5; ctx.stroke();
  txt(ctx, 'REMAINING', 591, 24, 'bold 15px Georgia, serif', '#8ecae6');
  txt(ctx, String(remaining()), 591, 52, 'bold 34px Georgia, serif', '#ffffff');
  const mm = Math.floor(state.timeLeft / 60);
  const ss = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
  txt(ctx, `FOUND ${state.found.size}/12`, 682, 24, 'bold 16px Georgia, serif', '#ffffff', 'left');
  txt(ctx, `TIME ${mm}:${ss}`, 682, 52, 'bold 19px Georgia, serif',
    state.timeLeft < 30 ? '#ff8fa3' : '#ffd60a', 'left');
  txt(ctx, `SCORE ${state.score}`, 876, 24, 'bold 16px Georgia, serif', '#ffffff', 'right');
  txt(ctx, state.streak > 1 ? `STREAK ×${state.streak}` : 'spot the difference',
    876, 52, 'italic 14px Georgia, serif', '#06d6a0', 'right');
  for (const b of BUTTONS) {
    const active = (b.id === 'lens' && state.lens) || (b.id === 'blink' && state.blink);
    rr(ctx, b.x, 16, b.w, 44, 10);
    ctx.fillStyle = active ? '#ffd60a' : 'rgba(255,255,255,.13)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    txt(ctx, b.label(), b.x + b.w / 2, 39, 'bold 16px Georgia, serif',
      active ? '#14213d' : '#ffffff');
  }
}
function drawPanel(panel, now) {
  const x0 = PANEL_X[panel];
  ctx.save();
  rr(ctx, x0, PANEL_Y, PANEL_W, PANEL_H, 16); ctx.clip();
  ctx.drawImage(panelCanvas[panel], x0, PANEL_Y);
  const diffs = SCENES[state.scene].diffs;
  const pulse = state.shot ? 0 : Math.sin(now / 320) * 1.2;
  for (const i of state.found) {
    const d = diffs[i];
    marker(ctx, x0 + d.x, PANEL_Y + d.y, Math.min(d.r, 46), pulse);
  }
  if (state.hintIndex >= 0 && !state.found.has(state.hintIndex)) {
    const d = diffs[state.hintIndex];
    ctx.beginPath(); ctx.arc(x0 + d.x, PANEL_Y + d.y, d.r + 12, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 5;
    ctx.setLineDash([12, 9]); ctx.lineDashOffset = state.shot ? 0 : -now / 40;
    ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
  rr(ctx, x0, PANEL_Y, PANEL_W, PANEL_H, 16);
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.stroke();
  const tag = panel === 0 ? (state.blink ? 'BLINK — TWIN' : 'ORIGINAL') : 'THE TWIN';
  rr(ctx, x0 + 14, PANEL_Y + 12, panel === 0 && state.blink ? 150 : 118, 32, 16);
  ctx.fillStyle = state.blink && panel === 0 ? '#ff2e63' : 'rgba(8,20,38,.82)'; ctx.fill();
  txt(ctx, tag, x0 + 14 + (panel === 0 && state.blink ? 75 : 59), PANEL_Y + 29,
    'bold 16px Georgia, serif', '#ffd60a');
}
function drawLens() {
  if (!state.lens || state.mode !== 'playing') return;
  const panel = mouse.panel;
  const lx = Math.min(Math.max(mouse.x, PANEL_X[panel] + 78), PANEL_X[panel] + PANEL_W - 78);
  const ly = Math.min(Math.max(mouse.y, PANEL_Y + 78), PANEL_Y + PANEL_H - 78);
  const srcX = (lx - PANEL_X[panel]) - 39, srcY = (ly - PANEL_Y) - 39;
  ctx.save();
  ctx.beginPath(); ctx.arc(lx, ly, 78, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(panelCanvas[panel], srcX, srcY, 78, 78, lx - 78, ly - 78, 156, 156);
  const diffs = SCENES[state.scene].diffs;
  for (const i of state.found) {
    const d = diffs[i];
    marker(ctx, lx + (d.x - (lx - PANEL_X[panel])) * 2, ly + (d.y - (ly - PANEL_Y)) * 2,
      Math.min(d.r, 46) * 2, 0);
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(lx, ly, 78, 0, Math.PI * 2);
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 9; ctx.stroke();
  ctx.beginPath(); ctx.arc(lx, ly, 78, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3; ctx.stroke();
  seg(ctx, lx + 56, ly + 56, lx + 104, ly + 104, '#8a5a2b', 17);
  seg(ctx, lx + 56, ly + 56, lx + 104, ly + 104, '#c98a4b', 9);
}
function drawOverlay() {
  if (state.mode === 'playing') return;
  ctx.fillStyle = 'rgba(8,20,38,.55)';
  ctx.fillRect(0, PANEL_Y, W, PANEL_H);
  const cardW = 560, cardH = 240, cx = W / 2, cy = 430;
  rr(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, 22);
  ctx.fillStyle = '#fff8e6'; ctx.fill();
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 5; ctx.stroke();
  const lines = {
    paused: ['PAUSED', 'The festivals wait for you.', 'Press P or tap ▶ to resume.'],
    clear: ['SCENE CLEAR! 🎉', `All 12 differences found · score ${state.score}.`, 'Press Enter for the next festival.'],
    won: ['YOU WIN! 🏆', `Every twin unmasked · final score ${state.score}.`, 'Press R to play again.'],
    timeout: ['TIME UP ⏰', `${remaining()} differences stayed hidden.`, 'Press R to retry this scene.'],
  }[state.mode];
  txt(ctx, lines[0], cx, cy - 66, 'bold 44px Georgia, serif', '#14213d');
  txt(ctx, lines[1], cx, cy - 8, '21px Georgia, serif', '#334155');
  txt(ctx, lines[2], cx, cy + 40, 'italic 19px Georgia, serif', '#7c3f00');
  txt(ctx, `found ${state.found.size}/12 · mistakes ${state.mistakes} · hints left ${state.hintsLeft}`,
    cx, cy + 86, '16px Georgia, serif', '#64748b');
}
function draw(now) {
  if (panelsDirty) paintPanels();
  ctx.fillStyle = '#0b1e3a'; ctx.fillRect(0, 0, W, H);
  drawPanel(0, now);
  drawPanel(1, now);
  drawHud(now);
  drawLens();
  if (crosshair.visible && state.mode === 'playing') {
    const x = PANEL_X[crosshair.panel] + crosshair.x;
    const y = PANEL_Y + crosshair.y;
    ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 2.5; ctx.stroke();
    seg(ctx, x - 30, y, x - 12, y, '#ff2e63', 3); seg(ctx, x + 12, y, x + 30, y, '#ff2e63', 3);
    seg(ctx, x, y - 30, x, y - 12, '#ff2e63', 3); seg(ctx, x, y + 12, x, y + 30, '#ff2e63', 3);
  }
  if (state.toast && (state.shot || now < state.toastUntil)) {
    ctx.font = 'bold 19px Georgia, serif';
    const w = Math.min(920, ctx.measureText(state.toast).width + 56);
    rr(ctx, (W - w) / 2, H - 56, w, 42, 21);
    ctx.fillStyle = 'rgba(8,20,38,.9)'; ctx.fill();
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, state.toast, W / 2, H - 34, 'bold 19px Georgia, serif', '#ffffff');
  }
  drawOverlay();
}

// ---------- input ----------
function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}
canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e);
  mouse.x = p.x; mouse.y = p.y;
  mouse.panel = p.x >= PANEL_X[1] ? 1 : 0;
});
canvas.addEventListener('pointerdown', (e) => {
  const p = toGame(e);
  mouse.x = p.x; mouse.y = p.y;
  mouse.panel = p.x >= PANEL_X[1] ? 1 : 0;
  crosshair.visible = false;
  if (p.y < 76) {
    for (let i = 0; i < 3; i++) {
      if (p.x >= 352 + i * 46 && p.x <= 392 + i * 46 && p.y >= 16 && p.y <= 60) {
        startLevel(i); return;
      }
    }
    for (const b of BUTTONS) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= 16 && p.y <= 60) {
        if (b.id === 'hint') useHint();
        else if (b.id === 'blink') { state.blink = !state.blink; panelsDirty = true; }
        else if (b.id === 'lens') state.lens = !state.lens;
        else if (b.id === 'pause') togglePause();
        else if (b.id === 'sound') state.muted = !state.muted;
        return;
      }
    }
    return;
  }
  if (state.mode === 'clear') { nextScene(); return; }
  if (state.mode === 'won' || state.mode === 'timeout') { startLevel(state.scene); return; }
  if (state.mode !== 'playing') return;
  const panel = p.x >= PANEL_X[1] ? 1 : 0;
  const lx = p.x - PANEL_X[panel], ly = p.y - PANEL_Y;
  if (lx >= 0 && lx <= PANEL_W && ly >= 0 && ly <= PANEL_H) mark(panel, lx, ly);
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'h') useHint();
  else if (k === 'b' && !state.blink) { state.blink = true; panelsDirty = true; }
  else if (k === 'l') state.lens = !state.lens;
  else if (k === 'p') togglePause();
  else if (k === 'm') state.muted = !state.muted;
  else if (k === 'r') startLevel(state.scene);
  else if (k === '1' || k === '2' || k === '3') startLevel(Number(k) - 1);
  else if (k === 'enter') {
    if (state.mode === 'clear') nextScene();
    else if (crosshair.visible) mark(crosshair.panel, crosshair.x, crosshair.y);
  } else if (k.startsWith('arrow')) {
    crosshair.visible = true;
    const step = e.shiftKey ? 8 : 26;
    if (k === 'arrowleft') crosshair.x -= step;
    if (k === 'arrowright') crosshair.x += step;
    if (k === 'arrowup') crosshair.y -= step;
    if (k === 'arrowdown') crosshair.y += step;
    if (crosshair.x < 0 && crosshair.panel === 1) { crosshair.panel = 0; crosshair.x = PANEL_W - 4; }
    if (crosshair.x > PANEL_W && crosshair.panel === 0) { crosshair.panel = 1; crosshair.x = 4; }
    crosshair.x = Math.min(PANEL_W, Math.max(0, crosshair.x));
    crosshair.y = Math.min(PANEL_H, Math.max(0, crosshair.y));
  } else if (k === 'tab') {
    e.preventDefault();
    crosshair.visible = true;
    crosshair.panel = 1 - crosshair.panel;
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'b' && state.blink) { state.blink = false; panelsDirty = true; }
});

// ---------- screenshot presets (real game states, frozen clock) ----------
function applyShot(name) {
  state.shot = name;
  if (name === 'cover') {
    startLevel(0);
    state.found = new Set([0, 1, 3, 4, 10]);
    state.score = 1450; state.streak = 5; state.timeLeft = 187;
    state.lens = true; mouse.panel = 1; mouse.x = PANEL_X[1] + 318; mouse.y = PANEL_Y + 475;
    toast('Found — polka dots became stripes. +325 · 7 to go');
  } else if (name === 'harbor') {
    startLevel(1);
    state.found = new Set([0, 2, 4, 6, 7]);
    state.score = 1625; state.streak = 3; state.timeLeft = 203;
    state.hintsLeft = 2; state.hintIndex = 9;
    toast('Hint: look inside the dashed gold ring. 2 hints left.');
  } else if (name === 'harvest') {
    startLevel(2);
    state.found = new Set([1, 2, 3, 5, 8, 10]);
    state.score = 1975; state.streak = 6; state.timeLeft = 164;
    state.blink = true; panelsDirty = true;
    toast('Blink comparator on — watch the left picture flicker. 6 to go');
  } else if (name === 'clear') {
    startLevel(0);
    state.found = new Set(SCENES[0].diffs.map((d, i) => i));
    state.cleared = [true, false, false];
    state.score = 3125; state.timeLeft = 142; state.mode = 'clear';
    state.toast = '';
  }
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state.mode === 'playing' && !state.shot) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.mode = 'timeout';
      sfx.wrong();
      toast('Time up! Press R to retry this scene.', 6000);
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) applyShot(shotParam);
else startLevel(0, true);
requestAnimationFrame(frame);

// Test/driver surface: the same functions the player uses.
window.__game = { state, SCENES, remaining, startLevel, mark, useHint, togglePause };
