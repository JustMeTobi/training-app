/* QuestFit pixel hero: hand-made pixel parts + a small rig that poses them into animation strips.
   Everything you can change shows on the character: body, skin, hair style and color, eyes, beard, glasses,
   scarf, cape, mood, and every gear piece (10 materials, 4 shapes per slot, 7 special sets).
   Frames are 64x96 (attack 96x96 so the weapon fits). The feet stand on row 91. */
'use strict';

/* Every animation frame is its own picture, and SVG <animate> shows one at a time. Nothing is cropped, so no
   browser can show the neighbouring frames. (Before, one wide strip slid behind a nested <svg> window. Browsers
   that apply CSS sizes to nested SVGs stretched that window, which showed extra or shrunken characters.) */
function pxCut(s) {
  if (s.frames) return s.frames;
  s.frames = Array.from({ length: s.n }, (_, i) => {
    const c = document.createElement('canvas'); c.width = s.w; c.height = s.canvas.height;
    c.getContext('2d').drawImage(s.canvas, -i * s.w, 0);
    return c.toDataURL();
  });
  return s.frames;
}
/* The frames of a strip as SVG images, w x h units each. once: play one time, started by pxStart(). */
function pxFrames(s, ms, once = false) {
  const h = s.canvas.height, n = s.n;
  let still = n < 2;
  try { if (!once && window.matchMedia('(prefers-reduced-motion: reduce)').matches) still = true; } catch { /* ignore */ }
  return pxCut(s).slice(0, still ? 1 : n).map((u, i) => {
    const vals = Array.from({ length: n }, (_, k) => (k === i ? 'visible' : 'hidden')).join(';');
    const anim = still ? '' : `<animate attributeName="visibility" calcMode="discrete" values="${vals}" dur="${n * ms}ms" ${once ? 'begin="indefinite" fill="freeze"' : 'repeatCount="indefinite"'}/>`;
    return `<image class="px-img" href="${u}" width="${s.w}" height="${h}" visibility="${i ? 'hidden' : 'visible'}">${anim}</image>`;
  }).join('');
}
/* Start the one-off animations inside an element that was just put on screen. */
function pxStart(el) { el.querySelectorAll('animate[begin="indefinite"]').forEach(a => { try { a.beginElement(); } catch { /* ignore */ } }); }

const PH = (() => {
  const OUT = '#1a1028', INK = '#1f1a2e';

  // ---------- tiny drawing kit ----------
  const blank = (w, h) => Array.from({ length: h }, () => new Array(w).fill(null));
  function put(g, x, y, c) { x = Math.round(x); y = Math.round(y); if (c && y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = c; }
  const get = (g, x, y) => (g[y] && g[y][x]) || null;
  function R(g, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, c); }
  function map(g, rows, ox, oy, pal) { rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') put(g, ox + x, oy + y, pal[ch] || ch); })); }
  function overlay(g, rows, ox, oy, pal) { for (const [y, r] of Object.entries(rows)) [...r].forEach((ch, x) => { if (ch !== '.') put(g, ox + x, oy + +y, pal[ch]); }); }
  function line(g, x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
      for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) put(g, x + a - (w >> 1), y + b - (w >> 1), c);
    }
  }
  function disc(g, cx, cy, r, f) { for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) { const d = Math.hypot(x, y); if (d <= r + .3) put(g, cx + x, cy + y, f(d, x, y)); } }
  const hex = c => { const n = parseInt(c.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (c, t, k) => { if (!c || c[0] !== '#' || !t || t[0] !== '#') return c; const a = hex(c), b = hex(t); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const dark = (c, k = .3) => mix(c, '#0a0614', k), light = (c, k = .3) => mix(c, '#ffffff', k);
  const lum = (c) => { const [r, gg, b] = hex(c); return 0.299 * r + 0.587 * gg + 0.114 * b; };
  function outline(g) {
    const h = g.length, w = g[0].length, out = g.map(r => r.slice());
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!g[y][x] && (g[y][x - 1] || g[y][x + 1] || (g[y - 1] && g[y - 1][x]) || (g[y + 1] && g[y + 1][x]))) out[y][x] = OUT;
    return out;
  }

  // ---------- head ----------
  const SKULL = [
    '....................',
    '.......SSSSSS.......',
    '.....SSSSSSSSSS.....',
    '....SSSSSSSSSSSS....',
    '...SSSSSSSSSSSSSS...',
    '..SSSSSSSSSSSSSSSS..',
    '..SSSSSSSSSSSSSSSS..',
    '.SSSSSSSSSSSSSSSSSs.',
    '.SSSSSSSSSSSSSSSSSs.',
    '.SSSSSSSSSSSSSSSSSs.',
    '.SSSSSSSSSSSSSSSSSs.',
    'sSSSSSSSSSSSSSSSSSss',
    'sSSSSSSSSSSSSSSSSSss',
    '.SSSSSSSSSSSSSSSSSs.',
    '.SSSSSSSSSSSSSSSSSs.',
    '.SSSSSSSSSSSSSSSSs..',
    '..SSSSSSSSSSSSSSSs..',
    '..sSSSSSSSSSSSSSs...',
    '...ssSSSSSSSSSSss...',
    '.....ssSSSSSSss.....',
  ];
  const HAIR = {
    Spiky: [
      '.......H..HH........',
      '...H..HH.JHH...HH...',
      '...HH.HHHJHHH.HHH...',
      '....HHHHHJHHHHHH..H.',
      '..HHHHHHHJHHHHHHHHH.',
      '.HHHHHHHHHHHHHHHHHHH',
      '.hHHHHHHHHHHHHHHHHHh',
      'hHHHJHHHHHHHJHHHHHHh',
      'hHHHHHHHHHHHHHHHHHhh',
      'hhHHH.HHHHH.HHHH.Hhh',
      'hhH....HH....HH...Hh',
      'hh................hh',
      'hh................hh',
      'hh................hh',
      'hh..................',
      '.h..................',
    ],
    Short: [
      '....................',
      '......hHHHHHHh......',
      '....hHHHHJJHHHHh....',
      '...hHHHHJHHHHHHHh...',
      '..hHHHHJHHHHHHHHHh..',
      '..hHHHHHHHHHHHHHHHh.',
      '.hHHHHHHHHHHHHHHHHHh',
      '.hHHHHHHHHHHHHHHHHHh',
      '.hHHHHHHHHHHHHHHHHhh',
      'hhHHH..HHHHHHHH.HHhh',
      'hhH.......H.....H.hh',
      'hh................hh',
      'hh................h.',
      '.h..................',
    ],
    Fringe: [ // shared by Long, Ponytail, Bob and Buns
      '....................',
      '.......HHHHHH.......',
      '.....HHHHJJHHHH.....',
      '....HHHHJJHHHHHHH...',
      '...HHHHJHHHHHHHHHH..',
      '..HHHHHHHHHHHHHHHHH.',
      '..hHHHHHHHHHHHHHHHHh',
      '.hHHHHHHHHHHHHHHHHHh',
      '.hHHH..HHHHHHHHHHHhh',
      'hhHH....HHH....HHHhh',
      'hhH..............Hhh',
      'hhH...............hh',
      'hh................hh',
      'hh................hh',
      'hh................hh',
      'hh................h.',
      'hh..................',
      'hh..................',
      'hh..................',
      'h...................',
    ],
  };
  const PONY = [
    '......hhh', '....hhHHH', '...hHHHHJ', '..hHHHHJ.', '..hHHHH..', '.hHHHHH..', '.hHHHH...',
    'hHHHHH...', 'hHHHH....', 'hHHHH....', 'hHHH.....', '.hHH.....', '.hH......', '..h......',
  ];
  // Face overlays (rows 11-18 of the head): brows, blush and mouth. Open eyes are drawn by eyes() in the chosen shape;
  // closed or squinting eyes (blink, happy, hurt, sick) are part of the overlay.
  const FACES = {
    normal: { 11: '.....hhh....hhh.....', 16: '...p............p...', 17: '..........m.........' },
    blink:  { 11: '.....hhh....hhh.....', 14: '....eeee...eeee.....', 16: '...p............p...', 17: '..........m.........' },
    happy:  { 11: '.....hhh....hhh.....', 13: '.....ee.....ee......', 14: '....e..e...e..e.....', 16: '...p............p...', 17: '.........mmm........', 18: '..........m.........' },
    hurt:   { 11: '....hh........hh....', 12: '......hh....hh......', 13: '....eeee...eeee.....', 14: '.....ee.....ee......', 16: '...p............p...', 17: '.........mmm........' },
    fierce: { 11: '....hhhh...hhhh.....', 17: '.........mm.........' },
    smile:  { 11: '.....hhh....hhh.....', 16: '...p............p...', 17: '.........m.m........', 18: '..........m.........' },
    sick:   { 11: '.....hhh....hhh.....', 13: '....eeee...eeee.....', 14: '....wiie...wiie.....', 16: '..pp.............pp.', 17: '.........m.m........' },
  };
  const OPEN_EYES = ['normal', 'smile', 'fierce'];
  /* Eye shapes, rows 12-16 of one eye (4 wide). e lash line · I dark iris · i iris · c light iris · w shine · x pupil.
     The shine sits top-left (the light comes from there) and the iris fills the eye, so the color reads at any size. */
  const EYE_SHAPES = [
    ['eeee', 'IwII', 'iIxi', 'icci', '.ee.'],   // Round: big and bright
    ['.eee', 'eIwI', 'eixi', '.ee.', '....'],   // Sharp: narrow and cool
    ['.ee.', 'eIwe', 'eixe', 'ecce', '.ee.'],   // Soft: small and rounded
    ['....', 'eeee', 'iIxi', 'icci', '.ee.'],   // Sleepy: heavy lids
    ['eeee', 'wIIw', 'Ixwi', 'icci', '.ee.'],   // Sparkle: two shines
    ['eeee', 'ciii', 'wixi', 'iixc', '.ee.'],   // Cat: slit pupil
  ];
  function eyes(g, shape, X, Y, P, sp, face) {
    const rows = EYE_SHAPES[shape] || EYE_SHAPES[0];
    const right = sp.eyesR || null;
    for (const [ex, col] of [[4, null], [11, right]]) {
      const i = col ? col[0] : P.i, I = col ? col[1] : P.I;
      const pal = { e: INK, I, i, c: light(i, .38), w: '#ffffff', x: dark(I, .45) };
      rows.forEach((r, dy) => [...r].forEach((ch, dx) => { if (ch !== '.') put(g, X + ex + dx, Y + 12 + dy, pal[ch]); }));
      if (face === 'fierce') { R(g, X + ex, Y + 12, 4, 2, INK); put(g, X + ex + (ex === 4 ? 0 : 3), Y + 12, P.S); }   // lids slope down toward the nose
    }
  }

  // ---------- body ----------
  const TORSO = [
    '......kSSSk.......',
    '....KKKsSSKKK.....',
    '.aAAAKKKKKKKKAAAa.',
    'aAAAAAKKKKKKAAAAAa',
    'aAAAaAAAAAAAAaAAAa',
    '.aaaKAAAAAAAAAKaaa',
    '...KKAAAOOAAAAKK..',
    '...KKAAAAOAAAAKK..',
    '...KKaAAAAAAAaKK..',
    '...KKKaaAAAAaaKK..',
    '...KKKKaaaaaaKKK..',
    '...KKKKKKKKKKKKK..',
    '...RRRRRRYYRRRRR..',
    '...RRRRRRYYRRRRR..',
    '...KKKKKKKKKKKKK..',
    '...KKKKkkkkKKKKK..',
  ];
  const LEGS = {
    stand: [
      '.NNNNN..NNNNN.', '.NNNNN..NNNNN.', '.NNNnN..NNNnN.', '.NNNnN..NNNnN.', '.NNNnN..NNNnN.', '.NNNnN..NNNnN.',
      '.NNNnN..NNNnN.', '.NNNnN..NNNnN.', '.NNNNN..NNNNN.', '.NNNNN..NNNNN.', '.BBBBB..BBBBB.', '.BBBBB..BBBBB.',
      '.BTTTB..BTTTB.', '.BBBBBB.BBBBBB', '.BBBBBB.BBBBBBB', 'bbbbbbb.bbbbbbb',
    ],
    lunge: [
      '.NNNNN...NNNNN..', '.NNNNN....NNNNN.', 'NNNNN......NNNNN', 'NNNnN......NNNnN', 'NNnN........NNnN', 'NNnN........NNnN',
      'NNnN.........NNN', 'NNnN.........NNN', 'NNNN.........NNN', 'NNNN.........NNNN', 'BBBB.........BBBB', 'BBBB.........BBBB',
      'BTTB.........BTTTB', 'BBBBB........BBBBBB', 'BBBBB........BBBBBBB', 'bbbbb........bbbbbbb',
    ],
  };

  // ---------- weapons ----------
  function weapon(g, W, hx, hy, dx, dy) {
    const kind = W.kind, L0 = Math.hypot(dx, dy); dx /= L0; dy /= L0;
    const px = -dy, py = dx;
    const at = (t, s = 0) => [Math.round(hx + dx * t + px * s), Math.round(hy + dy * t + py * s)];
    const edge = W.g ? light(W.g, .35) : light(W.l, .5);
    const blade = (len, wid, curve = 0, col = W.l) => {
      for (let t = 3; t <= len; t++) { const cv = curve * (t / len) ** 2; for (let s = 0; s < wid; s++) { const [bx, by] = at(t, s - (wid >> 1) + cv); put(g, bx, by, s === 0 ? edge : s === wid - 1 ? W.d : col); } }
      const [tx, ty] = at(len + 1, curve); put(g, tx, ty, edge);
    };
    const grip = (col = W.d) => { const [a0, b0] = at(-4), [a1, b1] = at(1); line(g, a0, b0, a1, b1, col, 2); put(g, a0, b0, W.a); };
    const guard = (w, col = W.a) => { const [a0, b0] = at(2, -w), [a1, b1] = at(2, w); line(g, a0, b0, a1, b1, col, 2); };
    if (kind === 'sword') { grip(); guard(4); blade(19, 2); return; }
    if (kind === 'blade') { grip('#2a2030'); guard(2); blade(22, 2, -2); return; }
    if (kind === 'cutlass') { grip('#5b3a1e'); blade(17, 3, -3, '#d9e2ee'); for (let s = -3; s <= 3; s++) { const [a, b] = at(Math.abs(s) > 2 ? 0 : 2 - Math.abs(s) * .5, s); put(g, a, b, '#e6c27a'); } return; }
    if (kind === 'dagger' || kind === 'kunai') { grip(kind === 'kunai' ? '#2a2a2a' : '#1a1626'); if (kind === 'dagger') guard(2, '#7a5cff'); blade(9, 2, 0, kind === 'kunai' ? '#c3cbd8' : '#3a3458'); if (kind === 'kunai') { const [a, b] = at(-6); disc(g, a, b, 1.6, d => d > .9 ? '#c3cbd8' : null); } return; }
    if (kind === 'axe') {
      const [a0, b0] = at(-5), [a1, b1] = at(22); line(g, a0, b0, a1, b1, W.d, 2);
      for (let t = 14; t <= 23; t++) { const w = 6 - Math.abs(t - 18.5) * .7; for (let s = 1; s <= w; s++) { const [bx, by] = at(t, -s); put(g, bx, by, s >= w - 1 ? edge : s < 2 ? W.d : W.c); } }
      for (let t = 16; t <= 21; t++) { const [bx, by] = at(t, 2); put(g, bx, by, W.d); }
      return;
    }
    if (kind === 'hammer' || kind === 'anchor') {
      const len = kind === 'anchor' ? 22 : 18, shaft = kind === 'anchor' ? '#5a3a2a' : W.d;
      const [a0, b0] = at(-5), [a1, b1] = at(len); line(g, a0, b0, a1, b1, shaft, 2);
      if (kind === 'hammer') { for (let t = len - 3; t <= len + 3; t++) for (let s = -5; s <= 5; s++) { const [bx, by] = at(t, s); put(g, bx, by, t === len - 3 || s === 5 ? W.d : t === len + 3 || s === -5 ? edge : t === len ? W.a : W.c); } }
      else {
        const [rx, ry] = at(len + 3); disc(g, rx, ry, 2, d => d > 1.2 ? '#6a4a3a' : null);
        for (let s = -4; s <= 4; s++) { const [bx, by] = at(len - 6, s); put(g, bx, by, '#5a3a2a'); }
        for (let s = -6; s <= 6; s++) { const t = -3 + Math.abs(s) * .7; const [bx, by] = at(t, s); put(g, bx, by, '#5a3a2a'); const [cx, cy] = at(t + 1, s); put(g, cx, cy, '#4a2e20'); }
        put(g, ...at(len - 12, 1), '#4f9a3a'); put(g, ...at(len - 9, -1), '#4f9a3a');
      }
      return;
    }
    if (kind === 'staff' || kind === 'potionstaff') {
      const [x0, y0] = at(-8), [x1, y1] = at(24);
      line(g, x0, y0, x1, y1, kind === 'staff' ? '#7a4a26' : '#4a3a2a', 2);
      const [cx, cy] = at(29);
      if (kind === 'staff') { for (let yy = -4; yy <= 4; yy++) for (let xx = -3; xx <= 3; xx++) if (Math.abs(xx) * 4 + Math.abs(yy) * 3 <= 12) put(g, cx + xx, cy + yy, Math.abs(xx) + Math.abs(yy) <= 1 ? '#e6f7ff' : xx < 0 ? '#7ab8ff' : '#2f6fd1'); return; }
      R(g, cx - 1, cy - 7, 3, 2, '#c9d3e6');
      disc(g, cx, cy, 4.4, (d, x, y) => d > 3.6 ? '#c9d3e6' : y < -1 ? '#d8ff8a' : (x + y) % 5 === 0 ? '#2fb6ff' : '#a8ff3c');
      put(g, cx - 1, cy - 2, '#ffffff'); put(g, cx + 1, cy + 1, '#ffd23f');
      return;
    }
  }
  // Gauntlet on a hand (fist weapons).
  function fist(g, x, y, W, kind) {
    if (kind === 'arcfist') { R(g, x - 2, y - 2, 5, 5, '#8a4a2a'); R(g, x - 2, y - 2, 5, 1, '#b86a3a'); R(g, x - 1, y, 3, 1, '#ffb35c'); put(g, x + 3, y - 1, '#ffd27a'); put(g, x + 4, y - 2, '#ffd27a'); return; }
    R(g, x - 2, y - 2, 5, 5, '#c0392b'); R(g, x - 2, y - 1, 5, 2, '#ffd23f'); put(g, x + 2, y + 2, '#7a1a12');
  }

  // ---------- head gear ----------
  function helmet(g, H, X, Y, P, f) {
    const k = H.kind;
    if (k === 'crown') {
      R(g, X + 3, Y - 1, 14, 3, H.c); R(g, X + 3, Y - 1, 14, 1, H.l); R(g, X + 3, Y + 1, 14, 1, H.d);
      for (const x of [3, 7, 12, 16]) { put(g, X + x, Y - 2, H.c); put(g, X + x, Y - 3, H.l); }
      put(g, X + 9, Y - 2, H.c); put(g, X + 10, Y - 2, H.c); put(g, X + 9, Y - 3, H.c); put(g, X + 10, Y - 3, H.c); put(g, X + 9, Y - 4, H.l); put(g, X + 10, Y - 4, H.l);
      put(g, X + 6, Y, H.a); put(g, X + 13, Y, H.a); put(g, X + 9, Y, '#ff4a5a'); put(g, X + 10, Y, '#ff4a5a');
      return;
    }
    if (k === 'helm') {
      for (let y = -1; y < 11; y++) for (let x = -1; x < 21; x++) { const d = Math.hypot(x - 9.5, (y - 10) * 1.1); if (d <= 11 && y < 10) put(g, X + x, Y + y, y > 7 ? H.a : d > 9.5 ? H.d : x < 7 && y < 4 ? H.l : H.c); }
      if (H.fam === 'diesel') for (const x of [1, 5, 14, 18]) put(g, X + x, Y + 8, H.l);
      if (H.fam === 'cyber' || H.fam === 'neon') R(g, X + 2, Y + 8, 16, 1, H.a === H.c ? '#2fb6ff' : light(H.a, .2));
      if (H.tier === 8) {
        const horn = [[0, 0], [1, 0], [0, -1], [1, -1], [1, -2], [2, -2], [2, -3], [3, -3], [3, -4], [4, -4], [4, -5], [4, -6]];
        for (const s of [-1, 1]) horn.forEach(([dx, dy], i) => { const bx = s < 0 ? X + 1 - dx : X + 18 + dx; put(g, bx, Y + 3 + dy, i > 8 ? '#fffbe8' : i > 3 ? '#f0e2bc' : '#c9b48a'); put(g, bx + (s < 0 ? -1 : 1) * (i < 6 ? 1 : 0), Y + 3 + dy, i > 8 ? '#fffbe8' : '#e8d8b0'); });
      }
      if (H.tier === 9) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const bx = s < 0 ? X - 1 - i : X + 20 + i; R(g, bx, Y + 2 - i, 1, 4 - Math.floor(i / 2), i % 2 ? '#fffbe8' : '#7ae8ff'); }
      if (H.fam === 'mythic') { put(g, X + 9, Y + 4, H.a); put(g, X + 10, Y + 4, H.a); }
      return;
    }
    if (k === 'hood' || k === 'shadow') {
      const c = k === 'shadow' ? '#1b1f30' : H.c, d = k === 'shadow' ? '#0e101a' : H.d, l = k === 'shadow' ? '#2a3048' : H.l;
      for (let y = -2; y < 21; y++) for (let x = -2; x < 22; x++) { const dd = Math.hypot((x - 9.5) * .9, y - 9); if (dd <= 11.5 && !(y > 8 && x > 2 && x < 17)) put(g, X + x, Y + y, dd > 10 ? d : x < 6 && y < 6 ? l : c); }
      for (let x = 2; x < 18; x++) put(g, X + x, Y + 8, d);
      if (k === 'shadow') {
        for (let y = 9; y < 20; y++) for (let x = 3; x < 17; x++) put(g, X + x, Y + y, '#0b0d16');
        const e = '#a58aff'; R(g, X + 4, Y + 13, 3, 2, e); R(g, X + 11, Y + 13, 3, 2, e); put(g, X + 4, Y + 13, '#ffffff'); put(g, X + 11, Y + 13, '#ffffff');
        R(g, X + 3, Y + 18, 14, 2, '#7a5cff');
      } else if (H.fam === 'neon' || H.fam === 'cyber') { for (let x = 2; x < 18; x++) put(g, X + x, Y + 7, H.a); }
      return;
    }
    if (k === 'visor') {
      for (let y = -1; y < 21; y++) for (let x = -1; x < 21; x++) { const dd = Math.hypot((x - 9.5) * .95, (y - 10) * .95); if (dd <= 10.8) put(g, X + x, Y + y, dd > 9.3 ? H.d : x < 7 && y < 7 ? H.l : H.c); }
      R(g, X + 2, Y + 12, 16, 3, INK);
      const gl = H.fam === 'cyber' || H.fam === 'neon' ? H.a : '#ffd23f';
      R(g, X + 4, Y + 13, 3, 1, gl); R(g, X + 11, Y + 13, 3, 1, gl);
      if (H.fam === 'neon') R(g, X + 2, Y + 12, 16, 1, light(H.a, .3));
      for (let i = 0; i < 3; i++) put(g, X + 6 + i * 4, Y + 17, H.d);
      if (H.fam === 'mythic' || H.tier >= 7) for (let i = 0; i < 6; i++) put(g, X + 9 + (i > 2 ? 1 : 0), Y - 2 - i % 3, H.a);
      return;
    }
    if (k === 'rover') {
      R(g, X + 2, Y - 4, 16, 9, '#2a1e14'); R(g, X + 3, Y - 5, 14, 1, '#2a1e14'); R(g, X + 2, Y - 4, 16, 1, '#3a2a1e');
      R(g, X + 9, Y - 2, 2, 2, '#f2f2f2'); put(g, X + 8, Y - 1, '#f2f2f2'); put(g, X + 11, Y - 1, '#f2f2f2');
      R(g, X - 3, Y + 4, 26, 3, '#1c1410'); R(g, X - 4, Y + 3, 3, 2, '#1c1410'); R(g, X + 21, Y + 3, 3, 2, '#1c1410');
      R(g, X - 3, Y + 4, 26, 1, '#e6c27a'); R(g, X + 2, Y + 3, 16, 1, '#e6c27a');
      line(g, X + 15, Y - 3, X + 20, Y - 7, '#e33b3b', 2);
      return;
    }
    if (k === 'ki' || k === 'shinobi') {
      const band = k === 'ki' ? '#f2f2f2' : '#1f2a44', sway = f.t % 2;
      R(g, X, Y + 6, 20, 3, band); R(g, X, Y + 6, 20, 1, k === 'ki' ? '#ffffff' : '#34446a');
      if (k === 'ki') R(g, X + 8, Y + 6, 4, 3, '#e33b3b');
      else { R(g, X + 5, Y + 5, 10, 5, '#b8c2d4'); R(g, X + 5, Y + 5, 10, 1, '#eef2f8'); R(g, X + 5, Y + 9, 10, 1, '#8a94a6'); put(g, X + 9, Y + 7, '#3a4a6a'); put(g, X + 10, Y + 7, '#3a4a6a'); put(g, X + 10, Y + 6, '#3a4a6a'); }
      line(g, X - 1, Y + 7, X - 6, Y + 11 + sway, band, 2); line(g, X - 1, Y + 8, X - 4, Y + 14 - sway, band, 2);
      return;
    }
    if (k === 'diver') {
      for (let y = -1; y < 21; y++) for (let x = -1; x < 21; x++) { const d = Math.hypot(x - 9.5, y - 10); if (d <= 11) put(g, X + x, Y + y, d > 9.6 ? '#a8742a' : x < 7 && y < 8 ? '#f2c26a' : '#e0a948'); }
      for (let y = 6; y < 17; y++) for (let x = 3; x < 17; x++) { const d = Math.hypot(x - 10, y - 11.5); if (d <= 5.6) put(g, X + x, Y + y, d > 4.4 ? '#6e4a1a' : x < 9 && y < 10 ? '#d8f6ff' : '#3aa7c8'); }
      for (const [x, y] of [[1, 9], [18, 9], [9, -1], [4, 3], [15, 3]]) put(g, X + x, Y + y, '#6e4a1a');
      put(g, X + 14, Y + 2, '#4f9a3a'); put(g, X + 15, Y + 2, '#4f9a3a');
      return;
    }
    if (k === 'mech') {
      for (let y = -1; y < 21; y++) for (let x = -1; x < 21; x++) { const ex = Math.max(Math.abs(x - 9.5) - 7, 0), ey = Math.max(Math.abs(y - 10) - 8, 0); if (Math.hypot(ex, ey) <= 3) put(g, X + x, Y + y, Math.hypot(ex, ey) > 2 ? '#4a2614' : x < 6 && y < 5 ? '#b86a3a' : '#8a4a2a'); }
      R(g, X + 9, Y - 1, 2, 22, '#5a2c16');
      for (const ex of [5, 14]) disc(g, X + ex, Y + 12, 2.2, d => d > 1.4 ? '#4a2614' : '#ffb35c');
      put(g, X + 5, Y + 11, '#fff4d0'); put(g, X + 14, Y + 11, '#fff4d0');
      for (let i = 0; i < 4; i++) R(g, X + 5 + i * 3, Y + 17, 2, 1, '#4a2614');
      put(g, X + 2, Y + 2, '#c88a5a'); put(g, X + 17, Y + 2, '#c88a5a');
      line(g, X + 16, Y - 1, X + 19, Y - 6, '#5a2c16'); put(g, X + 19, Y - 7, '#ffb35c');
      return;
    }
    if (k === 'alchemist') {
      R(g, X, Y + 7, 20, 2, '#5a3a1e');
      for (const ex of [6, 13]) disc(g, X + ex, Y + 7, 2.3, d => d > 1.4 ? '#8a6a3a' : '#ffd23f');
      put(g, X + 5, Y + 6, '#fff4b0'); put(g, X + 12, Y + 6, '#fff4b0');
      for (let y = 15; y < 21; y++) for (let x = 3; x < 17; x++) { const d = Math.hypot((x - 9.5) * .8, y - 15); if (d <= 6) put(g, X + x, Y + y, y === 15 ? '#6a6a3a' : '#4a4a2a'); }
      R(g, X + 8, Y + 17, 4, 4, '#3a3a2a'); R(g, X + 9, Y + 18, 2, 2, '#6a6a5a');
      return;
    }
  }
  const FACE_HIDDEN = ['visor', 'diver', 'mech', 'shadow'];
  const HAIR_HIDDEN = ['visor', 'diver', 'mech', 'shadow', 'hood'];
  // Hats with a closed top: a mohawk crest or hair buns would poke through them, so those stay tucked in.
  const TOP_COVERED = ['helm', 'rover'];

  // ---------- shields (held on the back arm, left of the body) ----------
  function shield(g, S, x, y, f) {
    const k = S.kind;
    if (k === 'ki') { R(g, x - 1, y + 4, 4, 2, '#1d3a8a'); R(g, x - 1, y + 4, 4, 1, '#2f6fff'); return; }
    if (k === 'alchemist') return; // vials are drawn on the belt
    if (k === 'shinobi') { R(g, x - 3, y - 4, 4, 11, '#f6efd8'); R(g, x - 3, y - 5, 4, 2, '#8a1e2a'); R(g, x - 3, y + 6, 4, 2, '#8a1e2a'); R(g, x - 3, y, 4, 1, '#c33'); put(g, x, y - 3, '#e0d4b0'); return; }
    if (k === 'shadow') { const by = y - 4 + [0, -1, -1, 0][f.t % 4]; disc(g, x - 5, by, 3.3, (d, a, b) => d > 2.6 ? '#2a1f5a' : a < 0 && b < 0 ? '#e6deff' : '#7a5cff'); return; }
    if (k === 'rover') { disc(g, x - 1, y, 6, (d, a, b) => d > 5.2 ? '#6b4423' : d > 3.8 ? '#a87444' : d < 1.3 ? '#e6c27a' : (a === 0 || b === 0 || a === b || a === -b) ? '#a87444' : null); for (const [a, b] of [[0, -7], [0, 7], [-7, 0], [7, 0]]) put(g, x - 1 + a, y + b, '#a87444'); return; }
    if (k === 'diver') { disc(g, x - 1, y, 6, (d, a, b) => d > 5.2 ? '#a85a22' : d > 4 ? '#e6b85a' : a < 0 && b < -1 ? '#9fe6ff' : '#1a3a4a'); return; }
    if (k === 'mech') { disc(g, x - 1, y, 6.6, (d, a, b) => { const ang = Math.atan2(b, a); const tooth = Math.cos(ang * 8) > .2; return d > 5.4 ? (tooth ? '#5a2c16' : null) : d > 4.5 ? '#5a2c16' : d < 1.8 ? '#ffb35c' : '#8a4a2a'; }); return; }
    const c = S.c, d = S.d, l = S.l, a = S.a;
    if (k === 'buckler') { disc(g, x - 1, y, 4.6, (dd, xx, yy) => dd > 3.8 ? d : dd < 1.3 ? a : xx < 0 && yy < 0 ? l : c); return; }
    const w = k === 'bulwark' ? 11 : k === 'aegis' ? 10 : 9, h = k === 'bulwark' ? 15 : k === 'aegis' ? 15 : 12, x0 = x - Math.floor(w / 2) - 1, y0 = y - Math.floor(h / 2);
    for (let j = 0; j < h; j++) {
      let inset = 0;
      if (k === 'shield') inset = j > h - 6 ? Math.ceil((j - (h - 6)) * .8) : 0;
      if (k === 'aegis') inset = j < 2 ? 2 - j : j > h - 8 ? Math.ceil((j - (h - 8)) * .6) : 0;
      for (let i = inset; i < w - inset; i++) put(g, x0 + i, y0 + j, i === inset || i === w - inset - 1 || j === 0 || j === h - 1 ? d : i === inset + 1 ? l : c);
    }
    const cx = x0 + Math.floor(w / 2), cy = y0 + Math.floor(h / 2) - 1;
    if (k === 'bulwark') { R(g, x0 + 1, cy, w - 2, 2, a); for (const [a1, b1] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]]) put(g, x0 + a1, y0 + b1, l); }
    else { R(g, cx - 1, cy - 3, 2, 6, a); R(g, cx - 3, cy - 1, 6, 2, a); }
    if (S.fam === 'neon' || S.fam === 'cyber') for (let j = 1; j < h - 1; j++) if (get(g, x0 + w - 2, y0 + j)) put(g, x0 + w - 2, y0 + j, a);
  }

  // ---------- poses ----------
  const POSES = {
    idle: [
      { bx: 0, by: 0, hand: [3, 11], dir: [2, 1], face: 'normal', legs: 'stand' },
      { bx: 0, by: 1, hand: [3, 11], dir: [2, 1], face: 'normal', legs: 'stand' },
      { bx: 0, by: 1, hand: [3, 11], dir: [2, 1], face: 'normal', legs: 'stand' },
      { bx: 0, by: 0, hand: [3, 11], dir: [2, 1], face: 'blink', legs: 'stand' },
    ],
    attack: [
      { bx: -2, by: 1, hand: [-6, -9], dir: [-2, -1], face: 'fierce', legs: 'stand', behind: true },
      { bx: 2, by: 0, hand: [5, -11], dir: [1, -2], face: 'fierce', legs: 'lunge' },
      { bx: 4, by: 1, hand: [10, 1], dir: [2, 1], face: 'fierce', legs: 'lunge', smear: true },
      { bx: 2, by: 0, hand: [6, 8], dir: [2, 1], face: 'normal', legs: 'stand' },
    ],
    hit: [
      { bx: -2, by: 1, hand: [1, 12], dir: [1, 2], face: 'hurt', legs: 'stand' },
      { bx: -1, by: 0, hand: [2, 11], dir: [2, 1], face: 'hurt', legs: 'stand' },
    ],
    victory: [
      { bx: 0, by: 0, hand: [1, -14], dir: [0, -1], face: 'happy', legs: 'stand' },
      { bx: 0, by: -2, hand: [1, -15], dir: [0, -1], face: 'happy', legs: 'stand' },
    ],
  };
  const STAFF = {
    idle: [{ hand: [3, 9], dir: [1, -6] }, { hand: [3, 9], dir: [1, -6] }, { hand: [3, 9], dir: [1, -6] }, { hand: [3, 9], dir: [1, -6] }],
    attack: [{ hand: [-4, -6], dir: [-3, -2], behind: true }, { hand: [4, -10], dir: [1, -2] }, { hand: [9, 0], dir: [3, 1], cast: true }, { hand: [5, 6], dir: [1, -3] }],
    hit: [{ hand: [2, 10], dir: [2, -5] }, { hand: [3, 9], dir: [1, -6] }],
    victory: [{ hand: [2, -12], dir: [0, -1] }, { hand: [2, -13], dir: [0, -1] }],
  };
  const FIST = {
    idle: [{ hand: [5, 4] }, { hand: [5, 5] }, { hand: [5, 5] }, { hand: [5, 4] }],
    attack: [{ hand: [-2, 5], behind: true }, { hand: [7, 2] }, { hand: [14, 0], punch: true }, { hand: [6, 4] }],
    hit: [{ hand: [1, 10] }, { hand: [3, 8] }],
    victory: [{ hand: [1, -14] }, { hand: [1, -15] }],
  };
  const KIND_POSES = { potionstaff: STAFF, staff: STAFF, fists: FIST, arcfist: FIST };

  // ---------- one frame ----------
  function frame(sp, p, W, t, anim) {
    const g = blank(W, 96);
    const top = sp.top || {}, feet = sp.feet || {}, head = sp.head, wpn = sp.weapon, shd = sp.shield;
    const skin = sp.skin || '#f2c29b', hair = sp.hair || '#5b3a1e';
    const P = {
      S: skin, s: dark(skin, .22), L: light(skin, .3),
      H: hair, h: dark(hair, .35), J: light(hair, .3),
      e: INK, w: '#ffffff', i: (sp.eyes || [])[0] || '#2f8bff', I: (sp.eyes || [])[1] || '#123e8a',
      m: sp.girl ? '#d9465f' : '#9a3a2a', p: '#ff9a9a',
      K: top.K, k: top.k, G: top.G, A: top.A, a: top.a, D: top.D, O: top.O, P: top.P, R: top.R, Y: top.Y,
      N: (sp.legs || {}).N || '#2a3a5c', n: (sp.legs || {}).n || '#1a2540',
      B: feet.B || '#6b4423', b: feet.b || '#4a2f18', T: feet.T || feet.B || '#6b4423',
    };
    let face = p.face;
    if (anim === 'idle' && sp.mood && sp.mood !== 'normal') face = face === 'blink' && sp.mood !== 'sick' ? 'blink' : sp.mood === 'happy' ? 'smile' : sp.mood;
    const X = 22 + p.bx, Y = 40 + p.by, TX = X + 1, TY = Y + 20;
    const coat = ['rover', 'shadow', 'alchemist'].includes(top.kind);
    const hairOn = !head || !HAIR_HIDDEN.includes(head.kind);
    const topOn = hairOn && !(head && TOP_COVERED.includes(head.kind));
    const tie = sp.scarf || '#ff7a18';

    // cape (behind everything)
    if (sp.cape) {
      const sway = [0, 1, 1, 0][t % 4] + (anim === 'attack' ? 2 : 0);
      for (let y = TY + 1; y <= 88; y++) { const k = (y - TY) / (88 - TY); const x0 = Math.round(TX + 2 - k * (8 + sway)), x1 = TX + 14 - Math.round(k * 2); for (let x = x0; x <= x1; x++) put(g, x, y, x < x0 + 2 ? dark(sp.cape, .25) : y > 85 ? dark(sp.cape, .15) : sp.cape); }
    }
    // long hair / buns behind the head
    // Long hair falls in strands behind the shoulders and ends in soft points (not a flat block).
    if (hairOn && sp.style === 'Long') for (let y = Y + 5; y <= Y + 29; y++) {
      // it flares out a little over the shoulders, then ends in uneven points
      const k = y - Y, flare = k > 14 ? 1 : 0;
      for (let x = -1 - flare; x <= 20 + flare; x++) {
        const end = 25 + ((x * 5 + 7) % 3) + (x > 3 && x < 16 ? 2 : 0) - (x < 0 || x > 19 ? 2 : 0);
        if (k > end) continue;
        const outer = x <= -1 || x >= 20;
        put(g, X + x, y, k === end || outer ? P.h : (x === 0 || x === 19) && k < 20 ? P.J : (x + (k >> 3)) % 4 === 0 ? P.h : P.H);
      }
    }
    if (hairOn && sp.style === 'Bob') for (let y = Y + 5; y < Y + 17; y++) R(g, X - 1, y, 22, 1, y > Y + 14 ? P.h : P.H);
    if (topOn && sp.style === 'Buns') for (const bx of [X + 1, X + 18]) { disc(g, bx, Y + 1, 3.3, (d, a, b) => d > 2.5 ? P.h : a < 0 && b < 0 ? P.J : P.H); R(g, bx - 1, Y + 4, 3, 1, tie); }
    // scarf tail: flows back from the neck over the back shoulder, and flaps a little
    if (sp.scarf && !coat && !sp.cape) {
      // two thin ends trail behind the back shoulder; the arm is drawn over their root
      const sw = [0, 1, 1, 0][t % 4] + (anim === 'attack' ? 2 : 0), d2 = dark(sp.scarf, .22), wv = t % 2;
      line(g, TX + 5, TY + 1, TX + 1, TY + 2, sp.scarf, 2);
      line(g, TX + 1, TY + 2, TX - 4 - sw, TY + 1 + wv, sp.scarf);
      line(g, TX - 4 - sw, TY + 1 + wv, TX - 8 - sw, TY + 3 - wv, sp.scarf);
      line(g, TX + 1, TY + 3, TX - 3 - sw, TY + 5 - wv, d2);
      line(g, TX - 3 - sw, TY + 5 - wv, TX - 6 - sw, TY + 6 + wv, d2);
    }
    // legs + boots
    const legs = LEGS[p.legs], tall = ['greaves', 'rover', 'alchemist', 'mech'].includes(feet.kind);
    legs.forEach((r, y) => [...r].forEach((ch, x) => {
      if (ch === '.') return;
      let c = P[ch];
      if (tall && y >= 6 && (ch === 'N' || ch === 'n')) c = ch === 'n' ? P.b : P.B;
      if (feet.kind === 'shinobi' && y >= 12 && ch === 'B') c = (x + y) % 3 ? P.S : P.B;
      if (feet.kind === 'treads' && y === 15) c = INK;
      put(g, 24 + Math.round(p.bx / 2) + x, 76 + y, c);
    }));
    const lx = 24 + Math.round(p.bx / 2);
    if (feet.kind === 'sabatons') for (const fx of p.legs === 'lunge' ? [lx - 1, lx + 19] : [lx + 6, lx + 14]) { put(g, fx, 90, P.B); put(g, fx, 89, P.T); }
    if (feet.kind === 'mech') for (const fx of [lx + 2, lx + 9]) { R(g, fx, 82, 1, 5, '#c8c8c8'); put(g, fx + 2, 84, '#ffb35c'); }
    if (feet.fam === 'neon' || feet.fam === 'cyber') for (let x = 0; x < 15; x++) if (get(g, lx + x, 90)) put(g, lx + x, 90, feet.T);
    // long coat tails over the upper legs
    if (coat) { const cc = top.kind === 'rover' ? '#8a1e2a' : top.kind === 'shadow' ? '#151824' : '#5a5a32', ce = top.kind === 'shadow' ? '#7a5cff' : dark(cc, .3); for (let y = 0; y < 12; y++) { R(g, TX + 2 - Math.floor(y / 4), TY + 14 + y, 4, 1, y === 11 ? ce : cc); R(g, TX + 12 + Math.floor(y / 4), TY + 14 + y, 4, 1, y === 11 ? ce : dark(cc, .15)); } }
    // back arm
    const bsx = TX + 1, bsy = TY + 3, sleeve = top.sleeve || P.K, fore = top.fore || P.a;
    line(g, bsx, bsy, bsx - 2, bsy + 9, sleeve, 3); line(g, bsx - 2, bsy + 7, bsx - 2, bsy + 9, fore, 3);
    put(g, bsx - 2, bsy + 11, P.S); put(g, bsx - 3, bsy + 11, P.S); put(g, bsx - 1, bsy + 11, P.s);
    const kind = wpn && wpn.kind;
    if (kind === 'fists' || kind === 'arcfist') fist(g, bsx - 2, bsy + 10, wpn, kind);
    if (kind === 'twin') { line(g, bsx - 2, bsy + 11, bsx + 3, bsy + 19, '#3a3458', 2); put(g, bsx + 4, bsy + 20, '#8a6aff'); }
    // torso
    map(g, TORSO, TX, TY, P);
    decorateTorso(g, top, TX, TY, P, sp);
    if (sp.scarf && !coat && !sp.cape) { R(g, TX + 4, TY + 1, 10, 2, sp.scarf); R(g, TX + 4, TY + 1, 10, 1, light(sp.scarf, .3)); }
    if (sp.cape) { R(g, TX + 3, TY + 1, 12, 2, sp.cape); put(g, TX + 4, TY + 2, '#ffc93c'); put(g, TX + 13, TY + 2, '#ffc93c'); }
    if (shd) shield(g, shd, TX - 1, TY + 9, { t });
    if (shd && shd.kind === 'alchemist') { for (const [vx, vc] of [[3, '#a8ff3c'], [7, '#ffd23f'], [12, '#2fb6ff']]) { R(g, TX + vx, TY + 11, 2, 4, vc); put(g, TX + vx, TY + 10, '#c9d3e6'); put(g, TX + vx + 1, TY + 10, '#c9d3e6'); } }
    // ponytail behind the head
    if (hairOn && sp.style === 'Ponytail') map(g, PONY, X - 6, Y + 4 + (p.by > 0 ? 1 : 0), P);
    // front arm + weapon
    const fsx = TX + 15, fsy = TY + 3;
    const arm = () => {
      const hx = fsx + p.hand[0], hy = fsy + p.hand[1];
      line(g, fsx, fsy, hx, hy, sleeve, 3);
      const mx = Math.round((fsx + hx * 2) / 3), my = Math.round((fsy + hy * 2) / 3);
      line(g, mx, my, hx, hy, fore, 3);
      if (wpn && kind !== 'fists' && kind !== 'arcfist') weapon(g, { ...wpn, kind: kind === 'twin' ? 'dagger' : kind }, hx, hy, p.dir[0], p.dir[1]);
      for (const [ax, ay] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0]]) put(g, hx + ax, hy + ay, ay ? P.s : P.S);
      if (kind === 'fists' || kind === 'arcfist') fist(g, hx + 1, hy, wpn, kind);
      return [hx, hy];
    };
    if (p.behind) arm();
    // head
    map(g, SKULL, X, Y, P);
    if (hairOn) {
      if (sp.style === 'Bald') { put(g, X + 6, Y + 3, P.L); put(g, X + 7, Y + 3, P.L); put(g, X + 6, Y + 4, P.L); }
      else if (sp.style === 'Mohawk') {
        // buzzed sides, then a tapered crest that leans back a little
        const buzz = mix(P.S, P.H, .2), speck = mix(P.S, P.H, .38);
        for (let y = 1; y < 10; y++) for (let x = 1; x < 19; x++) if ((x < 7 || x > 12) && get(g, X + x, Y + y) === P.S) put(g, X + x, Y + y, (x * 3 + y * 5) % 6 === 0 ? speck : buzz);
        if (topOn) {
          for (let y = -5; y < 9; y++) { const w = y < -3 ? 2 : y < -1 ? 3 : 4, x0 = X + 8 + (y < -1 ? 1 : 0) - (y < -3 ? 1 : 0); for (let i = 0; i < w; i++) put(g, x0 + i, Y + y, i === 0 ? P.J : i === w - 1 ? P.h : P.H); }
          put(g, X + 8, Y - 6, P.J); put(g, X + 11, Y - 4, P.H); put(g, X + 12, Y - 2, P.h);
        } else R(g, X + 8, Y, 4, 8, P.H);
      }
      else map(g, HAIR[sp.style === 'Spiky' ? 'Spiky' : sp.style === 'Short' || !sp.style ? 'Short' : 'Fringe'], X, Y, P);
      if (sp.style === 'Bob') {
        // chin-length sides that curl in at the bottom
        for (let y = 9; y < 18; y++) { R(g, X - 1, Y + y, 3, 1, y > 15 ? P.h : P.H); R(g, X + 17, Y + y, 3, 1, y > 15 ? P.h : P.H); }
        R(g, X, Y + 18, 3, 1, P.h); R(g, X + 17, Y + 18, 3, 1, P.h); put(g, X + 1, Y + 10, P.J); put(g, X + 18, Y + 10, P.J);
      }
    }
    const hidden = head && FACE_HIDDEN.includes(head.kind);
    if (!hidden) {
      if (!FACES[face]) face = 'normal';
      overlay(g, FACES[face], X, Y, P);
      if (OPEN_EYES.includes(face)) eyes(g, sp.eyeShape || 0, X, Y, P, sp, face);
      if (sp.girl && ['normal', 'fierce', 'hurt', 'sick', 'smile'].includes(face)) { put(g, X + 3, Y + 12, INK); put(g, X + 15, Y + 12, INK); }
      beard(g, sp.beard, X, Y, P, head && head.kind === 'alchemist');
      glasses(g, sp.glasses, X, Y);
    }
    if (head) helmet(g, head, X, Y, P, { t });
    // effects
    const [hx, hy] = [fsx + p.hand[0], fsy + p.hand[1]];
    if (p.smear && !['fists', 'arcfist', 'kunai', 'twin', 'potionstaff', 'staff'].includes(kind)) {
      const c1 = wpn && wpn.g ? wpn.g : '#bfe6ff';
      for (let a = -100; a <= 20; a += 6) { const r = 20, rad = a * Math.PI / 180; put(g, fsx + Math.cos(rad) * r, fsy + Math.sin(rad) * r, a > -20 ? '#ffffff' : c1); put(g, fsx + Math.cos(rad) * (r - 1), fsy + Math.sin(rad) * (r - 1), light(c1, .6)); }
    }
    if (p.smear && (kind === 'kunai' || kind === 'twin')) for (let i = 0; i < 3; i++) line(g, hx + 6, hy - 3 + i * 3, hx + 18 - i * 3, hy - 3 + i * 3, i === 1 ? '#ffffff' : (wpn.g || '#bfe6ff'));
    if (p.punch || (p.smear && (kind === 'fists' || kind === 'arcfist'))) { const c1 = kind === 'arcfist' ? '#ffb35c' : '#ffd23f'; for (let a = 0; a < 360; a += 30) { const rad = a * Math.PI / 180; put(g, hx + 5 + Math.cos(rad) * 5, hy + Math.sin(rad) * 5, c1); } }
    if (p.cast || (p.smear && (kind === 'potionstaff' || kind === 'staff'))) { for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 4 + (i % 2) * 3; put(g, hx + 14 + Math.cos(a) * r, hy + 2 + Math.sin(a) * r, i % 2 ? '#d8ff8a' : '#a8ff3c'); } }
    if (!p.behind) arm();
    return outline(g);
  }

  function decorateTorso(g, top, TX, TY, P, sp) {
    const k = top.kind || 'plain';
    const each = (f) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 18; x++) { const c = get(g, TX + x, TY + y); if (c) f(x, y, c); } };
    if (k === 'mail') each((x, y, c) => { if ((c === P.K || c === P.A) && (x + y) % 2) put(g, TX + x, TY + y, c === P.K ? P.k : P.a); });
    if (k === 'cuirass') { for (let y = 4; y < 11; y++) R(g, TX + 5, TY + y, 8 - (y > 8 ? (y - 8) * 2 : 0), 1, y === 4 ? P.G : P.A); put(g, TX + 8, TY + 7, P.O); put(g, TX + 9, TY + 7, P.O); }
    if (top.fam === 'scav') { line(g, TX + 4, TY + 3, TX + 13, TY + 11, '#e8dcb8'); put(g, TX + 11, TY + 6, P.G); put(g, TX + 6, TY + 9, P.k); }
    if (top.fam === 'diesel') for (const [x, y] of [[2, 3], [15, 3], [5, 12], [12, 12]]) put(g, TX + x, TY + y, P.G);
    if (top.fam === 'cyber' || top.fam === 'neon') { for (let y = 2; y < 12; y++) put(g, TX + 9, TY + y, P.O); if (top.fam === 'neon') { put(g, TX + 1, TY + 3, P.O); put(g, TX + 16, TY + 3, P.O); } }
    if (top.fam === 'mythic') { R(g, TX + 1, TY + 2, 3, 1, P.O); R(g, TX + 14, TY + 2, 3, 1, P.O); }
    if (k === 'rover') { for (let y = 1; y < 11; y++) R(g, TX + 7, TY + y, 4, 1, y < 3 ? P.S : '#f2ede0'); for (const y of [4, 7, 10]) { put(g, TX + 6, TY + y, '#e6c27a'); put(g, TX + 11, TY + y, '#e6c27a'); } }
    if (k === 'ki') { for (let y = 1; y < 8; y++) R(g, TX + 9 - Math.max(0, 4 - Math.floor(y / 2)), TY + y, Math.max(1, 9 - y) , 1, '#1d3a8a'); disc(g, TX + 5, TY + 6, 1.6, d => d > 1 ? '#f2f2f2' : '#1f1f1f'); }
    if (k === 'shinobi') { for (let y = 2; y < 12; y++) { R(g, TX + 3, TY + y, 5, 1, '#4a5a3a'); R(g, TX + 10, TY + y, 5, 1, '#4a5a3a'); } for (const y of [5, 9]) { R(g, TX + 4, TY + y, 3, 2, '#3a4a2e'); R(g, TX + 11, TY + y, 3, 2, '#3a4a2e'); } }
    if (k === 'shadow') for (let y = 2; y < 14; y++) { put(g, TX + 5, TY + y, '#7a5cff'); put(g, TX + 12, TY + y, '#7a5cff'); }
    if (k === 'diver') { disc(g, TX + 9, TY + 7, 2.2, d => d > 1.4 ? '#e6b85a' : '#d8dcc8'); R(g, TX + 1, TY + 1, 16, 2, '#c46a2a'); }
    if (k === 'mech') { for (const y of [7, 10]) R(g, TX + 3, TY + y, 13, 1, '#5a2c16'); disc(g, TX + 13, TY + 4, 1.6, d => d > 1 ? '#7a3e22' : '#ffb35c'); for (const [x, y] of [[2, 3], [15, 3]]) put(g, TX + x, TY + y, '#c88a5a'); }
    if (k === 'alchemist') { line(g, TX + 3, TY + 2, TX + 14, TY + 11, '#5a3a1e', 2); R(g, TX + 12, TY + 4, 3, 3, '#3a3a24'); }
  }

  /* Facial hair frames the mouth instead of covering it: cheeks and lips stay visible. */
  /* Facial hair takes the hair color. When hair and skin are close in tone (blond on fair skin, black on dark skin)
     it is darkened or given a sheen so it still reads. */
  function beardColors(P) {
    let B = P.H;
    const d = lum(B) - lum(P.S);
    if (Math.abs(d) < 55) B = d >= 0 && lum(B) > 150 ? mix(B, '#7a5a3a', .25) : dark(B, .28);
    return { B, b: dark(B, .35), j: lum(B) < 60 ? mix(B, '#8a8aa0', .35) : light(B, .25) };
  }
  function beard(g, kind, X, Y, P, masked = false) {
    if (!kind) return;
    const { B, b, j } = beardColors(P);
    const on = (x, y, c) => { if (get(g, X + x, Y + y)) put(g, X + x, Y + y, c); };
    const skin = (x, y) => { const c = get(g, X + x, Y + y); return c === P.S || c === P.s; };
    if (kind === 1) {
      // stubble: a soft shadow on the upper lip, jaw and chin, with a few darker specks
      const soft = mix(P.S, B, .3), speck = mix(P.S, B, .55);
      const zone = (x, y) => (y === 16 && x >= 8 && x <= 12) || (y === 17 && (x <= 8 || x >= 12) && x >= 3 && x <= 16) || y >= 18;
      for (let y = 16; y < 20; y++) for (let x = 2; x < 18; x++) if (zone(x, y) && skin(x, y)) put(g, X + x, Y + y, (x * 3 + y * 5) % 7 === 0 ? speck : soft);
      return;
    }
    // The mouth moves down one row so the mustache can sit on the upper lip; it is drawn again last so it always shows.
    const mouth = [];
    for (let y = 17; y <= 18; y++) for (let x = 6; x <= 14; x++) if (get(g, X + x, Y + y) === P.m) { mouth.push([x, y + 1]); put(g, X + x, Y + y, P.S); }
    // mustache: a thick bar on the upper lip, tips curving down beside the mouth
    for (let x = 7; x <= 13; x++) on(x, 17, x === 8 || x === 9 ? j : B);
    on(6, 18, b); on(7, 18, B); on(13, 18, B); on(14, 18, b);
    if (kind === 3) { for (let x = 9; x <= 11; x++) { on(x, 19, B); put(g, X + x, Y + 20, x === 10 ? B : b); } put(g, X + 10, Y + 21, b); }
    if (kind === 4) {
      // full beard: sideburns, jaw and chin around the mouth (sideburns stay hidden under a gas mask)
      if (!masked) for (let y = 12; y <= 15; y++) { on(1, y, b); on(2, y, B); on(17, y, B); on(18, y, b); }
      for (const x of [2, 3, 4, 15, 16, 17]) on(x, 16, B);
      for (const x of [3, 4, 5, 6, 14, 15, 16]) on(x, 17, B);
      for (let x = 4; x <= 15; x++) on(x, 18, x === 5 || x === 15 ? j : B);
      for (let x = 5; x <= 14; x++) on(x, 19, x < 7 || x > 12 ? b : x === 8 || x === 11 ? j : B);
      for (let x = 7; x <= 12; x++) put(g, X + x, Y + 20, x === 7 || x === 12 ? b : B);
      for (let x = 8; x <= 11; x++) put(g, X + x, Y + 21, b);
    }
    for (const [x, y] of mouth) put(g, X + x, Y + y, kind === 4 ? '#5a1a1a' : P.m);
  }
  function glasses(g, kind, X, Y) {
    if (!kind) return;
    const arms = (c) => { put(g, X + 2, Y + 12, c); put(g, X + 17, Y + 12, c); put(g, X + 18, Y + 12, c); };
    if (kind === 1) {
      // round: two rings with soft corners, a thin gold rim that shows on every skin tone
      const c = '#c8913f', ring = (x) => { R(g, X + x + 1, Y + 11, 4, 1, c); R(g, X + x + 1, Y + 16, 4, 1, c); R(g, X + x, Y + 12, 1, 4, c); R(g, X + x + 5, Y + 12, 1, 4, c); };
      ring(3); ring(10); put(g, X + 9, Y + 12, c); arms(c); return;
    }
    if (kind === 2) {
      const fr = (x) => { R(g, X + x, Y + 11, 6, 2, INK); R(g, X + x, Y + 16, 6, 1, INK); R(g, X + x, Y + 13, 1, 3, INK); R(g, X + x + 5, Y + 13, 1, 3, INK); };
      fr(3); fr(10); R(g, X + 9, Y + 12, 1, 2, INK); arms(INK);
      put(g, X + 4, Y + 11, '#4a4a66'); put(g, X + 11, Y + 11, '#4a4a66');
      return;
    }
    R(g, X + 3, Y + 12, 6, 4, '#14141c'); R(g, X + 10, Y + 12, 6, 4, '#14141c'); R(g, X + 3, Y + 11, 13, 1, '#14141c');
    R(g, X + 4, Y + 15, 4, 1, '#2a2a3c'); R(g, X + 11, Y + 15, 4, 1, '#2a2a3c');
    put(g, X + 4, Y + 12, '#c8d2e6'); put(g, X + 5, Y + 13, '#7a8498'); put(g, X + 11, Y + 12, '#c8d2e6'); put(g, X + 12, Y + 13, '#7a8498');
    arms('#14141c');
  }

  const SIZE = { idle: 64, attack: 96, hit: 64, victory: 64 };
  /* A sprite strip as a canvas: frames side by side. */
  function strip(sp, anim) {
    const W = SIZE[anim] || 64, base = POSES[anim] || POSES.idle;
    const kp = sp.weapon && KIND_POSES[sp.weapon.kind] && KIND_POSES[sp.weapon.kind][anim];
    const frames = base.map((p, i) => (kp ? { ...p, ...kp[i] } : p));
    const c = document.createElement('canvas'); c.width = W * frames.length; c.height = 96;
    const ctx = c.getContext('2d');
    frames.forEach((p, i) => frame(sp, p, W, i, anim).forEach((row, y) => row.forEach((col, x) => { if (col) { ctx.fillStyle = col; ctx.fillRect(i * W + x, y, 1, 1); } })));
    return { canvas: c, n: frames.length, w: W, h: 96 };
  }
  /* One gear piece on its own, for the backpack and loot pictures. Returns a canvas cropped to the piece. */
  const SLATE = { S: '#5a6478', s: '#454d5e', L: '#6a7488' };
  function icon(slot, pc) {
    const g = blank(48, 48);
    if (slot === 'weapon') {
      const k = pc.kind;
      if (k === 'fists' || k === 'arcfist') { for (const [x, y] of [[14, 30], [26, 22]]) { line(g, x - 6, y + 8, x, y, '#5a6478', 3); fist(g, x + 1, y, pc, k); } }
      else if (k === 'twin') { weapon(g, { ...pc, kind: 'dagger' }, 15, 34, 1, -1.3); weapon(g, { ...pc, kind: 'dagger' }, 31, 34, -1, -1.3); }
      else weapon(g, pc, 10, 38, 1, -1.1);
    } else if (slot === 'helmet') {
      if (pc.kind !== 'crown') map(g, SKULL, 14, 14, SLATE);
      helmet(g, pc, 14, 14, SLATE, { t: 0 });
    } else if (slot === 'armor') {
      const P = { ...SLATE, ...pc };
      if (['rover', 'shadow', 'alchemist'].includes(pc.kind)) { const cc = pc.kind === 'rover' ? '#8a1e2a' : pc.kind === 'shadow' ? '#151824' : '#5a5a32'; for (let y = 0; y < 8; y++) { R(g, 17 - Math.floor(y / 4), 24 + y, 4, 1, cc); R(g, 27 + Math.floor(y / 4), 24 + y, 4, 1, dark(cc, .15)); } }
      const sl = pc.sleeve || P.K, fo = pc.fore || P.a;
      for (const [x0, x1] of [[16, 13], [30, 33]]) { line(g, x0, 13, x1, 21, sl, 3); line(g, x1, 19, x1, 22, fo, 3); }
      map(g, TORSO, 15, 10, P);
      decorateTorso(g, pc, 15, 10, P, {});
      if (pc.kind === 'plain') R(g, 19, 11, 10, 2, '#ff7a18');
    } else if (slot === 'shield') {
      if (pc.kind === 'ki') { R(g, 16, 20, 14, 8, '#1d3a8a'); R(g, 16, 20, 14, 2, '#2f6fff'); R(g, 16, 26, 14, 1, '#122a66'); R(g, 21, 22, 4, 3, '#ffd23f'); }
      else if (pc.kind === 'alchemist') { R(g, 12, 26, 24, 3, '#5a3a1e'); for (const [vx, vc] of [[14, '#a8ff3c'], [21, '#ffd23f'], [28, '#2fb6ff']]) { R(g, vx, 18, 4, 8, vc); R(g, vx, 18, 4, 2, light(vc, .4)); R(g, vx + 1, 16, 2, 2, '#c9d3e6'); } }
      else shield(g, pc, 25, 24, { t: 1 });
    } else if (slot === 'boots') {
      const B = { ...SLATE, B: pc.B, b: pc.b, T: pc.T, N: pc.B, n: pc.b }, tall = ['greaves', 'rover', 'alchemist', 'mech'].includes(pc.kind);
      LEGS.stand.forEach((r, y) => { if (y < (tall ? 5 : 9)) return; [...r].forEach((ch, x) => { if (ch === '.') return; let c = B[ch]; if (pc.kind === 'shinobi' && y >= 12 && ch === 'B') c = (x + y) % 3 ? '#e0b48a' : pc.B; if (pc.kind === 'treads' && y === 15) c = INK; put(g, 17 + x, 20 + y, c); }); });
      if (pc.kind === 'sabatons') for (const fx of [23, 31]) { put(g, fx, 34, pc.B); put(g, fx, 33, pc.T); }
      if (pc.kind === 'mech') for (const fx of [19, 26]) { R(g, fx, 26, 1, 5, '#c8c8c8'); put(g, fx + 2, 28, '#ffb35c'); }
      if (pc.fam === 'neon' || pc.fam === 'cyber') for (let x = 0; x < 15; x++) if (get(g, 17 + x, 34)) put(g, 17 + x, 34, pc.T);
    }
    const o = outline(g);
    let x0 = 48, y0 = 48, x1 = 0, y1 = 0;
    o.forEach((row, y) => row.forEach((c, x) => { if (c) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
    const w = Math.max(1, x1 - x0 + 1), h = Math.max(1, y1 - y0 + 1), side = Math.max(w, h) + 2;
    const c = document.createElement('canvas'); c.width = side; c.height = side;
    const ctx = c.getContext('2d'), ox = Math.floor((side - w) / 2) - x0, oy = Math.floor((side - h) / 2) - y0;
    o.forEach((row, y) => row.forEach((col, x) => { if (col) { ctx.fillStyle = col; ctx.fillRect(x + ox, y + oy, 1, 1); } }));
    return c;
  }
  /* A still head-and-shoulders picture (first idle frame, cropped) for the look option buttons. */
  function portrait(sp, [cx, cy, cw, ch] = [10, 32, 44, 44]) {
    const f = frame(sp, POSES.idle[0], 64, 0, 'idle');
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const ctx = c.getContext('2d');
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const col = f[cy + y] && f[cy + y][cx + x]; if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); } }
    return c;
  }
  return { strip, icon, portrait, dark, light };
})();
