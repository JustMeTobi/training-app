/* QuestFit — pixel pets (same pixel style as the hero and enemies). See PP below; PetArt is what the app uses. */
/* QuestFit pixel pets, drawn in the same style as the hero and enemies: shaded shapes, a 1px dark outline,
   big readable eyes. 10 pets x 3 forms. Pets face right (toward the enemy).
   Frames are 40x36 with the feet on row 33. Accessories are drawn from anchor points every pet reports
   (head centre, head top, head width, eye line, neck), so every accessory fits every pet. */
'use strict';

const PP = (() => {
  const OUT = '#1a1028', INK = '#1f1a2e', FW = 40, FH = 36;
  // ---------- drawing kit ----------
  const blank = () => Array.from({ length: FH }, () => new Array(FW).fill(null));
  function put(g, x, y, c) { x = Math.round(x); y = Math.round(y); if (c && y >= 0 && y < FH && x >= 0 && x < FW) g[y][x] = c; }
  const get = (g, x, y) => (g[y] && g[y][x]) || null;
  function R(g, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, c); }
  function L(g, x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
      for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) put(g, x + a - (w >> 1), y + b - (w >> 1), c); }
  }
  // shaded ellipse, P = [highlight, base, shade, dark]
  function E(g, cx, cy, rx, ry, P) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, d = nx * nx + ny * ny; if (d > 1) continue;
      const v = nx * .4 + ny * .8 + d * .3;
      put(g, x, y, v < -.45 ? P[0] : v < .5 ? P[1] : v < .88 ? P[2] : P[3]);
    }
  }
  const flat = c => [c, c, c, c];
  function tri(g, a, b, c, col) {
    const xs = [a[0], b[0], c[0]], ys = [a[1], b[1], c[1]];
    const s = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      const d1 = s(a, b, x, y), d2 = s(b, c, x, y), d3 = s(c, a, x, y);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) put(g, x, y, col);
    }
  }
  const hex = c => { const n = parseInt(c.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (c, t, k) => { if (!c || c[0] !== '#') return c; const a = hex(c), b = hex(t); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  function outline(g) {
    const out = g.map(r => r.slice());
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (!g[y][x] && (g[y][x - 1] || g[y][x + 1] || (g[y - 1] && g[y - 1][x]) || (g[y + 1] && g[y + 1][x]))) out[y][x] = OUT;
    return out;
  }
  function spark(g, x, y, c) { put(g, x, y, '#ffffff'); put(g, x - 1, y, c); put(g, x + 1, y, c); put(g, x, y - 1, c); put(g, x, y + 1, c); }

  // big cute eyes: 2 wide x 3 tall, highlight, looking right
  function eye(g, x, y, s, col = INK) {
    if (s.face === 'sleep' || s.face === 'blink') { R(g, x - 1, y + 1, 3, 1, INK); return; }
    if (s.face === 'happy') { put(g, x - 1, y + 1, INK); put(g, x, y, INK); put(g, x + 1, y + 1, INK); return; }
    R(g, x, y - 1, 2, 3, col); put(g, x, y - 1, '#ffffff'); if (col !== INK) put(g, x + 1, y + 1, INK);
  }
  function cheeks(g, x, y) { put(g, x, y, '#ff8aa8'); put(g, x + 1, y, '#ff8aa8'); }

  // ---------- the pets ----------
  // Each draw returns anchors: { hx, top, hw, ey, ex: [x1, x2], neck: [x, y] }
  const HATS = ['party', 'pirate', 'crown', 'wizard'];
  const PETS = {
    dog: { forms: ['Puppy', 'Wolf Pup', 'Spirit Wolf'], draw(g, s, f) {
      const P = [['#f6d2a0', '#c8904e', '#9a642e', '#6a421c'], ['#e6ecf5', '#a2aec6', '#6e7a94', '#454d62'], ['#ffffff', '#dceeff', '#a2c6f0', '#6a86c0']][f];
      const belly = ['#fbe8c8', '#f2f5fa', '#ffffff'][f], glow = '#3ac8ff', b = s.dy, wag = s.t % 2;
      // tail
      if (f === 0) L(g, 8, 24 + b, 4, 19 + b - wag, P[2], 2);
      else { E(g, 6, 21 + b - wag, 3, 4.5, P); if (f === 2) { put(g, 5, 17 + b - wag, glow); put(g, 6, 16 + b - wag, '#bff4ff'); } }
      // legs (back pair darker)
      for (const [x, c] of [[10, P[2]], [13, P[2]], [19, P[1]], [22, P[1]]]) { R(g, x, 28 + b, 3, 5, c); R(g, x, 32 + b, 3, 1, belly); }
      E(g, 16, 25 + b, 9, 5.5, P);
      E(g, 17, 27 + b, 6, 2.5, flat(belly));
      // head
      const hx = 26, hy = 18 + b;
      if (f === 0) { E(g, 21, 17 + b, 2.2, 4.5, flat(P[3])); }
      else for (const ex of [21, 27]) { tri(g, [ex, 15 + b], [ex + 1, 8 + b], [ex + 4, 14 + b], P[2]); tri(g, [ex + 1, 14 + b], [ex + 1.6, 10 + b], [ex + 3, 14 + b], f === 2 ? glow : '#ff9ab0'); }
      E(g, hx, hy, 6.5, 6, P);
      E(g, 31, 20 + b, 3.5, 2.6, flat(belly));
      R(g, 33, 18 + b, 2, 2, INK); put(g, 33, 18 + b, '#6a6a7a');
      if (s.face === 'happy' || s.pose === 'cheer') { R(g, 30, 22 + b, 3, 2, '#5a1a1a'); put(g, 31, 23 + b, '#ff6a8a'); } else { put(g, 31, 22 + b, INK); put(g, 32, 22 + b, INK); }
      eye(g, 24, 17 + b, s, f === 2 ? '#1a4ac8' : INK); eye(g, 28, 17 + b, s, f === 2 ? '#1a4ac8' : INK); cheeks(g, 23, 20 + b);
      if (f === 2) { for (const [x, y] of [[13, 22], [17, 21], [21, 22]]) put(g, x, y + b, glow); }
      if (f === 1) R(g, 22, 23 + b, 6, 1, '#2fb6ff');
      return { hx, top: hy - 6, hw: 6, ey: 17 + b, ex: [24, 28], neck: [23, 23 + b] };
    } },

    slime: { forms: ['Pet Slime', 'Jelly Knight', 'King Slime'], draw(g, s, f) {
      const P = f === 2 ? ['#e6dcff', '#a78bfa', '#7c5ae0', '#4a2fa8'] : ['#c8ffd8', '#4ade80', '#22a85a', '#14703a'];
      const sq = s.pose === 'sleep' ? 1 : [0, 1, 1, 0][s.t % 4], jump = s.pose === 'cheer' ? -3 * (s.t % 2) - 1 : 0, b = s.dy + jump;
      const cx = 19, cy = 26 + b + sq, rx = 10 + sq, ry = 7 - sq;
      E(g, cx, cy, rx, ry, P);
      R(g, cx - rx + 2, 32, rx * 2 - 3, 1, P[3]);
      E(g, cx - 5, cy - 3, 2.2, 1.6, flat('#ffffff')); put(g, cx - 2, cy - 5, '#ffffff');
      eye(g, cx - 1, cy - 1, s); eye(g, cx + 4, cy - 1, s); cheeks(g, cx - 3, cy + 2); cheeks(g, cx + 6, cy + 2);
      if (s.face !== 'sleep') { put(g, cx + 1, cy + 2, INK); put(g, cx + 2, cy + 3, INK); put(g, cx + 3, cy + 2, INK); }
      const top = Math.round(cy - ry);
      if (f === 1) { // knight helmet
        for (let y = 0; y < 5; y++) R(g, cx - 5 + Math.max(0, 2 - y), top - 4 + y, 11 - Math.max(0, 2 - y) * 2, 1, y < 1 ? '#eef2f8' : y === 4 ? '#76808f' : '#c3cbd8');
        R(g, cx - 1, top - 6, 2, 2, '#e33b3b'); put(g, cx, top - 7, '#ff6a6a');
      }
      if (f === 2 && !HATS.includes(s.acc)) { // its own crown (a hat accessory takes its place)
        R(g, cx - 5, top - 2, 11, 3, '#ffc93c'); for (const x of [-5, -2, 1, 4]) { put(g, cx + x, top - 3, '#ffc93c'); put(g, cx + x, top - 4, '#fff1a0'); }
        R(g, cx - 5, top, 11, 1, '#c27a0a'); put(g, cx - 3, top - 1, '#ff4a5a'); put(g, cx + 2, top - 1, '#3ad8ff');
      }
      return { hx: cx + 1, top: f === 1 ? top - 4 : f === 2 && !HATS.includes(s.acc) ? top - 3 : top, hw: 7, ey: cy - 1, ex: [cx - 1, cx + 4], neck: [cx, cy + 3] };
    } },

    cat: { forms: ['Cat', 'Shadow Cat', 'Nekomata'], draw(g, s, f) {
      const P = [['#d6dbe6', '#9aa3b2', '#6e7686', '#4a505e'], ['#5a547a', '#3a3550', '#26223a', '#161226'], ['#ffffff', '#f4f0ff', '#cbc2e6', '#9a8fc0']][f];
      const b = s.dy, sw = s.t % 2, ec = ['#3ad17a', '#ffd23f', '#c04aff'][f];
      // tail(s)
      const tails = f === 2 ? [[-2, 0], [2, 1]] : [[0, 0]];
      for (const [o, d] of tails) { L(g, 9, 26 + b, 5 + o, 20 + b, P[2], 2); L(g, 5 + o, 20 + b, 6 + o + (sw ^ d), 14 + b, P[2], 2);
        if (f === 2) { put(g, 6 + o + (sw ^ d), 12 + b, '#ff8aff'); put(g, 6 + o + (sw ^ d), 11 + b, '#c04aff'); put(g, 7 + o + (sw ^ d), 12 + b, '#c04aff'); } }
      for (const [x, c] of [[11, P[2]], [14, P[2]], [19, P[1]], [22, P[1]]]) R(g, x, 28 + b, 3, 5, c);
      E(g, 16, 26 + b, 8.5, 5, P);
      if (f === 0) for (const x of [13, 16, 19]) L(g, x, 22 + b, x - 1, 25 + b, P[2]);
      const hx = 25, hy = 19 + b;
      for (const ex of [20, 27]) { tri(g, [ex, 16 + b], [ex + 1, 10 + b], [ex + 4, 15 + b], P[1]); tri(g, [ex + 1, 15 + b], [ex + 1.5, 12 + b], [ex + 3, 15 + b], '#ff9ab0'); }
      E(g, hx, hy, 6, 5.5, P);
      eye(g, 23, 18 + b, s, ec); eye(g, 27, 18 + b, s, ec);
      put(g, 30, 21 + b, '#ff9ab0'); put(g, 29, 22 + b, INK); put(g, 31, 22 + b, INK);
      for (const y of [20, 22]) { put(g, 33, y + b, P[3]); put(g, 34, y + b - 1 + (y > 20 ? 2 : 0), P[3]); }
      cheeks(g, 22, 21 + b);
      if (f === 1) R(g, 20, 24 + b, 9, 1, '#c04aff');
      return { hx, top: hy - 5, hw: 6, ey: 18 + b, ex: [23, 27], neck: [22, 24 + b] };
    } },

    owl: { forms: ['Owl', 'Scholar Owl', 'Arcane Owl'], draw(g, s, f) {
      const P = [['#e8c08a', '#b07a44', '#7a4f2a', '#4e3018'], ['#c9a07a', '#8a5a34', '#5e3c20', '#3a2412'], ['#a58aff', '#5a3fae', '#3a2680', '#22165a']][f];
      const belly = f === 2 ? ['#efe6ff', '#e0d4ff', '#c4b2f0', '#a08ad8'] : ['#fffaf0', '#fbeed6', '#ecd8b4', '#d6bc90'];
      const flap = s.pose === 'cheer' ? -4 * (s.t % 2) : 0, b = s.dy + (s.pose === 'cheer' ? -2 : 0);
      for (const x of [16, 21]) R(g, x, 32, 3, 1, '#ffb01f');
      for (const sd of [-1, 1]) { const wx = 19 + sd * 9; E(g, wx, 25 + b + flap / 2, 3, 6, P); if (flap) tri(g, [wx, 20 + b], [wx + sd * 7, 14 + b], [wx + sd * 2, 26 + b], P[2]); }
      E(g, 19, 23 + b, 9, 9.5, P);
      E(g, 20, 27 + b, 5.5, 5, belly);
      for (let i = 0; i < 3; i++) { put(g, 18 + i * 2, 26 + b + (i % 2), belly[3]); put(g, 19 + i * 2, 29 + b - (i % 2), belly[3]); }
      tri(g, [11, 17 + b], [12, 10 + b], [16, 15 + b], P[2]); tri(g, [27, 17 + b], [27, 10 + b], [23, 15 + b], P[2]);
      for (const ex of [16, 23]) { E(g, ex, 19 + b, 3.4, 3.4, ['#ffffff', '#fffbea', '#f2e6c8', '#e6d4a8']);
        if (s.face === 'normal') { R(g, ex, 18 + b, 2, 3, f === 2 ? '#c04aff' : '#ff9a1f'); R(g, ex + 1, 19 + b, 1, 2, INK); put(g, ex, 18 + b, '#ffffff'); } else eye(g, ex, 19 + b, s); }
      tri(g, [19, 22 + b], [21, 22 + b], [20, 25 + b], '#ffb01f');
      if (f === 1) { for (const ex of [16, 23]) { R(g, ex - 3, 16 + b, 7, 1, INK); R(g, ex - 3, 22 + b, 7, 1, INK); R(g, ex - 3, 16 + b, 1, 7, INK); R(g, ex + 3, 16 + b, 1, 7, INK); } put(g, 20, 18 + b, INK); }
      if (f === 2) { for (const [x, y] of [[8, 12], [31, 9], [33, 20]]) spark(g, x, y + ((s.t + x) % 2), '#c04aff'); }
      return { hx: 19, top: 14 + b, hw: 8, ey: 19 + b, ex: [16, 23], neck: [19, 24 + b] };
    } },

    dragon: { forms: ['Baby Dragon', 'Drake', 'Ember Dragon'], draw(g, s, f) {
      const P = [['#ff9a8a', '#ef4444', '#b91c1c', '#7a1010'], ['#ff7a6a', '#c42424', '#841414', '#520a0a'], ['#ffd08a', '#ff8a2a', '#d0561a', '#8a3010']][f];
      const belly = ['#fde68a', '#fde68a', '#fff1a8'][f], wing = f === 2 ? ['#fff1a0', '#ffc93c', '#e0961a', '#a8640a'] : ['#ffb0c0', '#fb7185', '#d84a64', '#a02a44'];
      const b = s.dy, fl = s.t % 2;
      // tail
      L(g, 9, 27 + b, 4, 24 + b, P[2], 3); L(g, 4, 24 + b, 2, 19 + b, P[2], 2); tri(g, [0, 18 + b], [4, 18 + b], [2, 14 + b], f === 2 ? '#ffd23f' : P[3]);
      // wing
      const wy = f ? 6 : 10;
      tri(g, [14, 21 + b], [9 - f * 2, wy + b - fl * 2], [20, 18 + b], wing[2]); tri(g, [15, 20 + b], [11 - f * 2, wy + 3 + b - fl * 2], [19, 18 + b], wing[1]);
      for (const [x, c] of [[11, P[2]], [14, P[2]], [19, P[1]], [22, P[1]]]) R(g, x, 28 + b, 3, 5, c);
      E(g, 16, 25 + b, 8.5, 5.5, P); E(g, 18, 27 + b, 5, 2.5, flat(belly));
      for (let i = 0; i < 3; i++) put(g, 15 + i * 2, 27 + b + (i % 2), mix(belly, '#c27a0a', .3));
      const hx = 26, hy = 18 + b;
      // horns
      L(g, 23, 13 + b, 21, 8 + b - f, '#fff1d0', 2); L(g, 27, 13 + b, 28, 8 + b - f, '#fff1d0', 2);
      E(g, hx, hy, 6, 5.5, P); E(g, 31, 20 + b, 3.5, 2.6, P);
      put(g, 33, 19 + b, P[3]); put(g, 30, 22 + b, INK); put(g, 31, 22 + b, INK);
      eye(g, 24, 17 + b, s, f === 2 ? '#ff4a1a' : '#ffd23f'); eye(g, 28, 17 + b, s, f === 2 ? '#ff4a1a' : '#ffd23f'); cheeks(g, 23, 20 + b);
      for (let i = 0; i < 4; i++) put(g, 12 + i * 3, 19 + b + (i % 2), '#ffd23f');
      if (f === 2 && s.pose !== 'sleep') for (let i = 0; i < 3; i++) { put(g, 36 + i, 21 + b - (s.t + i) % 2, i ? '#ffb01f' : '#fff1a0'); }
      return { hx, top: hy - 5, hw: 6, ey: 17 + b, ex: [24, 28], neck: [22, 23 + b] };
    } },

    fox: { forms: ['Kit', 'Spirit Fox', 'Four-Tail Kitsune'], draw(g, s, f) {
      const P = [['#ffc08a', '#ff8a3c', '#d0601a', '#8a3a0a'], ['#ffd9a0', '#ffb35c', '#d0821a', '#8a540a'], ['#ffffff', '#fff3e0', '#f2d2b0', '#d0a070']][f];
      const tip = ['#fff3e0', '#2fb6ff', '#ff8a3c'][f], b = s.dy, sw = s.t % 2;
      const tails = f === 2 ? [-6, -3, 0, 3] : f === 1 ? [-2, 1] : [0];
      for (const o of tails) { L(g, 9, 26 + b, 4 + o * .6, 19 + b + o * .4 - sw, P[1], 4); E(g, 4 + o * .6, 18 + b + o * .4 - sw, 2.2, 2.2, flat(tip)); }
      for (const [x, c] of [[11, P[3]], [14, P[3]], [19, P[2]], [22, P[2]]]) R(g, x, 28 + b, 3, 5, c);
      E(g, 16, 25 + b, 8.5, 5, P); E(g, 18, 27 + b, 5, 2.5, flat('#fff3e0'));
      const hx = 26, hy = 18 + b;
      for (const ex of [20, 27]) { tri(g, [ex, 16 + b], [ex + 1, 8 + b], [ex + 5, 15 + b], P[1]); tri(g, [ex + 1, 15 + b], [ex + 1.5, 11 + b], [ex + 3, 15 + b], P[3]); }
      E(g, hx, hy, 6, 5.5, P); tri(g, [29, 18 + b], [36, 21 + b], [29, 23 + b], P[1]); tri(g, [29, 21 + b], [35, 21.5 + b], [29, 23 + b], '#fff3e0');
      R(g, 35, 20 + b, 2, 2, INK);
      eye(g, 24, 17 + b, s, f === 1 ? '#2fb6ff' : INK); eye(g, 28, 17 + b, s, f === 1 ? '#2fb6ff' : INK); cheeks(g, 23, 20 + b);
      if (f === 1) for (const [x, y] of [[6, 14], [9, 12]]) put(g, x, y + b - sw, '#bff4ff');
      return { hx, top: hy - 5, hw: 6, ey: 17 + b, ex: [24, 28], neck: [22, 23 + b] };
    } },

    turtle: { forms: ['Turtle', 'Shell Guard', 'Ancient Tortoise'], draw(g, s, f) {
      const SK = ['#9af0b0', '#4ade80', '#22a85a', '#14703a'], SH = [['#e6b070', '#a0642a', '#6b3e1e', '#4a2a12'], ['#dfe5ee', '#9aa3b2', '#6a7486', '#454d5e'], ['#7ab86a', '#3f6b3a', '#2a4a26', '#1a3016']][f];
      const b = s.dy, out = s.pose === 'sleep' ? -3 : 0;
      for (const x of [10, 15, 21, 26]) R(g, x, 29, 3, 4, SK[2]);
      E(g, 30 + out, 22 + b, 4.5, 4, SK);
      eye(g, 31 + out, 21 + b, s); put(g, 33 + out, 23 + b, INK); cheeks(g, 30 + out, 24 + b);
      E(g, 18, 25 + b, 11, 7.5, SH);
      R(g, 8, 28 + b, 21, 2, mix(SH[3], '#000', .1));
      for (const [x, y] of [[13, 21], [19, 20], [23, 23], [16, 25]]) { E(g, x, y + b, 2, 1.6, flat(SH[f === 1 ? 0 : 2])); }
      if (f === 1) for (const [x, y] of [[11, 24], [25, 24], [18, 19]]) put(g, x, y + b, '#ffffff');
      if (f === 2) { R(g, 17, 13 + b, 2, 6, '#8a5a34'); E(g, 18, 11 + b, 5, 3.5, ['#9af0b0', '#3ee07a', '#168a44', '#0e5a2a']); put(g, 15, 10 + b, '#ff9ab0'); put(g, 21, 11 + b, '#ffffff'); }
      return { hx: 30 + out, top: 18 + b, hw: 4, ey: 21 + b, ex: [30 + out, 32 + out], neck: [27 + out, 24 + b] };
    } },

    bunny: { forms: ['Bunny', 'Swift Hare', 'Moon Rabbit'], draw(g, s, f) {
      const P = [['#ffffff', '#f4f4f8', '#cdd1de', '#9aa0b4'], ['#f0d0a8', '#d8b48a', '#a8845a', '#7a5a3a'], ['#ffffff', '#ffffff', '#dfe6f5', '#b4bfd8']][f];
      const hop = s.pose === 'cheer' ? -3 * (s.t % 2) : 0, b = s.dy + hop, ear = s.t % 4 === 3 ? 1 : 0;
      E(g, 7, 23 + b, 2.6, 2.6, flat('#ffffff'));
      for (const [x, c] of [[11, P[2]], [21, P[1]]]) R(g, x, 29 + Math.min(0, hop + 1), 4, 4, c);
      E(g, 15, 25 + b, 8, 6, P);
      const hx = 25, hy = 19 + b;
      E(g, 23, 10 + b + ear, 2, 6, P); E(g, 28, 9 + b, 2, 6, P); R(g, 23, 7 + b + ear, 1, 6, '#ff9ab0'); R(g, 28, 6 + b, 1, 6, '#ff9ab0');
      E(g, hx, hy, 6, 5.5, P);
      eye(g, 24, 18 + b, s, f === 2 ? '#3a6ad8' : '#c42a4a'); eye(g, 28, 18 + b, s, f === 2 ? '#3a6ad8' : '#c42a4a');
      put(g, 31, 20 + b, '#ff8aa8'); put(g, 30, 22 + b, INK); put(g, 31, 22 + b, INK); cheeks(g, 23, 21 + b);
      if (f === 1) { R(g, 20, 23 + b, 9, 2, '#2fb6ff'); L(g, 20, 24 + b, 13, 26 + b - (s.t % 2), '#2fb6ff', 2); }
      if (f === 2) { for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { if (x * x + y * y <= 10 && (x + 1.5) ** 2 + (y + 1) ** 2 > 6) put(g, 9 + x, 9 + y, y < 0 ? '#fff4c4' : '#ffe08a'); } spark(g, 4, 14 + (s.t % 2), '#ffe9a8'); }
      return { hx, top: hy - 5, hw: 6, ey: 18 + b, ex: [24, 28], neck: [22, 24 + b] };
    } },

    drone: { forms: ['Drone Bot', 'Scout Mech', 'Titan Core'], draw(g, s, f) {
      const M = [['#eef2f8', '#c3cbd8', '#8a94a6', '#5a6274'], ['#aeb6c2', '#7d8592', '#575f6c', '#3a404c'], ['#4a3d66', '#2a2238', '#1c1628', '#100c1a']][f];
      const glow = ['#2fb6ff', '#ff8a1e', '#2fffd0'][f], b = s.dy - 4 + [0, -1, -2, -1][s.t % 4];
      // propeller
      const sp = s.t % 2; R(g, 19, 9 + b, 2, 3, M[3]); R(g, sp ? 13 : 15, 8 + b, sp ? 14 : 10, 1, '#9aa3b2');
      E(g, 20, 18 + b, 9, 7, M);
      R(g, 14, 15 + b, 13, 6, '#14141f'); R(g, 14, 15 + b, 13, 1, '#24243a');
      if (s.face === 'sleep' || s.face === 'blink') { R(g, 16, 18 + b, 3, 1, glow); R(g, 22, 18 + b, 3, 1, glow); }
      else if (s.face === 'happy') { put(g, 16, 18 + b, glow); put(g, 17, 17 + b, glow); put(g, 18, 18 + b, glow); put(g, 22, 18 + b, glow); put(g, 23, 17 + b, glow); put(g, 24, 18 + b, glow); }
      else { R(g, 17, 17 + b, 2, 2, glow); R(g, 23, 17 + b, 2, 2, glow); put(g, 17, 17 + b, '#ffffff'); put(g, 23, 17 + b, '#ffffff'); }
      R(g, 19, 23 + b, 3, 1, glow);
      for (const sd of [-1, 1]) { R(g, 20 + sd * 10 - 1, 17 + b, 3, 4, M[2]); put(g, 20 + sd * 10, 18 + b, glow); }
      if (f >= 1) { R(g, 11, 24 + b, 3, 3, M[2]); R(g, 27, 24 + b, 3, 3, M[2]); }
      if (f === 2) { E(g, 20, 27 + b, 3, 2, flat(glow)); for (const [x, y] of [[8, 12], [33, 14]]) spark(g, x, y + (s.t % 2), glow); }
      put(g, 20, 32, 'rgba(10,6,24,.35)');
      return { hx: 20, top: 11 + b, hw: 8, ey: 17 + b, ex: [17, 23], neck: [20, 24 + b] };
    } },

    phoenix: { forms: ['Phoenix Chick', 'Firebird', 'Phoenix'], draw(g, s, f) {
      const P = [['#fff1a0', '#ffd23f', '#f0a01a', '#b86a0a'], ['#ffc08a', '#ff8a1e', '#d0561a', '#8a3010'], ['#fff1a0', '#ffc93c', '#ff6a2a', '#b8300a']][f];
      const flap = s.pose === 'cheer' || f === 2 ? (s.t % 2) * -3 : 0, b = s.dy + (f === 2 ? -3 + [0, -1, -1, 0][s.t % 4] : 0);
      // tail feathers
      const tl = [3, 5, 8][f];
      for (let i = 0; i < 3; i++) L(g, 11, 24 + b, 11 - tl - i, 20 + b + i * 3 + (s.t % 2), i === 1 ? P[2] : '#ff4a4a', 2);
      if (f) for (let i = 0; i < 3; i++) put(g, 11 - tl - i - 1, 19 + b + i * 3 + (s.t % 2), '#fff1a0');
      if (f < 2) for (const x of [17, 21]) R(g, x, 30, 2, 3, '#ff8a1e');
      E(g, 18, 24 + b, 7.5, 6.5, P);
      tri(g, [14, 22 + b], [8 - f * 2, 13 + b + flap], [20, 24 + b], P[2]); tri(g, [15, 22 + b], [10 - f * 2, 15 + b + flap], [19, 23 + b], P[1]);
      E(g, 25, 17 + b, 5, 4.8, P);
      for (let i = 0; i < 3; i++) L(g, 24 + i, 13 + b, 23 + i * 2, 9 + b - (i === 1 ? 2 : 0), i === 1 ? '#ff4a4a' : P[2], 1);
      tri(g, [29, 16 + b], [33, 18 + b], [29, 19 + b], '#ff8a1e');
      eye(g, 26, 16 + b, s); cheeks(g, 24, 19 + b);
      if (f === 2 && s.pose !== 'sleep') for (const [x, y] of [[9, 28], [30, 27], [6, 22]]) put(g, x, y + (s.t % 3), '#ffb01f');
      return { hx: 25, top: 12 + b, hw: 5, ey: 16 + b, ex: [25, 27], neck: [23, 21 + b] };
    } },
  };

  // ---------- accessories: drawn from the pet's anchors so they fit every pet ----------
  const ACC = {
    party: { name: 'Party hat', draw(g, A, t) {
      const w = Math.max(7, Math.round(A.hw * 1.2)), x0 = Math.round(A.hx - w / 2) + 1, y0 = A.top + 1, h = Math.round(w * 1.3);
      for (let j = 0; j < h; j++) { const ww = Math.max(1, Math.round(w * (1 - j / h))); const xs = x0 + Math.round((w - ww) / 2) + Math.round(j * .25);
        for (let i = 0; i < ww; i++) put(g, xs + i, y0 - j, ((i + j) % 4 < 2) ? '#ff3a8a' : '#ffd23f'); }
      const tx = x0 + Math.round(w / 2) + Math.round(h * .25), ty = y0 - h;
      R(g, tx - 1, ty - 1, 3, 3, '#ffffff'); put(g, tx, ty, '#fff4b0'); R(g, x0 - 1, y0, w + 2, 1, '#2fb6ff');
      for (const [dx, dy, c] of [[-4, -2, '#2fb6ff'], [w + 2, -4, '#ff3a8a'], [w + 4, 1, '#ffd23f']]) if ((t + dx) % 2 === 0) put(g, x0 + dx, y0 + dy - (t % 2), c);
    } },
    bow: { name: 'Bow', draw(g, A, t) {
      // a small bow on top of the head, to one side, well clear of the eyes
      const cx = Math.round(A.hx - A.hw * .35), cy = Math.min(A.top - 1, A.ey - 5);
      tri(g, [cx, cy], [cx - 4, cy - 3], [cx - 4, cy + 2], '#ff5aa0'); tri(g, [cx, cy], [cx + 4, cy - 3], [cx + 4, cy + 2], '#ff5aa0');
      put(g, cx - 3, cy - 1, '#c2186b'); put(g, cx + 3, cy - 1, '#c2186b'); put(g, cx - 3, cy - 2, '#ffd0e6'); put(g, cx + 3, cy - 2, '#ffd0e6');
      R(g, cx - 1, cy - 1, 2, 2, '#ff7ab8'); put(g, cx, cy, '#ffffff');
      if (t % 4 === 1) spark(g, cx + 6, cy - 4, '#ffd0e6');
    } },
    flower: { name: 'Flower crown', draw(g, A, t) {
      const n = A.hw >= 6 ? 4 : 3, span = A.hw * 2 - 1;
      for (let i = 0; i < n; i++) { const x = Math.round(A.hx - A.hw + 1 + i * span / (n - 1)), y = A.top + 1 + (i === 0 || i === n - 1 ? 1 : 0);
        const pc = ['#ffffff', '#ff9ac8', '#ffe14a', '#c9a8ff'][i % 4];
        if (i < n - 1) { put(g, x + 1, y + 1, '#3ac85a'); put(g, x + 2, y, '#2a9a44'); }
        put(g, x - 1, y, pc); put(g, x + 1, y, pc); put(g, x, y - 1, pc); put(g, x, y + 1, pc); put(g, x, y, i % 2 ? '#ff8a1e' : '#ffc93c'); }
      if (t % 4 === 2) spark(g, A.hx + A.hw + 2, A.top - 3, '#fff4b0');
    } },
    glasses: { name: 'Cool shades', draw(g, A, t) {
      const [x1, x2] = A.ex, y = A.ey - 1, l = x1 - 2, r = Math.max(x2 + 3, x1 + 6);
      R(g, l, y, r - l + 1, 1, '#0b0d16');
      R(g, l, y + 1, (x2 - x1) > 3 ? 4 : r - l + 1, 2, '#0b0d16'); if ((x2 - x1) > 3) R(g, x2 - 1, y + 1, r - x2 + 2, 2, '#0b0d16');
      put(g, l, y + 3, '#0b0d16'); if ((x2 - x1) > 3) put(g, x2 - 1, y + 3, '#0b0d16');
      const gx = l + 1 + (t % 4); put(g, gx, y + 1, '#ffffff'); put(g, gx + 1, y + 1, '#9fd8ff');
      R(g, l - 2, y, 2, 1, '#0b0d16');
    } },
    pirate: { name: 'Pirate hat', draw(g, A, t) {
      const w = Math.max(11, A.hw * 2 + 3), x0 = Math.round(A.hx - w / 2), y0 = A.top + 1;
      R(g, x0, y0 - 1, w, 2, '#1c1410'); put(g, x0 - 1, y0 - 2, '#1c1410'); put(g, x0 + w, y0 - 2, '#1c1410');
      for (let j = 0; j < 5; j++) R(g, x0 + 2 + j, y0 - 2 - j, w - 4 - j * 2, 1, j ? '#2a1e14' : '#3a2a1e');
      R(g, x0, y0, w, 1, '#e6c27a');
      const cx = Math.round(A.hx); put(g, cx, y0 - 4, '#f2f2f2'); put(g, cx - 1, y0 - 4, '#f2f2f2'); put(g, cx, y0 - 3, '#f2f2f2'); put(g, cx - 2, y0 - 2, '#f2f2f2'); put(g, cx + 1, y0 - 2, '#f2f2f2');
      L(g, x0 + w - 3, y0 - 4, x0 + w + 1, y0 - 8 - (t % 2), '#e33b3b', 2);
    } },
    headband: { name: 'Ki headband', draw(g, A, t) {
      const y = A.ey - 3, x0 = Math.round(A.hx - A.hw), x1 = Math.round(A.hx + A.hw);
      for (let x = x0; x <= x1; x++) if (get(g, x, y) || get(g, x, y + 1)) { put(g, x, y, '#e33b3b'); put(g, x, y + 1, '#b81e24'); }
      R(g, Math.round(A.hx) - 1, y, 3, 2, '#f2f2f2'); put(g, Math.round(A.hx), y, '#e33b3b');
      const sw = t % 2; L(g, x0 - 1, y, x0 - 5, y + 2 + sw, '#e33b3b', 2); L(g, x0 - 1, y + 1, x0 - 4, y + 5 - sw, '#b81e24', 2);
    } },
    crown: { name: 'Tiny crown', draw(g, A, t) {
      const w = Math.max(7, Math.round(A.hw * 1.2)), x0 = Math.round(A.hx - w / 2), y0 = A.top;
      R(g, x0, y0 - 1, w, 2, '#ffc93c'); R(g, x0, y0, w, 1, '#c27a0a');
      for (let i = 0; i < w; i += 3) { put(g, x0 + i, y0 - 2, '#ffc93c'); put(g, x0 + i, y0 - 3, '#fff1a0'); }
      put(g, x0 + 1, y0 - 1, '#ff4a5a'); put(g, x0 + w - 2, y0 - 1, '#3ad8ff'); put(g, x0 + (w >> 1), y0 - 1, '#7aff8a');
      if (t % 4 === 0) spark(g, x0 + w + 1, y0 - 4, '#fff1a0');
    } },
    wizard: { name: 'Wizard hat', draw(g, A, t) {
      const w = Math.max(11, A.hw * 2 + 1), x0 = Math.round(A.hx - w / 2), y0 = A.top + 1;
      R(g, x0, y0 - 1, w, 2, '#3a2a8a');
      for (let j = 0; j < 9; j++) { const ww = Math.max(1, Math.round((w - 4) * (1 - j / 9))); R(g, x0 + 2 + Math.round(j * .6), y0 - 2 - j, ww, 1, j % 3 === 0 ? '#5a3fd8' : '#4a32b8'); }
      R(g, x0 + 2, y0 - 2, w - 4, 1, '#ffc93c');
      spark(g, x0 + 4, y0 - 5, '#ffe14a'); put(g, x0 + w - 5, y0 - 4, '#ffe14a');
      if (t % 2) put(g, x0 + w - 2, y0 - 10, '#ffe14a');
    } },
    scarf: { name: 'Hero scarf', draw(g, A, t) {
      const [nx, ny] = A.neck, sw = t % 2;
      for (let x = nx - 4; x <= nx + 4; x++) if (get(g, x, ny) || get(g, x, ny + 1)) { put(g, x, ny, '#ff7a18'); put(g, x, ny + 1, '#d0560a'); }
      L(g, nx - 3, ny + 1, nx - 9, ny - 1 + sw, '#ff7a18', 2); L(g, nx - 9, ny - 1 + sw, nx - 13, ny + 1 - sw, '#ff7a18', 2); put(g, nx - 14, ny + 1 - sw, '#ffd23f');
    } },
    headphones: { name: 'Headphones', draw(g, A, t) {
      // the band arches over the top of the head; dark cups with a pink pad sit at the sides
      const x0 = Math.round(A.hx - A.hw) - 1, x1 = Math.round(A.hx + A.hw) + 1, y = A.ey, rise = y - A.top + 2;
      for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24, bx = A.hx - Math.cos(a) * (A.hw + 1), by = y - 2 - Math.sin(a) * rise; put(g, bx, by, '#2a2d3c'); put(g, bx, by - 1, i > 6 && i < 18 ? '#5a6078' : '#2a2d3c'); }
      for (const x of [x0, x1]) { R(g, x - 1, y - 2, 3, 5, '#2a2d3c'); R(g, x, y - 1, 1, 3, '#ff3a8a'); put(g, x - 1, y - 2, '#5a6078'); }
      if (t % 2) { put(g, x1 + 3, y - 4, '#ffd23f'); put(g, x1 + 4, y - 5, '#ffd23f'); } else put(g, x1 + 3, y - 6, '#2fb6ff');
    } },
  };

  // ---------- animation ----------
  const ANIMS = {
    idle: [{ face: 'normal' }, { dy: 1 }, { dy: 1 }, { face: 'blink' }],
    cheer: [{ dy: -2, face: 'happy', pose: 'cheer' }, { dy: -4, face: 'happy', pose: 'cheer' }],
    sleep: [{ face: 'sleep', pose: 'sleep', dy: 1 }, { face: 'sleep', pose: 'sleep', dy: 1 }],
  };
  function frame(id, form, st, i, acc) {
    const g = blank(), s = { dy: 0, face: 'normal', pose: 'idle', t: i, acc, ...st };
    const A = PETS[id].draw(g, s, form);
    if (acc && ACC[acc]) ACC[acc].draw(g, A, i);
    let o = outline(g);
    if (s.pose === 'sleep') { const k = i % 2; for (const [dx, dy, w] of [[0, 0, 3], [4, -4 - k, 2]]) { const zx = Math.min(FW - 4, A.hx + A.hw + 1 + dx), zy = Math.max(1, A.top - 2 + dy); R(o, zx, zy, w, 1, '#c7d2fe'); put(o, zx + w - 2 + (w > 2 ? 1 : 0), zy + 1, '#c7d2fe'); R(o, zx, zy + 2, w, 1, '#c7d2fe'); } }
    return o;
  }
  const cache = new Map();
  function strip(id, form, anim = 'idle', acc = null) {
    const k = [id, form, anim, acc].join('|'); if (cache.has(k)) return cache.get(k);
    const set = ANIMS[anim], c = document.createElement('canvas'); c.width = FW * set.length; c.height = FH;
    const ctx = c.getContext('2d');
    set.forEach((st, i) => frame(id, form, st, i, acc).forEach((row, y) => row.forEach((col, x) => { if (col) { ctx.fillStyle = col; ctx.fillRect(i * FW + x, y, 1, 1); } })));
    const r = { canvas: c, u: c.toDataURL(), n: set.length, w: FW, h: FH };
    cache.set(k, r); return r;
  }
  return { strip, PETS, ACC, FW, FH };
})();


/* The app-facing pet API (same as before the pixel redraw): draw() gives an SVG group 40x36 units,
   svg() a standalone picture for cards and pop-ups. */
const PetArt = (() => {
  const formOf = (lv) => (lv >= 10 ? 2 : lv >= 5 ? 1 : 0);
  function draw(id, lv = 1, { sleeping = false, acc = null, cls = '' } = {}) {
    const s = PP.strip(PP.PETS[id] ? id : 'dog', formOf(lv), sleeping ? 'sleep' : 'idle', acc && PP.ACC[acc] ? acc : null);
    return `<g class="pet-px ${cls}"><svg class="px-frame" width="${s.w}" height="${s.h}" viewBox="0 0 ${s.w} ${s.h}" overflow="hidden"><image class="px-strip" x="0" y="0" href="${s.u}" width="${s.w * s.n}" height="${s.h}" preserveAspectRatio="none">${pxAnim(s.n, s.w, sleeping ? 700 : 170)}</image></svg></g>`;
  }
  function svg(id, lv = 1, opts = {}) {
    return `<svg viewBox="0 1 40 34" class="pet-svg" aria-hidden="true">${draw(id, lv, opts)}</svg>`;
  }
  return { draw, svg, formOf, ACC: PP.ACC, ART: PP.PETS };
})();
