/* QuestFit — pixel pets: 10 pets, each with 3 evolution forms (Lv 1, 5, 10), blinking eyes, accessories.
   Maps are 16×14 pixels, facing right. Form 2 = palette 2 + overlay 2; form 3 = palette 3 + overlays 2 and 3 + an aura. */
'use strict';

const PetArt = (() => {
  const OUTLINE = '#0b0d1a', EYE = '#1f1a2e';
  const ART = {
    dog: {
      pal: [{ B: '#c08a4e', b: '#7a4f25', l: '#f0d2a0', n: '#1f1a2e', t: '#ff8aa0' },
            { B: '#8a96b8', b: '#4a5266', l: '#dfe5ee', n: '#1f1a2e', t: '#ff8aa0' },
            { B: '#d8ecff', b: '#5f78b0', l: '#ffffff', n: '#1f1a2e', t: '#ff8aa0', g: '#2fb6ff' }],
      map: ['................', '................', '................',
            '..........b...b.', '.........bBb.bB.', '.........BBBBBB.', '.........BBeBBBn', '.........BBBBlll',
            '..bb.....lBBBtl.', '...bBBBBBBBBBB..', '...BBBBBBBBBBB..', '....BBlBBBBBlB..', '....BBlBBBBBlB..', '....bb.bb..bb.bb'],
      ov2: { 2: '..........b...b.', 3: '.........bb..bb.', 7: '.b..............', 8: '.bbb............' },
      ov3: { 5: '..........g.....', 9: '.....g...g......', 10: '......g...g.....' },
      aura: '#2fb6ff', head: [12, 3],
    },
    slime: {
      pal: [{ G: '#4ade80', g: '#16a34a', W: '#d9ffe6' },
            { G: '#4ade80', g: '#16a34a', W: '#d9ffe6', S: '#c3cbd8', s: '#76808f', R: '#e33b3b' },
            { G: '#a78bfa', g: '#6d28d9', W: '#efe6ff', S: '#c3cbd8', s: '#76808f', R: '#e33b3b', Y: '#ffc93c', y: '#c27a0a' }],
      map: ['................', '................', '................', '................', '................', '................',
            '......GGGG......', '....GGGGGGGG....', '...GWWGGGGGGG...', '..GGWGGeGGeGGG..', '..GGGGGGGGGGGG..', '.GGGGGGGGGGGGGG.', '.gGGGGGGGGGGGGg.', '..gggggggggggg..'],
      ov2: { 3: '.......R........', 4: '......sSSs......', 5: '.....sSSSSs.....', 6: '.....SSSSSS.....' },
      ov3: { 1: '.....Y.Y.Y......', 2: '.....YYYYY......', 3: '.....yyyyy......' },
      aura: '#a78bfa', head: [8, 6],
    },
    cat: {
      pal: [{ C: '#9aa3b2', c: '#5b6170', p: '#ff9ab0' },
            { C: '#3a3550', c: '#1f1a2e', p: '#c04aff', e: '#ffd23f' },
            { C: '#f4f0ff', c: '#9a8fc0', p: '#ff9ab0', f: '#c04aff', F: '#ff8aff', e: '#c04aff' }],
      map: ['................', '................', '................',
            '..........C...C.', '..........CC.CC.', '..........CCCCC.', '..........CeCeC.', '..........CCpCC.',
            '.c........CCCC..', '.c.....CCCCCCC..', '..c...CCCCCCCC..', '..cc..CCCCCCCC..', '...ccCCCCCCCCC..', '.......cc..cc...'],
      ov2: { 8: '.c........CCCCc.', 7: '..........CCpCCc' },
      ov3: { 4: '.F..............', 5: '.f..............', 6: '.f.F............', 7: '.c.f............', 8: '.c.f............', 9: '.c.f............', 10: '..cf............' },
      aura: '#c04aff', head: [12, 3],
    },
    owl: {
      pal: [{ O: '#a0642a', o: '#6b3e1e', y: '#fde68a', k: '#f59e0b' },
            { O: '#8a5a34', o: '#553419', y: '#fde68a', k: '#f59e0b', g: '#1f2937', G: '#bfe9ff', R: '#3b82f6' },
            { O: '#4a2f8a', o: '#2a1a5e', y: '#e0d4ff', k: '#ffc93c', g: '#1f2937', G: '#bfe9ff', R: '#3b82f6', V: '#c04aff', e: '#c04aff' }],
      map: ['................', '................', '................',
            '......o....o....', '......oOOOOo....', '.....OOOOOOOO...', '.....OyyOOyyO...', '.....OyeOOyeO...', '.....OOOkkOOO...',
            '.....OOyyyyOO...', '.....OOyyyyOO...', '......OyyyyO....', '.......OOOO.....', '.......k..k.....'],
      ov2: { 1: '.....RRRRRRR....', 2: '......RRRRR..R..', 3: '......o....o..R.', 6: '.....gGGggGGg...' },
      ov3: { 0: '........V.......', 9: '....V..yyyy..V..', 11: '...V..OyyyyO.V..' },
      aura: '#c04aff', head: [8, 3],
    },
    dragon: {
      pal: [{ R: '#ef4444', r: '#b91c1c', y: '#fde68a', w: '#fb7185' },
            { R: '#dc2626', r: '#7f1d1d', y: '#fde68a', w: '#f97316' },
            { R: '#f97316', r: '#9a3412', y: '#fff1a8', w: '#ffc93c', F: '#ffd23f', f: '#ff6a2a', H: '#f5f5f4' }],
      map: ['................', '................', '................',
            '...........y.y..', '..........RRRRR.', '..ww......RReRRR', '.wwww.....RRRRRR', '..www....RRRRr..', '...ww..RRRRRR...',
            '......RRyRRRR...', '.....RRyyyRRR...', '..r.RRRyyyRRR...', '...rRRRRRRRR....', '......rr..rr....'],
      ov2: { 3: 'w..........y.y..', 4: 'ww........RRRRR.', 5: 'www.......RReRRR' },
      ov3: { 1: '...........H..H.', 2: '...........H..H.', 10: '.F...RRyyyRRR...', 11: 'Ffr.RRRyyyRRR...' },
      aura: '#ff6a2a', head: [12, 3],
    },
    fox: {
      pal: [{ X: '#ff8a3c', x: '#c2560a', W: '#fff3e0', n: '#1f1a2e' },
            { X: '#ffb35c', x: '#c2760a', W: '#ffffff', n: '#1f1a2e', B: '#2fb6ff' },
            { X: '#fff3e0', x: '#ff8a3c', W: '#ffffff', n: '#1f1a2e', B: '#2fb6ff', b: '#bff4ff' }],
      map: ['................', '................', '................',
            '..........x...x.', '..........XX.XX.', '..........XXXXX.', '..........XeXXXn', '...........WWW..',
            '.xx.......XXXX..', 'XXXx...XXXXXXX..', 'XXXXx.XXXXXXXX..', '.XWWXXXXXXXXXX..', '..WWXXXXXXXWXX..', '.......xx..xx...'],
      ov2: { 6: '.B........XeXXXn', 7: 'BBB........WWW..' },
      ov3: { 3: 'b.........x...x.', 4: 'XW........XX.XX.', 5: 'XXW.......XXXXX.', 6: 'XXX.......XeXXXn', 7: '.XXx.......WWW..' },
      aura: '#bff4ff', head: [12, 3],
    },
    turtle: {
      pal: [{ T: '#4ade80', t: '#16a34a', S: '#a0642a', s: '#6b3e1e', y: '#e6c27a' },
            { T: '#4ade80', t: '#16a34a', S: '#7d8592', s: '#474d57', y: '#b5542a' },
            { T: '#4ade80', t: '#16a34a', S: '#3f6b3a', s: '#2a4a26', y: '#e6c27a', L: '#3ee07a', l: '#168a44', N: '#8a5a34' }],
      map: ['................', '................', '................', '................', '................', '................',
            '.....sssss......', '....sSySSys.....', '...sSSSSSSSs.TT.', '..sSySSySSSSsTeT', '..sSSSSSSySSsTTT', '..ssssssssssTTT.', '...TT.....TT....', '...tt.....tt....'],
      ov2: { 5: '.....y.y.y......' },
      ov3: { 1: '......LLL.......', 2: '.....LLLLL......', 3: '......LlL.......', 4: '.......N........', 5: '.....yN.y.......' },
      aura: '#3ee07a', head: [14, 8],
    },
    bunny: {
      pal: [{ U: '#f4f4f8', u: '#b8bccb', p: '#ff9ab0' },
            { U: '#d8b48a', u: '#8a6a4a', p: '#ff9ab0', B: '#2fb6ff' },
            { U: '#ffffff', u: '#c9d3e6', p: '#ff9ab0', Y: '#ffe9a8', y: '#ffc93c', B: '#ffe9a8' }],
      map: ['................', '...........u.u..', '...........U.U..', '...........UpUp.', '...........U.U..',
            '..........UUUUU.', '..........UeUUU.', '..........UUUpU.', '........UUUUUU..', '......UUUUUUUU..',
            '...uU.UUUUUUUU..', '...UUUUUUUUUU...', '....UUUUUUUUU...', '......uu..uu....'],
      ov2: { 8: 'BB......UUUUUU..', 10: 'B..uU.UUUUUUUU..', 12: '.BB.UUUUUUUUU...' },
      ov3: { 0: '........YYy.....', 1: '.......Y...u.u..', 2: '.......Y...U.U..', 3: '........Yy.UpUp.' },
      aura: '#ffe9a8', head: [12, 1],
    },
    drone: {
      pal: [{ M: '#c3cbd8', m: '#76808f', k: '#252b3b', O: '#ff8a1e', e: '#2fb6ff' },
            { M: '#7d8592', m: '#474d57', k: '#252b3b', O: '#ffc93c', e: '#ff8a1e' },
            { M: '#2a2238', m: '#140f20', k: '#0b0d16', O: '#c04aff', e: '#2fffd0', N: '#2fffd0' }],
      map: ['................', '................', '......kkkkk.....', '........k.......', '.....MMMMMMM....', '....MMMMMMMMM...',
            '....MkkkkkkkM...', '....MkekkkekM...', '....MkkkkkkkM...', '....MMMMMMMMM...', '.....mMMOMMm....', '......m...m.....', '.....m.....m....', '................'],
      ov2: { 1: '........O.......', 7: '...mMkekkkekMm..', 8: '..mmMkkkkkkkMmm.' },
      ov3: { 9: '....MMMNNMMMM...', 3: '..N.....k.....N.' },
      aura: '#c04aff', head: [8, 2], float: true,
    },
    phoenix: {
      pal: [{ Y: '#ffd23f', y: '#f59e0b', o: '#ff8a1e' },
            { Y: '#ff8a1e', y: '#c2410c', o: '#ffd23f', R: '#ef4444' },
            { Y: '#ffc93c', y: '#ff6a2a', o: '#fff1a8', R: '#ef4444', F: '#ff4a4a' }],
      map: ['................', '................', '................', '................',
            '...........y....', '..........YYY...', '.........YYYYY..', '.........YYeYYo.', '.........YYYYY..',
            '....YYYYYYYYY...', '...yYYYYYYYYY...', '....YYYYYYYYY...', '.....yYYYYYy....', '......o...o.....'],
      ov2: { 2: '..........R.R...', 3: '...........R....', 8: '..RR.....YYYYY..', 9: '.RRRYYYYYYYYY...', 10: 'RRRyYYYYYYYYY...' },
      ov3: { 5: '.......F..YYY...', 11: 'FF..YYYYYYYYY...', 12: 'FFF..yYYYYYy....', 13: '.F....o...o.....' },
      aura: '#ff6a2a', head: [11, 4],
    },
  };

  /* Accessories (drawn on the pet's head). Each is a tiny pixel map with its own palette. */
  const ACC = {
    party:    { map: ['..P..', '.PYP.', '.YPY.', 'PYPYP'], pal: { P: '#ff4a8a', Y: '#ffd23f' } },
    bow:      { map: ['PP.PP', 'PpPpP', 'PP.PP'], pal: { P: '#ff7ab0', p: '#c2186b' } },
    flower:   { map: ['.Y.', 'YoY', '.Y.'], pal: { Y: '#ffffff', o: '#ffc93c' } },
    pirate:   { map: ['..kkk..', '.kkWkk.', 'kkkkkkk'], pal: { k: '#1c1410', W: '#f2f2f2' } },
    headband: { map: ['RRRRRRR', '.....RR', '......R'], pal: { R: '#e33b3b' }, onEyes: -2 },
    glasses:  { map: ['kkk.kkk', 'kbk.kbk'], pal: { k: '#0b0d16', b: '#2f6fd1' }, onEyes: 0 },
  };

  function eyesOf(map) { for (let y = 0; y < map.length; y++) { const x = map[y].indexOf('e'); if (x >= 0) return [x, y]; } return null; }
  function rows(id, form) {
    const A = ART[id];
    const m = A.map.map(r => r.padEnd(16, '.').split(''));
    const apply = (ov) => { for (const [y, row] of Object.entries(ov || {})) [...row].forEach((c, x) => { if (c !== '.') m[y][x] = c; }); };
    if (form >= 1) apply(A.ov2);
    if (form >= 2) apply(A.ov3);
    return m;
  }
  const formOf = (lv) => (lv >= 10 ? 2 : lv >= 5 ? 1 : 0);

  /* Pixel group (no <svg>), 16×14 units with outline, at the origin. */
  function draw(id, lv = 1, { sleeping = false, acc = null, cls = '' } = {}) {
    const A = ART[id] || ART.dog, form = formOf(lv), P = A.pal[form] || A.pal[0];
    const m = rows(id in ART ? id : 'dog', form);
    const h = m.length, w = 16;
    const filled = (x, y) => y >= 0 && y < h && x >= 0 && x < w && m[y][x] !== '.';
    let ol = '', px = '', eyes = '';
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      if (filled(x, y)) {
        const c = m[y][x];
        if (c === 'e') {
          if (sleeping) eyes += `<rect x="${x - 0.2}" y="${y + 0.4}" width="1.4" height=".5" fill="${EYE}"/>`;
          else eyes += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${P.e || EYE}"/>`;
          px += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${P[m[y][x - 1]] || P[m[y][x + 1]] || '#888'}"/>`;
        } else px += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${P[c] || A.pal[1][c] || A.pal[0][c] || OUTLINE}"/>`;
        continue;
      }
      if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) ol += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`;
    }
    let accSvg = '';
    if (acc && ACC[acc]) {
      const a = ACC[acc], aw = a.map[0].length, ah = a.map.length;
      const ey = eyesOf(m);
      const [hx, hy] = a.onEyes != null && ey ? [ey[0], ey[1] + a.onEyes] : A.head;
      const ox = Math.round(hx - aw / 2), oy = a.onEyes != null ? hy : hy - ah;
      a.map.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') accSvg += `<rect x="${ox + x}" y="${oy + y}" width="1.02" height="1.02" fill="${a.pal[c]}"/>`; }));
      accSvg = `<g class="pet-acc">${accSvg}</g>`;
    }
    const aura = form === 2 ? `<ellipse class="pet-aura" cx="8" cy="9" rx="10" ry="8" fill="${A.aura}" opacity=".22"/>` : '';
    const z = sleeping ? `<text x="13" y="1" font-size="5" font-weight="900" fill="#c7d2fe" font-family="sans-serif" class="pet-z">z</text>` : '';
    return `<g class="pet-px ${A.float ? 'floating' : ''} ${cls}">${aura}<g fill="${OUTLINE}">${ol}</g>${px}<g class="pet-eyes">${eyes}</g>${accSvg}${z}</g>`;
  }
  /* Standalone <svg> (cards, popups). */
  function svg(id, lv = 1, opts = {}) {
    return `<svg viewBox="-3 -4 22 20" class="pet-svg" shape-rendering="crispEdges" aria-hidden="true">${draw(id, lv, opts)}</svg>`;
  }
  return { draw, svg, formOf, ACC, ART };
})();
