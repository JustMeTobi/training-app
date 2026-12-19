/* QuestFit — pixel pictures for the shop, in the same style as the hero, enemies and pets:
   shaded shapes and a 1px dark outline. Each picture is a 32x32 strip of 4 frames with a small animation. */
'use strict';

const ShopArt = (() => {
  const OUT = '#1a1028', N = 32, FR = 4;
  const blank = () => Array.from({ length: N }, () => new Array(N).fill(null));
  function put(g, x, y, c) { x = Math.round(x); y = Math.round(y); if (c && y >= 0 && y < N && x >= 0 && x < N) g[y][x] = c; }
  function R(g, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, c); }
  function L(g, x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
      for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) put(g, x + a - (w >> 1), y + b - (w >> 1), c); }
  }
  function E(g, cx, cy, rx, ry, P) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, d = nx * nx + ny * ny; if (d > 1) continue;
      const v = nx * .45 + ny * .8 + d * .3;
      put(g, x, y, v < -.42 ? P[0] : v < .5 ? P[1] : v < .9 ? P[2] : P[3]);
    }
  }
  function box(g, x, y, w, h, P) { // shaded box: light top-left, dark bottom-right
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, j === h - 1 || i === w - 1 ? P[3] : j >= h - 2 || i >= w - 2 ? P[2] : j === 0 || i === 0 ? P[0] : P[1]);
  }
  function spark(g, x, y, c) { put(g, x, y, '#ffffff'); put(g, x - 1, y, c); put(g, x + 1, y, c); put(g, x, y - 1, c); put(g, x, y + 1, c); }
  function outline(g) {
    const o = g.map(r => r.slice());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!g[y][x] && (g[y][x - 1] || g[y][x + 1] || (g[y - 1] && g[y - 1][x]) || (g[y + 1] && g[y + 1][x]))) o[y][x] = OUT;
    return o;
  }
  // a glint that slides across a shape: lighten pixels on one diagonal line
  function glint(g, t, x0, x1) {
    if (t !== 2) return;
    for (let y = 0; y < N; y++) { const x = Math.round(12 + (N - y) * .35); for (const d of [0, 1]) { const c = g[y][x + d]; if (c && c !== OUT && c[0] === '#') put(g, x + d, y, mixW(c)); } }
  }
  const mixW = c => { const n = parseInt(c.slice(1), 16), f = v => Math.round(v + (255 - v) * .6); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); };

  const DRAW = {
    potion(g, t) {
      const P = ['#ff9ab0', '#ff3a5a', '#c41e3a', '#7a1020'];
      E(g, 16, 20, 9, 8.5, ['#e6f4ff', '#bfe0f5', '#8ab4d8', '#5a84a8']);   // glass
      E(g, 16, 21.5, 7.5, 6.5, P);                                           // liquid
      R(g, 10, 17, 12, 1, '#ffb0c0');
      R(g, 13, 7, 6, 6, '#bfe0f5'); R(g, 13, 7, 1, 6, '#e6f4ff'); R(g, 18, 7, 1, 6, '#8ab4d8');
      R(g, 12, 4, 8, 3, '#a8693a'); R(g, 12, 4, 8, 1, '#d09060'); R(g, 19, 4, 1, 3, '#6b3e1e');
      R(g, 11, 13, 1, 3, '#ffffff'); put(g, 12, 12, '#ffffff');
      for (const [x, y0] of [[14, 0], [18, 2], [16, 1]]) { const y = 25 - ((t * 2 + y0 * 3) % 8); if (y > 16) { put(g, x, y, '#ffd0dc'); } }
      E(g, 21, 23, 1.5, 1.5, ['#ff7a90', '#ff7a90', '#e0405a', '#e0405a']);
    },
    shield(g, t) {
      const P = ['#7ad0ff', '#2f8bff', '#1a5fd1', '#0e3a8a'];
      for (let y = 0; y < 22; y++) { const inset = y > 11 ? Math.ceil((y - 11) * .75) : 0; for (let x = inset; x < 22 - inset; x++) put(g, 5 + x, 5 + y, x === inset || x === 21 - inset || y === 0 ? '#ffc93c' : x === inset + 1 || x === 20 - inset || y === 1 || y === 21 ? '#c27a0a' : x < 8 && y < 9 ? P[0] : y > 15 || x > 16 ? P[2] : P[1]); }
      // flame emblem (the streak)
      const fl = t % 2;
      E(g, 16, 17, 4, 5, ['#fff4b0', '#ffc93c', '#ff8a1e', '#d0560a']);
      for (let i = 0; i < 4; i++) put(g, 16 + (i % 2) - fl, 11 - i, i < 2 ? '#ffc93c' : '#ff8a1e');
      put(g, 14, 13 - fl, '#ff8a1e'); put(g, 18, 12 + fl, '#ff8a1e');
      E(g, 16, 19, 2, 2.5, ['#ffffff', '#fff4b0', '#ffd23f', '#ffc93c']);
    },
    crate(g, t) {
      const W = ['#e6b070', '#b07a44', '#7a4f2a', '#4e3018'], lid = t === 1 ? -1 : 0;
      box(g, 4, 13, 24, 14, W);
      for (const y of [17, 21]) R(g, 5, y, 22, 1, W[2]);
      box(g, 3, 8 + lid, 26, 6, W); R(g, 4, 12 + lid, 24, 1, W[3]);
      for (const x of [4, 26]) { R(g, x, 8 + lid, 2, 19 - lid, '#8a94a6'); put(g, x, 9 + lid, '#dfe5ee'); put(g, x, 15, '#dfe5ee'); put(g, x, 24, '#dfe5ee'); }
      R(g, 14, 12 + lid, 4, 5, '#ffc93c'); R(g, 14, 12 + lid, 4, 1, '#fff1a0'); put(g, 15, 14 + lid, '#4e3018'); put(g, 16, 14 + lid, '#4e3018'); put(g, 15, 15 + lid, '#4e3018');
      if (t === 1) for (const x of [9, 16, 23]) put(g, x, 6, '#fff1a0');
    },
    treat(g, t) {
      // a bone-shaped dog treat with a ham-and-bone drumstick feel
      const B = ['#fffbea', '#f2e6c8', '#d6c4a0', '#a8946e'], M = ['#ffb08a', '#e0603a', '#b8401e', '#7a2410'];
      for (const [x, y] of [[7, 21], [9, 25], [23, 7], [27, 9]]) E(g, x, y, 3, 3, B);
      L(g, 9, 23, 25, 8, B[1], 3);
      E(g, 15, 17, 7.5, 6.5, M);
      E(g, 14, 16, 4.5, 3.5, ['#ffd0b0', '#ff9a7a', '#e0705a', '#e0705a']);
      put(g, 11, 14, '#ffffff'); put(g, 12, 13, '#ffffff');
      if (t % 2) { spark(g, 24, 18, '#ffd23f'); } else put(g, 26, 16, '#ffd23f');
    },
    egg(g, t) {
      const wob = [0, 1, 0, -1][t % 4];
      const P = ['#ffffff', '#f6efd8', '#ddd0aa', '#b0a27a'];
      for (let y = 4; y < 29; y++) for (let x = 6; x < 26; x++) { const ny = (y - 17.5) / 12.5, w = 9 * Math.sqrt(Math.max(0, 1 - ny * ny)) * (y < 17 ? .85 + (y - 4) * .012 : 1); const sx = Math.round(wob * (17 - y) / 12); if (Math.abs(x - 16) <= w) { const nx = (x - 16) / 9; const v = nx * .5 + ny * .7; put(g, x + sx, y, v < -.45 ? P[0] : v < .45 ? P[1] : v < .8 ? P[2] : P[3]); } }
      for (const [x, y, c] of [[12, 11, '#3ee07a'], [19, 15, '#2fb6ff'], [13, 21, '#ff8a1e'], [20, 23, '#b56bff']]) { const sx = Math.round(wob * (17 - y) / 12); R(g, x + sx, y, 3, 2, c); put(g, x + sx + 1, y - 1, c); }
      // question mark
      const Q = ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'];
      Q.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') put(g, 14 + x + Math.round(wob * .3), 12 + y, '#6a4ac8'); }));
    },
    epic(g, t) {
      const P = ['#e0b8ff', '#a855f7', '#7a2fd0', '#4a1a8a'];
      box(g, 4, 14, 24, 13, ['#4a3d66', '#2a2238', '#1c1628', '#100c1a']);
      box(g, 3, 10, 26, 5, ['#4a3d66', '#2a2238', '#1c1628', '#100c1a']);
      for (const x of [3, 27]) R(g, x, 10, 2, 17, '#ffc93c');
      R(g, 3, 10, 26, 1, '#ffc93c'); R(g, 4, 26, 24, 1, '#c27a0a');
      // big gem on the front
      for (let y = 0; y < 9; y++) { const w = y < 3 ? 3 + y * 2 : 9 - (y - 3) * 1.5; for (let x = -Math.floor(w / 2); x <= Math.floor(w / 2); x++) put(g, 16 + x, 15 + y, y < 3 ? (x < 0 ? P[0] : P[1]) : x < 0 ? P[1] : P[2]); }
      put(g, 14, 16, '#ffffff');
      // glow coming out of the lid
      for (let i = 0; i < 5; i++) { const x = 6 + i * 5, h = 2 + ((t + i) % 3); for (let y = 0; y < h; y++) put(g, x, 9 - y, y === h - 1 ? '#f0d8ff' : '#c084fc'); }
      if (t % 2) spark(g, 27, 5, '#c084fc'); else spark(g, 5, 4, '#c084fc');
    },
    anime(g, t) {
      const P = ['#ff7a7a', '#e33b3b', '#b81e24', '#7a1016'];
      box(g, 4, 13, 24, 14, P);
      box(g, 3, 9, 26, 5, ['#3a3a4a', '#1f1f2a', '#14141c', '#0b0b12']);
      // torii gate emblem
      R(g, 9, 15, 14, 2, '#1f1f2a'); R(g, 8, 15, 1, 1, '#1f1f2a'); R(g, 23, 15, 1, 1, '#1f1f2a'); R(g, 10, 18, 12, 1, '#1f1f2a');
      R(g, 11, 17, 2, 9, '#1f1f2a'); R(g, 19, 17, 2, 9, '#1f1f2a');
      R(g, 4, 21, 24, 1, '#ffc93c');
      // sakura petals drifting
      for (let i = 0; i < 4; i++) { const x = (5 + i * 7 + t * 2) % 30 + 1, y = 2 + ((i * 3 + t) % 6); put(g, x, y, '#ffb0d0'); put(g, x + 1, y, '#ff8ab8'); }
    },
  };
  const cache = {};
  function strip(id) {
    if (cache[id]) return cache[id];
    if (!DRAW[id]) return null;
    const c = document.createElement('canvas'); c.width = N * FR; c.height = N;
    const ctx = c.getContext('2d');
    for (let t = 0; t < FR; t++) {
      let g = blank(); DRAW[id](g, t); g = outline(g);
      if (['shield', 'epic', 'crate'].includes(id)) glint(g, t, 0, 32);
      g.forEach((row, y) => row.forEach((col, x) => { if (col) { ctx.fillStyle = col; ctx.fillRect(t * N + x, y, 1, 1); } }));
    }
    return (cache[id] = { u: c.toDataURL(), n: FR, w: N });
  }
  /* The picture as an SVG (same sprite-strip trick as the hero), or '' if there's none for that id. */
  function svg(id, ms = 260) {
    const s = strip(id); if (!s) return '';
    return `<svg viewBox="0 0 ${N} ${N}" class="shop-px" aria-hidden="true"><svg width="${N}" height="${N}" viewBox="0 0 ${N} ${N}" overflow="hidden"><image class="px-strip" x="0" y="0" href="${s.u}" width="${N * s.n}" height="${N}">${pxAnim(s.n, N, ms)}</image></svg></svg>`;
  }
  return { svg, ids: Object.keys(DRAW) };
})();
