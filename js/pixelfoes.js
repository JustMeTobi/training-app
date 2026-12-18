/* QuestFit pixel enemies + owl buddy, drawn in the same style as the pixel heroes:
   shaded shapes, a 1px dark outline, clear faces. Enemies face left (toward the hero).
   Frames are 96x96 (Sloth Dragon 128x96, owl buddy 48x48). Feet stand on row 91 (owl: row 43). */
'use strict';

const PF = (() => {
  const OUT = '#1a1028', INK = '#22142e';
  // ---------- tiny drawing kit ----------
  const blank = (w, h) => Array.from({ length: h }, () => new Array(w).fill(null));
  function put(g, x, y, c) { x = Math.round(x); y = Math.round(y); if (c && y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = c; }
  function R(g, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, c); }
  function L(g, x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
      for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) put(g, x + a - (w >> 1), y + b - (w >> 1), c); }
  }
  // shaded ellipse, P = [highlight, base, shade, dark], light from the top-left
  function E(g, cx, cy, rx, ry, P) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, d = nx * nx + ny * ny; if (d > 1) continue;
      const v = nx * .45 + ny * .8 + d * .3;
      put(g, x, y, v < -.42 ? P[0] : v < .5 ? P[1] : v < .9 ? P[2] : P[3]);
    }
  }
  // shaded rounded box
  function B(g, x, y, w, h, r, P) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const cx = i < r ? r - i : i >= w - r ? i - (w - r - 1) : 0, cy = j < r ? r - j : j >= h - r ? j - (h - r - 1) : 0;
      if (cx * cx + cy * cy > r * r + .5) continue;
      const c = j >= h - 1 || i >= w - 1 ? P[3] : j >= h - 3 || i >= w - 2 ? P[2] : j <= 1 || i <= 0 ? P[0] : P[1];
      put(g, x + i, y + j, c);
    }
  }
  function tri(g, a, b, c, col) {
    const xs = [a[0], b[0], c[0]], ys = [a[1], b[1], c[1]];
    const s = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      const d1 = s(a, b, x, y), d2 = s(b, c, x, y), d3 = s(c, a, x, y);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) put(g, x, y, col);
    }
  }
  function M(g, rows, ox, oy, pal) { rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') put(g, ox + x, oy + y, pal[ch] || ch); })); }
  // eyes: x,y = top-left of the white. side 'L' or 'R' (for brows). Enemies look left.
  function eye(g, x, y, f, o = {}) {
    const w = o.w || 3, h = o.h || 4, rim = o.rim || INK, iris = o.iris || '#ffd23f';
    if (f === 'ko') { L(g, x, y, x + w - 1, y + h - 1, rim); L(g, x + w - 1, y, x, y + h - 1, rim); return; }
    if (f === 'hurt') { const m = y + (h >> 1); if (o.side === 'L') { L(g, x, y, x + w - 1, m, rim); L(g, x + w - 1, m, x, y + h - 1, rim); } else { L(g, x + w - 1, y, x, m, rim); L(g, x, m, x + w - 1, y + h - 1, rim); } return; }
    if (f === 'blink') { R(g, x - 1, y + h - 2, w + 2, 1, rim); return; }
    if (f === 'happy') { put(g, x - 1 + 1, y + 1, rim); R(g, x, y, w, 1, rim); put(g, x - 1, y + 1, rim); put(g, x + w, y + 1, rim); return; }
    R(g, x - 1, y - 1, w + 2, h + 2, rim);
    R(g, x, y, w, h, o.white || '#ffffff');
    R(g, x, y + 1, Math.max(2, w - 1), h - 1, iris);
    R(g, x, y + 2, 1, h - 2, o.pupil || INK);
    put(g, x + 1, y + 1, '#ffffff');
    if (f === 'sleepy' || o.lid) R(g, x, y, w, Math.ceil(h / 2), o.lidC || rim);
    if (f === 'angry' || f === 'open') {
      if (o.side === 'L') L(g, x - 1, y - 3, x + w, y - 1, rim, 1), L(g, x, y - 3, x + w, y - 2, rim, 1);
      else L(g, x - 1, y - 1, x + w, y - 3, rim, 1), L(g, x - 1, y - 2, x + w - 1, y - 3, rim, 1);
    }
  }
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (c, t, k) => { if (!c || c[0] !== '#') return c; const a = hex(c), b = hex(t); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  function outline(g) {
    const h = g.length, w = g[0].length, out = g.map(r => r.slice());
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!g[y][x] && (g[y][x - 1] || g[y][x + 1] || (g[y - 1] && g[y - 1][x]) || (g[y + 1] && g[y + 1][x]))) out[y][x] = OUT;
    return out;
  }
  function zz(g, x, y, t) { // little sleepy Z's rising
    const Z = ['###', '..#', '.#.', '#..', '###'];
    const k = t % 4; M(g, Z, x + k, y - k * 3, { '#': '#e6ecff' });
    if (k > 1) M(g, ['##', '.#', '#.', '##'].map(r => r.replace(/#/g, '#')), x + 6 + k, y - 8 - k * 2, { '#': '#b9c4ff' });
  }
  function spark(g, x, y, c) { put(g, x, y, c); put(g, x - 1, y, c); put(g, x + 1, y, c); put(g, x, y - 1, c); put(g, x, y + 1, c); put(g, x, y, '#ffffff'); }
  const shadow = (g, cx, y, rx) => { for (let x = -rx; x <= rx; x++) { const k = 1 - (x / rx) ** 2; if (k > 0) { put(g, cx + x, y, 'rgba(10,6,24,.45)'); if (k > .35) put(g, cx + x, y - 1, 'rgba(10,6,24,.25)'); } } };

  const atk = s => s.pose === 'lunge' || s.pose === 'strike';

  // ---------- the cast ----------
  const FOES = {
    'excuse-goblin': { draw(g, s) {
      const x = 48 + s.dx, b = s.dy, SK = ['#c4f59a', '#72c84e', '#4a9a3a', '#2e6a2a'], VE = ['#c8945a', '#8f5e2e', '#6a4220', '#432a14'];
      R(g, x - 7, 83, 4, 6, SK[2]); R(g, x + 3, 83, 4, 6, SK[2]);
      R(g, x - 11, 89, 8, 3, '#5a3a2a'); R(g, x + 1, 89, 8, 3, '#5a3a2a'); put(g, x - 12, 88, '#5a3a2a'); put(g, x - 2, 88, '#5a3a2a');
      L(g, x + 8, 71 + b, x + 11, 79 + b, SK[2], 3);
      E(g, x, 76 + b, 10, 9, VE);
      R(g, x - 2, 68 + b, 3, 13, SK[1]); R(g, x - 9, 80 + b, 19, 2, '#3d2410'); R(g, x - 1, 80 + b, 2, 2, '#ffc93c');
      const w = s.t % 2;
      tri(g, [x - 9, 53 + b], [x - 27, 47 + b + w], [x - 9, 61 + b], SK[1]); tri(g, [x - 11, 55 + b], [x - 22, 50 + b + w], [x - 11, 59 + b], '#ff9aa8');
      tri(g, [x + 8, 53 + b], [x + 24, 48 + b - w], [x + 8, 60 + b], SK[2]); tri(g, [x + 10, 55 + b], [x + 19, 51 + b - w], [x + 10, 58 + b], '#e07a8a');
      E(g, x - 1, 58 + b, 12, 10, SK);
      for (const [dx, dy] of [[-3, -11], [-2, -12], [0, -11], [1, -13], [2, -11]]) put(g, x + dx, 58 + b + dy, SK[3]);
      E(g, x - 13, 61 + b, 3, 2, SK);
      eye(g, x - 9, 54 + b, s.face, { side: 'L', iris: '#ffd23f' }); eye(g, x - 2, 54 + b, s.face, { side: 'R', iris: '#ffd23f' });
      if (s.face === 'open') { R(g, x - 9, 63 + b, 9, 4, '#3a1420'); R(g, x - 7, 65 + b, 4, 2, '#e0505a'); for (let i = 0; i < 9; i += 2) put(g, x - 9 + i, 63 + b, '#fff'); }
      else if (s.face === 'hurt' || s.face === 'ko') { L(g, x - 8, 65 + b, x - 6, 64 + b, '#3a1420'); L(g, x - 5, 64 + b, x - 3, 65 + b, '#3a1420'); L(g, x - 2, 65 + b, x, 64 + b, '#3a1420'); }
      else { L(g, x - 9, 64 + b, x + 1, 64 + b, '#3a1420'); put(g, x - 10, 63 + b, '#3a1420'); put(g, x + 2, 63 + b, '#3a1420'); put(g, x - 7, 65 + b, '#fff'); put(g, x - 2, 65 + b, '#fff'); }
      // front arm + excuse scroll
      const H = { idle: [-13, 75 + (s.t % 2)], wind: [-4, 62], lunge: [-19, 68], strike: [-22, 72], rest: [-14, 74], hit: [-10, 77], ko: [-10, 80] }[s.pose];
      const hx = x + H[0], hy = H[1] + b;
      L(g, x - 7, 70 + b, hx, hy, SK[1], 3);
      if (atk(s)) { R(g, hx - 17, hy - 4, 16, 9, '#f6e8bd'); R(g, hx - 17, hy + 4, 16, 1, '#c9ad70'); for (let i = 0; i < 3; i++) L(g, hx - 15, hy - 2 + i * 2, hx - 4 - i * 3, hy - 2 + i * 2, '#8a6a3a'); R(g, hx - 19, hy - 5, 2, 11, '#c9ad70'); R(g, hx - 2, hy - 5, 2, 11, '#c9ad70'); }
      else { R(g, hx - 3, hy - 7, 5, 12, '#f6e8bd'); R(g, hx - 4, hy - 8, 7, 2, '#c9ad70'); R(g, hx - 4, hy + 4, 7, 2, '#c9ad70'); put(g, hx - 1, hy - 3, '#8a6a3a'); put(g, hx - 1, hy, '#8a6a3a'); }
      E(g, hx, hy, 2, 2, SK);
    } },

    'sugar-imp': { float: true, draw(g, s) {
      const x = 48 + s.dx, b = s.dy - 8 + [0, -1, -2, -1][s.t % 4], P = ['#ffd6ec', '#ff84c4', '#de559e', '#9a2f6c'];
      // wings
      const up = s.t % 2 === 0 || atk(s);
      for (const sd of [-1, 1]) { const wx = x + sd * 9, wy = 60 + b; tri(g, [wx, wy], [wx + sd * 16, wy + (up ? -12 : -2)], [wx + sd * 6, wy + 9], '#7a3fae'); tri(g, [wx + sd * 2, wy + 1], [wx + sd * 13, wy + (up ? -9 : -1)], [wx + sd * 6, wy + 6], '#b77ae6'); }
      // tail with a heart tip
      L(g, x + 10, 74 + b, x + 18, 78 + b, P[2], 2); L(g, x + 18, 78 + b, x + 22, 72 + b - (s.t % 2), P[2], 2);
      M(g, ['#.#', '###', '.#.'], x + 21, 69 + b - (s.t % 2), { '#': '#ff3a6a' });
      // legs
      R(g, x - 6, 76 + b, 3, 6, P[2]); R(g, x + 3, 76 + b, 3, 6, P[2]); R(g, x - 8, 81 + b, 5, 2, P[3]); R(g, x + 3, 81 + b, 5, 2, P[3]);
      E(g, x, 66 + b, 13, 12, P);
      E(g, x - 2, 71 + b, 7, 5, ['#fff0f8', '#ffd6ec', '#ffb6dc', '#ff9acb']);
      // candy-corn horns
      for (const [hx, sd] of [[x - 7, -1], [x + 6, 1]]) { R(g, hx - 1, 53 + b, 3, 2, '#ffffff'); R(g, hx - 1 + sd, 51 + b, 2, 2, '#ffb01f'); put(g, hx + sd * 1, 50 + b, '#ffe14a'); put(g, hx + sd * 2, 49 + b, '#ffe14a'); }
      eye(g, x - 9, 61 + b, s.face, { side: 'L', w: 4, h: 5, iris: '#c42a8c' }); eye(g, x - 1, 61 + b, s.face, { side: 'R', w: 4, h: 5, iris: '#c42a8c' });
      if (s.face !== 'blink' && s.face !== 'ko' && s.face !== 'hurt') { put(g, x - 7, 62 + b, '#fff'); put(g, x + 1, 62 + b, '#fff'); }
      put(g, x - 12, 68 + b, '#ff5aa8'); put(g, x + 4, 68 + b, '#ff5aa8');
      if (s.face === 'open') { R(g, x - 7, 69 + b, 6, 3, '#5a1236'); put(g, x - 6, 69 + b, '#fff'); put(g, x - 3, 69 + b, '#fff'); }
      else if (s.face === 'hurt' || s.face === 'ko') { R(g, x - 6, 70 + b, 4, 2, '#5a1236'); }
      else { L(g, x - 8, 69 + b, x - 2, 70 + b, '#5a1236'); put(g, x - 1, 69 + b, '#5a1236'); put(g, x - 4, 71 + b, '#fff'); }
      // lollipop
      const H = { idle: [-14, 70], wind: [-2, 54], lunge: [-18, 60], strike: [-22, 68], rest: [-14, 70], hit: [-10, 72], ko: [-10, 74] }[s.pose];
      const hx = x + H[0], hy = H[1] + b, top = atk(s) ? [hx - 10, hy + (s.pose === 'strike' ? 4 : -6)] : s.pose === 'wind' ? [hx + 4, hy - 10] : [hx - 2, hy - 13];
      L(g, x - 9, 67 + b, hx, hy, P[1], 2);
      L(g, hx, hy, top[0], top[1], '#f2f2f2', 1);
      for (let yy = -5; yy <= 5; yy++) for (let xx = -5; xx <= 5; xx++) { const d = Math.hypot(xx, yy); if (d <= 5.3) { const a = Math.atan2(yy, xx) + d * .9 + s.t * .8; put(g, top[0] + xx, top[1] + yy - 5, Math.sin(a * 2) > 0 ? '#ff3a6a' : '#fff4f8'); } }
      E(g, hx, hy, 2, 2, P);
    } },

    'snooze-knight': { draw(g, s) {
      const x = 48 + s.dx, b = s.dy, ST = ['#f2f6fc', '#b4bfd2', '#7d889f', '#4e566a'], BL = ['#6a8cff', '#3a58c8', '#283f96', '#1a2a66'];
      // cape behind
      tri(g, [x + 2, 60 + b], [x + 18, 88], [x + 4, 88], BL[2]); tri(g, [x + 4, 62 + b], [x + 14, 86], [x + 6, 86], BL[3]);
      // legs + boots
      B(g, x - 9, 76 + b, 7, 12 - b, 2, ST); B(g, x + 2, 76 + b, 7, 12 - b, 2, ST);
      B(g, x - 12, 87, 10, 5, 2, ST); B(g, x + 1, 87, 9, 5, 2, ST);
      // body + tabard
      B(g, x - 12, 60 + b, 24, 19, 5, ST);
      R(g, x - 6, 63 + b, 11, 15, BL[1]); R(g, x - 6, 63 + b, 11, 1, BL[0]); R(g, x + 4, 63 + b, 1, 15, BL[2]);
      M(g, ['.#.', '###', '.#.'], x - 2, 68 + b, { '#': '#ffc93c' });
      R(g, x - 12, 76 + b, 24, 2, '#3d2a1e');
      // pauldrons
      E(g, x - 12, 62 + b, 5, 4, ST); E(g, x + 12, 62 + b, 5, 4, ST);
      // back arm
      L(g, x + 13, 65 + b, x + 15, 75 + b, ST[2], 4);
      // helmet with visor slit
      B(g, x - 10, 41 + b, 20, 19, 7, ST);
      R(g, x - 9, 49 + b, 16, 4, INK);
      if (s.face === 'blink' || s.face === 'normal' || s.face === 'sleepy') { R(g, x - 7, 51 + b, 3, 1, '#ffd23f'); R(g, x - 1, 51 + b, 3, 1, '#ffd23f'); }
      else if (s.face === 'ko') { M(g, ['#.#', '.#.', '#.#'], x - 7, 49 + b, { '#': '#ff5a5a' }); M(g, ['#.#', '.#.', '#.#'], x - 1, 49 + b, { '#': '#ff5a5a' }); }
      else if (s.face === 'hurt') { M(g, ['#..', '.#.', '#..'], x - 7, 49 + b, { '#': '#ffd23f' }); M(g, ['..#', '.#.', '..#'], x - 1, 49 + b, { '#': '#ffd23f' }); }
      else { R(g, x - 7, 50 + b, 3, 2, '#ff4a3a'); R(g, x - 1, 50 + b, 3, 2, '#ff4a3a'); put(g, x - 7, 50 + b, '#ffd0a0'); put(g, x - 1, 50 + b, '#ffd0a0'); }
      for (let i = 0; i < 3; i++) R(g, x - 6 + i * 4, 55 + b, 2, 1, ST[3]);
      // floppy nightcap
      tri(g, [x - 10, 44 + b], [x + 10, 44 + b], [x + 4, 33 + b], '#e9edf8');
      for (let i = 0; i < 3; i++) L(g, x - 7 + i * 6, 44 + b, x + 1 + i * 2, 37 + b, '#6a8cff');
      L(g, x + 4, 33 + b, x + 14, 38 + b + (s.t % 2), '#e9edf8', 2); E(g, x + 15, 40 + b + (s.t % 2), 2, 2, ['#fff', '#fff', '#dfe6ff', '#b9c4ff']);
      R(g, x - 11, 43 + b, 22, 3, '#6a8cff'); R(g, x - 11, 43 + b, 22, 1, '#9db4ff');
      // alarm-clock shield (front arm)
      const H = { idle: [-15, 72], wind: [-8, 66], lunge: [-22, 66], strike: [-26, 66], rest: [-16, 71], hit: [-12, 72], ko: [-12, 76] }[s.pose];
      const cx = x + H[0], cy = H[1] + b + (s.pose === 'idle' ? s.t % 2 : 0);
      L(g, x - 10, 64 + b, cx + 3, cy, ST[1], 4);
      for (const sd of [-1, 1]) { E(g, cx + sd * 5, cy - 10, 3, 2, ['#fff1a0', '#ffc93c', '#c9921a', '#8a5e10']); }
      put(g, cx, cy - 11, '#4e566a'); put(g, cx, cy - 12, '#4e566a');
      E(g, cx, cy, 9, 9, ['#ff8a7a', '#e0303a', '#a81e2a', '#6a1220']);
      for (let yy = -6; yy <= 6; yy++) for (let xx = -6; xx <= 6; xx++) if (xx * xx + yy * yy <= 38) put(g, cx + xx, cy + yy, '#fbf6ea');
      for (const [dx, dy] of [[0, -5], [5, 0], [0, 5], [-5, 0]]) put(g, cx + dx, cy + dy, INK);
      const hand = [[[0, -1], [0, -2], [0, -3], [0, -4]], [[1, -1], [2, -2], [3, -3]], [[1, 0], [2, 0], [3, 0], [4, 0]], [[1, 1], [2, 2], [3, 3]]][s.t % 4];
      hand.forEach(([dx, dy]) => put(g, cx + dx, cy + dy, '#e0303a')); L(g, cx, cy, cx - 3, cy + 1, INK); put(g, cx, cy, INK);
      if (atk(s) || s.face === 'open') for (const [a, r] of [[-2.4, 13], [-2.0, 14], [-0.9, 14], [-0.5, 13]]) { L(g, cx + Math.cos(a) * r, cy - 10 + Math.sin(a) * r * .6, cx + Math.cos(a) * (r + 4), cy - 10 + Math.sin(a) * (r + 4) * .6, '#ffe14a'); }
      if (s.pose === 'idle') zz(g, x + 14, 34, s.t);
    } },

    'static-ninja': { glitch: true, draw(g, s) {
      const x = 48 + s.dx, b = s.dy, N = ['#6a72b0', '#3a4078', '#272b56', '#171a36'], C = '#3ef0ff';
      // scarf tails
      const sw = s.t % 2;
      L(g, x + 6, 51 + b, x + 18, 49 + b + sw, '#ff2e88', 3); L(g, x + 18, 49 + b + sw, x + 27, 53 + b - sw, '#ff2e88', 2); L(g, x + 8, 53 + b, x + 20, 56 + b - sw, '#c41e66', 2);
      // katana on the back
      if (!atk(s)) { L(g, x + 2, 76 + b, x + 15, 46 + b, '#9aa6c0', 2); L(g, x + 13, 50 + b, x + 17, 42 + b, '#3a2a40', 2); put(g, x + 12, 51 + b, '#ffc93c'); }
      // legs: low stance
      L(g, x - 4, 76 + b, x - 11, 89, N[2], 4); L(g, x + 4, 76 + b, x + 9, 89, N[2], 4);
      R(g, x - 15, 89, 7, 3, N[3]); R(g, x + 7, 89, 6, 3, N[3]);
      for (const yy of [82, 85]) { put(g, x - 9, yy, '#c9cfe6'); put(g, x + 7, yy, '#c9cfe6'); }
      E(g, x, 68 + b, 10, 10, N);
      R(g, x - 9, 72 + b, 19, 2, '#ff2e88');
      L(g, x + 8, 63 + b, x + 12, 73 + b, N[2], 3);
      // head with mask
      E(g, x - 1, 53 + b, 9, 9, N);
      R(g, x - 9, 50 + b, 16, 4, '#2a1c36');
      if (['ko', 'hurt', 'blink'].includes(s.face)) eye(g, x - 7, 51 + b, s.face, { w: 3, h: 2, side: 'L', rim: C }), eye(g, x - 1, 51 + b, s.face, { w: 3, h: 2, side: 'R', rim: C });
      else { R(g, x - 7, 51 + b, 3, 2, C); R(g, x - 1, 51 + b, 3, 2, C); put(g, x - 7, 51 + b, '#ffffff'); put(g, x - 1, 51 + b, '#ffffff');
        if (s.face === 'angry' || s.face === 'open') { L(g, x - 8, 49 + b, x - 4, 50 + b, '#ff2e88'); L(g, x - 2, 50 + b, x + 2, 49 + b, '#ff2e88'); } }
      R(g, x - 9, 47 + b, 17, 2, '#ff2e88');
      // front arm / sword
      if (atk(s)) {
        const hx = x - 14, hy = 64 + b; L(g, x - 6, 62 + b, hx, hy, N[1], 3);
        if (s.pose === 'lunge') { L(g, hx, hy, hx - 4, hy - 16, '#e6f0ff', 2); }
        else { L(g, hx, hy, hx - 22, hy + 4, '#e6f0ff', 2); for (let a = -1.9; a <= .3; a += .12) put(g, hx + Math.cos(a + Math.PI) * 18 + 0, hy + Math.sin(a) * 14, a > -.4 ? '#ffffff' : C); }
        L(g, hx + 1, hy, hx + 3, hy + 1, '#3a2a40', 2); E(g, hx, hy, 2, 2, N);
      } else {
        const hy = { wind: 58, hit: 70, ko: 74 }[s.pose] || 68 + (s.t % 2);
        L(g, x - 7, 62 + b, x - 12, hy + b, N[1], 3); E(g, x - 12, hy + b, 2, 2, N);
        if (s.pose === 'idle' || s.pose === 'rest') { M(g, ['.#.', '###', '.#.'], x - 14, hy + b - 6, { '#': '#c9cfe6' }); put(g, x - 13, hy + b - 5, '#5a6080'); }
      }
      if (s.t === 2 && s.pose === 'idle') { for (let i = 0; i < 5; i++) put(g, x - 20 + i * 9, 44 + (i * 7) % 30, i % 2 ? C : '#ff2e88'); }
    } },

    'couch-golem': { draw(g, s) {
      const x = 48 + s.dx, b = s.dy, BR = ['#d8925a', '#b06a34', '#8a4e24', '#5e3216'], CU = ['#fff4d6', '#f0d9a0', '#cdb276', '#8f7640'];
      const br = s.pose === 'idle' ? (s.t === 1 || s.t === 2 ? 1 : 0) : 0;
      // stubby wooden feet
      R(g, x - 20, 85, 6, 7, '#5a3a22'); R(g, x + 14, 85, 6, 7, '#5a3a22'); R(g, x - 20, 85, 6, 1, '#7a5232'); R(g, x + 14, 85, 6, 1, '#7a5232');
      // backrest = head/body
      B(g, x - 24, 44 + b + br, 48, 30, 9, BR);
      for (const bx2 of [-12, 0, 12]) { put(g, x + bx2, 48 + b + br, BR[3]); }
      // seat base
      B(g, x - 24, 70 + b, 48, 16, 4, BR);
      // seat cushions
      B(g, x - 20, 66 + b, 20, 11, 4, CU); B(g, x + 0, 66 + b, 20, 11, 4, CU);
      put(g, x - 10, 71 + b, CU[3]); put(g, x + 10, 71 + b, CU[3]);
      // mouth = gap between backrest and cushions, with big flat teeth
      const open = s.face === 'open', mh = open ? 5 : 3;
      R(g, x - 18, 62 + b, 36, mh, '#3a1a14');
      for (let i = 0; i < 6; i++) { R(g, x - 17 + i * 6, 62 + b, 5, 2, '#fffbea'); put(g, x - 13 + i * 6, 63 + b, '#d8d0b8'); }
      if (open) for (let i = 0; i < 6; i++) R(g, x - 17 + i * 6, 65 + b, 5, 2, '#fffbea');
      // eyes on the backrest: heavy-lidded
      const ef = s.face === 'normal' ? 'sleepy' : s.face;
      eye(g, x - 14, 53 + b + br, ef, { w: 6, h: 4, side: 'L', iris: '#ff9a2e', lidC: BR[2] }); eye(g, x + 6, 53 + b + br, ef, { w: 6, h: 4, side: 'R', iris: '#ff9a2e', lidC: BR[2] });
      if (s.face === 'normal' || s.face === 'blink') { L(g, x - 16, 50 + b + br, x - 8, 51 + b + br, BR[3]); L(g, x + 8, 51 + b + br, x + 14, 50 + b + br, BR[3]); }
      // armrest fists
      const F = { idle: [0, 0], wind: [4, -4], lunge: [-8, -2], strike: [-16, 0], rest: [-4, 0], hit: [2, 2], ko: [0, 4] }[s.pose];
      B(g, x + 22, 54 + b, 11, 28, 5, BR); R(g, x + 23, 58 + b, 9, 2, BR[0]);
      B(g, x - 33 + F[0], 54 + b + F[1], 11, 28, 5, BR); R(g, x - 32 + F[0], 58 + b + F[1], 9, 2, BR[0]);
      for (let i = 0; i < 3; i++) put(g, x - 28 + F[0], 66 + b + F[1] + i * 4, BR[3]);
      if (s.pose === 'strike') for (let i = 0; i < 4; i++) L(g, x - 40, 58 + i * 6 + b, x - 46, 58 + i * 6 + b, '#fff3c4');
      if (s.pose === 'idle') { put(g, x + 26, 46 + b - s.t, '#b9a88a'); put(g, x + 28, 44 + b - s.t, '#b9a88a'); }
    } },

    'doomscroll-demon': { draw(g, s) {
      const x = 48 + s.dx, b = s.dy, P = ['#ff9a86', '#e0453a', '#a82a2a', '#6a1620'];
      // tail + wings
      const sw = s.t % 2;
      L(g, x + 10, 78 + b, x + 20, 84, P[2], 2); L(g, x + 20, 84, x + 26, 74 - sw, P[2], 2); tri(g, [x + 23, 72 - sw], [x + 30, 71 - sw], [x + 27, 66 - sw], P[3]);
      tri(g, [x + 6, 58 + b], [x + 26, 46 + b - sw * 2], [x + 14, 66 + b], '#4a1a3a'); tri(g, [x + 8, 59 + b], [x + 22, 50 + b - sw * 2], [x + 14, 63 + b], '#7a2a5a');
      // goat legs
      L(g, x - 5, 78 + b, x - 7, 84, P[2], 4); L(g, x - 7, 84, x - 5, 89, P[2], 3); R(g, x - 8, 89, 5, 3, INK);
      L(g, x + 5, 78 + b, x + 7, 84, P[3], 4); L(g, x + 7, 84, x + 6, 89, P[3], 3); R(g, x + 4, 89, 5, 3, INK);
      E(g, x + 1, 70 + b, 11, 11, P);
      R(g, x - 6, 66 + b, 9, 8, P[1]); for (let i = 0; i < 3; i++) L(g, x - 5, 67 + i * 3 + b, x + 1, 67 + i * 3 + b, P[2]);
      L(g, x + 10, 64 + b, x + 12, 74 + b, P[2], 3);
      // head with horns
      E(g, x - 2, 51 + b, 10, 9, P);
      for (const sd of [-1, 1]) { const hx = x - 2 + sd * 7; L(g, hx, 44 + b, hx + sd * 3, 39 + b, '#3a2a3a', 3); L(g, hx + sd * 3, 39 + b, hx + sd * 2, 35 + b, '#6a5a6a', 2); put(g, hx + sd * 2, 34 + b, '#c9b9c9'); }
      // hypnotised spiral eyes, lit by the phone
      const spiral = (ex, ey) => { for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) { const d = Math.max(Math.abs(xx), Math.abs(yy)); put(g, ex + xx, ey + yy, (d + s.t) % 2 ? '#ff3ad8' : '#fff0ff'); } put(g, ex, ey, INK); };
      if (['ko', 'hurt', 'blink'].includes(s.face)) { eye(g, x - 9, 47 + b, s.face, { w: 4, h: 4, side: 'L' }); eye(g, x - 1, 47 + b, s.face, { w: 4, h: 4, side: 'R' }); }
      else { R(g, x - 10, 46 + b, 7, 7, INK); R(g, x - 2, 46 + b, 7, 7, INK); spiral(x - 7, 49 + b); spiral(x + 1, 49 + b);
        if (s.face === 'angry' || s.face === 'open') { L(g, x - 10, 44 + b, x - 4, 45 + b, INK, 1); L(g, x - 2, 45 + b, x + 4, 44 + b, INK, 1); } }
      if (s.face === 'open') { R(g, x - 8, 55 + b, 8, 3, '#3a0a14'); put(g, x - 7, 55 + b, '#fff'); put(g, x - 2, 55 + b, '#fff'); }
      else { L(g, x - 9, 55 + b, x - 1, 56 + b, '#3a0a14'); put(g, x - 7, 56 + b, '#fff'); put(g, x - 3, 57 + b, '#fff'); }
      // phone
      const H = { idle: [-14, 58], wind: [-8, 60], lunge: [-20, 56], strike: [-24, 58], rest: [-15, 58], hit: [-11, 62], ko: [-10, 70] }[s.pose];
      const px = x + H[0], py = H[1] + b + (s.pose === 'idle' ? s.t % 2 : 0);
      L(g, x - 6, 63 + b, px + 3, py + 5, P[1], 3);
      R(g, px - 3, py - 6, 7, 12, '#20203a'); R(g, px - 2, py - 5, 5, 10, s.pose === 'strike' ? '#ffffff' : '#5ad8ff');
      for (let i = 0; i < 3; i++) R(g, px - 1, py - 4 + ((i * 3 + s.t * 2) % 9), 3, 1, '#d8f6ff');
      E(g, px + 3, py + 4, 2, 2, P);
      if (s.pose !== 'ko' && s.pose !== 'hit') for (let yy = 47; yy < 57; yy += 2) put(g, x - 11, yy + b, '#ffb0c8');
      if (s.pose === 'strike' || s.pose === 'lunge') for (let i = 0; i < 3; i++) { const nx = px - 10 - i * 7, ny = py - 10 + i * 5; E(g, nx, ny, 2, 2, ['#ff6a6a', '#ff3a3a', '#d81e1e', '#8a1010']); put(g, nx, ny, '#fff'); }
    } },

    'burnout-wraith': { float: true, draw(g, s) {
      const x = 48 + s.dx, b = s.dy - 6 + [0, -1, -2, -1][s.t % 4], C = ['#c9d2e8', '#8d99b8', '#5f6a8a', '#3c4462'];
      // tattered cloak
      for (let y = 46; y <= 86; y++) { const k = (y - 46) / 40, hw = 7 + k * 12; for (let xx = -hw; xx <= hw; xx++) {
        const edge = y > 78 && Math.sin(xx * .9 + s.t * 1.7) * 4 + 82 < y; if (edge) continue;
        const v = xx / hw * .5 + k * .6; put(g, x + xx, y + b, v < -.15 ? C[0] : v < .45 ? C[1] : v < .8 ? C[2] : C[3]); } }
      for (let i = 0; i < 4; i++) L(g, x - 8 + i * 6, 62 + b, x - 10 + i * 7, 80 + b, C[2]);
      // hood + hollow face
      E(g, x - 1, 50 + b, 11, 11, C);
      E(g, x - 2, 52 + b, 7, 7, ['#0e0b1c', '#0e0b1c', '#0e0b1c', '#0e0b1c']);
      if (['ko', 'hurt', 'blink'].includes(s.face)) { eye(g, x - 6, 50 + b, s.face, { w: 3, h: 3, side: 'L', rim: '#bfe6ff' }); eye(g, x - 1, 50 + b, s.face, { w: 3, h: 3, side: 'R', rim: '#bfe6ff' }); }
      else { const ec = s.face === 'angry' || s.face === 'open' ? '#ff7a3a' : '#bfe6ff'; R(g, x - 6, 50 + b, 3, 2, ec); R(g, x - 1, 50 + b, 3, 2, ec); put(g, x - 5, 52 + b, ec); put(g, x, 52 + b, ec); }
      if (s.face === 'open') R(g, x - 4, 55 + b, 3, 3, '#3a3f5a'); else R(g, x - 4, 56 + b, 3, 1, '#3a3f5a');
      // the little flame that is almost out
      const big = atk(s), fl = [[0, 0], [1, -1], [0, -1], [-1, 0]][s.t % 4];
      const fc = big ? ['#fff4b0', '#ffb01f', '#ff5a1f'] : ['#e6f7ff', '#7ab8ff', '#3a5ad8'];
      const fh = big ? 9 : 4 + (s.t % 2);
      for (let i = 0; i < fh; i++) { const w = Math.max(0, Math.round((fh - i) / 2.5)); R(g, x - 1 - w + fl[0] * (i > fh / 2), 38 + b - i, w * 2 + 1, 1, i < 2 ? fc[2] : i < fh - 2 ? fc[1] : fc[0]); }
      // ghost hands
      const H = { idle: [-14, 66], wind: [-6, 58], lunge: [-20, 60], strike: [-26, 64], rest: [-14, 66], hit: [-10, 68], ko: [-10, 74] }[s.pose];
      const hx = x + H[0], hy = H[1] + b + (s.pose === 'idle' ? s.t % 2 : 0);
      L(g, x - 6, 60 + b, hx + 2, hy, C[1], 4);
      R(g, hx - 2, hy - 1, 4, 3, '#dfe6f5'); for (let i = 0; i < 3; i++) L(g, hx - 2, hy - 1 + i, hx - 5, hy - 2 + i * 2, '#dfe6f5');
      if (s.pose === 'strike') for (let i = 0; i < 3; i++) L(g, hx - 8, hy - 6 + i * 5, hx - 16, hy - 2 + i * 5, '#ff7a3a');
      // smoke wisps
      if (s.pose === 'idle') { put(g, x + 4 + s.t, 34 + b - s.t * 2, '#7d88a8'); put(g, x + 6, 30 + b - s.t, '#5f6a8a'); }
    } },

    'overthink-owl': { draw(g, s) {
      const x = 48 + s.dx, b = s.dy, P = ['#d6c6f6', '#9a84d2', '#6a56a6', '#43357a'];
      // feet
      for (const fx of [x - 7, x + 4]) { R(g, fx, 88, 5, 3, '#ffb01f'); put(g, fx - 1, 90, '#ffb01f'); }
      E(g, x, 70 + b, 17, 18, P);
      E(g, x - 1, 76 + b, 10, 10, ['#f6f0ff', '#e4daf8', '#c9bbe8', '#a998d0']);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const cx = x - 6 + j * 4 - (i % 2) * 2, cy = 71 + i * 4 + b; put(g, cx, cy, '#a998d0'); put(g, cx + 1, cy + 1, '#a998d0'); put(g, cx - 1, cy + 1, '#a998d0'); }
      // wings
      const flap = atk(s) ? -8 : s.pose === 'hit' ? -4 : 0;
      for (const sd of [-1, 1]) { const wx = x + sd * 15; E(g, wx, 72 + b + flap / 2, 5, 12, P); for (let i = 0; i < 3; i++) put(g, wx, 76 + i * 3 + b + flap / 2, P[3]); if (flap) tri(g, [wx, 64 + b], [wx + sd * 14, 56 + b + flap], [wx + sd * 4, 74 + b], P[2]); }
      // ear tufts
      tri(g, [x - 14, 56 + b], [x - 12, 43 + b], [x - 6, 54 + b], P[2]); tri(g, [x + 14, 56 + b], [x + 12, 43 + b], [x + 6, 54 + b], P[2]);
      // huge spiral eyes
      for (const [ex, side] of [[x - 7, 'L'], [x + 7, 'R']]) {
        const ey = 60 + b;
        if (['ko', 'hurt', 'blink'].includes(s.face)) { E(g, ex, ey, 6, 6, ['#fff', '#fff', '#eee', '#ddd']); eye(g, ex - 2, ey - 2, s.face, { w: 5, h: 5, side }); continue; }
        for (let yy = -6; yy <= 6; yy++) for (let xx = -6; xx <= 6; xx++) { const d = Math.hypot(xx, yy); if (d > 6.4) continue;
          let c = d > 5.3 ? INK : '#fffdf0';
          if (d <= 4.4) { const a = Math.atan2(yy, xx) - d * 1.1 + s.t * 1.2; c = Math.sin(a) > .15 ? '#ffb01f' : '#ffe9a0'; }
          if (d <= 1.3) c = INK; put(g, ex + xx, ey + yy, c); }
        put(g, ex - 2, ey - 3, '#fff');
        if (s.face === 'angry' || s.face === 'open') L(g, ex - 6, ey - 8 + (side === 'L' ? 0 : 2), ex + 6, ey - 8 + (side === 'L' ? 2 : 0), INK, 2);
      }
      tri(g, [x - 2, 65 + b], [x + 2, 65 + b], [x, 70 + b], '#ffb01f');
      // worried question marks
      const Q = ['###', '..#', '.##', '.#.', '...', '.#.'], ex2 = ['.#.', '.#.', '.#.', '.#.', '...', '.#.'];
      if (s.pose === 'idle' || s.pose === 'rest') { M(g, Q, x - 20 + (s.t % 2), 42 - (s.t % 4), { '#': '#ffe14a' }); M(g, Q, x + 16, 38 - ((s.t + 2) % 4), { '#': '#ffffff' }); }
      if (atk(s)) { M(g, ex2, x - 24, 42, { '#': '#ff5a5a' }); M(g, Q, x - 20, 42, { '#': '#ffe14a' }); }
      if (s.pose === 'hit') for (const [fx, fy] of [[x + 20, 54], [x - 22, 60], [x + 24, 70]]) { R(g, fx, fy, 3, 2, P[0]); put(g, fx + 3, fy + 1, P[2]); }
    } },

    'fast-food-ogre': { draw(g, s) {
      const x = 48 + s.dx, b = s.dy, SK = ['#e9ee9a', '#b5c25e', '#86933a', '#566022'], RD = ['#ff7a5a', '#e0302a', '#a81e1e', '#6a1212'];
      // legs
      B(g, x - 12, 80 + b, 10, 9 - b, 3, ['#8a6a4a', '#6a4a2e', '#4e341e', '#33210f']); B(g, x + 3, 80 + b, 10, 9 - b, 3, ['#8a6a4a', '#6a4a2e', '#4e341e', '#33210f']);
      R(g, x - 15, 88, 13, 4, '#3a2a1e'); R(g, x + 2, 88, 12, 4, '#3a2a1e');
      // back arm
      B(g, x + 14, 58 + b, 9, 20, 4, SK); E(g, x + 18, 79 + b, 5, 4, SK);
      // huge belly in a shirt
      E(g, x + 1, 68 + b, 18, 16, RD);
      E(g, x - 2, 74 + b, 10, 9, SK); for (let i = 0; i < 3; i++) put(g, x - 6 + i * 3, 70 + b + (i % 2), SK[2]);
      R(g, x - 3, 75 + b, 2, 2, SK[3]);
      R(g, x - 14, 56 + b, 6, 4, '#ffc93c'); R(g, x - 15, 57 + b, 8, 1, '#7a3e12');
      // small head with tusks and a paper hat
      E(g, x - 3, 46 + b, 11, 9, SK);
      eye(g, x - 10, 43 + b, s.face, { w: 3, h: 3, side: 'L', iris: '#ff3a1a' }); eye(g, x - 3, 43 + b, s.face, { w: 3, h: 3, side: 'R', iris: '#ff3a1a' });
      if (s.face === 'normal' || s.face === 'blink') { L(g, x - 11, 40 + b, x - 7, 41 + b, SK[3], 1); L(g, x - 4, 41 + b, x, 40 + b, SK[3], 1); }
      const mo = s.face === 'open';
      R(g, x - 11, 50 + b, 11, mo ? 4 : 2, '#3a1a10'); if (mo) R(g, x - 9, 52 + b, 6, 2, '#e0505a');
      put(g, x - 10, 49 + b, '#fffbea'); put(g, x - 10, 48 + b, '#fffbea'); put(g, x - 2, 49 + b, '#fffbea'); put(g, x - 2, 48 + b, '#fffbea');
      R(g, x - 12, 35 + b, 18, 4, '#ffffff'); R(g, x - 12, 37 + b, 18, 1, RD[1]); R(g, x - 10, 33 + b, 14, 2, '#ffffff'); R(g, x - 5, 34 + b, 4, 2, '#ffc93c');
      // front arm + giant fries
      const H = { idle: [-20, 66], wind: [-12, 46], lunge: [-24, 52], strike: [-28, 66], rest: [-20, 66], hit: [-16, 68], ko: [-14, 74] }[s.pose];
      const hx = x + H[0], hy = H[1] + b + (s.pose === 'idle' ? s.t % 2 : 0);
      L(g, x - 12, 58 + b, hx + 2, hy, SK[1], 6);
      const tilt = s.pose === 'strike' ? -2 : 0;
      for (let i = 0; i < 6; i++) L(g, hx - 6 + i * 2, hy - 8, hx - 6 + i * 2 + tilt + (i % 2), hy - 16 + (i % 3), i % 2 ? '#ffe14a' : '#ffc93c', 2);
      for (let j = 0; j < 14; j++) { const k = Math.round(j * 3 / 13); R(g, hx - 8 + k, hy - 8 + j, 15 - k * 2, 1, RD[1]); put(g, hx - 8 + k, hy - 8 + j, RD[0]); put(g, hx - 7 + k, hy - 8 + j, RD[0]); put(g, hx + 6 - k, hy - 8 + j, RD[2]); }
      R(g, hx - 3, hy - 3, 4, 3, '#ffc93c');
      E(g, hx + 3, hy + 2, 4, 3, SK);
      if (s.pose === 'strike') for (let i = 0; i < 4; i++) { const fx = hx - 14 - i * 5, fy = hy - 14 + i * 4; L(g, fx, fy, fx - 3, fy + 2, '#ffd23f', 2); }
    } },

    'deadline-reaper': { float: true, draw(g, s) {
      const x = 48 + s.dx, b = s.dy - 8 + [0, -1, -2, -1][s.t % 4], RB = ['#5a5478', '#34304e', '#221f36', '#14121f'], BN = ['#ffffff', '#ece6d6', '#bfb7a2', '#8a826e'];
      // scythe behind
      const sc = { wind: [6, -6], lunge: [-6, -4], strike: [-20, 6], hit: [4, 2], ko: [6, 8] }[s.pose] || [0, 0];
      const sx0 = x + 15 + sc[0] * .3, sy0 = 86 + b, sx1 = x + 10 + sc[0], sy1 = 30 + b + sc[1];
      L(g, sx0, sy0, sx1, sy1, '#4a3424', 2);
      // the blade: a curved clock hand
      const dir = -1;
      for (let i = 0; i < 20; i++) { const t = i / 19, bx2 = sx1 - 22 * t * (dir < 0 ? 1 : .2), by2 = sy1 + 2 - Math.sin(t * Math.PI) * 6 + (dir > 0 ? t * 20 : 0); put(g, bx2, by2, '#e6ecf5'); put(g, bx2, by2 + 1, '#9aa6c0'); if (i < 14) put(g, bx2, by2 + 2, '#6a7690'); }
      E(g, sx1, sy1, 4, 4, ['#fff4c4', '#ffc93c', '#c9921a', '#8a5e10']); R(g, sx1 - 2, sy1 - 2, 5, 5, '#fbf6ea'); put(g, sx1, sy1 - 1, INK); put(g, sx1 + 1, sy1, INK); put(g, sx1, sy1, INK);
      // robe
      for (let y = 46; y <= 88; y++) { const k = (y - 46) / 42, hw = 8 + k * 11; for (let xx = -hw; xx <= hw; xx++) {
        if (y > 82 && Math.sin(xx * 1.1 + s.t * 2) * 3 + 85 < y) continue;
        const v = xx / hw * .55 + k * .5; put(g, x + xx, y + b, v < -.2 ? RB[0] : v < .45 ? RB[1] : v < .8 ? RB[2] : RB[3]); } }
      L(g, x - 3, 60 + b, x - 4, 84 + b, RB[3]); L(g, x + 5, 62 + b, x + 7, 84 + b, RB[3]);
      // hourglass belt
      R(g, x - 10, 66 + b, 21, 2, '#6a3a8a'); M(g, ['###', '#Y#', '.#.', '#Y#', '###'], x - 2, 64 + b, { '#': '#ffc93c', Y: '#fff4c4' });
      // hood + skull
      E(g, x - 1, 50 + b, 12, 11, RB);
      E(g, x - 3, 52 + b, 7, 7, BN);
      if (['ko', 'hurt', 'blink'].includes(s.face)) { eye(g, x - 8, 49 + b, s.face, { w: 3, h: 3, side: 'L' }); eye(g, x - 2, 49 + b, s.face, { w: 3, h: 3, side: 'R' }); }
      else { R(g, x - 8, 49 + b, 4, 4, INK); R(g, x - 2, 49 + b, 4, 4, INK); const ec = s.face === 'normal' ? '#ff3a3a' : '#ff8a2a'; R(g, x - 7, 50 + b, 2, 2, ec); R(g, x - 1, 50 + b, 2, 2, ec); put(g, x - 7, 50 + b, '#ffd0d0'); put(g, x - 1, 50 + b, '#ffd0d0'); }
      put(g, x - 4, 54 + b, INK); put(g, x - 3, 54 + b, INK);
      R(g, x - 7, 56 + b, 8, s.face === 'open' ? 3 : 2, INK); for (let i = 0; i < 4; i++) put(g, x - 7 + i * 2, 56 + b, BN[1]);
      // bony hand on the scythe
      const hx = sx0 + (sx1 - sx0) * .55, hy = sy0 + (sy1 - sy0) * .55;
      L(g, x + 6, 60 + b, hx, hy, RB[1], 4); R(g, hx - 1, hy - 1, 3, 3, BN[1]); put(g, hx - 2, hy, BN[2]);
      if (s.pose === 'strike') for (let a = -2.6; a <= -.2; a += .1) put(g, x - 4 + Math.cos(a) * 26, 58 + b + Math.sin(a) * 20 + 22, '#ff5a5a');
      if (s.pose === 'idle') { const tt = ['TICK', 'TOCK'][s.t % 2]; if (s.t % 2 === 0) put(g, x - 22, 40, '#ffc93c'); else put(g, x + 22, 40, '#ffc93c'); }
    } },

    'sloth-dragon': { W: 128, draw(g, s) {
      const x = 64 + s.dx, b = s.dy, P = ['#b6ee8a', '#6cb84e', '#468a3a', '#2a5e28'], BE = ['#fff4d0', '#f2dca0', '#d6b872', '#a88a4a'];
      const br = s.pose === 'idle' ? (s.t === 1 || s.t === 2 ? 1 : 0) : 0;
      // tail curling around the front
      for (let i = 0; i < 26; i++) { const t = i / 25, tx = x + 30 - t * 34, ty = 86 - Math.sin(t * Math.PI) * 3; E(g, tx, ty, 5 - t * 2.5, 4 - t * 2, P); }
      tri(g, [x - 5, 84], [x - 12, 80], [x - 9, 88], '#ff6a3a');
      // folded wing
      tri(g, [x + 6, 54 + b], [x + 40, 36 + b - (s.t % 2)], [x + 32, 66 + b], '#3a6a7a'); tri(g, [x + 10, 56 + b], [x + 36, 42 + b - (s.t % 2)], [x + 28, 64 + b], '#5a9aa8');
      for (let i = 0; i < 3; i++) L(g, x + 40, 36 + b - (s.t % 2), x + 18 + i * 6, 62 + b, '#2a4a5a');
      // big lazy body + belly
      E(g, x + 10, 70 + b + br, 30, 18 + br, P);
      E(g, x + 4, 75 + b + br, 18, 12, BE); for (let i = 0; i < 4; i++) L(g, x - 10, 68 + i * 4 + b + br, x + 18, 68 + i * 4 + b + br, BE[2]);
      // spikes on the back
      for (let i = 0; i < 5; i++) tri(g, [x + 8 + i * 7, 54 + b + i * 1.5], [x + 12 + i * 7, 46 + b + i * 1.5], [x + 15 + i * 7, 55 + b + i * 1.5], '#ff8a3a');
      // feet
      E(g, x - 12, 87, 7, 4, P); E(g, x + 24, 87, 7, 4, P); for (const fx of [x - 18, x - 15, x - 12]) put(g, fx, 90, '#fff4d0');
      // neck + head (to the left)
      const hp = { idle: [0, 0], wind: [3, -3], lunge: [-6, -2], strike: [-10, 2], rest: [-2, 0], hit: [4, 2], ko: [2, 10] }[s.pose];
      const hx = x - 22 + hp[0], hy = 56 + b + hp[1];
      L(g, x - 4, 64 + b, hx + 8, hy + 4, P[1], 9);
      E(g, hx, hy, 15, 11, P);
      E(g, hx - 13, hy + 4, 9, 6, P); // snout
      R(g, hx - 20, hy + 1, 2, 2, P[3]); R(g, hx - 15, hy + 1, 2, 2, P[3]);
      // horns + crown
      L(g, hx + 8, hy - 8, hx + 16, hy - 14, '#f0e2bc', 3); L(g, hx + 3, hy - 9, hx + 8, hy - 16, '#f0e2bc', 3);
      const cr = hx - 4;
      R(g, cr, hy - 13, 12, 4, '#ffc93c'); for (let i = 0; i < 3; i++) tri(g, [cr + i * 4, hy - 13], [cr + 2 + i * 4, hy - 18], [cr + 4 + i * 4, hy - 13], '#ffc93c');
      R(g, cr, hy - 10, 12, 1, '#c9921a'); put(g, cr + 2, hy - 12, '#ff3a3a'); put(g, cr + 6, hy - 12, '#3ad8ff'); put(g, cr + 10, hy - 12, '#ff3a3a');
      // sleepy or furious eyes
      const ef = s.face === 'normal' ? 'sleepy' : s.face;
      eye(g, hx - 8, hy - 4, ef, { w: 5, h: 4, side: 'L', iris: '#ffd23f', lidC: P[2] }); eye(g, hx + 1, hy - 4, ef, { w: 5, h: 4, side: 'R', iris: '#ffd23f', lidC: P[2] });
      // mouth
      if (s.face === 'open') { tri(g, [hx - 22, hy + 6], [hx - 6, hy + 6], [hx - 8, hy + 12], '#5a1a1a'); for (let i = 0; i < 4; i++) put(g, hx - 20 + i * 4, hy + 7, '#fff'); }
      else L(g, hx - 21, hy + 7, hx - 5, hy + 8, P[3]);
      // breath: lazy fire on the strike
      if (s.pose === 'strike') for (let i = 0; i < 9; i++) { const fx = hx - 26 - i * 3.5, fy = hy + 8 + Math.sin(i) * 2; E(g, fx, fy, 2 + i * .45, 2 + i * .35, i < 3 ? ['#fff', '#fff4b0', '#ffd23f', '#ffb01f'] : ['#fff4b0', '#ffb01f', '#ff6a1f', '#d83a1a']); }
      if (s.pose === 'idle') zz(g, hx + 18, hy - 18, s.t);
    } },

    'owl-companion': { W: 48, H: 48, buddy: true, draw(g, s) {
      const x = 24 + s.dx, b = s.dy, P = ['#f4d6a8', '#c48a50', '#8f5c30', '#5e3a1c'];
      for (const fx of [x - 5, x + 2]) R(g, fx, 41, 4, 2, '#ffb01f');
      const flap = s.pose === 'victory' || atk(s) ? -7 : 0;
      for (const sd of [-1, 1]) { const wx = x + sd * 10; if (flap) tri(g, [wx - sd * 2, 28 + b], [wx + sd * 9, 18 + b], [wx + sd * 2, 36 + b], P[2]); E(g, wx, 32 + b + flap / 3, 3, 7, P); }
      E(g, x, 31 + b, 11, 11, P);
      E(g, x + 1, 35 + b, 6, 6, ['#fffaf0', '#fbeed6', '#ecd8b4', '#d6bc90']);
      tri(g, [x - 10, 24 + b], [x - 9, 16 + b], [x - 5, 22 + b], P[2]); tri(g, [x + 10, 24 + b], [x + 9, 16 + b], [x + 5, 22 + b], P[2]);
      // big friendly eyes, looking right
      for (const ex of [x - 5, x + 5]) {
        E(g, ex, 26 + b, 4, 4, ['#fff', '#fffbea', '#f2e6c8', '#e6d4a8']);
        if (s.face === 'happy') { L(g, ex - 2, 27 + b, ex, 25 + b, INK); L(g, ex, 25 + b, ex + 2, 27 + b, INK); }
        else if (s.face === 'hurt') { L(g, ex - 2, 25 + b, ex + 2, 27 + b, INK); L(g, ex + 2, 25 + b, ex - 2, 27 + b, INK); }
        else if (s.face === 'blink') R(g, ex - 2, 27 + b, 5, 1, INK);
        else { R(g, ex, 25 + b, 3, 3, '#ff9a1f'); R(g, ex + 1, 26 + b, 2, 2, INK); put(g, ex + 1, 25 + b, '#fff'); }
      }
      tri(g, [x - 1, 29 + b], [x + 2, 29 + b], [x + 1, 32 + b], '#ffb01f');
      // blue scarf
      R(g, x - 8, 34 + b, 17, 3, '#3a7be0'); R(g, x - 8, 34 + b, 17, 1, '#7ab8ff');
      const fl = s.t % 2;
      L(g, x - 7, 36 + b, x - 13, 40 + b + fl, '#3a7be0', 2); put(g, x - 14, 41 + b + fl, '#2a5ab0');
      if (s.pose === 'strike') for (let i = 0; i < 3; i++) L(g, x + 14, 24 + i * 5 + b, x + 20, 24 + i * 5 + b, '#ffffff');
      if (s.pose === 'victory') { spark(g, x - 16, 14, '#ffe14a'); spark(g, x + 17, 12, '#ffe14a'); }
    } },
  };

  // ---------- animation states ----------
  const ST = {
    idle: [{ face: 'normal' }, { dy: 1 }, { dy: 1 }, { face: 'blink' }],
    attack: [{ dx: 4, face: 'angry', pose: 'wind' }, { dx: -6, face: 'angry', pose: 'lunge' }, { dx: -10, face: 'open', pose: 'strike' }, { dx: -3, face: 'angry', pose: 'rest' }],
    hit: [{ dx: 4, face: 'hurt', pose: 'hit', flash: true }, { dx: 2, face: 'hurt', pose: 'hit' }],
    defeat: [{ dx: 3, face: 'hurt', pose: 'hit', flash: true }, { dy: 3, face: 'ko', pose: 'ko' }, { dy: 6, face: 'ko', pose: 'ko', fade: true }],
    sleep: [{ face: 'blink', zz: true }, { dy: 1, face: 'blink', zz: true }, { dy: 1, face: 'blink', zz: true }, { face: 'blink', zz: true }],
    ko: [{ dy: 3, face: 'ko', pose: 'ko' }],
  };
  const BUDDY = {
    idle: [{ face: 'normal' }, { dy: 1 }, { dy: 1 }, { face: 'blink' }],
    attack: [{ dx: -2, dy: 1, face: 'normal', pose: 'wind' }, { dx: 4, dy: -4, face: 'normal', pose: 'lunge' }, { dx: 7, dy: -2, face: 'normal', pose: 'strike' }, { dx: 2, face: 'normal', pose: 'rest' }],
    hit: [{ dx: -3, face: 'hurt', pose: 'hit', flash: true }, { dx: -1, face: 'hurt', pose: 'hit' }],
    victory: [{ dy: -2, face: 'happy', pose: 'victory' }, { dy: -4, face: 'happy', pose: 'victory' }],
  };
  function frame(slug, st, i) {
    const F = FOES[slug], W = F.W || 96, H = F.H || 96;
    const s = { dx: 0, dy: 0, face: 'normal', pose: 'idle', t: i, ...st };
    let g = blank(W, H);
    F.draw(g, s);
    g = outline(g);
    if (F.float) shadow(g, (W >> 1) + (s.dx || 0), 91, 11);
    if (st.zz) zz(g, (W >> 1) + 16, 38, i);
    if (st.flash) g = g.map(r => r.map(c => mix(c, '#ffffff', .6)));
    if (F.glitch && (st.pose === 'hit' || (st.pose !== 'ko' && i === 2 && !st.pose))) {
      for (const [y0, y1, sh] of [[46, 50, 3], [60, 63, -3], [74, 76, 2]]) for (let y = y0; y < y1; y++) { const row = g[y].map((_, x) => g[y][x - sh] || null); g[y] = row.map((c, x) => c || (row[x + 1] ? '#ff2e88' : row[x - 1] ? '#3ef0ff' : null)); }
    }
    if (st.fade) g = g.map((r, y) => r.map((c, x) => (c && ((x + y) % 2 === 0 || y < 40 + (x * 7) % 9)) ? null : c && mix(c, '#b9a8ff', .35)));
    if (st.fade || st.pose === 'ko') for (let k = 0; k < 5; k++) spark(g, 20 + k * 14 + (W - 96) / 2, 40 + (k * 13) % 30, k % 2 ? '#ffe14a' : '#b9a8ff');
    return g;
  }
  const cache = {};
  function strip(slug, anim) {
    const k = slug + anim; if (cache[k]) return cache[k];
    const F = FOES[slug]; if (!F) return null;
    const set = (F.buddy ? BUDDY : ST)[anim]; if (!set) return null;
    const W = F.W || 96, H = F.H || 96, c = document.createElement('canvas'); c.width = W * set.length; c.height = H;
    const ctx = c.getContext('2d');
    set.forEach((st, i) => frame(slug, st, i).forEach((row, y) => row.forEach((col, x) => { if (col) { ctx.fillStyle = col; ctx.fillRect(i * W + x, y, 1, 1); } })));
    return (cache[k] = { canvas: c, u: c.toDataURL(), n: set.length, w: W, h: H });
  }
  const bcache = {};
  /* Tight box around the idle animation (all frames), for small previews. */
  function bounds(slug) {
    if (bcache[slug]) return bcache[slug];
    const st = strip(slug, 'idle'); if (!st) return null;
    const d = st.canvas.getContext('2d').getImageData(0, 0, st.canvas.width, st.h).data;
    let x0 = st.w, y0 = st.h, x1 = 0, y1 = 0;
    for (let y = 0; y < st.h; y++) for (let x = 0; x < st.canvas.width; x++) if (d[(y * st.canvas.width + x) * 4 + 3] > 120) { const fx = x % st.w; x0 = Math.min(x0, fx); x1 = Math.max(x1, fx); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return (bcache[slug] = { x: x0 - 2, y: y0 - 2, w: x1 - x0 + 5, h: y1 - y0 + 5 });
  }
  return { strip, bounds, has: (slug, anim) => !!(FOES[slug] && (FOES[slug].buddy ? BUDDY : ST)[anim]), list: Object.keys(FOES) };
})();
