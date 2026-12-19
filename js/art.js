/* QuestFit — pixel-style SVG art: the anime hero, gear in 5 material families, special sets, pets and enemies */
'use strict';

const Art = (() => {
  const METAL = { common: '#9aa3b2', rare: '#3b82f6', epic: '#a855f7', legendary: '#f5b301' };
  const r = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;

  /* ================= gear: materials & families ================= */
  /* c = main, d = dark, l = light, a = accent (patina, rust, glowing seam, neon, ember…) */
  const MATS = [
    { c: '#a87444', d: '#6b4423', l: '#d0a070', a: '#e6c27a' },  // Wooden
    { c: '#8a5a34', d: '#553419', l: '#b8865a', a: '#d4b06a' },  // Leather
    { c: '#c47a3a', d: '#7a4a1e', l: '#eaa56a', a: '#4fd1c5' },  // Bronze (green patina)
    { c: '#7d8592', d: '#474d57', l: '#aeb6c2', a: '#b5542a' },  // Iron (rust)
    { c: '#c3cbd8', d: '#76808f', l: '#eef2f8', a: '#2fb6ff' },  // Steel (cyan seam)
    { c: '#dfe5ee', d: '#97a1b0', l: '#ffffff', a: '#8fd8ff' },  // Silver
    { c: '#33456b', d: '#1b2742', l: '#5f78b0', a: '#2fffd0' },  // Mythril (neon teal)
    { c: '#2a2238', d: '#140f20', l: '#4a3d66', a: '#c04aff' },  // Obsidian (neon purple)
    { c: '#e8dcc0', d: '#a8987a', l: '#fffaf0', a: '#ff6a2a' },  // Dragonbone (ember)
    { c: '#f4e2a0', d: '#c69a32', l: '#fffbe8', a: '#7ae8ff' },  // Celestial
  ];
  const FAM = ['scav', 'scav', 'diesel', 'diesel', 'cyber', 'cyber', 'neon', 'neon', 'mythic', 'mythic'];
  const GEM = { common: '#cbd5e1', rare: '#3b82f6', epic: '#c026d3', legendary: '#f59e0b' };
  const tierOf = (it) => Math.max(0, Math.min(9, it.tier || 0));
  const pal = (it) => MATS[tierOf(it)];
  const fam = (it) => FAM[tierOf(it)];
  const baseName = (it) => it.base || SLOTS[it.slot].bases.find(b => it.name.split(' ').includes(b)) || SLOTS[it.slot].bases[0];
  const rivet = (x, y, P) => r(x, y, 1, 1, P.l) ;
  const glowRect = (x, y, w, h, c) => r(x, y, w, h, c) + r(x - 1, y - 1, w + 2, h + 2, c, 'opacity=".25"');
  function fxColor(it) {
    if (it.unique && UNIQUES[it.unique]) return UNIQUES[it.unique].color;
    const e = (it.effects || [])[0];
    return e ? EFFECTS[e.id].color : null;
  }
  /* Premium effect look: a very soft aura, plus a light sweep that glides across the metal now and then.
     Unique powers also get a few slow floating particles. */
  let fxSeq = 0;
  function fx(it, inner, sparkAt) {
    const c = fxColor(it);
    if (!c) return inner;
    const id = 'fx' + (++fxSeq);
    let sp = '';
    if (it.unique && sparkAt) sparkAt.forEach(([x, y], i) => { sp += `<rect class="spark" x="${x}" y="${y}" width="1.5" height="1.5" fill="${c}" style="animation-delay:${i * 0.9}s"/>`; });
    return `<g class="fx ${it.unique ? 'fx-unique' : ''}" style="--fx:${c}">${inner}
      <clipPath id="${id}">${inner.replace(/<g[^>]*>|<\/g>/g, '').replace(/<clipPath[\s\S]*?<\/clipPath>/g, '')}</clipPath>
      <g clip-path="url(#${id})"><rect class="fx-sweep" x="-30" y="-10" width="7" height="110" fill="${c}" style="animation-delay:${(fxSeq % 5) * 0.7}s"/><rect class="fx-sweep thin" x="-24" y="-10" width="2" height="110" fill="#fff" style="animation-delay:${(fxSeq % 5) * 0.7}s"/></g></g>${sp}`;
  }

  /* ---------- weapons (drawn upright at the hero's right hand; grip around x51, y50-56) ---------- */
  function weaponBody(it) {
    const P = pal(it), F = fam(it), gem = GEM[it.rarity], b = baseName(it);
    const grip = (c) => r(49, 50, 4, 6, c) + r(48, 56, 6, 2, gem);
    const wraps = F === 'scav' ? r(49, 51, 4, 1, '#e8dcb8') + r(49, 54, 4, 1, '#e8dcb8') : '';
    let s = '';
    if (b === 'Axe') {
      const head = F === 'neon' ? P.d : P.c;
      s += r(50, 14, 3, 42, F === 'scav' ? '#6b4423' : P.d) + `<path d="M53 15 L62 11 L63 29 L53 25 Z" fill="${head}"/><path d="M50 17 L45 20 L50 23 Z" fill="${P.d}"/>`;
      if (F === 'scav') s += r(50, 24, 3, 1, '#e8dcb8') + r(50, 27, 3, 1, '#e8dcb8') + r(58, 15, 1, 1, P.d) + r(60, 22, 1, 2, P.d);
      if (F === 'diesel') s += rivet(55, 17, P) + rivet(55, 23, P) + rivet(60, 14, P) + r(57, 20, 2, 2, P.a) + r(62, 12, 1, 17, P.l);
      if (F === 'cyber') s += r(62, 12, 1, 17, P.a) + r(54, 19, 6, 1, P.d) + r(61, 12, 2, 2, '#fff');
      if (F === 'neon') s += glowRect(62, 12, 1, 17, P.a) + r(55, 18, 3, 3, P.a);
      if (F === 'mythic') s += `<path d="M53 15 L62 11 L63 13 L53 17 Z" fill="${P.d}"/>` + r(56, 18, 3, 3, P.a) + r(62, 12, 1, 17, P.l);
      s += r(50, 50, 3, 6, F === 'scav' ? '#6b4423' : P.d) + r(49, 56, 5, 2, gem);
    } else if (b === 'Hammer') {
      s += r(50, 20, 3, 36, F === 'scav' ? '#6b4423' : P.d) + r(46, 9, 17, 11, F === 'neon' ? P.d : P.c) + r(46, 9, 17, 2, P.l, 'opacity=".6"');
      if (F === 'scav') s += r(46, 13, 17, 1, P.d) + r(46, 16, 17, 1, P.d) + r(48, 9, 1, 11, '#e8dcb8') + r(60, 9, 1, 11, '#e8dcb8');
      if (F === 'diesel') s += rivet(47, 12, P) + rivet(61, 12, P) + rivet(47, 17, P) + rivet(61, 17, P) + `<circle cx="54.5" cy="14.5" r="2.5" fill="${P.d}"/><circle cx="54.5" cy="14.5" r="1.2" fill="${P.a}"/>`;
      if (F === 'cyber') s += r(46, 15, 17, 1, P.a) + r(53, 11, 3, 7, P.d) + r(54, 13, 1, 3, P.a);
      if (F === 'neon') s += glowRect(46, 14, 17, 1, P.a) + glowRect(53, 10, 3, 9, P.a);
      if (F === 'mythic') s += r(46, 9, 17, 1, P.d) + r(46, 19, 17, 1, P.d) + `<path d="M54.5 11 L57 14.5 L54.5 18 L52 14.5 Z" fill="${P.a}"/>`;
      s += r(49, 56, 5, 2, gem);
    } else if (b === 'Blade') {
      const bc = F === 'neon' ? P.a : P.c;
      s += `<path d="M50 48 Q46 30 55 10 L57 11 Q52 30 53 48 Z" fill="${bc}"/><path d="M52 47 Q49 30 56 11 L57 11 Q52 30 53 47 Z" fill="#fff" opacity="${F === 'neon' ? '.9' : '.4'}"/>`;
      if (F === 'neon') s += `<path d="M50 48 Q46 30 55 10 L57 11 Q52 30 53 48 Z" fill="${P.a}" opacity=".25" transform="translate(-.6 0) scale(1.02 1)"/>`;
      if (F === 'diesel') s += r(51, 36, 1, 1, P.l) + r(52, 28, 1, 1, P.l) + r(50, 41, 2, 1, P.a);
      if (F === 'cyber') s += `<path d="M53 47 Q49 30 56.5 11" stroke="${P.a}" stroke-width=".8" fill="none"/>`;
      if (F === 'mythic') s += r(51, 30, 1, 1, P.a) + r(52, 24, 1, 1, P.a) + r(53, 18, 1, 1, P.a);
      s += r(46, 47, 10, 3, F === 'mythic' ? P.d : F === 'scav' ? '#6b4423' : P.d) + grip(F === 'neon' ? '#140f20' : '#3f2a17') + wraps;
    } else {
      const bc = F === 'neon' ? P.a : P.c;
      s += r(49, 15, 4, 33, bc) + `<path d="M49 15 L51 11 L53 15 Z" fill="${bc}"/>` + r(50, 15, 2, 33, '#fff', `opacity="${F === 'neon' ? '.85' : '.35'}"`);
      if (F === 'scav') s += r(49, 22, 1, 2, P.d) + r(52, 33, 1, 2, P.d) + r(49, 40, 4, 1, P.d);
      if (F === 'diesel') s += rivet(51, 44, P) + rivet(51, 40, P) + r(49, 30, 1, 3, P.a) + r(52, 21, 1, 2, P.a);
      if (F === 'cyber') s += r(52, 16, 1, 31, P.a) + r(49, 44, 4, 1, P.d);
      if (F === 'neon') s += r(48, 15, 6, 33, P.a, 'opacity=".22"');
      if (F === 'mythic') s += r(50, 20, 2, 1, P.a) + r(50, 28, 2, 1, P.a) + r(50, 36, 2, 1, P.a);
      s += r(45, 47, 12, 3, F === 'mythic' ? P.d : F === 'cyber' ? P.d : F === 'scav' ? '#6b4423' : P.d) + (F === 'mythic' ? r(44, 46, 2, 2, P.a) + r(56, 46, 2, 2, P.a) : '') + grip('#5b3a1e') + wraps;
    }
    return s;
  }

  /* ---------- helmets (anime head: x22-42, y13-34) ---------- */
  function helmetBody(it) {
    const P = pal(it), F = fam(it), gem = GEM[it.rarity], b = baseName(it), glow = fxColor(it) || P.a;
    let s = '';
    if (b === 'Hood') {
      const cloth = F === 'scav' ? P.c : F === 'neon' ? P.d : P.c;
      s += r(20, 8, 24, 10, cloth) + r(19, 16, 4, 20, cloth) + r(41, 16, 4, 20, cloth) + r(23, 15, 18, 3, '#000', 'opacity=".3"') + `<path d="M28 8 L32 2 L36 8 Z" fill="${cloth}"/>` + r(19, 35, 26, 2, gem);
      if (F === 'scav') s += r(22, 10, 4, 3, P.l) + r(22, 10, 1, 1, P.d) + r(25, 12, 1, 1, P.d) + r(38, 20, 3, 4, P.d) + r(19, 24, 4, 1, P.d);
      if (F === 'diesel') s += rivet(21, 18, P) + rivet(42, 18, P) + r(20, 33, 25, 1, P.a);
      if (F === 'cyber') s += r(20, 13, 24, 1, P.a) + r(30, 4, 4, 1, P.l);
      if (F === 'neon') s += glowRect(20, 13, 24, 1, P.a) + glowRect(19, 34, 26, 1, P.a);
      if (F === 'mythic') s += `<path d="M21 10 L17 3 L24 8 Z M43 10 L47 3 L40 8 Z" fill="${P.d}"/>` + r(31, 9, 2, 2, P.a);
    } else if (b === 'Visor') {
      s += r(21, 9, 22, 11, P.c) + r(21, 19, 3, 12, P.c) + r(40, 19, 3, 12, P.c) + r(24, 19, 16, 12, P.d) + r(21, 9, 22, 2, '#fff', 'opacity=".3"');
      if (F === 'scav') s += r(24, 21, 6, 4, '#3a2a1a') + r(34, 21, 6, 4, '#3a2a1a') + `<circle cx="27" cy="23" r="1.6" fill="#8fd8ff"/><circle cx="37" cy="23" r="1.6" fill="#8fd8ff"/>` + r(30, 22, 4, 1, '#3a2a1a') + r(24, 27, 16, 4, P.l);
      else if (F === 'diesel') s += `<circle cx="32" cy="24" r="5" fill="${P.d}"/><circle cx="32" cy="24" r="4" fill="${P.l}"/><circle cx="32" cy="24" r="3" fill="#123a5a"/><rect x="30" y="22" width="1" height="1" fill="#fff"/>` + rivet(32, 19, P) + rivet(27, 24, P) + rivet(37, 24, P) + rivet(32, 29, P) + r(21, 13, 1, 1, P.l) + r(42, 13, 1, 1, P.l);
      else if (F === 'neon') s += glowRect(24, 23, 16, 3, P.a) + r(31, 4, 2, 6, P.a);
      else s += r(25, 23, 14, 2, glow) + r(31, 4, 2, 6, gem);
    } else if (b === 'Crown') {
      if (F === 'scav') s += `<path d="M22 14 L23 7 L26 11 L29 6 L32 10 L35 6 L38 11 L41 7 L42 14 Z" fill="#6b8a3a"/>` + r(22, 13, 20, 2, P.c) + r(27, 9, 2, 2, '#e04a4a') + r(36, 9, 2, 2, '#e04a4a');
      else s += `<path d="M22 14 L22 5 L26 10 L32 3 L38 10 L42 5 L42 14 Z" fill="${F === 'neon' ? P.d : P.c}" stroke="${F === 'neon' ? P.a : P.d}" stroke-width="1"/>` + r(31, 8, 2, 2, gem) + r(24, 10, 2, 2, F === 'neon' ? P.a : gem) + r(38, 10, 2, 2, F === 'neon' ? P.a : gem);
      if (F === 'mythic') s += r(31, 1, 2, 2, P.a);
    } else {
      s += r(21, 9, 22, 10, P.c) + r(21, 19, 3, 11, P.c) + r(40, 19, 3, 11, P.c) + r(21, 18, 22, 2, P.d) + r(21, 9, 22, 2, '#fff', 'opacity=".3"');
      if (F === 'scav') s += r(21, 9, 22, 10, P.c) + r(24, 14, 6, 3, '#3a2a1a') + r(34, 14, 6, 3, '#3a2a1a') + `<circle cx="27" cy="15.5" r="1.3" fill="#8fd8ff"/><circle cx="37" cy="15.5" r="1.3" fill="#8fd8ff"/>` + r(21, 15, 3, 1, '#3a2a1a') + r(40, 15, 3, 1, '#3a2a1a') + r(26, 10, 2, 1, P.d) + r(36, 11, 1, 2, P.d);
      if (F === 'diesel') s += r(31, 9, 2, 10, P.d) + rivet(23, 11, P) + rivet(40, 11, P) + rivet(23, 16, P) + rivet(40, 16, P) + r(35, 12, 2, 2, P.a) + `<circle cx="22" cy="24" r="1.5" fill="${P.d}"/><circle cx="42" cy="24" r="1.5" fill="${P.d}"/>`;
      if (F === 'cyber') s += r(21, 15, 22, 1, P.d) + r(21, 16, 22, 1, P.a) + r(31, 9, 2, 6, P.d) + r(30, 5, 4, 4, P.l);
      if (F === 'neon') s += glowRect(21, 16, 22, 1, P.a) + glowRect(31, 5, 2, 4, P.a) + r(22, 20, 1, 9, P.a);
      if (F === 'mythic') s += `<path d="M21 12 L15 4 L19 12 Z M43 12 L49 4 L45 12 Z" fill="${P.l}"/>` + r(21, 12, 22, 1, P.d) + `<path d="M32 9 L34 12 L32 15 L30 12 Z" fill="${P.a}"/>`;
      else if (F !== 'neon' && F !== 'scav') s += r(31, 4, 2, 6, gem);
      if (it.rarity === 'legendary' && F !== 'mythic') s += r(29, 1, 6, 3, gem);
    }
    return s;
  }

  /* ---------- armor (body x22-42, y36-57, arms x17-22 / x42-47) ---------- */
  function armorBody(it, skin) {
    const P = pal(it), F = fam(it), gem = GEM[it.rarity], b = baseName(it), em = fxColor(it) || P.a;
    const sleeves = (c) => r(17, 40, 5, 11, c) + r(42, 40, 5, 11, c);
    let s = '';
    if (b === 'Tunic') {
      s += r(22, 36, 20, 21, P.c) + `<path d="M29 36 L32 41 L35 36 Z" fill="${skin}"/>` + r(22, 50, 20, 2, gem) + sleeves(P.d);
      if (F === 'scav') s += `<path d="M22 52 L21 66 L24 63 L26 67 L28 60 L22 56 Z M42 52 L43 66 L40 63 L38 67 L36 60 L42 56 Z" fill="${P.c}"/>` + r(25, 42, 4, 4, P.l) + r(25, 42, 1, 1, P.d) + r(28, 45, 1, 1, P.d) + r(17, 44, 5, 2, '#e8e2d0');
    } else if (b === 'Mail') {
      s += r(22, 36, 20, 21, P.c);
      for (let y = 38; y < 52; y += 3) for (let x = 23 + ((y / 3) % 2); x < 41; x += 3) s += r(x, y, 1, 1, P.d);
      s += r(19, 35, 6, 5, P.d) + r(39, 35, 6, 5, P.d) + sleeves(P.d);
    } else if (b === 'Cuirass') {
      s += r(22, 36, 20, 21, P.c) + r(18, 34, 8, 7, P.d) + r(38, 34, 8, 7, P.d) + r(18, 34, 8, 2, gem) + r(38, 34, 8, 2, gem) + sleeves(P.d);
      s += `<circle cx="32" cy="44" r="4" fill="${P.d}"/><circle cx="32" cy="44" r="2.5" fill="${em}"/>`;
    } else {
      s += r(22, 36, 20, 21, P.c) + r(19, 35, 7, 6, P.d) + r(38, 35, 7, 6, P.d) + r(27, 39, 10, 2, '#fff', 'opacity=".35"') + r(31, 41, 2, 10, P.d) + sleeves(P.d);
    }
    // family construction
    if (F === 'scav' && b !== 'Tunic') s += `<path d="M22 37 L24 37 L42 51 L42 53 Z" fill="${P.d}"/>` + r(34, 45, 2, 2, '#c9a86a') + r(17, 44, 5, 2, '#e8e2d0') + r(36, 39, 4, 4, P.l);
    if (F === 'diesel') {
      for (let x = 23; x < 42; x += 4) s += rivet(x, 37, P) + rivet(x, 52, P);
      s += r(35, 46, 2, 2, P.a) + r(24, 42, 1, 1, P.a) + `<circle cx="27" cy="45" r="2.5" fill="${P.d}"/><circle cx="27" cy="45" r="1.5" fill="${P.l}"/><rect x="27" y="44" width="1" height="1.5" fill="#1a1a1a"/>` + r(38, 40, 2, 8, P.d) + r(37, 41, 1, 1, P.l);
    }
    if (F === 'cyber') s += r(22, 45, 20, 1, P.d) + r(26, 48, 12, 1, P.a) + r(19, 35, 7, 1, P.l) + r(38, 35, 7, 1, P.l) + r(18, 46, 3, 1, P.a) + r(43, 46, 3, 1, P.a);
    if (F === 'neon') s += glowRect(23, 39, 1, 12, P.a) + glowRect(40, 39, 1, 12, P.a) + glowRect(26, 52, 12, 1, P.a) + `<circle cx="32" cy="44" r="4" fill="${P.a}" opacity=".3"/><circle cx="32" cy="44" r="2" fill="${P.a}"/>` + r(17, 45, 5, 1, P.a);
    if (F === 'mythic') s += r(24, 39, 16, 1, P.l) + r(24, 43, 16, 1, P.d) + r(24, 47, 16, 1, P.l) + `<path d="M32 40 L35 44 L32 48 L29 44 Z" fill="${P.a}"/>` + r(18, 36, 2, 2, P.a) + r(44, 36, 2, 2, P.a);
    s += r(22, 53, 20, 4, F === 'neon' ? '#140f20' : '#4a2a12') + r(30, 53, 4, 4, F === 'neon' ? P.a : '#ff9a3c');
    return s;
  }

  /* ---------- shields (left hand, x6-23, y35-59) ---------- */
  function shieldBody(it) {
    const P = pal(it), F = fam(it), gem = GEM[it.rarity], b = baseName(it), em = fxColor(it) || P.d;
    const face = F === 'neon' ? P.d : P.c;
    let s = '';
    if (b === 'Buckler') s += `<circle cx="15" cy="48" r="8" fill="${P.d}"/><circle cx="15" cy="48" r="6.5" fill="${face}"/><circle cx="15" cy="48" r="2.5" fill="${gem}"/>`;
    else if (b === 'Aegis') s += `<path d="M7 39 L23 39 L23 50 L15 59 L7 50 Z" fill="${P.d}"/><path d="M8.5 40.5 L21.5 40.5 L21.5 49.5 L15 57 L8.5 49.5 Z" fill="${face}"/><path d="M15 43 L18 47 L15 52 L12 47 Z" fill="${em}"/>`;
    else if (b === 'Bulwark') s += r(6, 35, 16, 24, P.d) + r(7, 36, 14, 22, face) + r(12, 42, 4, 10, em) + r(10, 45, 8, 3, em);
    else s += r(9, 40, 12, 16, P.d) + r(10, 41, 10, 14, face) + r(14, 43, 2, 10, em) + r(11, 47, 8, 2, em) + r(14, 47, 2, 2, gem);
    if (F === 'scav') s += r(11, 40, 1, 16, P.d) + r(17, 40, 1, 16, P.d) + r(8, 44, 14, 1, '#c9a86a') + r(8, 52, 14, 1, '#c9a86a');
    if (F === 'diesel') s += rivet(8, 38, P) + rivet(20, 38, P) + rivet(8, 55, P) + rivet(20, 55, P) + r(17, 42, 2, 2, P.a) + `<circle cx="15" cy="48" r="3" fill="none" stroke="${P.l}" stroke-width=".8"/>`;
    if (F === 'cyber') s += `<circle cx="15" cy="48" r="5" fill="none" stroke="${P.a}" stroke-width=".8"/>` + r(9, 41, 12, 1, P.l);
    if (F === 'neon') s += `<circle cx="15" cy="48" r="9" fill="${P.a}" opacity=".18"/><circle cx="15" cy="48" r="6" fill="none" stroke="${P.a}" stroke-width="1"/>` + r(14, 42, 2, 12, P.a);
    if (F === 'mythic') s += `<circle cx="15" cy="48" r="3" fill="${P.a}"/>` + r(14, 41, 2, 3, P.d) + r(14, 52, 2, 3, P.d) + r(9, 47, 3, 2, P.d) + r(18, 47, 3, 2, P.d);
    return s;
  }

  /* ---------- boots (y60-74) ---------- */
  function bootsBody(it) {
    const P = pal(it), F = fam(it), gem = GEM[it.rarity], b = baseName(it);
    let s = '';
    if (b === 'Greaves') s += r(24, 60, 7, 14, P.c) + r(33, 60, 7, 14, P.c) + r(24, 62, 7, 2, gem) + r(33, 62, 7, 2, gem) + r(23, 72, 8, 2, P.d) + r(33, 72, 8, 2, P.d);
    else if (b === 'Sabatons') s += r(23, 66, 8, 8, P.c) + r(33, 66, 8, 8, P.c) + r(20, 71, 4, 3, P.c) + r(40, 71, 4, 3, P.c) + r(23, 68, 8, 1, P.d) + r(33, 68, 8, 1, P.d) + r(25, 66, 2, 2, gem) + r(37, 66, 2, 2, gem);
    else if (b === 'Treads') s += r(23, 66, 8, 8, P.c) + r(33, 66, 8, 8, P.c) + r(23, 72, 8, 2, P.d) + r(33, 72, 8, 2, P.d) + r(23, 68, 8, 1, gem) + r(33, 68, 8, 1, gem);
    else s += r(23, 67, 8, 7, P.c) + r(33, 67, 8, 7, P.c) + r(23, 72, 8, 2, P.d) + r(33, 72, 8, 2, P.d) + r(23, 67, 8, 1, gem) + r(33, 67, 8, 1, gem);
    if (F === 'scav') s += r(23, 69, 8, 1, '#e8dcb8') + r(33, 69, 8, 1, '#e8dcb8') + r(24, 64, 6, 1, '#e8dcb8') + r(34, 64, 6, 1, '#e8dcb8');
    if (F === 'diesel') s += rivet(24, 70, P) + rivet(29, 70, P) + rivet(34, 70, P) + rivet(39, 70, P) + r(26, 68, 3, 2, '#c9a86a') + r(36, 68, 3, 2, '#c9a86a');
    if (F === 'cyber') s += r(23, 73, 8, 1, P.a) + r(33, 73, 8, 1, P.a);
    if (F === 'neon') s += glowRect(23, 73, 8, 1, P.a) + glowRect(33, 73, 8, 1, P.a) + r(29, 67, 1, 5, P.a) + r(39, 67, 1, 5, P.a);
    if (F === 'mythic') s += r(23, 66, 8, 1, P.d) + r(33, 66, 8, 1, P.d) + r(26, 69, 2, 2, P.a) + r(36, 69, 2, 2, P.a);
    if ((it.effects || []).some(e => e.id === 'combo')) s += `<path d="M23 66 L17 62 L19 66 L16 66 L22 69 Z M41 66 L47 62 L45 66 L48 66 L42 69 Z" fill="#f8fafc" opacity=".9"/>`;
    return s;
  }

  /* ================= special sets ================= */
  const SET_DRAW = {
    rover: {
      weapon: () => `<path d="M50 48 Q44 30 51 12 L54 13 Q48 30 53 48 Z" fill="#d9e2ee"/><path d="M52 47 Q47 30 53 13 L54 13 Q48 30 53 47 Z" fill="#fff" opacity=".6"/>` + `<path d="M45 46 Q51 51 57 46 L57 49 Q51 54 45 49 Z" fill="#e6c27a"/>` + r(49, 50, 4, 6, '#5b3a1e') + r(48, 56, 6, 2, '#e6c27a'),
      helmet: () => `<path d="M14 17 Q32 12 50 17 L47 19 Q32 15 17 19 Z" fill="#1c1410"/>` + `<path d="M20 16 L22 6 Q32 1 42 6 L44 16 Z" fill="#2a1e14"/>` + r(21, 13, 22, 2, '#e6c27a') + `<path d="M30 7 L34 11 M34 7 L30 11" stroke="#f2f2f2" stroke-width="1"/>` + r(31.5, 8.5, 1, 1, '#f2f2f2'),
      armor: (skin) => r(22, 36, 20, 21, '#f2ede0') + `<path d="M29 36 L32 42 L35 36 Z" fill="${skin}"/>` + `<path d="M22 36 L28 36 L27 66 L21 70 L18 52 Z M42 36 L36 36 L37 66 L43 70 L46 52 Z" fill="#8a1e2a"/>` + r(17, 40, 5, 11, '#8a1e2a') + r(42, 40, 5, 11, '#8a1e2a') + r(17, 40, 5, 1, '#e6c27a') + r(42, 40, 5, 1, '#e6c27a') + r(22, 36, 6, 1, '#e6c27a') + r(36, 36, 6, 1, '#e6c27a') + r(22, 52, 20, 4, '#d8b04a') + `<path d="M36 55 L40 62 L37 62 L35 57 Z" fill="#d8b04a"/>` + r(30, 52, 4, 4, '#8a1e2a'),
      shield: () => `<circle cx="15" cy="48" r="8" fill="#6b4423"/><circle cx="15" cy="48" r="5" fill="none" stroke="#a87444" stroke-width="2"/><circle cx="15" cy="48" r="1.6" fill="#e6c27a"/>` + r(14, 39, 2, 18, '#a87444') + r(6, 47, 18, 2, '#a87444'),
      boots: () => r(23, 62, 8, 12, '#1c1410') + r(33, 62, 8, 12, '#1c1410') + r(22, 61, 10, 2, '#3a2a1a') + r(32, 61, 10, 2, '#3a2a1a') + r(26, 68, 2, 2, '#e6c27a') + r(36, 68, 2, 2, '#e6c27a'),
    },
    ki: {
      weapon: () => r(46, 48, 9, 9, '#c0392b') + r(47, 49, 7, 3, '#ffd23f') + r(45, 47, 11, 11, '#ffd23f', 'opacity=".25"') + r(46, 52, 9, 1, '#7a1a12'),
      helmet: () => r(21, 15, 22, 3, '#f2f2f2') + r(21, 15, 22, 1, '#ffffff') + `<path d="M21 16 L15 20 L17 22 L22 18 Z M21 17 L14 25 L17 26 L22 19 Z" fill="#f2f2f2"/>` + r(30, 15, 4, 3, '#e33b3b'),
      armor: (skin) => r(22, 36, 20, 21, '#d93a2a') + `<path d="M27 36 L32 45 L37 36 Z" fill="#1d3a8a"/>` + r(17, 40, 5, 6, '#d93a2a') + r(42, 40, 5, 6, '#d93a2a') + r(17, 46, 5, 5, skin) + r(42, 46, 5, 5, skin) + r(22, 52, 20, 3, '#1f1f1f') + `<path d="M30 54 L28 61 L31 61 L32 55 Z M34 54 L36 61 L33 61 L32 55 Z" fill="#1f1f1f"/>` + r(25, 39, 2, 12, '#a82a1c') + r(37, 39, 2, 12, '#a82a1c'),
      shield: () => r(16, 45, 6, 4, '#1d3a8a') + r(16, 46, 6, 1, '#2f6fff') + r(14, 44, 10, 6, '#ffd23f', 'opacity=".22"'),
      boots: () => r(23, 66, 8, 8, '#1d3a8a') + r(33, 66, 8, 8, '#1d3a8a') + r(23, 66, 8, 2, '#e33b3b') + r(33, 66, 8, 2, '#e33b3b') + r(23, 72, 8, 2, '#f2f2f2') + r(33, 72, 8, 2, '#f2f2f2'),
    },
    shinobi: {
      weapon: () => `<path d="M51 26 L54 40 L48 40 Z" fill="#c3cbd8"/>` + r(50, 33, 1, 7, '#fff', 'opacity=".6"') + r(49, 40, 4, 10, '#2a2a2a') + r(49, 42, 4, 1, '#c33') + r(49, 46, 4, 1, '#c33') + `<circle cx="51" cy="52" r="2.2" fill="none" stroke="#c3cbd8" stroke-width="1.2"/>`,
      helmet: () => r(21, 14, 22, 4, '#1f2a44') + r(26, 14, 12, 4, '#b8c2d4') + r(26, 14, 12, 1, '#eef2f8') + `<path d="M32 15 Q35 15.5 34 17 Q32 18 31 16.5 Q30.5 15 32 15 Z" fill="#3a4a6a"/>` + `<path d="M21 15 L15 21 L18 22 L22 17 Z M21 16 L16 26 L19 26 L22 18 Z" fill="#1f2a44"/>`,
      armor: (skin) => r(22, 36, 20, 21, '#2a3446') + r(23, 38, 7, 12, '#4a5a3a') + r(34, 38, 7, 12, '#4a5a3a') + r(24, 40, 5, 3, '#3a4a2e') + r(35, 40, 5, 3, '#3a4a2e') + r(24, 45, 5, 3, '#3a4a2e') + r(35, 45, 5, 3, '#3a4a2e') + r(30, 37, 4, 14, '#2a3446') + r(17, 40, 5, 11, '#2a3446') + r(17, 49, 5, 2, '#ff7a18') + r(42, 40, 5, 11, '#2a3446') + r(42, 49, 5, 2, '#ff7a18') + r(22, 53, 20, 3, '#1a2030'),
      shield: () => r(9, 42, 4, 12, '#e8dcb8') + r(18, 42, 4, 12, '#e8dcb8') + r(12, 43, 7, 10, '#f6efd8') + r(12, 47, 7, 2, '#c33') + r(9, 41, 4, 2, '#8a1e2a') + r(18, 41, 4, 2, '#8a1e2a') + r(9, 53, 4, 2, '#8a1e2a') + r(18, 53, 4, 2, '#8a1e2a'),
      boots: (skin) => r(24, 60, 6, 8, '#e8e2d0') + r(34, 60, 6, 8, '#e8e2d0') + r(24, 62, 6, 1, '#b8b0a0') + r(34, 62, 6, 1, '#b8b0a0') + r(24, 65, 6, 1, '#b8b0a0') + r(34, 65, 6, 1, '#b8b0a0') + r(23, 68, 8, 5, skin || '#f2c29b') + r(33, 68, 8, 5, skin || '#f2c29b') + r(22, 72, 10, 2, '#1f2a44') + r(32, 72, 10, 2, '#1f2a44') + r(26, 68, 2, 4, '#1f2a44') + r(36, 68, 2, 4, '#1f2a44'),
    },
    shadow: {
      weapon: () => `<path d="M50 30 L53 30 L52 48 L51 48 Z" fill="#2a2440"/><path d="M52.5 30 L52 48" stroke="#8a6aff" stroke-width=".8"/>` + r(47, 47, 9, 2, '#1a1626') + r(49, 49, 4, 7, '#1a1626') + r(48, 56, 6, 2, '#7a5cff') + r(48, 28, 6, 22, '#7a5cff', 'opacity=".18"'),
      helmet: () => r(20, 8, 24, 10, '#151824') + r(19, 16, 4, 20, '#151824') + r(41, 16, 4, 20, '#151824') + `<path d="M28 8 L32 2 L36 8 Z" fill="#151824"/>` + r(23, 15, 18, 19, '#0b0d16', 'opacity=".85"') + glowRect(25, 23, 4, 2, '#8a6aff') + glowRect(35, 23, 4, 2, '#8a6aff') + r(19, 35, 26, 1, '#7a5cff'),
      armor: () => r(22, 36, 20, 21, '#1b1f2e') + `<path d="M22 36 L27 36 L26 70 L20 72 L17 52 Z M42 36 L37 36 L38 70 L44 72 L47 52 Z" fill="#151824"/>` + r(17, 40, 5, 11, '#151824') + r(42, 40, 5, 11, '#151824') + glowRect(26, 38, 1, 30, '#7a5cff') + glowRect(37, 38, 1, 30, '#7a5cff') + r(22, 52, 20, 3, '#0b0d16') + r(30, 52, 4, 3, '#7a5cff') + `<path d="M20 72 Q18 76 21 79 M44 72 Q46 76 43 79" stroke="#7a5cff" stroke-width=".8" fill="none" opacity=".6"/>`,
      shield: () => `<circle cx="15" cy="48" r="7" fill="#7a5cff" opacity=".2"/><circle cx="15" cy="48" r="4.5" fill="#1b1f2e"/><circle cx="15" cy="48" r="3" fill="#7a5cff"/><circle cx="14" cy="47" r="1" fill="#e6deff"/>`,
      boots: () => r(23, 64, 8, 10, '#151824') + r(33, 64, 8, 10, '#151824') + glowRect(23, 73, 8, 1, '#7a5cff') + glowRect(33, 73, 8, 1, '#7a5cff') + r(28, 64, 1, 8, '#2a2440') + r(38, 64, 1, 8, '#2a2440'),
    },
    diver: {
      weapon: () => r(50, 14, 3, 40, '#5a3a2a') + `<circle cx="51.5" cy="12" r="2.5" fill="none" stroke="#6a4a3a" stroke-width="1.4"/>` + r(46, 22, 11, 2, '#5a3a2a') + `<path d="M42 50 Q44 58 51.5 56 Q59 58 61 50 L58 51 Q56 55 51.5 54 Q47 55 45 51 Z" fill="#5a3a2a"/>` + r(48, 34, 2, 3, '#4f9a3a') + r(52, 40, 2, 2, '#4f9a3a'),
      helmet: () => `<circle cx="32" cy="22" r="12" fill="#c46a2a"/>` + r(20, 31, 24, 4, '#a85a22') + `<circle cx="32" cy="23" r="6" fill="#e6b85a"/><circle cx="32" cy="23" r="4.5" fill="#1a3a4a"/><rect x="29.5" y="20.5" width="2" height="1" fill="#9fe6ff"/>` + `<circle cx="22.5" cy="20" r="2.5" fill="#e6b85a"/><circle cx="22.5" cy="20" r="1.5" fill="#1a3a4a"/><circle cx="41.5" cy="20" r="2.5" fill="#e6b85a"/><circle cx="41.5" cy="20" r="1.5" fill="#1a3a4a"/>` + `<path d="M29 10 Q32 6 35 10" stroke="#a85a22" stroke-width="1.5" fill="none"/>` + r(25, 12, 4, 2, '#e8935a', 'opacity=".7"') + r(36, 14, 2, 2, '#4f9a3a'),
      armor: () => r(22, 36, 20, 21, '#5a6a3a') + r(22, 36, 20, 5, '#c46a2a') + r(22, 36, 20, 1, '#e8935a') + `<circle cx="32" cy="45" r="2.5" fill="#e6b85a"/><circle cx="32" cy="45" r="1.5" fill="#d8dcc8"/>` + r(17, 40, 5, 11, '#5a6a3a') + r(42, 40, 5, 11, '#5a6a3a') + r(17, 48, 5, 2, '#c46a2a') + r(42, 48, 5, 2, '#c46a2a') + r(22, 50, 20, 4, '#5a3a1e') + r(25, 50, 3, 4, '#b8c4cc') + r(35, 46, 3, 1, '#ff8ac8') + r(36, 47, 1, 2, '#ff8ac8'),
      shield: () => `<circle cx="15" cy="48" r="8" fill="#a85a22"/><circle cx="15" cy="48" r="6" fill="#e6b85a"/><circle cx="15" cy="48" r="4.5" fill="#1a3a4a"/><rect x="12.5" y="45.5" width="2" height="1" fill="#9fe6ff"/>` + rivet(15, 40.5, { l: '#e6b85a' }) + rivet(15, 55, { l: '#e6b85a' }),
      boots: () => r(23, 65, 8, 9, '#2a2a2a') + r(33, 65, 8, 9, '#2a2a2a') + r(22, 71, 10, 3, '#c46a2a') + r(32, 71, 10, 3, '#c46a2a') + r(23, 65, 8, 2, '#c46a2a') + r(33, 65, 8, 2, '#c46a2a') + r(25, 68, 4, 1, '#888') + r(35, 68, 4, 1, '#888'),
    },
    mech: {
      weapon: () => r(44, 44, 10, 10, '#8a4a2a') + r(44, 44, 10, 2, '#b86a3a') + glowRect(46, 48, 6, 2, '#ffb35c') + r(54, 46, 3, 5, '#4a2614') + glowRect(57, 47, 2, 3, '#ffb35c') + `<path d="M58 42 L61 44 L59 45 L62 47" stroke="#ffd27a" stroke-width=".7" fill="none"/>`,
      helmet: () => r(21, 10, 22, 22, '#8a4a2a') + r(21, 10, 22, 2, '#b86a3a') + r(31, 10, 2, 22, '#5a2c16') + `<circle cx="27" cy="21" r="2.5" fill="#4a2614"/><circle cx="27" cy="21" r="1.5" fill="#ffb35c"/><circle cx="37" cy="21" r="2.5" fill="#4a2614"/><circle cx="37" cy="21" r="1.5" fill="#ffb35c"/>` + r(19, 18, 2, 6, '#5a2c16') + r(43, 18, 2, 6, '#5a2c16') + rivet(23, 13, { l: '#c88a5a' }) + rivet(40, 13, { l: '#c88a5a' }) + r(25, 27, 14, 1, '#5a2c16'),
      armor: () => r(22, 36, 20, 21, '#8a4a2a') + r(18, 34, 9, 8, '#7a3e22') + r(37, 34, 9, 8, '#7a3e22') + `<circle cx="41.5" cy="38" r="2.6" fill="#ffb35c"/><circle cx="41.5" cy="38" r="4" fill="#ffb35c" opacity=".25"/>` + r(22, 44, 20, 1, '#5a2c16') + r(22, 48, 20, 1, '#5a2c16') + r(17, 41, 5, 10, '#7a3e22') + r(42, 41, 5, 10, '#7a3e22') + glowRect(43, 44, 1, 4, '#ffb35c') + r(22, 52, 20, 4, '#4a2614') + `<circle cx="32" cy="54" r="1.5" fill="#b86a3a"/>` + `<path d="M22 36 L42 36 L41 39 L28 41 L18 50 L14 58 L16 50 L12 54 L17 44 Z" fill="#8a1a2a"/>`,
      shield: () => `<circle cx="15" cy="48" r="8" fill="#5a2c16"/><circle cx="15" cy="48" r="6.5" fill="#8a4a2a"/>` + [0, 45, 90, 135].map(a => `<rect x="14" y="39" width="2" height="18" fill="#5a2c16" transform="rotate(${a} 15 48)"/>`).join('') + `<circle cx="15" cy="48" r="2.5" fill="#ffb35c"/>`,
      boots: () => r(23, 62, 8, 12, '#7a3e22') + r(33, 62, 8, 12, '#7a3e22') + r(25, 62, 2, 7, '#c8c8c8') + r(35, 62, 2, 7, '#c8c8c8') + r(22, 71, 10, 3, '#4a2614') + r(32, 71, 10, 3, '#4a2614') + glowRect(29, 66, 1, 2, '#ffb35c') + glowRect(39, 66, 1, 2, '#ffb35c'),
    },
    alchemist: {
      weapon: () => r(50, 18, 3, 38, '#4a3a2a') + r(45, 8, 13, 12, '#c9d3e6', 'opacity=".5"') + r(46, 11, 11, 8, '#a8ff3c') + r(46, 11, 11, 2, '#d8ff8a') + `<circle cx="49" cy="15" r="1" fill="#2fb6ff"/><circle cx="54" cy="16" r=".8" fill="#ffd23f"/>` + r(45, 7, 13, 2, '#5a4a3a') + r(45, 19, 13, 2, '#5a4a3a') + r(51, 56, 1, 3, '#a8ff3c'),
      helmet: () => r(22, 26, 20, 9, '#4a4a2a') + r(22, 26, 20, 1, '#6a6a3a') + `<circle cx="27.5" cy="23" r="2.6" fill="#5a3a1e"/><circle cx="27.5" cy="23" r="1.7" fill="#ffd23f"/><circle cx="36.5" cy="23" r="2.6" fill="#5a3a1e"/><circle cx="36.5" cy="23" r="1.7" fill="#ffd23f"/>` + r(21, 22, 22, 1, '#5a3a1e') + r(29, 29, 6, 4, '#3a3a2a') + r(30, 30, 4, 2, '#5a5a4a'),
      armor: () => r(22, 36, 20, 21, '#2a2a1e') + `<path d="M22 36 L28 36 L27 68 L23 70 L24 66 L19 69 L20 52 Z M42 36 L36 36 L37 68 L41 70 L40 66 L45 69 L44 52 Z" fill="#5a5a32"/>` + r(17, 40, 5, 11, '#5a5a32') + r(42, 40, 5, 11, '#5a5a32') + r(42, 47, 5, 3, '#e8e2d0') + `<path d="M22 38 L42 50 L42 52 L22 40 Z" fill="#5a3a1e"/>` + r(22, 52, 20, 3, '#5a3a1e') + r(26, 51, 2, 3, '#a8ff3c') + r(31, 51, 2, 3, '#ffd23f') + r(36, 51, 2, 3, '#a8ff3c') + r(36, 41, 4, 4, '#3a3a24'),
      shield: () => r(9, 46, 13, 3, '#5a3a1e') + r(10, 42, 3, 5, '#a8ff3c') + r(14, 41, 3, 6, '#ffd23f') + r(18, 43, 3, 4, '#2fb6ff') + r(10, 41, 3, 1, '#c9d3e6') + r(14, 40, 3, 1, '#c9d3e6') + r(18, 42, 3, 1, '#c9d3e6'),
      boots: () => r(23, 62, 8, 12, '#3a2a1e') + r(33, 62, 8, 12, '#3a2a1e') + r(23, 64, 8, 1, '#7a5a3a') + r(33, 64, 8, 1, '#7a5a3a') + r(23, 67, 8, 1, '#7a5a3a') + r(33, 67, 8, 1, '#7a5a3a') + r(22, 72, 10, 2, '#1f1810') + r(32, 72, 10, 2, '#1f1810') + r(27, 66, 2, 2, '#c9a86a') + r(37, 66, 2, 2, '#c9a86a'),
    },
  };
  const setPiece = (it, slot, extra) => (SET_DRAW[it.set] && SET_DRAW[it.set][slot] ? SET_DRAW[it.set][slot](extra) : '');

  function drawWeapon(it, tilt = 0) {
    const s = it.set ? setPiece(it, 'weapon') : weaponBody(it);
    // A small glint that runs up the blade every few seconds.
    const glint = tilt ? `<rect class="glint" x="49" y="40" width="3" height="3" fill="#fff"/>` : '';
    return `<g class="weapon"><g transform="${tilt ? `rotate(${tilt} 47 53) ` : ''}translate(-4 0)">${fx(it, s, [[57, 14], [44, 24], [58, 34]])}${glint}</g></g>`;
  }
  function drawHelmet(it) { return fx(it, it.set ? setPiece(it, 'helmet') : helmetBody(it), [[18, 8], [45, 12], [32, 0]]); }
  function drawArmor(it, skin) { return fx(it, it.set ? setPiece(it, 'armor', skin) : armorBody(it, skin), [[17, 36], [46, 38], [32, 58]]); }
  function drawShield(it) { return fx(it, it.set ? setPiece(it, 'shield') : shieldBody(it), [[5, 38], [22, 44], [12, 59]]); }
  function drawBoots(it, skin) { return fx(it, it.set ? setPiece(it, 'boots', skin) : bootsBody(it), [[19, 60], [44, 62], [32, 76]]); }

  /* ================= face & hair ================= */
  const IRIS = { brown: ['#8a5a2b', '#4a2f14'], blue: ['#2f8bff', '#123e8a'], green: ['#2fbf6a', '#145a32'], amber: ['#ff9a2e', '#8a4a0a'], purple: ['#9a5aff', '#4a1a8a'], red: ['#ff4a5a', '#8a1a24'] };
  let olSeq = 0;
  function animeFace(skin, hairC, mood, irisKey = 'blue', look = {}) {
    const girl = look.body === 1;
    const [ic, id] = IRIS[irisKey] || IRIS.blue, ink = '#1f1a2e';
    let s = '';
    // brows
    s += mood === 'hurt' ? r(25, 20, 1, 1, hairC) + r(26, 19, 3, 1, hairC) + r(36, 19, 3, 1, hairC) + r(39, 20, 1, 1, hairC) : r(25, 19, 4, 1, hairC) + r(36, 19, 4, 1, hairC);
    if (mood === 'happy') {
      // ^^ closed happy eyes
      s += r(25, 24, 1, 1, ink) + r(26, 23, 1, 1, ink) + r(27, 22, 1, 1, ink) + r(28, 23, 1, 1, ink) + r(29, 24, 1, 1, ink);
      s += r(35, 24, 1, 1, ink) + r(36, 23, 1, 1, ink) + r(37, 22, 1, 1, ink) + r(38, 23, 1, 1, ink) + r(39, 24, 1, 1, ink);
    } else {
      // big anime eyes: lash line, iris, darker pupil, two highlights
      s += r(25, 21, 5, 1, ink) + r(24, 21, 1, 1, ink) + r(26, 22, 3, 4, ic) + r(27, 23, 2, 3, id) + r(26, 22, 1, 1, '#fff') + r(28, 25, 1, 1, '#ffffffb0') + r(26, 26, 3, 1, ink, 'opacity=".55"');
      s += r(35, 21, 5, 1, ink) + r(40, 21, 1, 1, ink) + r(36, 22, 3, 4, ic) + r(36, 23, 2, 3, id) + r(38, 22, 1, 1, '#fff') + r(36, 25, 1, 1, '#ffffffb0') + r(36, 26, 3, 1, ink, 'opacity=".55"');
      if (mood === 'hurt') s += r(25, 22, 5, 1, skin) + r(35, 22, 5, 1, skin) + r(25, 22, 5, 1, ink, 'opacity=".5"') + r(35, 22, 5, 1, ink, 'opacity=".5"');
      if (mood === 'sick') s += r(25, 21, 5, 2, skin) + r(35, 21, 5, 2, skin) + r(25, 23, 5, 1, ink) + r(35, 23, 5, 1, ink);
      // Girl: lashes that flick out at the outer corners.
      if (girl) s += r(23, 20, 1, 1, ink) + r(24, 20, 1, 1, ink) + r(41, 20, 1, 1, ink) + r(40, 20, 1, 1, ink) + r(25, 20, 1, 1, ink) + r(39, 20, 1, 1, ink);
      // blink: lids that close for a moment every few seconds
      s += `<g class="anime-lids">${r(25, 21, 5, 5, skin)}${r(35, 21, 5, 5, skin)}${r(25, 25, 5, 1, ink)}${r(35, 25, 5, 1, ink)}</g>`;
    }
    s += r(24, 27, 2, 1, '#ff8a8a', 'opacity=".7"') + r(39, 27, 2, 1, '#ff8a8a', 'opacity=".7"');
    if (mood === 'happy') s += r(30, 28, 1, 1, '#9a3412') + r(31, 29, 2, 1, '#9a3412') + r(33, 28, 1, 1, '#9a3412');
    else if (mood === 'sick') s += r(23, 26, 4, 2, '#ff6a6a', 'opacity=".75"') + r(38, 26, 4, 2, '#ff6a6a', 'opacity=".75"') + r(30, 30, 1, 1, '#9a3412') + r(31, 29, 2, 1, '#9a3412') + r(33, 30, 1, 1, '#9a3412');
    else if (mood === 'hurt') s += r(31, 29, 2, 2, '#9a3412') + r(43, 15, 1, 1, '#bfe9ff') + r(42, 16, 3, 3, '#7dd3fc') + r(43, 16, 1, 1, '#ffffff');
    else s += girl ? r(31, 29, 2, 1, '#d9465f') + r(31, 30, 2, 1, '#e8798c', 'opacity=".7"') : r(31, 29, 2, 1, '#9a3412');
    if (girl) s += r(24, 27, 2, 1, '#ff8a8a', 'opacity=".5"') + r(39, 27, 2, 1, '#ff8a8a', 'opacity=".5"');
    s += facialHair(look.beard, hairC) + glassesArt(look.glasses);
    return s;
  }
  /* Facial hair takes the hair color. */
  function facialHair(kind, h) {
    const must = r(28, 28, 3, 1, h) + r(33, 28, 3, 1, h) + r(27, 29, 1, 1, h) + r(36, 29, 1, 1, h);
    if (kind === 1) { let s = ''; for (const [x, y] of [[24, 29], [26, 31], [28, 32], [30, 30], [33, 31], [35, 32], [37, 30], [39, 29], [29, 33], [34, 33], [25, 31], [38, 31]]) s += r(x, y, 1, 1, h, 'opacity=".5"'); return s; }
    if (kind === 2) return must;
    if (kind === 3) return must + r(30, 31, 4, 2, h) + r(31, 33, 2, 1, h);
    if (kind === 4) return must + r(22, 26, 2, 5, h) + r(40, 26, 2, 5, h) + r(23, 30, 7, 3, h) + r(34, 30, 7, 3, h) + r(29, 31, 6, 2, h) + r(25, 33, 14, 1, h) + r(28, 34, 8, 1, h);
    return '';
  }
  function glassesArt(kind) {
    const k = '#1f1a2e';
    const frame = (x, c, t = 1) => r(x, 21, 7, t, c) + r(x, 26, 7, t, c) + r(x, 21, t, 6, c) + r(x + 6, 21, t, 6, c);
    if (kind === 1) return frame(24, '#8a5a2b') + frame(34, '#8a5a2b') + r(31, 23, 3, 1, '#8a5a2b') + r(25, 22, 1, 1, '#ffffff', 'opacity=".6"') + r(35, 22, 1, 1, '#ffffff', 'opacity=".6"');
    if (kind === 2) return frame(24, k) + frame(34, k) + r(24, 21, 7, 2, k) + r(34, 21, 7, 2, k) + r(31, 22, 3, 1, k) + r(22, 22, 2, 1, k) + r(41, 22, 2, 1, k);
    if (kind === 3) return r(24, 21, 7, 5, '#14141c') + r(34, 21, 7, 5, '#14141c') + r(31, 22, 3, 1, '#14141c') + r(22, 21, 2, 1, '#14141c') + r(41, 21, 2, 1, '#14141c') + r(25, 22, 2, 1, '#ffffff', 'opacity=".55"') + r(35, 22, 2, 1, '#ffffff', 'opacity=".55"');
    return '';
  }
  function animeHair(style, h, crown) {
    const bangs = `<path d="M22 15 H42 V19 L40.5 22 L38.5 18 L36.5 21 L34.5 18 L32 22 L29.5 18 L27.5 21 L25.5 18 L23.5 22 L22 19 Z" fill="${h}"/>`;
    const cap = r(23, 10, 18, 2, h) + r(22, 12, 20, 4, h) + r(25, 11, 6, 1, '#ffffff', 'opacity=".25"');
    const locks = r(21, 14, 2, 12, h) + r(41, 14, 2, 12, h);
    if (style === 'Spiky') return (crown ? '' : `<path d="M20 16 L16 7 L23 11 L22 3 L28 9 L32 0 L36 9 L42 3 L41 11 L48 7 L44 16 Z" fill="${h}"/>`) + cap + bangs + locks;
    if (style === 'Mohawk') return (crown ? r(29, 9, 6, 6, h) : `<path d="M29 13 L28 2 L31 5 L32 0 L34 5 L36 2 L35 13 Z" fill="${h}"/>`) + r(22, 11, 20, 4, h, 'opacity=".45"');
    if (style === 'Long') return cap + bangs + r(20, 14, 3, 24, h) + r(41, 14, 3, 24, h);
    if (style === 'Ponytail') return cap + bangs + locks + r(42, 12, 3, 3, '#ff7a18');
    if (style === 'Bald') return r(27, 15, 4, 2, '#ffffff', 'opacity=".3"');
    if (style === 'Bob') return cap + bangs + r(20, 13, 3, 16, h) + r(41, 13, 3, 16, h) + r(19, 27, 4, 2, h) + r(41, 27, 4, 2, h);
    if (style === 'Buns') return (crown ? '' : `<circle cx="22" cy="10" r="4" fill="${h}"/><circle cx="42" cy="10" r="4" fill="${h}"/>`) + cap + bangs + locks + r(20, 12, 3, 1, '#ff7a18') + r(41, 12, 3, 1, '#ff7a18');
    return cap + bangs + locks;
  }

  /* ================= hero (pixel art, see pixelhero.js) ================= */
  /* The hero is a pixel sprite strip inside an SVG, so it keeps working everywhere the old SVG hero did.
     PX = SVG units per art pixel. The feet stand on y=76 like before; x=32 is the middle of the head. */
  const PX = 1.375, HX = 32 - 32 * PX, HY = 76 - 92 * PX;
  const IRIS_PX = { brown: ['#b07a3e', '#5a3412'], blue: ['#3d9bff', '#123e8a'], green: ['#3ad17a', '#145a32'], amber: ['#ffb03a', '#8a4a0a'], purple: ['#b07aff', '#4a1a8a'], red: ['#ff5a6a', '#8a1a24'],
    gray: ['#aab4c6', '#4a5468'], teal: ['#2ad8cc', '#0e5a5a'], pink: ['#ff86cc', '#8a1e5a'], gold: ['#ffd84a', '#8a5a06'], dark: ['#6a4a3a', '#24160e'], odd: ['#3d9bff', '#123e8a'] };
  const IRIS_RIGHT = { odd: IRIS_PX.amber };   // odd eyes: a different color in the right eye
  const SET_TOP = {
    rover:     { K: '#8a1e2a', k: '#5e121c', G: '#b8323e', A: '#e6c27a', a: '#b8923e', D: '#5e121c', O: '#e6c27a', P: '#8a1e2a', R: '#d8b04a', Y: '#8a1e2a' },
    ki:        { K: '#d93a2a', k: '#a82a1c', G: '#ff6a4a', A: '#d93a2a', a: '#a82a1c', D: '#a82a1c', O: '#d93a2a', P: '#a82a1c', R: '#1f1f1f', Y: '#1f1f1f', skinFore: true },
    shinobi:   { K: '#2a3446', k: '#1a2030', G: '#3a4660', A: '#4a5a3a', a: '#3a4a2e', D: '#1a2030', O: '#4a5a3a', P: '#1a2030', R: '#1a2030', Y: '#ff7a18', fore: '#2a3446' },
    shadow:    { K: '#1b1f2e', k: '#0b0d16', G: '#2a2f44', A: '#151824', a: '#0b0d16', D: '#0b0d16', O: '#7a5cff', P: '#0b0d16', R: '#0b0d16', Y: '#7a5cff' },
    diver:     { K: '#5a6a3a', k: '#3a4a24', G: '#7a8a4a', A: '#c46a2a', a: '#a85a22', D: '#3a4a24', O: '#e6b85a', P: '#3a4a24', R: '#5a3a1e', Y: '#b8c4cc' },
    mech:      { K: '#8a4a2a', k: '#5a2c16', G: '#b86a3a', A: '#7a3e22', a: '#4a2614', D: '#5a2c16', O: '#ffb35c', P: '#5a2c16', R: '#4a2614', Y: '#b86a3a' },
    alchemist: { K: '#2a2a1e', k: '#1a1a12', G: '#3a3a2a', A: '#5a5a32', a: '#3a3a20', D: '#1a1a12', O: '#5a5a32', P: '#1a1a12', R: '#5a3a1e', Y: '#c9a86a' },
  };
  const SET_LEGS = { rover: ['#d8d0b8', '#a89f86'], ki: ['#d93a2a', '#a82a1c'], shinobi: ['#2a3446', '#1a2030'], shadow: ['#151824', '#0b0d16'], diver: ['#5a6a3a', '#3a4a24'], mech: ['#7a3e22', '#4a2614'], alchemist: ['#3a3a2a', '#24241a'] };
  const SET_FEET = {
    rover: ['#1c1410', '#0e0a08', '#e6c27a'], ki: ['#1d3a8a', '#f2f2f2', '#e33b3b'], shinobi: ['#e8e2d0', '#1f2a44', '#1f2a44'], shadow: ['#151824', '#0b0d16', '#7a5cff'],
    diver: ['#2a2a2a', '#c46a2a', '#c46a2a'], mech: ['#7a3e22', '#4a2614', '#ffb35c'], alchemist: ['#3a2a1e', '#1f1810', '#7a5a3a'],
  };
  const SET_WEAPON = { rover: 'cutlass', ki: 'fists', shinobi: 'kunai', shadow: 'twin', diver: 'anchor', mech: 'arcfist', alchemist: 'potionstaff' };
  const matOf = (it) => { const P = pal(it); return { c: P.c, d: P.d, l: P.l, a: P.a, fam: fam(it), tier: tierOf(it) }; };
  const PLAIN_TOP = { kind: 'plain', K: '#1d4fd1', k: '#123a9a', G: '#3b82f6', A: '#2a5ee0', a: '#1d4fd1', D: '#123a9a', O: '#ff9a3c', P: '#c2560a', R: '#4a2a12', Y: '#ff9a3c', fore: '#1d4fd1' };
  function topOf(armor, skin = '#f2c29b') {
    if (armor.set) { const t = { kind: armor.set, ...SET_TOP[armor.set] }; if (t.skinFore) t.fore = skin; return t; }
    const M = matOf(armor), b = baseName(armor);
    const t = { kind: { Tunic: 'tunic', Mail: 'mail', Cuirass: 'cuirass' }[b] || 'plate', fam: M.fam, K: M.c, k: M.d, G: M.l, A: M.l, a: M.c, D: M.d, O: M.a, P: M.d, R: '#3d2a1e', Y: M.a };
    if (b === 'Tunic') { t.A = M.c; t.a = M.d; }
    return t;
  }
  function feetOf(boots) {
    if (boots.set) { const F = SET_FEET[boots.set]; return { kind: boots.set, B: F[0], b: F[1], T: F[2] }; }
    const M = matOf(boots); return { kind: baseName(boots).toLowerCase(), B: M.c, b: M.d, T: M.a, fam: M.fam };
  }
  const headOf = (it) => (it.set ? { kind: it.set } : { kind: baseName(it).toLowerCase(), ...matOf(it) });
  const shieldOf = (it) => (it.set ? { kind: it.set } : { kind: baseName(it).toLowerCase(), ...matOf(it) });
  const weaponOf = (it) => (it.set ? { kind: SET_WEAPON[it.set] || 'sword', c: '#c3cbd8', d: '#5a3a1e', l: '#eef2f8', a: '#e6c27a', g: fxColor(it) } : { kind: baseName(it).toLowerCase(), ...matOf(it), g: fxColor(it) });
  /* gear: { slot: item } draws someone else's hero (a friend's card) instead of your own equipped gear. */
  function heroSpec(state, { mood = 'normal', noGear = false, sick = false, gear = null } = {}) {
    const eq = (slot) => (noGear ? null : sick && (slot === 'weapon' || slot === 'shield') ? null : gear ? gear[slot] || null : Game.equippedItem(slot));
    const weapon = eq('weapon'), helmet = eq('helmet'), armor = eq('armor'), shield = eq('shield'), boots = eq('boots');
    const look = state.look || { hair: 0, hairColor: 0, skin: 0 };
    const skin = LOOKS.skins[look.skin] || LOOKS.skins[0];
    const cape = look.cape ? LOOKS.capes.find(c => c.id === look.cape) : null;
    const sp = {
      girl: look.body === 1, skin, hair: LOOKS.hairColors[look.hairColor] || LOOKS.hairColors[0], style: LOOKS.hairStyles[look.hair] || 'Short',
      eyes: IRIS_PX[look.eyes] || IRIS_PX.blue, eyesR: IRIS_RIGHT[look.eyes] || null, eyeShape: look.eyeShape || 0, beard: look.beard || 0, glasses: look.glasses || 0,
      scarf: look.scarf || '#ff7a18', cape: cape ? cape.color : null, mood: sick ? 'sick' : mood,
    };
    if (!armor) sp.top = PLAIN_TOP;
    else { sp.top = topOf(armor, skin); if (armor.set) { const L = SET_LEGS[armor.set]; sp.legs = { N: L[0], n: L[1] }; } }
    if (boots) sp.feet = feetOf(boots);
    if (helmet) sp.head = headOf(helmet);
    if (shield) sp.shield = shieldOf(shield);
    if (weapon) sp.weapon = weaponOf(weapon);
    return sp;
  }
  /* Sprite strips are cached as data URLs; the same look + gear is only drawn once. */
  const STRIPS = new Map();
  function heroStrip(sp, anim) {
    const key = anim + JSON.stringify(sp);
    let s = STRIPS.get(key);
    if (!s) {
      const r = PH.strip(sp, anim);
      s = { u: r.canvas.toDataURL(), n: r.n, w: r.w, h: r.h };
      STRIPS.set(key, s);
      if (STRIPS.size > 80) STRIPS.delete(STRIPS.keys().next().value);
    }
    return s;
  }
  /* A strip as a nested SVG: the image slides one frame at a time (CSS steps), the frame box clips it. */
  function pxFrame(s, x, y, k, ms, once = false) {
    return `<svg class="px-frame" x="${x}" y="${y}" width="${s.w * k}" height="${s.h * k}" viewBox="0 0 ${s.w} ${s.h}" overflow="hidden"><image class="px-strip" x="0" y="0" href="${s.u}" width="${s.w * s.n}" height="${s.h}" preserveAspectRatio="none">${pxAnim(s.n, s.w, ms, once)}</image></svg>`;
  }
  const HERO_SPECS = new Map();
  let heroSeq = 0;
  function hero(state, level, { mood = 'normal', noGear = false, sick = false, petSleep = false, gear = null } = {}) {
    const look = state.look || {};
    const sp = heroSpec(state, { mood, noGear, sick, gear });
    const id = 'px' + (++heroSeq);
    HERO_SPECS.set(id, sp);
    if (HERO_SPECS.size > 30) HERO_SPECS.delete(HERO_SPECS.keys().next().value);
    const gearSets = () => { const c = {}; for (const it of Object.values(gear)) if (it && it.set) c[it.set] = (c[it.set] || 0) + 1; return c; };
    const sets = noGear ? {} : gear ? gearSets() : !Game.state ? {} : Game.setCounts();
    let back = '', front = '';
    if (sets.ki >= 5) back += `<ellipse class="aura ki-aura" cx="32" cy="44" rx="27" ry="36" fill="#ffd23f" opacity=".28"/>`;
    else if (level >= 6) {
      const c = level >= 30 ? '#ff9a3c' : level >= 15 ? '#a855f7' : level >= 10 ? '#2fb6ff' : '#22c55e';
      back += `<ellipse class="aura" cx="32" cy="44" rx="27" ry="34" fill="${c}" opacity=".14"/>`;
    }
    if (sets.shadow >= 5) back += `<g class="shadow-wisps"><ellipse cx="20" cy="70" rx="5" ry="9" fill="#7a5cff" opacity=".18"/><ellipse cx="44" cy="70" rx="5" ry="9" fill="#7a5cff" opacity=".18"/></g>`;
    back += `<ellipse cx="32" cy="76" rx="${sick ? 26 : 16}" ry="3" fill="#000" opacity=".35"/>`;
    if (sick) {
      back += r(4, 58, 56, 18, '#6b4423') + r(2, 50, 4, 26, '#553419') + r(58, 50, 4, 26, '#553419') + r(6, 56, 52, 6, '#e8eef8') + r(14, 18, 36, 18, '#f4f6fb') + r(14, 18, 36, 2, '#ffffff') + r(14, 34, 36, 2, '#c9d3e6');
      let quilt = r(8, 47, 48, 29, '#2f6fd1') + r(8, 47, 48, 3, '#e8eef8');
      for (let y = 52; y < 76; y += 6) for (let x = 10 + ((y / 6) % 2) * 6; x < 54; x += 12) quilt += r(x, y, 5, 3, '#4f8cf0');
      front += quilt + r(20, 12, 24, 3, '#bfe9ff') + r(20, 12, 24, 1, '#ffffff');
      front += `<g class="sick-mug">${r(42, 41, 7, 7, '#ff9a3c')}${r(49, 43, 2, 3, '#ff9a3c')}${r(42, 41, 7, 1, '#ffd2a1')}${r(43, 39, 1, 2, '#ffffff', 'class="steam" opacity=".6"')}${r(46, 37, 1, 2, '#ffffff', 'class="steam s2" opacity=".6"')}</g>` + r(40, 45, 3, 4, sp.skin);
    }
    const petData = look.pet && state.pets ? state.pets[look.pet] : null;
    const petSvg = look.pet && petData && petData.status === 'hatched' ? pet(look.pet, petData.level, { sleeping: sick || petSleep, acc: petData.acc, sick }) : '';
    return `<svg viewBox="-16 0 96 80" class="hero-svg hero-px mood-${sp.mood}" data-px="${id}" role="img" aria-label="Your character">${back}<g class="px-hero">${pxFrame(heroStrip(sp, 'idle'), HX, HY, PX, 170)}</g>${front}${petSvg}</svg>`;
  }
  /* Play a one-off animation on a hero or enemy that's already on screen, then go back to idle.
     loopMs: keep looping for that long instead of playing once. keep: stay on the given still afterwards. */
  const playTimers = new WeakMap();
  function swap(slot, html, back, total) {
    clearTimeout(playTimers.get(slot));
    slot.innerHTML = html;
    pxStart(slot);
    playTimers.set(slot, setTimeout(() => { if (slot.isConnected) slot.innerHTML = back; }, total));
  }
  function playHero(container, anim, ms = 100, loopMs = 0) {
    const svg = container && container.querySelector('svg.hero-px'), slot = svg && svg.querySelector('.px-hero');
    const sp = svg && HERO_SPECS.get(svg.dataset.px);
    if (!slot || !sp || typeof PH === 'undefined') return;
    const s = heroStrip(sp, anim), idle = pxFrame(heroStrip(sp, 'idle'), HX, HY, PX, 170);
    swap(slot, pxFrame(s, HX, HY, PX, ms, !loopMs), idle, loopMs || s.n * ms);
  }
  function playFoe(container, anim, ms = 120, endAnim = 'idle') {
    const svg = container && container.querySelector('svg.px-foe'), slot = svg && svg.querySelector('.px-foe-g');
    if (!slot) return;
    const slug = PF.list[+svg.dataset.foe], s = PF.strip(slug, anim), end = PF.strip(slug, endAnim);
    if (!s || !end) return;
    swap(slot, pxFrame(s, 0, 0, 1, ms, true), pxFrame(end, 0, 0, 1, endAnim === 'idle' ? 180 : 600), s.n * ms);
  }

  /* A single item on its own, cropped from the hero layout. */
  const ITEM_VIEW = { weapon: '23 0 50 58', helmet: '13 0 38 38', armor: '10 31 44 42', shield: '3 34 23 26', boots: '15 57 34 20' };
  const SET_VIEW = { ki: '35 41 26 22', mech: '34 34 32 28', shinobi: '35 22 28 36', shadow: '34 22 30 40' };
  function itemVector(it) {
    let s = '';
    if (it.slot === 'weapon') s = drawWeapon(it);
    else if (it.slot === 'helmet') s = r(22, 14, 20, 19, '#475569', 'opacity=".45"') + drawHelmet(it);
    else if (it.slot === 'armor') s = drawArmor(it, '#94a3b8');
    else if (it.slot === 'shield') s = drawShield(it);
    else s = drawBoots(it);
    // Small set weapons (fists, kunai, daggers) get a tighter crop so they don't look tiny.
    const view = it.slot === 'weapon' && SET_VIEW[it.set] ? SET_VIEW[it.set] : it.slot === 'shield' && it.set === 'ki' ? '9 39 18 16' : ITEM_VIEW[it.slot];
    return `<svg viewBox="${view}" class="item-svg" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
  }
  /* A single gear piece as pixel art (backpack, equipped slots, loot). Effects and powers add a soft glow. */
  const ICONS = new Map();
  function item(it) {
    if (typeof PH === 'undefined' || !PH.icon) return itemVector(it);
    const pc = { weapon: weaponOf, helmet: headOf, armor: topOf, shield: shieldOf, boots: feetOf }[it.slot](it);
    const key = it.slot + JSON.stringify(pc);
    let ic = ICONS.get(key);
    if (!ic) { const c = PH.icon(it.slot, pc); ic = { u: c.toDataURL(), w: c.width }; ICONS.set(key, ic); if (ICONS.size > 200) ICONS.delete(ICONS.keys().next().value); }
    const glow = fxColor(it);
    return `<svg viewBox="0 0 ${ic.w} ${ic.w}" class="item-svg item-px${it.unique ? ' item-unique' : ''}"${glow ? ` style="--fx:${glow}"` : ''} aria-hidden="true"><image href="${ic.u}" width="${ic.w}" height="${ic.w}" class="px-icon"/></svg>`;
  }


  /* Small companion drawn next to the hero (left side). */
  /* The pet next to the hero (left side). Bigger forms after evolving; on sick days it curls up on the bed. */
  function pet(id, lv = 1, { sleeping = false, acc = null, sick = false } = {}) {
    // Pixel pet at 1.2 units per pixel, standing left of the hero (on the bed on sick days).
    const k = 1.2, x = sick ? 33 : -22.4, y = sick ? 10 : 76 - 34 * k;
    return `<g class="pet ${sleeping ? 'sleeping' : ''}" transform="translate(${x} ${y}) scale(${k})"><g class="pet-bob">${PetArt.draw(id, lv, { sleeping, acc })}</g></g>`;
  }




  /* Enemies are pixel sprites (see sprites.js). */
  /* stage: the battle scene uses one fixed frame for every enemy, so they keep their real size next to the hero.
     Everywhere else the frame is cropped tight around the enemy. down: knocked out. */
  function enemy(tier, { sleeping = false, boss = false, down = false, stage = false } = {}) {
    const slug = typeof PF !== 'undefined' && PF.list[tier];
    if (!slug || tier > 10) return Sprites.render(tier, { sleeping, boss });
    const anim = down ? 'ko' : sleeping ? 'sleep' : 'idle', s = PF.strip(slug, anim), b = PF.bounds(slug);
    const vb = stage ? (s.w > 96 ? '0 20 128 74' : '4 20 88 74') : `${b.x} ${b.y - (sleeping ? 8 : 0)} ${b.w} ${b.h + (sleeping ? 8 : 0)}`;
    return `<svg viewBox="${vb}" class="enemy-svg px-foe ${boss ? 'boss' : ''}" data-foe="${tier}" role="img" aria-label="${(ENEMIES[tier] || {}).name || ''}"><g class="px-foe-g">${pxFrame(s, 0, 0, 1, sleeping ? 600 : 180)}</g></svg>`;
  }
  function enemyName(e) { return e ? e.name : ''; }
  function typeName(tier) { return (ENEMIES[tier] || {}).name; }
  /* A small picture of your own hero with one look option changed, for the option buttons.
     kind 'head' shows the whole hairdo; 'face' zooms in on beards and glasses. */
  const THUMBS = new Map();
  function lookThumb(look, patch, kind = 'head') {
    const sp = heroSpec({ look: { ...look, ...patch } }, { noGear: true });
    sp.scarf = null;   // keeps the small picture about the hair and face
    const key = kind + JSON.stringify(sp);
    let u = THUMBS.get(key);
    if (!u) {
      u = PH.portrait(sp, kind === 'face' ? [19, 44, 26, 22] : [10, 32, 44, 44]).toDataURL();
      THUMBS.set(key, u);
      if (THUMBS.size > 150) THUMBS.delete(THUMBS.keys().next().value);
    }
    return `<img class="look-thumb-img ${kind}" src="${u}" alt="" draggable="false">`;
  }
  return { hero, enemy, enemyName, typeName, item, pet, playHero, playFoe, lookThumb, METAL, SETS: SET_DRAW };
})();
