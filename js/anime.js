/* QuestFit — anime / manga effects: speed lines, impact frames, Japanese SFX text, the morning VS intro,
   special move names and phone vibration. */
'use strict';

const Anime = (() => {
  const RM = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VIBE_KEY = 'questfit.vibrate';
  let vibrateOn = true;
  try { vibrateOn = localStorage.getItem(VIBE_KEY) !== '0'; } catch { /* ignore */ }

  /* Japanese sound effects, by moment. */
  const SFX = {
    hit: ['ズバッ!', 'ドン!', 'バシッ!', 'ザン!'],
    hammer: ['ドゴォ!', 'ズドン!'],
    crit: ['バキッ!!', 'ドカーン!!', 'ズガァン!!'],
    defeat: ['ドーン!!', 'ドォン!!'],
    boss: ['ゴゴゴゴ…', 'ドドドド…'],
    levelup: ['レベルアップ!'],
    fight: ['ファイト!'],
  };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  /* Special move names for critical hits: element from the weapon's effect + a move for the weapon type. */
  const MOVES = { sword: 'Slash', axe: 'Cleaver', hammer: 'Quake', blade: 'Iai Strike', none: 'Fist' };
  const ELEMENTS = { power: 'Blazing', crit: 'Lightning', gold: 'Golden', hp: 'Titan', armor: 'Iron', luck: 'Lucky Star', regen: 'Healing', combo: 'Gale' };
  const UNIQUE_MOVES = { executioner: "Executioner's Verdict", phoenix: 'Phoenix Rising', midas: 'Midas Touch', secondwind: 'Second Wind Burst', timelord: 'Time Stop Strike', vampire: 'Crimson Fang' };
  function moveName() {
    const w = Game.equippedItem('weapon');
    if (!w) return 'Hero Fist!';
    if (w.unique && UNIQUE_MOVES[w.unique]) return UNIQUE_MOVES[w.unique] + '!';
    const base = (w.base || 'Sword').toLowerCase();
    const el = w.effects && w.effects[0] ? ELEMENTS[w.effects[0].id] : 'Hero';
    return `${el} ${MOVES[base] || 'Slash'}!`;
  }

  function vibrate(pattern) {
    if (!vibrateOn || !navigator.vibrate) return;
    try { navigator.vibrate(pattern); } catch { /* ignore */ }
  }
  function setVibrate(on) { vibrateOn = !!on; try { localStorage.setItem(VIBE_KEY, on ? '1' : '0'); } catch { /* ignore */ } }

  function layer(cls, html = '', ms = 900, parent = document.body) {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    parent.appendChild(el);
    setTimeout(() => el.remove(), ms);
    return el;
  }
  /* Manga speed lines radiating from the center (full screen or inside an element). */
  function speedLines(parent, color = 'rgba(255,255,255,.9)') {
    if (RM()) return;
    const el = layer('speed-lines', '', 700, parent || document.body);
    el.style.setProperty('--sl', color);
    if (!parent) el.classList.add('full');
  }
  /* Impact frame: a split-second black-and-white flash. */
  function impact() {
    if (RM()) return;
    layer('impact-frame', '', 380);
  }
  /* Big stroked Japanese sound-effect text. kind = key in SFX or a literal string. */
  function sfx(kind, parent, opts = {}) {
    if (RM()) return;
    const text = SFX[kind] ? pick(SFX[kind]) : kind;
    const el = layer(`sfx-text ${opts.cls || ''}`, text, opts.ms || 1000, parent || document.body);
    el.style.setProperty('--rot', `${(Math.random() * 16 - 8).toFixed(1)}deg`);
    if (opts.x != null) el.style.left = opts.x;
    if (opts.y != null) el.style.top = opts.y;
    return el;
  }

  /* Morning "VS" intro: hero vs today's enemy, split screen, then FIGHT. Tap to skip. */
  function vsIntro({ heroSvg, heroName, enemySvg, enemyName, rest, title }) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = `vs-intro ${RM() ? 'still' : ''}`;
      el.innerHTML = `
        <div class="vs-side vs-hero"><div class="vs-art">${heroSvg}</div><div class="vs-name">${heroName}</div></div>
        <div class="vs-side vs-enemy"><div class="vs-art">${enemySvg}</div><div class="vs-name">${enemyName}</div></div>
        <div class="vs-mark">VS</div>
        <div class="vs-title">${title || ''}</div>
        <div class="vs-fight">${rest ? 'おやすみ… <small>REST DAY</small>' : 'ファイト! <small>FIGHT!</small>'}</div>
        <div class="vs-skip">tap to start</div>`;
      document.body.appendChild(el);
      vibrate([30, 60, 30]);
      let done = false;
      const end = () => { if (done) return; done = true; el.classList.add('out'); setTimeout(() => { el.remove(); resolve(); }, 350); };
      el.addEventListener('click', end);
      setTimeout(end, RM() ? 1800 : 3400);
    });
  }

  return { speedLines, impact, sfx, vsIntro, vibrate, setVibrate, moveName, get vibrateOn() { return vibrateOn; } };
})();
