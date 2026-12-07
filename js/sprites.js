/* QuestFit — pixel sprites for the enemies ("bad habits"), drawn pixel by pixel.
   Each sprite is a grid of characters; each character maps to a color in the sprite's palette.
   The renderer adds a bold dark outline automatically, and pixels marked as eyes blink. */
'use strict';

const Sprites = (() => {
  const OUTLINE = '#0b0d1a';

  /* '.' = empty. Every other character is a palette color. Characters listed in `blink` are the eyes. */
  const FOES = [
    { // 0 — Excuse Goblin: sneaky, always has an excuse scroll
      name: 'Excuse Goblin', blink: 'y',
      pal: { g: '#5cc04a', G: '#2f7a2a', h: '#a6ec74', y: '#ffd23f', K: '#14140f', w: '#ffffff', b: '#8a5a2b', B: '#5a3a1a', s: '#f6e7bd', S: '#c9a86a', r: '#e04040' },
      map: [
        '........................',
        '........................',
        '...G..............G.....',
        '...GG....GGGGGG..GG.....',
        '...GgG..GgggggggGgG.....',
        '....GgGGghhggggggG......',
        '.....GggggggggggG.......',
        '.....GgyyggggyygG.......',
        '.....GgyKggggyKgG.......',
        '.....GggggggggggG.......',
        '......GgwgwgwwgG........',
        '.......GGggggGG.........',
        '.....bbbBGGGGBbbb.......',
        '....gbbbbbbbbbbbbg......',
        '...gGbbbbrbbbbbbsssS....',
        '...gGBbbbrbbbbbsKKKsS...',
        '....g.bbbbbbbbbsssssS...',
        '......BbbbbbbbBsKKKsS...',
        '......BBBB..BBBsssssS...',
        '......ggG....ggG.SSS....',
        '.....gggG...gggG........',
        '.....GGGG...GGGG........',
        '........................',
        '........................',
      ] },
    { // 1 — Sugar Imp: candy jester with a lollipop staff
      name: 'Sugar Imp', blink: 'e',
      pal: { p: '#ff6fb5', P: '#c23a85', l: '#ffc2e2', y: '#ffe14f', Y: '#d1a400', s: '#ffd7b0', S: '#e0a37a', e: '#2b1030', w: '#ffffff', c: '#4fd1ff', C: '#1d8ac0', m: '#a0136a' },
      map: [
        '........................',
        '...y................y...',
        '...YP..............pY...',
        '....PP............pp....',
        '.....PPp........ppp.....',
        '......PPppppppppppp.....',
        '.......PPpppppppp.......',
        '........ssssssss........',
        '.......sSssssssSs.......',
        '.......sseesseess.......',
        '.......sswesswess....cc.',
        '.......ssssssssss...cwcc',
        '........smmmmmms....cccC',
        '.........ssmmss......CC.',
        '......pppPlllPppp.....y.',
        '.....ppPlpllllplPpp...y.',
        '....ss.ppllPPllpp.ss..y.',
        '....SS.ppppPPpppp.SSyyy.',
        '.......PP.pppp.PP.....y.',
        '.......yy.PPPP.yy.....y.',
        '.......PP......PP.....y.',
        '......PPP......PPP....y.',
        '......yyy......yyy......',
        '........................',
      ] },
    { // 2 — Snooze Knight: armored knight with an alarm-clock head
      name: 'Snooze Knight', blink: 'e',
      pal: { r: '#e33b3b', R: '#9c1f1f', w: '#ffffff', W: '#c9d3e6', e: '#1c2333', a: '#8fa3c7', A: '#55678f', h: '#d7e2f5', k: '#1c2333', y: '#ffd23f', b: '#6a4a2a' },
      map: [
        '........................',
        '.....rr..........rr.....',
        '....rRRr........rRRr....',
        '.....rr.rrrrrrrr.rr.....',
        '.......rRwwwwwwRr.......',
        '......rRwwwwkwwwRr......',
        '......rwwwwwkwwwwr......',
        '......rweeewkweeer......',
        '......rwwwwwkkkwwr......',
        '......rwwwwwwwwwwr......',
        '......rRwwwwwwwwRr......',
        '.......rRRwwwwRRr.......',
        '.....AAarrrrrrrraAA.....',
        '....AhhaaaaaaaaaahhA....',
        '...AhaAAaayyyyaaAAahA...',
        '...Aaa.Aaaayyaaaa.aaA...',
        '...WW..AaaaaaaaaA..WW...',
        '...WW..AAAAAAAAAA..WW...',
        '.......aaa....aaa.......',
        '.......aAa....aAa.......',
        '.......aAa....aAa.......',
        '......AAAA....AAAA......',
        '......AAAA....AAAA......',
        '........................',
      ] },
    { // 3 — Static Ninja: shadow ninja made of screen noise, red scarf
      name: 'Static Ninja', blink: 'w',
      pal: { n: '#3b4fa0', N: '#26336e', m: '#6a82d8', w: '#ffffff', r: '#ff3d4d', R: '#a81a2a', s: '#e8c6a6', g: '#9aa6c8', k: '#1a2040', b: '#e6eeff', h: '#6a4a2a' },
      map: [
        '........................',
        '.........nnnnnn....b....',
        '........nNnnnnnn..b.....',
        '.......nnnnnnnnnnb......',
        '.......nmnnnnnnmb.......',
        '.......Nssssssshn.......',
        '.......nwwsssswwn.......',
        '.......nNnnnnnnNn..rr...',
        '.......nnnnnnnnnn.rRr...',
        '.....rrrrrrrrrrrrrR.....',
        '....rRRrrrrrrrrrRr......',
        '....g.nnnnnnnnnnn.g.....',
        '...gg.nNnnmnnnnNn.gg....',
        '..g...nnnnmnnnnnn...g...',
        '......nnnnnnnnnnn.......',
        '......NnnnnnnnnnN.......',
        '.......rrrrrrrrr........',
        '.......nnnn.nnnn........',
        '......nnnn...nnnn.......',
        '.....nnnn.....nnnn......',
        '.....NNN.......NNN......',
        '....kkkk.......kkkk.....',
        '........................',
        '........................',
      ] },
    { // 4 — Couch Golem: a chunky sofa brute with cushions
      name: 'Couch Golem', blink: 'y',
      pal: { b: '#b4652f', B: '#7a3f17', l: '#d98a4e', c: '#e6c27a', C: '#b8924a', y: '#ffd23f', k: '#1c1208', w: '#ffffff', g: '#6b6b6b' },
      map: [
        '........................',
        '........................',
        '.....bbbbbbbbbbbbbb.....',
        '....bllllllllllllllb....',
        '....blyyklllllyykllb....',
        '....blyykllllllyykll....',
        '....bllllllllllllllb....',
        '....bllkwkwkwkwkllb.....',
        '..bbbllllllllllllllbbb..',
        '.bllbBBBBBBBBBBBBBBblb..',
        '.blbbcccccCcccccCcbblb..',
        '.blbbccccCccccccCccblb..',
        '.blbbcccCccccccCcccblb..',
        '.bbbbBBBBBBBBBBBBBBbbb..',
        '.bBBBBBBBBBBBBBBBBBBBB..',
        '..bBBBBBBBBBBBBBBBBBb...',
        '...gg..............gg...',
        '...gg..............gg...',
        '..ggg..............ggg..',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
      ] },
    { // 5 — Doomscroll Demon: purple imp with a glowing phone shield
      name: 'Doomscroll Demon', blink: 'y',
      pal: { p: '#8b4fe0', P: '#5a2aa8', l: '#b48af0', h: '#f2f2f2', y: '#fff34f', k: '#140a24', c: '#5ee8ff', C: '#1aa3c8', d: '#2b2f3a', w: '#ffffff', r: '#ff4a6a' },
      map: [
        '........................',
        '.....h............h.....',
        '.....hh..........hh.....',
        '......hh.pppppp.hh......',
        '.......hppppppppph......',
        '.......pplpppppppp......',
        '.......ppyypppyypp......',
        '.......ppykpppykpp......',
        '.......pppppppppppp.....',
        '........pkwkwkwkpp......',
        '.........pppppppp.......',
        '......ddddPpppppPpp.....',
        '.....dccccdpppppppl.....',
        '.....dcwccdpppppppl.....',
        '.....dccccdPpppppPl.....',
        '.....dcccCdpppppp.p.....',
        '.....dccCCdpppppp..p....',
        '.....dddddd.PPPP....p...',
        '...........pp..pp....pr.',
        '...........pp..pp....rr.',
        '..........ppp..ppp......',
        '..........PPP..PPP......',
        '........................',
        '........................',
      ] },
    { // 6 — Burnout Wraith: tired grey ghost with an ember core
      name: 'Burnout Wraith', blink: 'e',
      pal: { g: '#b9c0d0', G: '#7d8496', l: '#e3e8f2', o: '#ff8a1f', O: '#ffd23f', r: '#d9481c', e: '#2a2d3a', k: '#1a1c26' },
      map: [
        '........................',
        '..........gggg..........',
        '........ggllgggg........',
        '.......glllggggggg......',
        '......gllgggggggggg.....',
        '......glgGGgggGGggg.....',
        '......ggeeeggggeeegg....',
        '......gggekggggkegg.....',
        '......ggggggggggggg.....',
        '......gggggkkkggggg.....',
        '.....gggggggggggggggg...',
        '....gggggggrorrggggggg..',
        '...gg.ggggrOOorggggg.gg.',
        '..gg..ggggroOOrggggg..g.',
        '......gggggrrrgggggg....',
        '......Gggggggggggggg....',
        '......GgggggggggggG.....',
        '.....GggggGgggGgggG.....',
        '.....GgGgGGgGgGGgG......',
        '......G.G..G.G..G.......',
        '........................',
        '........................',
        '........................',
        '........................',
      ] },
    { // 7 — Overthink Owl-Mage: owl wizard with spinning thoughts
      name: 'Overthink Owl', blink: 'y',
      pal: { b: '#2c5fd6', B: '#1a3a8a', s: '#ffd23f', o: '#a8742f', O: '#6e4a1c', l: '#e8c98f', y: '#fff6c2', k: '#1a1208', w: '#ffffff', n: '#ff9d2e', t: '#cfe6ff' },
      map: [
        '..............tt........',
        '...........b.tttt.......',
        '..........bBb.tt........',
        '.........bbsbb..........',
        '........bbbbbbb.........',
        '.......bbbbbsbbb........',
        '.....BBBBBBBBBBBBB......',
        '.......oOooooooOo.......',
        '......oyyyooooyyyo......',
        '......oykyonnoykyo......',
        '......oyyyonnoyyyo......',
        '......oooooonooooo......',
        '.....ooOllllllllOoo.....',
        '....oOollllllllllOoo....',
        '...oOooll.ll.ll.lOooo...',
        '...oo.ollllllllllo.oo...',
        '.......oOllllllOo.......',
        '........oOOOOOOo........',
        '.........nn..nn.........',
        '........nnn..nnn........',
        '........................',
        '........................',
        '........................',
        '........................',
      ] },
    { // 8 — Fast Food Ogre: big ogre with a burger helmet and a fries club
      name: 'Fast Food Ogre', blink: 'e',
      pal: { o: '#e07a2e', O: '#a3501a', u: '#e8a849', U: '#b97a24', g: '#5ec24a', m: '#7a3a1a', c: '#ffd23f', e: '#1c1208', w: '#ffffff', f: '#ffd84f', F: '#d13a2a', s: '#f2d6a2' },
      map: [
        '........................',
        '.......uuuuuuuuuu.......',
        '......uusuusuusuuu......',
        '.....uuuuuuuuuuuuuu.....',
        '.....gggggggggggggg.....',
        '.....mmmmmmmmmmmmmm.....',
        '......oooooooooooo......',
        '......oeewooooweeo......',
        '......oooooooooooo..fff.',
        '......ooowwwwwwooo..fff.',
        '.......oooooooooo..fFfF.',
        '....OOoooooooooooOOFFFF.',
        '...OoooooocccoooooOoFF..',
        '..OoooooooccoooooooOo...',
        '..Ooo.ooooooooooo.oOo...',
        '..oo..OoooooooooO..o....',
        '......OOOOOOOOOOO.......',
        '.......ooo....ooo.......',
        '.......ooo....ooo.......',
        '......OOOO....OOOO......',
        '......OOOO....OOOO......',
        '........................',
        '........................',
        '........................',
      ] },
    { // 9 — Deadline Reaper: hooded reaper with an hourglass and a scythe
      name: 'Deadline Reaper', blink: 'r',
      pal: { k: '#1a1a2e', K: '#0b0b16', d: '#2e2e4a', r: '#ff3d3d', s: '#c9d3e6', S: '#8a95ad', h: '#e6c27a', H: '#a8803a', a: '#ffe48a' },
      map: [
        '..sssss.................',
        '.sSSSSss................',
        'sS.....ss...............',
        's.......s.kkkkk.........',
        '........skkkkkkkk.......',
        '........kkddddddkk......',
        '.......kkdKKKKKKdk......',
        '.......kkdKrKKrKdk......',
        '.......kkdKKKKKKdk......',
        '.......kkkdKKKKdkkk.....',
        '......kkkkkkkkkkkkkk....',
        '.....kkdkkkkkkkkkkdkk...',
        '....kkddkkkhhhhkkkddk...',
        '........kkkhaahkkk......',
        '........kkkkhhkkkk......',
        '........kkkhaahkkk......',
        '........kkkhhhhkkk......',
        '.......kkkkkkkkkkkk.....',
        '.......kkkkkkkkkkkkk....',
        '......kkdkkdkkdkkdkk....',
        '......k.kk.kk.kk.kk.....',
        '........................',
        '........................',
        '........................',
      ] },
    { // 10 — Sloth Dragon: the final bad habit, a huge lazy dragon with a crown
      name: 'Sloth Dragon', blink: 'y',
      pal: { g: '#3f9e5a', G: '#22603a', l: '#7fd38e', b: '#e6d27a', w: '#c4f0d0', y: '#ffd23f', k: '#10180f', r: '#e04040', c: '#ffcc33', C: '#c78a10', t: '#f6f6f6' },
      map: [
        '........cc.cc.cc........',
        '........cCccCccCc.......',
        '...w....ccccccccc....w..',
        '..wwg..ggggggggggg..gww.',
        '.wwwgggglggggggggggggwww',
        '.www.gglggyykgggyykggwww',
        '..ww.ggggggggggggggggww.',
        '.....ggggtgtgtgtggggg...',
        '.....gGgggggggggggggGg..',
        '....ggGGggggrrrgggGGgg..',
        '...gggggGGGGGGGGGGgggg..',
        '..ggggbbbbbbbbbbbbbgggg.',
        '..gg.gbbbbbbbbbbbbbg.ggg',
        '..g..gbbbbbbbbbbbbbg..gg',
        '.....gGbbbbbbbbbbbGg...g',
        '.....ggGGGGGGGGGGGgg...g',
        '.....ggg.........ggg..gg',
        '....gggg.........gggggg.',
        '....GGGG.........GGGG...',
        '........................',
        '........................',
        '........................',
        '........................',
        '........................',
      ] },
  ];

  /* Render a sprite to an SVG string. Adds a 1-pixel outline around the shape. */
  function render(i, { cls = 'enemy-svg', sleeping = false, boss = false } = {}) {
    const f = FOES[i] || FOES[0];
    const rows = f.map.map(r => r.padEnd(24, '.').slice(0, 24));
    const H = rows.length, W = 24;
    const filled = (x, y) => y >= 0 && y < H && x >= 0 && x < W && rows[y][x] !== '.';
    let outline = '', body = '', eyes = '';
    for (let y = -1; y <= H; y++) {
      for (let x = -1; x <= W; x++) {
        if (filled(x, y)) continue;
        if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) outline += `M${x} ${y}h1v1h-1z`;
      }
    }
    for (let y = 0; y < H; y++) {
      let x = 0;
      while (x < W) {
        const ch = rows[y][x];
        if (ch === '.') { x++; continue; }
        let n = 1;
        while (x + n < W && rows[y][x + n] === ch) n++;
        const isEye = f.blink && f.blink.includes(ch);
        const color = sleeping && isEye ? OUTLINE : f.pal[ch] || '#ff00ff';
        const rect = `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${color}"/>`;
        if (isEye && !sleeping) eyes += rect; else body += rect;
        x += n;
      }
    }
    // Crop to the drawn pixels (+ outline) so the feet sit on the ground in the arena.
    let minX = W, maxX = 0, minY = H, maxY = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (filled(x, y)) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    const cx = Math.round((minX + maxX) / 2);
    const zz = sleeping ? `<text x="${maxX - 2}" y="${minY + 2}" font-size="4" font-weight="900" fill="#c7d2fe" font-family="sans-serif">z</text><text x="${maxX + 1}" y="${minY - 1}" font-size="3" font-weight="900" fill="#c7d2fe" font-family="sans-serif">z</text>` : '';
    const t = minY - 1;   // crown sits right on top of the head
    const crown = boss ? `<path d="M${cx - 4} ${t} L${cx - 3} ${t - 3} L${cx - 1.5} ${t - 1} L${cx} ${t - 4} L${cx + 1.5} ${t - 1} L${cx + 3} ${t - 3} L${cx + 4} ${t} Z" fill="#ffcc33" stroke="#0b0d1a" stroke-width=".6"/>` : '';
    const top = boss ? Math.min(minY - 2, t - 5) : minY - 2;
    const vw = Math.max(maxX - minX + 5, 14), vx = cx - vw / 2;
    return `<svg viewBox="${vx} ${top} ${vw} ${maxY - top + 2}" class="${cls} px-sprite ${boss ? 'boss' : ''}" shape-rendering="crispEdges" role="img" aria-label="${f.name}">
      <path d="${outline}" fill="${OUTLINE}"/>${body}<g class="px-eyes">${eyes}</g>${zz}${crown}</svg>`;
  }

  return { FOES, render, count: FOES.length };
})();
