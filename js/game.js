/* QuestFit — game rules & state. No DOM access in this file. */
'use strict';

const Game = (() => {
  const STORAGE_KEY = 'questfit.save.v1';
  let state = null;

  /* ---------- helpers ---------- */
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function todayKey(d = new Date()) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }
  const keyToDate = (k) => new Date(k + 'T12:00:00');
  function daysBetween(a, b) { return Math.round((keyToDate(b) - keyToDate(a)) / 86400000); }
  function weekKey(k = todayKey()) {           // Monday of the week
    const d = keyToDate(k);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return todayKey(d);
  }
  function daysLeftInWeek(k = todayKey()) { return 7 - ((keyToDate(k).getDay() + 6) % 7); } // Mon=7 … Sun=1
  function niceRound(n) { return n >= 40 ? Math.round(n / 5) * 5 : Math.max(1, Math.round(n)); }
  function hashStr(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
  function shuffle(a) {
    const arr = a.slice();
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }

  /* ---------- levels ---------- */
  function xpToNext(level) { return Math.round(100 * Math.pow(level, 1.5) + 50); }
  function levelInfo(totalXP) {
    let level = 1, into = Math.max(0, totalXP);
    while (into >= xpToNext(level)) { into -= xpToNext(level); level++; }
    return { level, into, need: xpToNext(level), pct: into / xpToNext(level) };
  }
  const level = () => levelInfo(state.hero.totalXP).level;
  function rankFor(lv) { let r = RANKS[0]; for (const x of RANKS) if (lv >= x.level) r = x; return r; }
  function hunterRank(lv) { let r = HUNTER_RANKS[0]; for (const x of HUNTER_RANKS) if (lv >= x.level) r = x; return state && state.sys ? HUNTER_RANKS[Math.min(HUNTER_RANKS.indexOf(r), state.sys.rankIdx)] : r; }
  function nextRank(lv) { return RANKS.find(r => r.level > lv) || null; }
  /* Max HP without wounds, and what is left of it: every wound takes 10% until you win 2 days in a row. */
  function fullHP(lv) { return 100 + (lv - 1) * 5 + (state ? state.skills.tank * 10 + gearStats().hp : 0); }
  function maxHP(lv, wounds = state ? state.hero.wounds || 0 : 0) { return Math.max(1, Math.round(fullHP(lv) * (1 - wounds * BATTLE.wound))); }
  const heroMaxHP = () => maxHP(level());

  function requirements(lv, diffId) {
    const D = DIFFICULTIES[diffId];
    return {
      workouts: Math.min(D.maxW, D.baseW + Math.floor((lv - 1) / D.stepW)),
      tasks:    Math.min(D.maxT, D.baseT + Math.floor((lv - 1) / D.stepT)),
    };
  }
  function workoutAmount(w, lv, diffId, scale = 1) {
    const D = DIFFICULTIES[diffId];
    return niceRound(w.base * D.rep * (1 + (lv - 1) * D.repGrowth * (w.growth ?? 1)) * scale * fitMult(w.id));
  }
  /* How this player's own answers (too easy / too hard) change an exercise. 1 = the standard amount. */
  const fitMult = (exId) => Math.pow(FIT.step, (state && state.fit && state.fit[exId]) || 0);
  const levelXpScale = (lv) => 1 + (lv - 1) * 0.03;
  const workoutXP = (w, lv, d) => Math.round(w.xp * DIFFICULTIES[d].xp * levelXpScale(lv));
  const effortXP = (e, lv, d) => Math.round(EFFORTS[e].xp * DIFFICULTIES[d].xp * levelXpScale(lv));
  const goalBonusXP = (lv, d) => Math.round(60 * DIFFICULTIES[d].xp * levelXpScale(lv));

  /* ---------- skills ---------- */
  function skillPoints() {
    const total = Math.floor(level() / 5);
    const spent = Object.values(state.skills).reduce((a, b) => a + b, 0);
    return { total, spent, free: Math.max(0, total - spent) };
  }
  function spendSkill(id) {
    if (!SKILLS[id] || skillPoints().free < 1 || state.skills[id] >= SKILLS[id].max) return false;
    state.skills[id]++;
    save(); return true;
  }
  function resetSkills() {
    for (const k of Object.keys(state.skills)) state.skills[k] = 0;
    state.hero.hp = Math.min(state.hero.hp, heroMaxHP());
    save();
  }
  const critChance = () => 0.06 + state.skills.lucky * 0.03 + gearStats().crit / 100;

  /* ---------- gear ---------- */
  function equippedItem(slot) {
    const id = state.equipped[slot];
    return id ? state.inventory.find(i => i.id === id) || null : null;
  }
  function setInfo() {
    const counts = {};
    for (const slot of Object.keys(SLOTS)) { const it = equippedItem(slot); if (it) counts[it.tier] = (counts[it.tier] || 0) + 1; }
    let best = null, count = 0;
    for (const [t, c] of Object.entries(counts)) if (c > count) { count = c; best = +t; }
    const bonus = count >= 5 ? 12 : count >= 3 ? 4 : 0;
    return { material: best == null ? null : MATERIALS[best], count, bonus };
  }
  function gearBonus() {
    let total = 0;
    for (const slot of Object.keys(SLOTS)) { const it = equippedItem(slot); if (it) total += it.bonus; }
    return total + setInfo().bonus;
  }
  /* Sum of all effects on equipped gear. */
  function gearStats() {
    const out = { uniques: new Set(), taskXp: 0, xp: 0, sets: {} };
    for (const k of Object.keys(EFFECTS)) out[k] = 0;
    if (!state) return out;
    for (const slot of Object.keys(SLOTS)) {
      const it = equippedItem(slot);
      if (!it) continue;
      for (const e of it.effects || []) out[e.id] = (out[e.id] || 0) + e.value;
      if (it.unique) out.uniques.add(it.unique);
    }
    const pet = activePet();
    // A happy pet (mood 65+) gives +25% bonus.
    if (pet) for (const [k, v] of Object.entries(PETS[pet.id].bonus(pet.level))) out[k] = (out[k] || 0) + v * ((pet.mood ?? 60) >= 65 ? 1.25 : 1);
    // Special set bonuses: 3 pieces and 5 pieces of the same set.
    out.sets = setCounts();
    for (const [id, n] of Object.entries(out.sets)) {
      const b = n >= 5 ? GEAR_SETS[id].bonus[5] : n >= 3 ? GEAR_SETS[id].bonus[3] : null;
      if (b) for (const [k, v] of Object.entries(b)) out[k] = (out[k] || 0) + v;
    }
    // The System: your Shadow Army and your job.
    if (state.sys) {
      for (const sh of state.sys.shadows) for (const [k, v] of Object.entries(shadowBonus(sh))) out[k] = (out[k] || 0) + v;
      if (state.sys.job && JOBS[state.sys.job]) for (const [k, v] of Object.entries(JOBS[state.sys.job].bonus)) out[k] = (out[k] || 0) + v;
    }
    out.armor = Math.min(60, out.armor);
    return out;
  }
  function setCounts() {
    const c = {};
    if (!state) return c;
    for (const slot of Object.keys(SLOTS)) { const it = equippedItem(slot); if (it && it.set && GEAR_SETS[it.set]) c[it.set] = (c[it.set] || 0) + 1; }
    return c;
  }
  function rollEffects(slot, rarity, tier) {
    const n = EFFECT_COUNT[rarity] || 0;
    const pool = SLOT_EFFECTS[slot].slice();
    const out = [];
    while (out.length < n && pool.length) {
      const id = pick(pool);
      for (let i = pool.length - 1; i >= 0; i--) if (pool[i] === id) pool.splice(i, 1);
      const E = EFFECTS[id];
      const bonus = rarity === 'legendary' ? 1.3 : rarity === 'epic' ? 1.15 : 1;
      out.push({ id, value: Math.max(1, Math.round((rand(E.min, E.max) + tier * E.perTier) * bonus)) });
    }
    return out;
  }
  function itemName(it) {
    const mat = MATERIALS[it.tier];
    if (it.set) return it.unique ? `${UNIQUES[it.unique].name} ${it.base}` : it.base;
    if (it.unique) return `${UNIQUES[it.unique].name} ${mat} ${it.base}`;
    const suffix = it.effects && it.effects[0] ? ` ${EFFECTS[it.effects[0].id].suffix}` : '';
    return `${mat} ${it.base}${suffix}`;
  }
  function baseOf(it) {
    const words = it.name.split(' ');
    return SLOTS[it.slot].bases.find(b => words.includes(b)) || SLOTS[it.slot].bases[0];
  }

  /* Drop odds. Luck (level, difficulty, Lucky skill, luck gear) helps, but is capped so Epic and Legendary stay rare:
     Common 65% → 45%, Rare 27% → 36%, Epic 7% → 15%, Legendary 1% → 4%. */
  function dropWeights(lv, diffId) {
    const luck = Math.min(30, lv * 0.4 + DIFFICULTIES[diffId].lootLuck * 0.5 + state.skills.lucky * 2 + gearStats().luck * 0.5);
    return {
      common: Math.max(45, 65 - luck * 0.7),
      rare: 27 + luck * 0.3,
      epic: Math.min(15, 7 + luck * 0.27),
      legendary: Math.min(4, 1 + luck * 0.1),
    };
  }
  function dropOdds() {
    const w = dropWeights(level(), state.hero.difficulty), sum = Object.values(w).reduce((a, b) => a + b, 0);
    return Object.fromEntries(RARITY_ORDER.map(k => [k, Math.round(w[k] / sum * 1000) / 10]));
  }
  function rollRarity(lv, diffId, min = 'common', legendaryChance = null) {
    // Epic crates (10%) and weekly bosses (15%) use a fixed Legendary chance on top of a guaranteed Epic.
    if (min === 'epic' && legendaryChance != null) return Math.random() < legendaryChance ? 'legendary' : 'epic';
    const w = dropWeights(lv, diffId);
    const allowed = RARITY_ORDER.slice(RARITY_ORDER.indexOf(min));
    const sum = allowed.reduce((a, k) => a + w[k], 0);
    let r = Math.random() * sum;
    for (const k of allowed) { r -= w[k]; if (r <= 0) return k; }
    return allowed[0];
  }
  function makeItem(lv, diffId, { slot, minRarity, legendaryChance } = {}) {
    slot = slot || pick(Object.keys(SLOTS));
    const rarity = rollRarity(lv, diffId, minRarity, legendaryChance);
    const tier = clamp(Math.floor((lv - 1) / 4) + rand(-1, 1) + RARITY_ORDER.indexOf(rarity) - 1, 0, MATERIALS.length - 1);
    const R = RARITIES[rarity];
    const it = { id: uid(), slot, rarity, bonus: rand(R.min, R.max) + Math.floor(tier / 2), base: pick(SLOTS[slot].bases), tier, found: todayKey() };
    it.effects = rollEffects(slot, rarity, tier);
    if (rarity === 'legendary') it.unique = pick(Object.keys(UNIQUES));
    it.name = itemName(it);
    return it;
  }
  /* A piece from a special set: only from weekly bosses and the Anime crate. Always Epic, sometimes Legendary.
     It prefers set pieces you don't own yet, so a set can actually be finished. */
  function makeSetItem(lv, { set, slot, legendaryChance = 0.12 } = {}) {
    const owned = new Set(state ? state.inventory.filter(i => i.set).map(i => i.set + '|' + i.slot) : []);
    const all = [];
    for (const id of Object.keys(GEAR_SETS)) for (const sl of Object.keys(SLOTS)) if ((!set || set === id) && (!slot || slot === sl)) all.push([id, sl]);
    const fresh = all.filter(([id, sl]) => !owned.has(id + '|' + sl));
    [set, slot] = pick(fresh.length && Math.random() < 0.75 ? fresh : all);
    const rarity = Math.random() < legendaryChance ? 'legendary' : 'epic';
    const tier = clamp(Math.floor((lv - 1) / 4) + 1, 0, MATERIALS.length - 1);
    const R = RARITIES[rarity];
    const it = { id: uid(), slot, set, rarity, bonus: rand(R.min, R.max) + Math.floor(tier / 2) + 1, base: GEAR_SETS[set].pieces[slot], tier, found: todayKey() };
    it.effects = rollEffects(slot, rarity, tier);
    if (rarity === 'legendary') it.unique = pick(Object.keys(UNIQUES));
    it.name = itemName(it);
    return it;
  }
  function reforgePrice(it) { return 60 + it.tier * 15 + RARITY_ORDER.indexOf(it.rarity) * 40; }
  /* Re-roll an item's effects (and unique power) for gold. */
  function reforge(itemId) {
    const it = state.inventory.find(i => i.id === itemId);
    if (!it || it.rarity === 'common') return { ok: false };
    const price = reforgePrice(it);
    if (state.hero.gold < price) return { ok: false, reason: 'gold' };
    state.hero.gold -= price;
    it.effects = rollEffects(it.slot, it.rarity, it.tier);
    if (it.rarity === 'legendary') it.unique = pick(Object.keys(UNIQUES).filter(u => u !== it.unique));
    it.name = itemName(it);
    state.stats.reforges = (state.stats.reforges || 0) + 1;
    state.hero.hp = Math.min(state.hero.hp, heroMaxHP());
    save();
    return { ok: true, item: it, events: checkAchievements() };
  }
  function giveItem(item) {
    state.inventory.push(item);
    // A slot you emptied on purpose stays empty until you equip something yourself.
    const autoEquip = !state.equipped[item.slot] && !(state.keepEmpty && state.keepEmpty[item.slot]);
    if (autoEquip) state.equipped[item.slot] = item.id;
    return autoEquip;
  }
  function unequip(slot) {
    if (!state.equipped[slot]) return [];
    state.equipped[slot] = null;
    state.keepEmpty = { ...(state.keepEmpty || {}), [slot]: true };
    state.hero.hp = Math.min(state.hero.hp, heroMaxHP());
    save();
    return checkAchievements();
  }
  function unequipAll() {
    let any = false;
    for (const slot of Object.keys(SLOTS)) if (state.equipped[slot]) { unequip(slot); any = true; }
    state.keepEmpty = Object.fromEntries(Object.keys(SLOTS).map(k => [k, true]));
    save();
    return any;
  }
  function equip(itemId) { const it = state.inventory.find(i => i.id === itemId); if (it) { state.equipped[it.slot] = it.id; if (state.keepEmpty) delete state.keepEmpty[it.slot]; if (Object.values(setCounts()).some(n => n >= 5)) state.stats.fullSet = true; state.hero.hp = Math.min(state.hero.hp, heroMaxHP()); save(); } return checkAchievements(); }
  function discard(itemId) {
    const it = state.inventory.find(i => i.id === itemId);
    if (!it) return;
    if (state.equipped[it.slot] === it.id) state.equipped[it.slot] = null;
    state.inventory = state.inventory.filter(i => i.id !== itemId);
    addGold(sellPrice(it), false);
    save();
  }
  const sellPrice = (it) => 5 + RARITY_ORDER.indexOf(it.rarity) * 15 + it.tier * 3 + (it.effects || []).length * 5 + (it.unique ? 40 : 0) + (it.set ? 60 : 0);

  /* ---------- gold & shop ---------- */
  function addGold(n, earned = true) {
    state.hero.gold = Math.max(0, state.hero.gold + n);
    if (earned && n > 0) state.stats.goldEarned += n;
  }
  function shopPrice(id) { const s = SHOP.find(x => x.id === id); return s ? s.price(level()) : Infinity; }
  function buy(id) {
    const s = SHOP.find(x => x.id === id);
    if (!s) return { ok: false };
    const price = s.price(level());
    if (state.hero.gold < price) return { ok: false, reason: 'gold' };
    if (s.max && (state.consumables[id] || 0) >= s.max) return { ok: false, reason: 'max' };
    state.hero.gold -= price;
    const res = { ok: true, id };
    if (id === 'egg') {
      const left = Object.keys(PETS).filter(p => !state.pets[p] && !PETS[p].legendary);
      if (!left.length) { state.hero.gold += price; return { ok: false, reason: 'max' }; }
      res.pet = pick(left);
      state.pets[res.pet] = { status: 'egg', progress: 0, level: 0, xp: 0 };
    } else if (id === 'treat') {
      const ap = activePet();
      if (!ap) { state.hero.gold += price; return { ok: false, reason: 'nopet' }; }
      const p = state.pets[ap.id];
      p.mood = Math.min(100, (p.mood ?? 60) + 25);
      res.pet = ap.id;
    } else if (id === 'potion' || id === 'shield') state.consumables[id] = (state.consumables[id] || 0) + 1;
    else if (id === 'anime') {
      res.item = makeSetItem(level());
      res.autoEquip = giveItem(res.item);
    } else {
      res.item = makeItem(level(), state.hero.difficulty, id === 'epic' ? { minRarity: 'epic', legendaryChance: 0.10 } : {});
      res.autoEquip = giveItem(res.item);
    }
    save();
    res.events = checkAchievements();
    return res;
  }
  function usePotion() {
    const max = heroMaxHP();
    if (!state.consumables.potion || state.hero.hp >= max) return 0;
    state.consumables.potion--;
    const before = state.hero.hp;
    state.hero.hp = Math.min(max, state.hero.hp + Math.round(max * 0.4));
    state.stats.potions++;
    save();
    return state.hero.hp - before;
  }

  /* ---------- enemies & boss ---------- */
  function topTier(lv, diffId) { return clamp(Math.floor((lv - 1) / 3) + DIFFICULTIES[diffId].tierOffset, 0, ENEMIES.length - 1); }
  function makeEnemy(lv, diffId) {
    const top = topTier(lv, diffId);
    const tier = clamp(top - (Math.random() < 0.35 ? 1 : 0), 0, ENEMIES.length - 1);
    return {
      tier, name: `${pick(ENEMY_ADJECTIVES)} ${ENEMIES[tier].name}`,
      maxHp: 60 + lv * 20 + tier * 30,
      attack: Math.round((12 + tier * 5) * DIFFICULTIES[diffId].dmg),
    };
  }
  function makeBoss(key) {
    const lv = level(), diff = state.hero.difficulty;
    const req = requirements(lv, diff);
    const tier = clamp(topTier(lv, diff) + 1, 0, ENEMIES.length - 1);
    const hp = Math.max(4, Math.round(daysLeftInWeek(key) * (req.workouts + req.tasks))) * 100;
    return { week: weekKey(key), tier, name: `${ENEMIES[tier].name} ${pick(BOSS_TITLES)}`, maxHp: hp, hp, defeated: false, level: lv };
  }
  function ensureBoss(key, report) {
    if (state.boss && state.boss.week === weekKey(key)) return;
    if (report && state.boss && !state.boss.defeated) report.bossEscaped = state.boss.name;
    state.boss = makeBoss(key);
    if (report) report.newBoss = state.boss.name;
  }

  /* ---------- day ---------- */
  function newDay(key) {
    const lv = level(), diff = state.hero.difficulty;
    // The first day after a sick day is a little easier, so you can ease back in.
    // After a long illness (3+ sick days) you get 2 easier days and a welcome-back gift.
    const prev = state.day;
    let comebackLeft = 0, gift = null;
    // Pet mood: a won (or rest/sick) day keeps it up; a lost day calms it down a little. Never below 30.
    const ap = activePet();
    if (prev && ap) {
      const p = state.pets[ap.id], won = prev.rest || prev.sick || progress(prev).met;
      p.mood = Math.max(30, Math.min(100, (p.mood ?? 60) + (won ? 2 : -6)));
    }
    if (prev && prev.sick) {
      const run = sickRun(key);
      comebackLeft = run >= 3 ? 2 : 1;
      if (run >= 3) {
        gift = { gold: 50 + lv * 5, potion: 1, days: run };
        addGold(gift.gold, false);
        state.consumables.potion = (state.consumables.potion || 0) + 1;
        state.stats.longRecoveries = (state.stats.longRecoveries || 0) + 1;
      }
    } else if (prev && prev.comebackLeft > 1) comebackLeft = prev.comebackLeft - 1;
    const comeback = comebackLeft > 0;
    const rest = state.settings.restDay !== null && keyToDate(key).getDay() === state.settings.restDay;
    let req = requirements(lv, diff), pool;
    if (rest) {
      req = { workouts: 1, tasks: 0 };
      pool = WORKOUTS.filter(w => w.id === 'stretch' || w.id === 'walk').map(w => ({ w, scale: 0.6 }));
    } else {
      const customWorkouts = state.tasks.filter(t => t.kind === 'workout').length;
      const count = Math.max(1, req.workouts + 2 - Math.min(customWorkouts, 2));
      pool = shuffle(WORKOUTS).slice(0, count).map(w => ({ w, scale: comeback ? 0.75 : 1 }));
    }
    const workouts = pool.map(({ w, scale }) => makeWorkout(w, lv, diff, scale));
    state.tasks = state.tasks.filter(t => t.repeat !== 'once' || t.day >= key);
    const enemy = makeEnemy(lv, diff);
    if (rest) { enemy.sleeping = true; enemy.attack = 0; }
    state.day = {
      key, level: lv, req, workouts, rest, sick: null, recovery: [], comeback: comeback && !rest, comebackLeft, welcomeGift: gift,
      done: {}, enemy,
      challenge: makeChallenge(key, state, lv, comeback ? 0.75 : 1),
      lootGiven: false, bonusXP: 0, streakCounted: false,
      water: 0, waterAt: 0, noon: null, noonDmg: 0,
      combo: 0, lastAt: 0, swaps: 1, chest: 'closed', quick: [], quickDone: 0,
    };
    if (state.sys && state.sys.exam && !rest) state.day.exam = makeExamQuest();
  }
  /* Today's challenge, sized for this player. */
  function makeChallenge(key, s, lv, scale = 1) {
    const diff = s.hero.difficulty, D = Math.max(0, Object.keys(DIFFICULTIES).indexOf(diff));
    const c = CHALLENGES[hashStr(key + s.hero.name) % CHALLENGES.length];
    const out = { kind: c.kind, icon: c.icon, xp: Math.round(effortXP('hard', lv, diff) * 1.5), gold: 40 + lv * 3 };
    let text = Array.isArray(c.t) ? c.t[D] : c.t, n = null;
    if (c.ex) {
      const w = WORKOUTS.find(x => x.id === c.ex);
      // Your own daily quest shows what you can really do, so the challenge goes past that too.
      const own = Math.max(0, ...s.tasks.filter(t => t.exId === c.ex && t.amount && t.repeat !== 'once').map(t => t.amount));
      n = niceRound(Math.max(workoutAmount(w, lv, diff, c.mult), own * 1.6) * scale);
      Object.assign(out, { exId: w.id, amount: n, unit: w.unit, attr: w.attr });
      if (w.unit === 'sec') n = n < 120 ? `${n} seconds` : `${Math.floor(n / 60)} min${n % 60 ? ` ${n % 60} sec` : ''}`;
    } else if (c.n) {
      n = Math.min(c.max, Math.round(c.n[D] * (1 + (lv - 1) * c.grow) * scale / c.round) * c.round);
      if (n >= 1000) n = n.toLocaleString('en-US');
    }
    return { ...out, title: text.replace('{n}', n), fits: n !== null || Array.isArray(c.t) };
  }
  function makeWorkout(w, lv, diff, scale = 1) {
    return { id: uid(), exId: w.id, name: w.name, icon: w.icon, unit: w.unit, attr: w.attr, amount: workoutAmount(w, lv, diff, scale), xp: Math.round(workoutXP(w, lv, diff) * (scale < 0.7 ? 0.7 : 1)) };
  }

  function timerSeconds(unit, amount) {
    if (unit === 'sec') return amount;
    if (unit === 'min') return amount * 60;
    return 0;
  }
  /* Is a custom quest on today's (or a given day's) list? */
  function scheduledOn(t, key) {
    if (t.repeat === 'once') return t.day === key;
    if (t.repeat === 'days') return (t.days || []).includes(keyToDate(key).getDay());
    return true;
  }
  const scheduleText = (t) => t.repeat === 'once' ? 'today only' : t.repeat === 'days' ? (t.days || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(i => DAY_NAMES[i]).join('·') : '';

  function quests() {
    const d = state.day, diff = state.hero.difficulty;
    const list = d.sick ? (d.recovery || []).map(id => RECOVERY_QUESTS.find(r => r.id === id)).filter(Boolean).map(r => ({
      key: 'r:' + r.id, kind: 'recovery', title: r.title, icon: r.icon, attr: 'dis', detail: 'Recovery', xp: Math.round(effortXP('easy', d.level, diff) * 0.8), gold: 6, generated: true, timer: 0,
    })) : d.workouts.map(w => ({
      key: 'w:' + w.id, kind: 'workout', title: w.name, icon: w.icon, exId: w.exId, attr: w.attr, amount: w.amount,
      detail: `${w.amount} ${w.unit}`, xp: w.xp, generated: true, timer: timerSeconds(w.unit, w.amount),
    }));
    for (const t of state.tasks) {
      if (!scheduledOn(t, d.key)) continue;
      if (d.sick && t.kind === 'workout') continue;   // no workouts on a sick day; your tasks stay optional
      const ex = t.kind === 'workout' && t.exId ? exerciseInfo(t.exId) : null;
      const amt = ex && t.amount ? `${t.amount} ${ex.unit} · ` : '';
      list.push({
        key: 't:' + t.id, taskId: t.id, water: !!t.water, when: t.when || 'any', kind: t.kind, title: t.title,
        attr: ex ? ex.attr : t.kind === 'workout' ? 'end' : 'dis',
        exId: ex && t.amount ? ex.id : undefined, amount: ex && t.amount ? t.amount : undefined,
        icon: t.water ? '💧' : t.forfeit ? '⚖️' : t.jarvisId ? '🛰️' : t.kind === 'workout' ? (ex && WORKOUTS.some(w => w.id === ex.id) ? ex.icon : '🏋️') : '📜',
        detail: t.forfeit ? forfeitDetail(t) : `${amt}${EFFORTS[t.effort].label}${t.jarvisId ? ' · from JARVIS' : scheduleText(t) ? ' · ' + scheduleText(t) : ''}`, habit: !t.forfeit && t.repeat !== 'once',
        forfeit: t.forfeit ? forfeitWhy(t) : undefined,
        xp: effortXP(t.effort, d.level, diff), generated: false,
        timer: ex && t.amount ? timerSeconds(ex.unit, t.amount) : 0,
      });
    }
    if (state.sys && !d.sick) { const ex = examQuest(), pz = penaltyQuest(); if (ex) list.unshift(ex); if (pz) list.unshift(pz); }
    return list.map(q => ({ ...q, done: !!d.done[q.key], awarded: d.done[q.key]?.xp, crit: d.done[q.key]?.crit, note: d.done[q.key]?.note }));
  }
  /* Why a forfeit task is on the list (old saves didn't store it: a "×2" twin means the Penalty Zone). */
  function forfeitWhy(t) {
    if (t.forfeitWhy) return t.forfeitWhy;
    return state.tasks.some(x => x.forfeit && x.day === t.day && /×2/.test(x.title)) ? 'penalty' : 'knockout';
  }
  const forfeitDetail = (t) => `${forfeitWhy(t) === 'penalty' ? 'Penalty Zone failed' : 'Knocked out'} · your own forfeit · today only`;
  function challengeQuest() {
    const c = state.day.challenge;
    return { key: 'c:daily', kind: c.kind, title: c.title, icon: c.icon, xp: c.xp, gold: c.gold, challenge: true, fits: !!c.fits, exId: c.exId, amount: c.amount, attr: c.attr || (c.kind === 'workout' ? 'end' : 'dis'), done: !!state.day.done['c:daily'], awarded: state.day.done['c:daily']?.xp };
  }

  function progress(day = state.day) {
    if (day.sick) {
      // Sick day: only recovery quests count, and you need 1 (Bad) or 2 (Mild).
      const r = Object.values(day.done).filter(v => v.kind === 'recovery').length;
      const need = day.sickNeed || SICK_LEVELS[day.sick].need;
      return { workouts: 0, tasks: 0, recovery: r, need, pct: Math.min(1, r / need), met: r >= need };
    }
    let w = 0, t = 0;
    for (const v of Object.values(day.done)) { if (v.quick || v.penalty || v.exam) continue; v.kind === 'workout' ? w++ : t++; }
    const need = day.req.workouts + day.req.tasks;
    const got = Math.min(w, day.req.workouts) + Math.min(t, day.req.tasks);
    return { workouts: w, tasks: t, pct: need ? got / need : 1, met: got >= need };
  }
  /* What the enemy has left, both from 1 (untouched) to 0. Tasks break its armor, workouts take its HP.
     While the armor holds, workouts only do part of their damage; the rest lands as the armor breaks.
     So the order never matters, and it only falls when both goals are met. */
  function foeBars(day = state.day) {
    const p = progress(day);
    if (day.sick) return { armor: 0, hp: 1 - p.pct };
    const { workouts: W, tasks: T } = day.req;
    const armor = T ? 1 - Math.min(p.tasks, T) / T : 0;
    return { armor, hp: W ? 1 - Math.min(p.workouts, W) / W * (1 - armor * BATTLE.armorShare) : armor };
  }
  /* What losing costs on this difficulty. Beginner has softer rules (DIFFICULTIES.beginner.soft). */
  function lossRules(diffId = state.hero.difficulty) {
    const soft = DIFFICULTIES[diffId].soft;
    return { soft: !!soft, maxWounds: BATTLE.maxWounds, anger: BATTLE.anger, noon: true, penaltyMult: null, penaltyXp: 0.5, forfeits: 2, ...soft };
  }
  const angerAt = (n) => { const a = lossRules().anger; return a[Math.min(n, a.length - 1)]; };
  const angerMult = () => angerAt(state.hero.anger || 0);
  /* A lost day leaves a wound (less max HP) and makes the enemy angrier. After a knockout it calms down. */
  function loseDay(attack, report) {
    const mult = angerMult(), kos = report.knockouts;
    const dmg = damageHero(Math.max(1, Math.round(attack * mult)), report);
    state.hero.anger = report.knockouts > kos ? 0 : (state.hero.anger || 0) + 1;
    state.hero.healWins = 0;
    const before = state.hero.wounds || 0;
    state.hero.wounds = Math.min(lossRules().maxWounds, before + 1);
    if (state.hero.wounds > before) report.newWounds = (report.newWounds || 0) + 1;
    state.hero.hp = Math.min(state.hero.hp, heroMaxHP());
    return { dmg, mult };
  }
  /* A won day calms the enemy. Two in a row heal all wounds. Rest and sick days change nothing. */
  function winDay(report) {
    state.hero.anger = 0;
    if (!state.hero.wounds) return;
    state.hero.healWins = (state.hero.healWins || 0) + 1;
    if (state.hero.healWins >= BATTLE.healWins) { state.hero.wounds = 0; state.hero.healWins = 0; report.woundsHealed = true; }
  }

  /* ---------- the noon attack ---------- */
  const isRestKey = (key) => state.settings.restDay !== null && keyToDate(key).getDay() === state.settings.restDay;
  /* Could today's enemy still strike at noon? Not on rest, sick or comeback days, or on your very first day. */
  function noonOpen() {
    const d = state.day;
    return !!d && lossRules().noon && !d.noon && !d.rest && !d.sick && !d.comeback && d.key !== state.hero.created && !Object.keys(d.done).length;
  }
  const noonTime = () => new Date(keyToDate(state.day.key).setHours(BATTLE.noonHour, 0, 0, 0)).getTime();
  const noonDue = () => !!state && noonOpen() && state.day.key === todayKey() && Date.now() >= noonTime();
  const noonDamage = () => armorReduce(Math.max(1, Math.round(state.day.enemy.attack * angerMult() * BATTLE.noonHit)));
  /* It can hurt, but never knock you out. */
  function noonStrike() {
    if (!noonDue()) return [];
    const d = state.day, dmg = Math.max(0, Math.min(noonDamage(), state.hero.hp - 1));
    state.hero.hp -= dmg;
    d.noon = 'hit'; d.noonDmg = dmg;
    save();
    return [{ type: 'noonHit', dmg, enemy: d.enemy }];
  }
  function battleInfo() {
    const h = state.hero;
    return { ...foeBars(), anger: h.anger || 0, mult: angerMult(), wounds: h.wounds || 0, healWins: h.healWins || 0, fullHP: fullHP(level()), noonOpen: noonOpen() && Date.now() < noonTime(), noonAt: noonTime(), noonDamage: noonDamage(), noonDmg: state.day.noon === 'hit' ? state.day.noonDmg : 0 };
  }

  function comboWindow() {
    const gs = gearStats();
    return ((gs.uniques.has('timelord') ? 30 : 15) + gs.combo) * 60 * 1000;
  }
  function comboMult(c) { return 1 + Math.min(Math.max(c - 1, 0), gearStats().uniques.has('timelord') ? 8 : 5) * 0.1; }
  function comboActive() { return state.day.combo > 1 && Date.now() - state.day.lastAt < comboWindow(); }
  function comboLeftMs() { return Math.max(0, comboWindow() - (Date.now() - state.day.lastAt)); }

  /* ---------- quick quests ---------- */
  function quickFillAmount(def, lv, diff) {
    if (!def.base) return null;
    const D = DIFFICULTIES[diff];
    return niceRound(def.base * (def.unit === 'min' || def.unit === 'times' || def.unit === 'rounds' ? 1 + (D.rep - 1) * 0.4 : D.rep) * (1 + (lv - 1) * D.repGrowth * (def.growth ?? 1)) * (def.ex ? fitMult(def.ex) : 1));
  }
  /* Pick a random quick quest (not stored until accepted). */
  function rollQuick({ kind = 'any', time = 5 } = {}, exclude = []) {
    const lv = level(), diff = state.hero.difficulty;
    const active = new Set([...(state.day.quick || []).map(q => q.t), ...exclude]);
    // 'go' = on-the-go (seated, quiet) challenges only; the other types use the regular pool.
    const fits = (q) => kind === 'go' ? q.go : !q.go && (kind === 'any' || q.kind === kind);
    let pool = QUICK_QUESTS.filter(q => q.time === +time && fits(q));
    if (!pool.length) pool = QUICK_QUESTS.filter(q => q.time === 15 && fits(q));
    const fresh = pool.filter(q => !active.has(q.t));
    if (fresh.length) pool = fresh;
    const def = pick(pool);
    const amount = quickFillAmount(def, lv, diff);
    const title = def.t.replace(/\{n\}/g, amount);
    const timer = def.fixedTimer || (def.unit === 'sec' ? amount : def.unit === 'min' ? amount * 60 : 0);
    const xp = Math.round(QUICK_TIMES[def.time].xp * DIFFICULTIES[diff].xp * levelXpScale(lv));
    const monster = Math.random() < 0.15 ? makeEnemy(lv, diff) : null;
    return { t: def.t, title, icon: def.icon, kind: def.kind, time: def.time, amount, exId: def.ex || null, timer, xp, gold: Math.max(3, Math.round(xp / 3)), monster, go: !!def.go };
  }
  function quickFullLeft() { return Math.max(0, QUICK_FULL_PER_DAY - (state.day.quickDone || 0)); }
  function acceptQuick(c) {
    state.day.quick = state.day.quick || [];
    const q = { ...c, id: uid(), acceptedAt: Date.now() };
    state.day.quick.unshift(q);
    save();
    return q;
  }
  function removeQuick(id) {
    if (state.day.done['q:' + id]) return;
    state.day.quick = (state.day.quick || []).filter(q => q.id !== id);
    save();
  }
  function payGold(n) { if (state.hero.gold < n) return false; state.hero.gold -= n; save(); return true; }
  function quickQuests() {
    const half = quickFullLeft() === 0;
    return (state.day.quick || []).map(q => {
      const done = state.day.done['q:' + q.id];
      return {
        key: 'q:' + q.id, quickId: q.id, kind: q.kind, title: q.title, icon: q.icon, exId: q.exId, amount: q.amount,
        attr: q.exId ? (WORKOUTS.find(w => w.id === q.exId) || {}).attr || 'end' : q.kind === 'workout' ? 'end' : 'dis',
        xp: done ? q.xp : Math.round(q.xp * (half ? 0.5 : 1)), gold: q.gold, timer: q.timer, quick: true, time: q.time,
        monster: q.monster, go: !!q.go, acceptedAt: q.acceptedAt, speedUntil: q.acceptedAt + q.time * 60 * 1000,
        done: !!done, awarded: done?.xp, crit: done?.crit,
      };
    });
  }

  /* ---------- actions ---------- */
  function complete(key, { viaTimer = false } = {}) {
    const q = key === 'c:daily' ? challengeQuest() : key.startsWith('q:') ? quickQuests().find(x => x.key === key) : quests().find(x => x.key === key);
    if (!q || q.done) return [];
    const d = state.day, events = [];
    const lvBefore = level(), foeBefore = foeBars();
    const now = Date.now();

    if (!d.noon) d.noon = 'safe';   // one finished quest is enough to stop the noon attack
    d.combo = now - d.lastAt < comboWindow() ? d.combo + 1 : 1;
    d.lastAt = now;
    state.stats.maxCombo = Math.max(state.stats.maxCombo, d.combo);
    const gs = gearStats();
    const first = Object.keys(d.done).length === 0 && gs.uniques.has('secondwind');
    const buff = d.petBuff || {};
    const crit = buff.crit || Math.random() < critChance();
    const wise = buff.wisdom && (q.kind === 'task' || q.kind === 'recovery');
    const over = !!buff.overclock;
    if (buff.crit) delete buff.crit;
    if (wise) delete buff.wisdom;
    if (over) delete buff.overclock;
    const critMult = crit ? (gs.uniques.has('executioner') ? 3 : 2) : 1;
    const skill = q.kind === 'workout' ? state.skills.warrior : state.skills.scholar;
    const speed = q.quick && now <= q.speedUntil;
    const halfQuick = q.quick && quickFullLeft() === 0;
    const mult = (1 + gearBonus() / 100 + skill * 0.05 + (q.kind === 'task' ? gs.taskXp / 100 : 0) + gs.xp / 100) * comboMult(d.combo) * critMult * (first ? 1.5 : 1) * (speed ? 1.25 : 1);
    const xp = Math.round(q.xp * mult * (wise ? 2 : 1) * (over ? 1.5 : 1));
    const gold = Math.round((q.gold || Math.max(2, q.xp / 4)) * critMult * (1 + gs.gold / 100) * (halfQuick ? 0.5 : 1) * (over ? 1.5 : 1));
    const damage = Math.round(100 * (1 + gs.power / 100) * critMult * (first ? 2 : 1));
    const bossDmg = state.boss && !state.boss.defeated ? Math.min(state.boss.hp, damage) : 0;
    const hpBefore = state.hero.hp;
    state.hero.hp = Math.min(heroMaxHP(), state.hero.hp + gs.regen + (crit && gs.uniques.has('vampire') ? 15 : 0));
    const healed = state.hero.hp - hpBefore;

    d.done[key] = { xp, gold, kind: q.kind, at: now, crit, attr: q.attr, exId: q.exId, amount: q.amount, bossDmg, healed, timer: viaTimer, challenge: !!q.challenge, quick: !!q.quick, go: !!q.go, penalty: !!q.penalty, exam: !!q.exam, penaltyObj: q.penalty ? state.sys.penalty : undefined };
    state.hero.totalXP += xp;
    addGold(gold);
    state.stats[q.kind === 'workout' ? 'workouts' : 'tasks']++;
    if (q.kind === 'recovery') state.stats.recoveryQuests = (state.stats.recoveryQuests || 0) + 1;
    state.attrs[q.attr] = (state.attrs[q.attr] || 0) + 1;
    if (q.exId && q.amount) state.stats.reps[q.exId] = Math.round(((state.stats.reps[q.exId] || 0) + q.amount) * 10) / 10;
    if (crit) state.stats.crits++;
    if (viaTimer) state.stats.timers++;
    if (q.challenge) state.stats.challenges++;
    if (q.quick) { d.quickDone = (d.quickDone || 0) + 1; state.stats.quick = (state.stats.quick || 0) + 1; if (q.go) state.stats.onTheGo = (state.stats.onTheGo || 0) + 1; }
    // Habit tracking for your own repeating quests
    if (q.habit && q.taskId) {
      const h = habit(q.taskId), lvBefore = habitLevel(h.total);
      h.total++;
      const t = state.tasks.find(x => x.id === q.taskId);
      if (t && t.amount) { if (h.since.amount !== t.amount) h.since = { amount: t.amount, count: 0, start: d.key }; h.since.count++; }
      if (habitLevel(h.total) > lvBefore) events.push({ type: 'habitLevel', title: q.title, level: HABIT_LEVELS[habitLevel(h.total)] });
    }
    // Pets: the active pet gains XP, eggs incubate
    const petEvents = [];
    const ap = activePet();
    if (ap) {
      const p = state.pets[ap.id];
      p.mood = Math.min(100, (p.mood ?? 60) + 4);
      p.quests = (p.quests || 0) + 1;
      d.done[key].pet = ap.id;
      if (p.level < PET_MAX_LEVEL) {
        p.xp++;
        if (p.xp >= petXpNeed(p.level)) {
          p.xp = 0; p.level++;
          // Level 5 and 10 are evolutions.
          petEvents.push(p.level === 5 || p.level === 10 ? { type: 'petEvolve', id: ap.id, level: p.level } : { type: 'petLevel', id: ap.id, level: p.level });
        }
      }
    }
    d.done[key].eggs = [];
    for (const [id, p] of Object.entries(state.pets)) {
      if (p.status !== 'egg') continue;
      p.progress++;
      d.done[key].eggs.push(id);
      if (p.progress >= PET_HATCH) { p.status = 'hatched'; p.level = 1; p.xp = 0; p.mood = 70; if (!state.look.pet) state.look.pet = id; petEvents.push({ type: 'petHatch', id }); }
    }
    const foe = foeBars();
    const foeHit = { hp: Math.round(d.enemy.maxHp * foeBefore.hp) - Math.round(d.enemy.maxHp * foe.hp), armor: foeBefore.armor > foe.armor, broke: foeBefore.armor > 0 && foe.armor === 0 };
    events.push({ type: 'xp', amount: xp, gold, crit, critMult, combo: d.combo, kind: q.kind, damage, foeHit, healed, secondWind: first, speed, halfQuick });
    // A wandering monster rides along with some quick quests.
    const qq = q.quick && (d.quick || []).find(x => 'q:' + x.id === key);
    if (qq && qq.monster && !qq.monsterBeaten) {
      qq.monsterBeaten = true;
      state.stats.monsters = (state.stats.monsters || 0) + 1;
      state.bestiary[qq.monster.tier] = (state.bestiary[qq.monster.tier] || 0) + 1;
      if (Math.random() < 0.5) {
        const item = makeItem(level(), state.hero.difficulty);
        events.push({ type: 'monster', monster: qq.monster, item, autoEquip: giveItem(item) });
      } else {
        const mg = Math.round((40 + level() * 4) * (1 + gs.gold / 100) * (gs.uniques.has('midas') ? 2 : 1));
        addGold(mg);
        events.push({ type: 'monster', monster: qq.monster, gold: mg });
      }
    }
    if (q.challenge) events.push({ type: 'challenge', gold });
    if (q.penalty) { state.sys.penalty = null; state.stats.penaltySurvived = (state.stats.penaltySurvived || 0) + 1; events.push({ type: 'penaltyCleared' }); }
    if (q.exam) events.push({ type: 'examStep' });
    if (qq && qq.monster && Math.random() < 0.1) giveKey(null, events);

    if (bossDmg) {
      state.boss.hp = Math.max(0, state.boss.hp - bossDmg);
      events.push({ type: 'bossHit', dmg: bossDmg });
      if (state.boss.hp === 0) {
        state.boss.defeated = true;
        state.stats.bosses++;
        // 40% chance of a special set piece instead of a normal Epic+ item.
        const item = Math.random() < 0.4 ? makeSetItem(level(), { legendaryChance: 0.15 }) : makeItem(level(), state.hero.difficulty, { minRarity: 'epic', legendaryChance: 0.15 });
        const autoEquip = giveItem(item);
        const g = Math.round((200 + level() * 15) * (1 + gs.gold / 100) * (gs.uniques.has('midas') ? 2 : 1));
        addGold(g);
        events.push({ type: 'bossDefeat', boss: state.boss, item, autoEquip, gold: g });
        addEssence(2, events, 'weekly boss');
        giveKey(GATE_ORDER[clamp(levelRankIdx(level()), 0, GATE_ORDER.length - 1)], events);
        openExtraction(state.boss);
        events.push({ type: 'extractReady', boss: state.boss });
      }
    }

    const p = progress();
    if (p.met && !d.metAt) { d.metAt = now; events.push({ type: 'boxReady' }); }
    if (p.met) {
      if (!d.bonusXP) {
        d.bonusXP = Math.round(goalBonusXP(d.level, state.hero.difficulty) * (d.sick ? 0.4 : 1));
        state.hero.totalXP += d.bonusXP;
        events.push({ type: 'bonus', amount: d.bonusXP });
      }
      if (!d.streakCounted && d.sick) {
        // Sick days pause the streak: it doesn't break, but it doesn't grow either.
        d.streakCounted = true;
        state.stats.recoveries = (state.stats.recoveries || 0) + 1;
      } else if (!d.streakCounted) {
        d.streakCounted = true;
        state.hero.streak++;
        state.hero.bestStreak = Math.max(state.hero.bestStreak, state.hero.streak);
        if (new Date().getHours() < 12 && !d.rest) state.stats.earlyWins++;
        const m = state.motivation;
        if (m.streakReward.trim() && state.hero.streak % m.streakGoal === 0 && !d.streakRewardShown) {
          d.streakRewardShown = true;
          events.push({ type: 'streakReward', streak: state.hero.streak, reward: m.streakReward });
        }
      }
      if (!d.lootGiven) {
        d.lootGiven = true;
        if (d.sick) {
          addGold(20);
          events.push({ type: 'defeat', enemy: d.enemy, item: null, gold: 20, rest: true, sick: true });
        } else if (d.rest) {
          addGold(30);
          events.push({ type: 'defeat', enemy: d.enemy, item: null, gold: 30, rest: true });
        } else {
          state.stats.enemies++;
          state.bestiary[d.enemy.tier] = (state.bestiary[d.enemy.tier] || 0) + 1;
          const item = makeItem(d.level, state.hero.difficulty, d.petBuff && d.petBuff.rareDrop ? { minRarity: 'rare' } : {});
          const autoEquip = giveItem(item);
          const g = Math.round((25 + d.level * 3) * (1 + gs.gold / 100) * (gs.uniques.has('midas') ? 2 : 1));
          addGold(g);
          events.push({ type: 'defeat', enemy: d.enemy, item, autoEquip, gold: g });
          if (Math.random() < 0.08) giveKey(null, events);
        }
      }
    }
    const lvAfter = level();
    if (lvAfter > lvBefore) {
      state.hero.hp = heroMaxHP();
      const sp = Math.floor(lvAfter / 5) > Math.floor(lvBefore / 5);
      events.push({ type: 'levelup', from: lvBefore, to: lvAfter, skillPoint: sp });
    }
    events.push(...petEvents);
    const perfect = quests().every(x => x.done);
    events.push(...checkAchievements({ perfect, hour: new Date().getHours() }), ...checkHidden());
    save();
    return events;
  }

  /* "How was it?" on a finished exercise: 1 = too easy, 0 = just right, -1 = too hard.
     It changes the next ones, never today's list. Answering again replaces the first answer. */
  function clearFit(key) {
    const r = state.day.fit && state.day.fit[key];
    if (r) { state.fit[r.exId] = (state.fit[r.exId] || 0) - r.by; delete state.day.fit[key]; }
  }
  function rateFit(key, v) {
    const e = state.day.done[key];
    if (!e || !canRate(key)) return null;
    const w = WORKOUTS.find(x => x.id === e.exId), amt = () => workoutAmount(w, level(), state.hero.difficulty);
    clearFit(key);
    const from = amt(), old = state.fit[w.id] || 0, now = clamp(old + v, FIT.min, FIT.max);
    state.fit[w.id] = now;
    (state.day.fit ??= {})[key] = { exId: w.id, v, by: now - old };
    save();
    return { name: w.name, unit: w.unit, from, to: amt(), v, limit: v !== 0 && now === old };
  }
  /* Only exercises where the app chose the amount. Your own quests have your own numbers. */
  function canRate(key) {
    const e = state.day.done[key];
    return !!e && !key.startsWith('t:') && WORKOUTS.some(w => w.id === e.exId);
  }
  const fitAnswer = (key) => (state.day.fit && state.day.fit[key] ? state.day.fit[key].v : null);
  function undo(key) {
    const e = state.day.done[key];
    if (!e) return;
    clearFit(key);
    delete state.day.done[key];
    state.hero.totalXP = Math.max(0, state.hero.totalXP - e.xp);
    state.hero.gold = Math.max(0, state.hero.gold - (e.gold || 0));
    state.stats.goldEarned = Math.max(0, state.stats.goldEarned - (e.gold || 0));
    const k = e.kind === 'workout' ? 'workouts' : 'tasks';
    state.stats[k] = Math.max(0, state.stats[k] - 1);
    if (e.kind === 'recovery') state.stats.recoveryQuests = Math.max(0, (state.stats.recoveryQuests || 0) - 1);
    if (e.attr) state.attrs[e.attr] = Math.max(0, (state.attrs[e.attr] || 0) - 1);
    if (e.exId) state.stats.reps[e.exId] = Math.max(0, Math.round(((state.stats.reps[e.exId] || 0) - (e.amount || 0)) * 10) / 10);
    if (e.crit) state.stats.crits = Math.max(0, state.stats.crits - 1);
    if (e.timer) state.stats.timers = Math.max(0, state.stats.timers - 1);
    if (e.challenge) state.stats.challenges = Math.max(0, state.stats.challenges - 1);
    if (e.quick) { state.day.quickDone = Math.max(0, (state.day.quickDone || 0) - 1); state.stats.quick = Math.max(0, (state.stats.quick || 0) - 1); }
    if (e.go) state.stats.onTheGo = Math.max(0, (state.stats.onTheGo || 0) - 1);
    if (e.bossDmg && state.boss && !state.boss.defeated) state.boss.hp = Math.min(state.boss.maxHp, state.boss.hp + e.bossDmg);
    if (e.healed) state.hero.hp = Math.max(1, state.hero.hp - e.healed);
    if (e.penalty && e.penaltyObj && state.sys) { state.sys.penalty = e.penaltyObj; state.stats.penaltySurvived = Math.max(0, (state.stats.penaltySurvived || 0) - 1); }
    if (!progress().met) {
      delete state.day.metAt;
      if (state.day.bonusXP) { state.hero.totalXP = Math.max(0, state.hero.totalXP - state.day.bonusXP); state.day.bonusXP = 0; }
      if (state.day.streakCounted) { state.day.streakCounted = false; state.hero.streak = Math.max(0, state.hero.streak - 1); }
    }
    if (key.startsWith('t:') && state.habits[key.slice(2)]) {
      const h = state.habits[key.slice(2)];
      h.total = Math.max(0, h.total - 1);
      if (h.since && h.since.count) h.since.count--;
    }
    if (e.pet && state.pets[e.pet]) {
      const p = state.pets[e.pet];
      p.quests = Math.max(0, (p.quests || 0) - 1);
      if (p.xp > 0) p.xp--; else if (p.level > 1) { p.level--; p.xp = petXpNeed(p.level) - 1; }
    }
    for (const id of e.eggs || []) { const p = state.pets[id]; if (p && p.status === 'egg') p.progress = Math.max(0, p.progress - 1); }
    state.day.combo = 0;
    state.hero.hp = Math.min(state.hero.hp, heroMaxHP());
    save();
  }

  function swapWorkout(key) {
    const d = state.day;
    if (d.swaps < 1 || d.done[key] || !key.startsWith('w:')) return null;
    const idx = d.workouts.findIndex(w => 'w:' + w.id === key);
    if (idx < 0) return null;
    const used = new Set(d.workouts.map(w => w.exId));
    const options = d.rest ? WORKOUTS.filter(w => ['stretch', 'walk', 'calves', 'bridges'].includes(w.id) && !used.has(w.id)) : WORKOUTS.filter(w => !used.has(w.id));
    if (!options.length) return null;
    d.workouts[idx] = makeWorkout(pick(options), d.level, state.hero.difficulty, d.rest ? 0.6 : 1);
    d.swaps--;
    state.stats.swaps++;
    save();
    return d.workouts[idx];
  }

  function openChest() {
    const d = state.day;
    if (d.chest !== 'closed') return null;
    d.chest = 'open';
    state.stats.chests++;
    const r = Math.random(), lv = level();
    let res;
    if (r < 0.12) { const item = makeItem(lv, state.hero.difficulty); res = { type: 'item', item, autoEquip: giveItem(item) }; }
    else if (r < 0.32) { state.consumables.potion++; res = { type: 'potion' }; }
    else if (r < 0.37) { state.consumables.shield = Math.min(3, state.consumables.shield + 1); res = { type: 'shield' }; }
    else { const gs = gearStats(); const g = Math.round((rand(15, 40) + lv * 2) * (1 + gs.gold / 100) * (gs.uniques.has('midas') ? 2 : 1)); addGold(g); res = { type: 'gold', gold: g }; }
    res.events = checkAchievements();
    save();
    return res;
  }

  /* ---------- exercises (built-in + user-made) ---------- */
  function exerciseInfo(exId) {
    const w = WORKOUTS.find(x => x.id === exId);
    if (w) return { id: w.id, name: w.name, unit: w.unit, attr: w.attr, icon: w.icon };
    const c = state.customExercises[exId];
    if (c) return { id: exId, name: c.name, unit: c.unit, attr: c.attr, icon: '🏋️' };
    return null;
  }
  function allExercises() {
    return [...WORKOUTS.map(w => exerciseInfo(w.id)), ...Object.keys(state.customExercises).map(exerciseInfo)];
  }
  /* Find or create a user-made exercise like "Pull-ups (reps)". */
  function customExercise(name, unit) {
    name = String(name || '').trim().slice(0, 40);
    if (!name) return null;
    unit = CUSTOM_UNITS.includes(unit) ? unit : 'reps';
    const found = Object.entries(state.customExercises).find(([, c]) => c.name.toLowerCase() === name.toLowerCase() && c.unit === unit);
    if (found) return found[0];
    const id = 'c_' + uid();
    state.customExercises[id] = { name, unit, attr: unit === 'reps' || unit === 'times' ? 'str' : 'end' };
    return id;
  }
  /* Guess exercise + amount from a title like "40 push-ups" or "Plank 60 sec". */
  function detectExercise(title) {
    const raw = String(title || '').toLowerCase();
    const flat = raw.replace(/[\s\-_]/g, '');
    let exId = null;
    for (const [id, words] of Object.entries(EXERCISE_ALIASES)) if (words.some(wd => flat.includes(wd))) { exId = id; break; }
    if (!exId) for (const [id, c] of Object.entries(state.customExercises)) if (flat.includes(c.name.toLowerCase().replace(/[\s\-_]/g, ''))) { exId = id; break; }
    const m = raw.match(/(\d+(?:[.,]\d+)?)/);
    const amount = m ? Math.round(parseFloat(m[1].replace(',', '.')) * 10) / 10 : null;
    // A distance ("5 km") doesn't fit an exercise counted in minutes: suggest a km exercise instead.
    if (/\d\s*km\b|\bkm\b/.test(raw) && (!exId || exerciseInfo(exId).unit !== 'km')) {
      const name = String(title).replace(/\d+(?:[.,]\d+)?/g, '').replace(/\bkm\b/gi, '').replace(/\s+/g, ' ').trim() || 'Running';
      const existing = Object.entries(state.customExercises).find(([, c]) => c.unit === 'km' && c.name.toLowerCase() === name.toLowerCase());
      return existing ? { exId: existing[0], amount } : { exId: 'other', amount, customName: name[0].toUpperCase() + name.slice(1), customUnit: 'km' };
    }
    return { exId, amount };
  }
  function cleanAmount(a) { const n = Math.round(parseFloat(String(a).replace(',', '.')) * 10) / 10; return n > 0 && n < 100000 ? n : null; }
  /* Resolve form fields into { exId, amount } (exId may be "other" → new custom exercise). */
  function resolveExercise({ exId, amount, customName, customUnit }) {
    if (!exId) return { exId: null, amount: null };
    if (exId === 'other') exId = customExercise(customName, customUnit);
    if (!exId || !exerciseInfo(exId)) return { exId: null, amount: null };
    return { exId, amount: cleanAmount(amount) };
  }

  function cleanDays(days) { return [...new Set((days || []).map(Number).filter(n => n >= 0 && n <= 6))]; }
  function tomorrowKey() { const d = keyToDate(todayKey()); d.setDate(d.getDate() + 1); return todayKey(d); }
  /* One-off quests planned for a later day. */
  function upcomingTasks() { const today = todayKey(); return state.tasks.filter(t => t.repeat === 'once' && t.day > today).sort((a, b) => a.day.localeCompare(b.day)); }
  function addTask({ title, effort, kind, repeat, days, date, exId, amount, customName, customUnit, jarvisId, when }) {
    title = String(title || '').trim().slice(0, 80);
    if (!title) return null;
    const t = { id: uid(), title, effort: EFFORTS[effort] ? effort : 'medium', kind: kind === 'workout' ? 'workout' : 'task', repeat: ['once', 'days'].includes(repeat) ? repeat : 'daily', day: todayKey() };
    if (t.repeat === 'days') { t.days = cleanDays(days); if (!t.days.length) t.repeat = 'daily'; }
    // "Tomorrow only" / "On a date": a one-off quest that shows up on that day only.
    if (repeat === 'tomorrow') { t.repeat = 'once'; t.day = tomorrowKey(); }
    if (repeat === 'date') { t.repeat = 'once'; t.day = /^\d{4}-\d{2}-\d{2}$/.test(date || '') && date >= todayKey() ? date : tomorrowKey(); }
    if (t.kind === 'workout') Object.assign(t, resolveExercise({ exId, amount, customName, customUnit }), { linkAsked: true });
    t.when = TIMES_OF_DAY[when] ? when : 'any';
    if (jarvisId) t.jarvisId = jarvisId;   // sent from the JARVIS app
    state.tasks.push(t);
    linkWater(state.tasks);
    save();
    return t;
  }
  function updateTask(id, patch) {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return null;
    if (patch.title != null && String(patch.title).trim()) t.title = String(patch.title).trim().slice(0, 80);
    if (patch.effort && EFFORTS[patch.effort]) t.effort = patch.effort;
    if (TIMES_OF_DAY[patch.when]) t.when = patch.when;
    if (t.kind === 'workout' && 'exId' in patch) Object.assign(t, resolveExercise(patch));
    if (patch.repeat && t.repeat !== 'once') {
      t.repeat = patch.repeat === 'days' ? 'days' : 'daily';
      t.days = t.repeat === 'days' ? cleanDays(patch.days) : undefined;
      if (t.repeat === 'days' && !t.days.length) t.repeat = 'daily';
    }
    t.linkAsked = true;
    save();
    return t;
  }
  /* Custom workouts made before exercise tracking existed. */
  function unlinkedWorkouts() { return state.tasks.filter(t => t.kind === 'workout' && !t.exId && !t.linkAsked); }
  function dismissLinking() { for (const t of unlinkedWorkouts()) t.linkAsked = true; save(); }
  /* Manual correction for lifetime totals. */
  function addReps(exId, amount) {
    const info = exerciseInfo(exId), n = cleanAmount(amount);
    if (!info || !n) return false;
    state.stats.reps[exId] = Math.round(((state.stats.reps[exId] || 0) + n) * 10) / 10;
    save();
    return true;
  }
  function removeTask(id) {
    if (state.day.done['t:' + id]) return false;
    state.tasks = state.tasks.filter(t => t.id !== id);
    save();
    return true;
  }

  /* ---------- water counter ---------- */
  /* The counter ticks off your "Drink 2 liters of water" quest by itself. A quest that asks for another amount
     (or "only drink water") isn't linked, because the 2-liter counter can't tell when that one is done. */
  function looksLikeWater(t) {
    const s = t.title.toLowerCase();
    if (t.kind !== 'task' || t.repeat === 'once' || !/\bwater\b/.test(s) || !/\bdrink\b|\d\s*(l|liters?|litres?|ml)\b/.test(s) || /\bonly\b|\bglass(es)?\b|\bbefore\b|\bafter\b/.test(s)) return false;
    const n = s.match(/(\d+(?:[.,]\d+)?)\s*(ml|l|liters?|litres?)?\b/);
    return !n || (!!n[2] && parseFloat(n[1].replace(',', '.')) * (n[2] === 'ml' ? 1 : 1000) === WATER.goal);
  }
  function linkWater(tasks) {
    if (tasks.some(t => t.water)) return;
    const t = tasks.find(looksLikeWater);
    if (t) t.water = true;
  }
  function waterInfo() {
    const ml = state.day.water || 0;
    return { ml, goal: WATER.goal, left: Math.max(0, WATER.goal - ml), full: ml >= WATER.goal, at: state.day.waterAt || 0, quest: quests().find(q => q.water) || null, hasQuest: state.tasks.some(t => t.water) };
  }
  /* Keep the linked quest in step with the counter: done at 2 liters, open again if you correct it to less. */
  function syncWater() {
    const { full, quest } = waterInfo();
    if (!quest || quest.done === full) return [];
    if (full) return complete(quest.key);
    undo(quest.key);
    return [];
  }
  function addWater(ml) {
    const d = state.day, before = d.water || 0;
    d.water = clamp(before + ml, 0, WATER.max);
    if (d.water > before) d.waterAt = Date.now();
    if (!d.water) d.waterAt = 0;
    const events = syncWater();
    save();
    return { change: d.water - before, events };
  }
  /* For players without a water quest: put it on the daily list. */
  function addWaterQuest() {
    if (state.tasks.some(t => t.water)) return [];
    const t = addTask({ title: WATER.quest, effort: 'easy', kind: 'task', repeat: 'daily' });
    t.water = true;
    save();
    return syncWater();
  }

  /* ---------- habits ---------- */
  function habit(id) {
    state.habits[id] = state.habits[id] || { streak: 0, best: 0, total: 0, log: [], since: { amount: null, count: 0, start: null }, snoozeUntil: null };
    return state.habits[id];
  }
  function habitLevel(total) { let i = 0; HABIT_LEVELS.forEach((l, k) => { if (total >= l.n) i = k; }); return i; }
  /* Streak, success rate (last 30 days) and level for one of your own quests. */
  function habitInfo(id) {
    const h = state.habits[id] || { streak: 0, best: 0, total: 0, log: [] };
    const t = state.tasks.find(x => x.id === id);
    const today = state.day.key;
    const doneToday = !!state.day.done['t:' + id];
    const recent = h.log.filter(([k]) => daysBetween(k, today) <= 30);
    let ok = recent.filter(([, v]) => v).length, n = recent.length;
    if (t && scheduledOn(t, today) && doneToday) { ok++; n++; }
    const streak = h.streak + (doneToday ? 1 : 0);
    const lv = habitLevel(h.total);
    const next = HABIT_LEVELS[lv + 1];
    return { streak, best: Math.max(h.best, streak), total: h.total, rate: n ? Math.round(ok / n * 100) : null, tracked: n, level: HABIT_LEVELS[lv], next, toNext: next ? next.n - h.total : 0 };
  }
  /* Called while settling a day: log done/missed for every habit that was scheduled. */
  function logHabits(dayKey, doneMap) {
    for (const t of state.tasks) {
      if (t.repeat === 'once' || t.forfeit || !scheduledOn(t, dayKey)) continue;
      const h = habit(t.id), ok = !!(doneMap && doneMap['t:' + t.id]);
      h.log.push([dayKey, ok ? 1 : 0]);
      h.log = h.log.slice(-90);
      h.streak = ok ? h.streak + 1 : 0;
      h.best = Math.max(h.best, h.streak);
    }
  }

  /* ---------- notes ---------- */
  function setNote(key, text) {
    const e = state.day.done[key];
    if (!e) return false;
    text = String(text || '').trim().slice(0, 280);
    if (text) e.note = text; else delete e.note;
    save();
    return true;
  }
  /* Everything completed today, with titles and notes (stored in the history when the day ends). */
  function dayItems() {
    const titles = {};
    for (const q of [...quests(), challengeQuest(), ...quickQuests()]) titles[q.key] = { t: q.title, i: q.icon };
    return Object.entries(state.day.done).sort((a, b) => a[1].at - b[1].at).map(([k, e]) => ({
      t: (titles[k] || {}).t || 'Quest', i: (titles[k] || {}).i || '✅', k: e.kind, n: e.note || undefined, q: e.quick ? 1 : undefined,
    }));
  }
  function dayReps(day) {
    const reps = {};
    for (const e of Object.values(day.done)) if (e.exId && e.amount) reps[e.exId] = Math.round(((reps[e.exId] || 0) + e.amount) * 10) / 10;
    return reps;
  }

  /* ---------- weekly review ---------- */
  function weekReview(wk) {
    const days = state.history.filter(h => weekKey(h.key) === wk);
    if (!days.length) return null;
    const reps = {};
    for (const h of days) for (const [k, v] of Object.entries(h.reps || {})) reps[k] = Math.round(((reps[k] || 0) + v) * 10) / 10;
    const best = days.slice().sort((a, b) => b.done - a.done)[0];
    const slipped = [];
    for (const t of state.tasks) {
      const h = state.habits[t.id];
      if (!h) continue;
      const entries = h.log.filter(([k]) => weekKey(k) === wk);
      const missed = entries.filter(([, v]) => !v).length;
      if (entries.length && missed >= 2) slipped.push({ id: t.id, title: t.title, missed, scheduled: entries.length });
    }
    slipped.sort((a, b) => b.missed / b.scheduled - a.missed / a.scheduled);
    const strong = state.tasks.filter(t => { const h = state.habits[t.id]; if (!h) return false; const e = h.log.filter(([k]) => weekKey(k) === wk); return e.length >= 3 && e.every(([, v]) => v); }).map(t => t.title);
    return {
      week: wk, days: days.length, wins: days.filter(h => h.met).length, losses: days.filter(h => !h.met).length,
      quests: days.reduce((a, h) => a + (h.done || 0), 0), workouts: days.reduce((a, h) => a + (h.workouts || 0), 0),
      reps, best: best ? { key: best.key, done: best.done } : null, slipped: slipped.slice(0, 3), strong: strong.slice(0, 3),
    };
  }
  function lastWeekKey() { const d = keyToDate(weekKey()); d.setDate(d.getDate() - 7); return todayKey(d); }

  /* ---------- progressive overload ---------- */
  function bumpAmount(a, unit) {
    if (unit === 'km') return Math.round((a + 0.5) * 10) / 10;
    if (unit === 'min') return a + Math.max(1, Math.round(a * 0.15));
    if (unit === 'sec') return Math.ceil((a + Math.max(5, a * 0.15)) / 5) * 5;
    const n = a + Math.max(2, Math.round(a * 0.15));
    return n >= 20 ? Math.ceil(n / 5) * 5 : n;
  }
  /* A custom workout done 10+ times at the same amount → suggest a little more. */
  function overloadSuggestion() {
    const today = state.day.key;
    for (const t of state.tasks) {
      if (t.kind !== 'workout' || !t.exId || !t.amount || t.repeat === 'once') continue;
      const h = state.habits[t.id];
      if (!h || !h.since || h.since.amount !== t.amount || h.since.count < 10) continue;
      if (h.snoozeUntil && h.snoozeUntil > today) continue;
      const ex = exerciseInfo(t.exId);
      if (!ex) continue;
      return { id: t.id, title: t.title, count: h.since.count, from: t.amount, to: bumpAmount(t.amount, ex.unit), unit: ex.unit, exName: ex.name, since: h.since.start };
    }
    return null;
  }
  function acceptOverload(id, amount) {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    t.title = t.title.replace(String(t.amount), String(amount));
    t.amount = amount;
    habit(id).since = { amount, count: 0, start: todayKey() };
    save();
  }
  function snoozeOverload(id) { const d = keyToDate(todayKey()); d.setDate(d.getDate() + 7); habit(id).snoozeUntil = todayKey(d); save(); }

  /* ---------- pets ---------- */
  function activePet() {
    const id = state && state.look && state.look.pet;
    const p = id && state.pets && state.pets[id];
    return p && p.status === 'hatched' ? { id, ...p } : null;
  }
  /* Grant eggs for pets whose condition you've reached. */
  function checkEggs() {
    const out = [];
    for (const [id, P] of Object.entries(PETS)) {
      if (state.pets[id]) continue;
      let ok = false;
      try { ok = P.test(state); } catch { ok = false; }
      if (ok) { state.pets[id] = { status: 'egg', progress: 0, level: 0, xp: 0 }; out.push({ type: 'egg', id }); }
    }
    return out;
  }
  function petMood(id) {
    const m = state.pets[id] ? (state.pets[id].mood ?? 60) : 60;
    const [, label, icon] = PET_MOODS.find(([min]) => m >= min);
    return { value: m, label, icon, happy: m >= 65 };
  }
  const petForm = (id, lv) => PETS[id].forms[lv >= 10 ? 2 : lv >= 5 ? 1 : 0];
  function petName(id) { const p = state.pets[id]; return (p && p.name) || petForm(id, p ? p.level || 1 : 1); }
  function renamePet(id, name) {
    const p = state.pets[id];
    if (!p) return;
    p.name = String(name || '').trim().slice(0, 16) || null;
    save();
  }
  /* The active pet's special move: once a day, you tap it. */
  function petMoveReady() { const ap = activePet(); return !!ap && state.day.petMove !== todayKey(); }
  function usePetMove() {
    const ap = activePet(), d = state.day;
    if (!ap || d.petMove === todayKey()) return { ok: false };
    const M = PETS[ap.id].move, lv = ap.level, ev = { type: 'petMove', id: ap.id, move: M.id };
    d.petBuff = d.petBuff || {};
    const max = heroMaxHP(), heal = (f) => { const b = state.hero.hp; state.hero.hp = Math.min(max, state.hero.hp + Math.round(max * f)); return state.hero.hp - b; };
    switch (M.id) {
      case 'fetch': ev.gold = 20 + lv * 6; addGold(ev.gold); break;
      case 'absorb': if (d.rest || d.sick || progress().met) return { ok: false, reason: 'nodamage' }; d.petBuff.halfDmg = true; break;
      case 'pounce': d.petBuff.crit = true; break;
      case 'wisdom': d.petBuff.wisdom = true; break;
      case 'firebreath':
        if (!state.boss || state.boss.defeated) return { ok: false, reason: 'noboss' };
        ev.dmg = Math.min(state.boss.hp, 150 + lv * 60); state.boss.hp -= ev.dmg; break;
      case 'foxfire': if (d.lootGiven || d.rest || d.sick) return { ok: false, reason: 'nodrop' }; d.petBuff.rareDrop = true; break;
      case 'shellup': ev.healed = heal(0.3); break;
      case 'hop': d.combo = Math.max(d.combo, 3); d.lastAt = Date.now(); break;
      case 'overclock': d.petBuff.overclock = true; break;
      case 'rebirth': ev.healed = heal(0.5); break;
    }
    d.petMove = todayKey();
    state.stats.petMoves = (state.stats.petMoves || 0) + 1;
    const events = [ev];
    if (M.id === 'firebreath' && state.boss.hp <= 0) {
      state.boss.hp = 0; state.boss.defeated = true; state.stats.bosses++;
      const item = Math.random() < 0.4 ? makeSetItem(level(), { legendaryChance: 0.15 }) : makeItem(level(), state.hero.difficulty, { minRarity: 'epic', legendaryChance: 0.15 });
      const autoEquip = giveItem(item), g = 200 + level() * 15;
      addGold(g);
      events.push({ type: 'bossDefeat', boss: state.boss, item, autoEquip, gold: g });
    }
    save();
    return { ok: true, events: [...events, ...checkAchievements()] };
  }
  /* Accessories: buy once, any pet can wear them. */
  function accUnlocked(a) { return !a.needSet || state.inventory.some(i => i.set === a.needSet); }
  function buyAccessory(accId) {
    const a = PET_ACCESSORIES.find(x => x.id === accId);
    state.petAcc = state.petAcc || { owned: [] };
    if (!a || state.petAcc.owned.includes(accId)) return { ok: false };
    if (!accUnlocked(a)) return { ok: false, reason: 'locked' };
    if (state.hero.gold < a.price) return { ok: false, reason: 'gold' };
    state.hero.gold -= a.price;
    state.petAcc.owned.push(accId);
    const ap = activePet();
    if (ap) state.pets[ap.id].acc = accId;
    save();
    return { ok: true };
  }
  function wearAccessory(petId, accId) {
    const p = state.pets[petId];
    if (!p || (accId && !(state.petAcc && state.petAcc.owned.includes(accId)))) return;
    p.acc = p.acc === accId ? null : accId;
    save();
  }
  function setPet(id) {
    if (id && (!state.pets[id] || state.pets[id].status !== 'hatched')) return;
    state.look.pet = id || null;
    save();
  }

  /* ---------- achievements ---------- */
  function checkAchievements(extra = {}) {
    const gs = gearStats();
    const ctx = { level: level(), hour: -1, perfect: false, setCount: setInfo().count, uniques: gs.uniques.size, power: gs.power, ...extra };
    const out = [];
    for (const a of ACHIEVEMENTS) {
      if (state.achievements[a.id]) continue;
      let ok = false;
      try { ok = a.test(state, ctx); } catch { ok = false; }
      if (ok) { state.achievements[a.id] = todayKey(); out.push({ type: 'achievement', ach: a }); }
    }
    out.push(...checkEggs());
    if (out.length) save();
    return out;
  }
  function lookUnlocked(req) {
    if (!req) return true;
    if (req.level && level() < req.level) return false;
    if (req.ach && !state.achievements[req.ach]) return false;
    return true;
  }
  function setLook(patch) {
    const L = state.look;
    if ('hair' in patch) L.hair = clamp(+patch.hair, 0, LOOKS.hairStyles.length - 1);
    if ('hairColor' in patch) L.hairColor = clamp(+patch.hairColor, 0, LOOKS.hairColors.length - 1);
    if ('skin' in patch) L.skin = clamp(+patch.skin, 0, LOOKS.skins.length - 1);
    if ('body' in patch) L.body = clamp(+patch.body || 0, 0, LOOKS.bodies.length - 1);
    if ('beard' in patch) L.beard = clamp(+patch.beard || 0, 0, LOOKS.beards.length - 1);
    if ('glasses' in patch) L.glasses = clamp(+patch.glasses || 0, 0, LOOKS.glasses.length - 1);
    if ('eyes' in patch) L.eyes = LOOKS.eyes.includes(patch.eyes) ? patch.eyes : 'blue';
    if ('eyeShape' in patch) L.eyeShape = clamp(+patch.eyeShape || 0, 0, LOOKS.eyeShapes.length - 1);
    if ('scarf' in patch) L.scarf = LOOKS.scarves.includes(patch.scarf) ? patch.scarf : LOOKS.scarves[0];
    if ('cape' in patch) { const c = LOOKS.capes.find(x => x.id === patch.cape); L.cape = c && lookUnlocked(c.req) ? c.id : null; }
    if ('pet' in patch) { L.pet = patch.pet && state.pets[patch.pet] && state.pets[patch.pet].status === 'hatched' ? patch.pet : null; }
    save();
  }

  /* ---------- day settlement ---------- */
  const armorReduce = (dmg) => Math.max(1, Math.round(dmg * (1 - gearStats().armor / 100)));
  function damageHero(amount, report) {
    amount = armorReduce(amount);
    state.hero.hp -= amount;
    report.damage += amount;
    if (state.hero.hp <= 0 && gearStats().uniques.has('phoenix') && state.phoenixWeek !== weekKey()) {
      state.phoenixWeek = weekKey();
      state.hero.hp = 1;
      report.phoenix = true;
      return amount;
    }
    if (state.hero.hp <= 0) {
      const info = levelInfo(state.hero.totalXP);
      const lost = Math.floor(info.into / 2);
      state.hero.totalXP -= lost;
      state.hero.hp = heroMaxHP();
      report.knockouts++;
      report.xpLost += lost;
      const worn = Object.keys(SLOTS).map(equippedItem).filter(Boolean);
      if (worn.length) {
        const it = pick(worn);
        state.equipped[it.slot] = null;
        state.inventory = state.inventory.filter(i => i.id !== it.id);
        report.stolen.push(it.name);
      }
    }
    return amount;
  }
  function loseStreak(report) {
    const ap = activePet(), month = todayKey().slice(0, 7);
    if (state.hero.streak > 0 && ap && ap.id === 'phoenix' && state.phoenixPetMonth !== month) {
      state.phoenixPetMonth = month;
      report.petSaved = 'phoenix';
      return;
    }
    if (state.hero.streak > 0 && state.consumables.shield > 0) {
      state.consumables.shield--;
      report.shieldUsed++;
      return;
    }
    state.hero.streak = 0;
  }
  function settleDays(today) {
    const d = state.day;
    const report = { days: [], damage: 0, knockouts: 0, xpLost: 0, stolen: [], penalty: null, shieldUsed: 0 };
    const p = progress(d);
    state.history.push({ key: d.key, met: p.met, grade: state.sys && p.met ? dayGrade(d) : undefined, workouts: p.workouts, tasks: p.tasks, done: p.workouts + p.tasks, enemy: d.enemy.name, rest: !!d.rest, sick: d.sick || undefined, items: dayItems(), reps: dayReps(d), water: d.water || undefined });
    logHabits(d.key, d.done);
    if (d.sick) {
      // Sick: never damage, never lose the streak. Recovering heals a lot.
      const heal = p.met ? Math.round(heroMaxHP() * 0.4) : Math.round(heroMaxHP() * 0.1);
      state.hero.hp = Math.min(heroMaxHP(), state.hero.hp + heal);
      report.days.push({ key: d.key, met: p.met, enemy: d.enemy.name, heal, sick: true, dmg: 0 });
    } else if (p.met) {
      if (!d.rest) winDay(report);
      const heal = d.rest ? Math.round(heroMaxHP() * 0.4) : Math.round(heroMaxHP() * 0.25);
      state.hero.hp = Math.min(heroMaxHP(), state.hero.hp + heal);
      report.days.push({ key: d.key, met: true, enemy: d.enemy.name, heal, rest: d.rest });
    } else if (d.rest) {
      loseStreak(report);
      report.days.push({ key: d.key, met: false, enemy: d.enemy.name, dmg: 0, rest: true });
    } else {
      loseStreak(report);
      const absorb = d.petBuff && d.petBuff.halfDmg ? 0.5 : 1;
      const { dmg, mult } = loseDay(d.enemy.attack * (1 - p.pct) * absorb, report);
      report.days.push({ key: d.key, met: false, enemy: d.enemy.name, dmg, mult, absorbed: absorb < 1 });
    }
    const missed = Math.min(3, daysBetween(d.key, today) - 1);
    const failed = state.sys ? settleSystem(d, p, report, today) : false;
    if (state.sys && missed > 0) {
      const S = state.sys;
      if (S.exam) { S.exam = null; S.examRetry = today; report.examFailed = true; }
      if (S.jobTrial) { S.jobTrial = null; const r = keyToDate(today); r.setDate(r.getDate() + 3); S.jobRetry = todayKey(r); report.jobFailed = true; }
    }
    if (state.sys && (failed || missed > 0)) { state.sys.penalty = makePenalty(today); report.penaltyZone = state.sys.penalty.title; }
    for (let i = 0; i < missed; i++) {
      if (state.sys) shakeLoyalty(report);
      const sk = keyToDate(d.key); sk.setDate(sk.getDate() + i + 1);
      logHabits(todayKey(sk), null);
      const e = makeEnemy(level(), state.hero.difficulty);
      loseStreak(report);
      // Your rest day stays safe, even if you didn't open the app.
      if (isRestKey(todayKey(sk))) { report.days.push({ key: 'skipped', met: false, enemy: e.name, dmg: 0, rest: true }); continue; }
      const { dmg, mult } = loseDay(e.attack, report);
      report.days.push({ key: 'skipped', met: false, enemy: e.name, dmg, mult });
    }
    state.history = state.history.slice(-400);
    return report;
  }

  function ensureToday() {
    const key = todayKey();
    if (!state.day) { newDay(key); ensureBoss(key); save(); return null; }
    if (state.day.key === key) { ensureBoss(key); return null; }
    const oldKey = state.day.key;
    const report = settleDays(key);
    if (weekKey(oldKey) !== weekKey(key)) report.review = weekReview(weekKey(oldKey));
    ensureBoss(key, report);
    newDay(key);
    const pen = state.motivation.penalty.trim();
    if (report.knockouts && pen) {
      const t = addTask({ title: `Forfeit: ${pen}`, effort: 'easy', kind: 'task', repeat: 'once' });
      if (t) { t.forfeit = true; t.forfeitWhy = 'knockout'; }
      report.penalty = pen;
    }
    save();
    return report;
  }

  function stakes() {
    const p = progress();
    const info = levelInfo(state.hero.totalXP);
    const absorb = state.day.petBuff && state.day.petBuff.halfDmg ? 0.5 : 1;
    const dmg = p.met || state.day.rest || state.day.sick ? 0 : armorReduce(Math.max(1, Math.round(state.day.enemy.attack * (1 - p.pct) * absorb * angerMult())));
    const wounds = Math.min(lossRules().maxWounds, (state.hero.wounds || 0) + 1), newWound = wounds > (state.hero.wounds || 0);
    const hpAfter = dmg ? Math.min(state.hero.hp - dmg, maxHP(level(), wounds)) : state.hero.hp;
    const phoenix = gearStats().uniques.has('phoenix') && state.phoenixWeek !== weekKey();
    return { dmg, hpAfter, newWound, phoenix, knockout: hpAfter <= 0 && !phoenix, xpLoss: Math.floor(info.into / 2), met: p.met, shield: state.consumables.shield > 0 };
  }

  /* ---------- motivation & settings ---------- */
  const DEFAULT_MOTIVATION = { why: '', dailyReward: '', streakReward: '', streakGoal: 7, penalty: '' };
  function setMotivation(m) {
    const clean = (v) => String(v || '').trim().slice(0, 120);
    state.motivation = {
      why: clean(m.why), dailyReward: clean(m.dailyReward), streakReward: clean(m.streakReward),
      streakGoal: [3, 5, 7, 14, 30].includes(+m.streakGoal) ? +m.streakGoal : 7, penalty: clean(m.penalty),
    };
    save();
  }
  function hasMotivation() { const m = state.motivation; return !!(m.why || m.dailyReward || m.streakReward || m.penalty); }
  function setSetting(k, v) { state.settings[k] = v; save(); }
  /* ---------- sick day ---------- */
  /* How many sick days in a row, ending the day before `key` (from history). */
  function sickRun(key = state.day.key) {
    let n = 0, expect = key;
    for (let i = state.history.length - 1; i >= 0; i--) {
      const h = state.history[i];
      const prevKey = (() => { const dt = keyToDate(expect); dt.setDate(dt.getDate() - 1); return todayKey(dt); })();
      if (h.key !== prevKey || !h.sick) break;
      n++; expect = h.key;
    }
    return n;
  }
  /* Which sick day today is (1 = first), or the one it would be if you called in sick. */
  function sickDayNumber() { return sickRun(state.day.key) + 1; }
  /* Why you can't switch to a sick day right now (or null if you can). There's no limit: being sick is never punished. */
  function sickBlock() {
    const d = state.day;
    if (d.sick) return 'already';
    if (d.rest) return 'rest';
    if (Object.values(d.done).some(v => !v.quick)) return 'started';
    return null;
  }
  function setSick(lvl) {
    if (!SICK_LEVELS[lvl] || sickBlock()) return { ok: false, reason: sickBlock() };
    const d = state.day, L = SICK_LEVELS[lvl];
    const pool = shuffle(RECOVERY_QUESTS.filter(r => lvl === 'mild' || !r.mild));
    // Always offer water + rest first; the rest are random.
    const first = ['water', lvl === 'bad' ? 'nap' : 'warm'];
    d.recovery = [...first, ...pool.map(r => r.id).filter(id => !first.includes(id))].slice(0, L.count);
    d.sick = lvl;
    d.sickDay = sickDayNumber();
    // A long illness (day 4+) only asks for 1 easy recovery quest: it's about getting better, nothing else.
    d.sickNeed = d.sickDay >= LONG_SICK ? 1 : L.need;
    d.enemy.sick = true;
    // Being sick is never punished: give back what the noon attack took.
    if (d.noon === 'hit') { state.hero.hp = Math.min(heroMaxHP(), state.hero.hp + d.noonDmg); d.noonDmg = 0; }
    d.noon = 'safe';
    d.combo = 0;
    save();
    return { ok: true };
  }
  function clearSick() {
    const d = state.day;
    if (!d.sick) return { ok: false };
    if (Object.values(d.done).some(v => v.kind === 'recovery')) return { ok: false, reason: 'recovering' };
    d.sick = null; d.recovery = []; d.enemy.sick = false;
    save();
    return { ok: true };
  }

  /* ================= The System (Solo Leveling style) ================= */
  const sys = () => state.sys;
  const SYS_DEFAULT = () => ({ essence: 0, vault: [], shadows: [], extract: null, keys: [], gate: null, penalty: null, rankIdx: 0, exam: null, examRetry: null, job: null, jobTrial: null, jobRetry: null, jobReady: false, hidden: {}, tower: { floor: 0, day: null, today: 0, run: null } });
  const levelRankIdx = (lv) => { let i = 0; HUNTER_RANKS.forEach((r, j) => { if (lv >= r.level) i = j; }); return i; };
  function addEssence(n, events, why) { if (!n) return; sys().essence += n; state.stats.essenceEarned = (state.stats.essenceEarned || 0) + n; if (events) events.push({ type: 'essence', amount: n, why }); }

  /* ---------- Daily Reward Box ---------- */
  function boxStars(d = state.day) {
    const p = progress(d);
    if (!p.met || d.rest || d.sick) return [false, false, false];
    const early = !!d.metAt && new Date(d.metAt).getHours() < 18;
    const challenge = !!d.done['c:daily'];
    const list = d === state.day ? quests().filter(q => !q.penalty && !q.exam) : [];
    const beyond = list.length > 0 && list.every(q => q.done) && Object.values(d.done).some(v => v.quick);
    return [early, challenge, beyond];
  }
  function dayGrade(d = state.day) { if (!progress(d).met) return -1; return boxStars(d).filter(Boolean).length; }
  function boxState() {
    const d = state.day, met = progress(d).met;
    return { locked: !met, open: d.chest !== 'closed', grade: met ? dayGrade(d) : -1, stars: boxStars(d), offer: d.boxOffer || null };
  }
  function boxOptions(g) {
    const lv = level(), G = BOX_GRADES[Math.max(0, g)], gs = gearStats();
    const gold = Math.round((40 + lv * 4) * G.gold * (1 + gs.gold / 100));
    const opts = [{ kind: 'gold', gold }, { kind: 'gear', rarity: G.rarity }];
    opts.push(g >= 2 ? { kind: 'key' } : { kind: 'supply', potion: g >= 1 ? 2 : 1, shield: g >= 1 ? 1 : 0 });
    return opts;
  }
  /* Opening the box locks today's grade and shows 3 rewards to pick from. */
  function openBox() {
    const d = state.day;
    if (d.chest !== 'closed' || !progress(d).met) return null;
    const g = d.rest || d.sick ? 0 : dayGrade(d);
    d.chest = 'choosing';
    d.boxOffer = { grade: g, options: boxOptions(g) };
    save();
    return d.boxOffer;
  }
  function pickBox(i) {
    const d = state.day, offer = d.boxOffer;
    if (d.chest !== 'choosing' || !offer || !offer.options[i]) return null;
    const o = offer.options[i], G = BOX_GRADES[offer.grade], events = [], res = { grade: offer.grade, pick: o, events };
    d.chest = 'open';
    state.stats.chests++;
    if (o.kind === 'gold') addGold(o.gold);
    else if (o.kind === 'gear') { res.item = makeItem(level(), state.hero.difficulty, o.rarity ? { minRarity: o.rarity } : {}); res.autoEquip = giveItem(res.item); }
    else if (o.kind === 'supply') { state.consumables.potion += o.potion; state.consumables.shield = Math.min(3, state.consumables.shield + o.shield); }
    else if (o.kind === 'key') res.key = giveKey(null, events);
    if (offer.grade === 3) state.stats.platinum = (state.stats.platinum || 0) + 1;
    addEssence(G.essence, events, `${G.name} box`);
    events.push(...checkHidden(), ...checkAchievements());
    save();
    return res;
  }

  /* ---------- Penalty Zone ---------- */
  function makePenalty(dayKey) {
    const P = pick(PENALTY_QUESTS), w = WORKOUTS.find(x => x.id === P.exId);
    const amount = workoutAmount(w, level(), state.hero.difficulty, lossRules().penaltyMult || P.mult);
    const noon = keyToDate(dayKey); noon.setHours(12, 0, 0, 0);
    return { day: dayKey, exId: w.id, icon: w.icon, unit: w.unit, attr: w.attr, amount, title: P.text.replace('{n}', amount), noon: noon.getTime(), deadline: null, xp: Math.round(workoutXP(w, level(), state.hero.difficulty) * 0.5) };
  }
  function penaltyQuest() {
    const p = sys().penalty;
    if (!p || p.day !== state.day.key) return null;
    if (!p.deadline) { p.deadline = Math.max(p.noon, Date.now() + 4 * 3600 * 1000); save(); }
    return { key: 'p:zone', kind: 'workout', title: p.title, icon: '⚠️', exId: p.exId, attr: p.attr, amount: p.amount, detail: `${p.amount} ${p.unit} · PENALTY ZONE`, xp: p.xp, gold: 0, penalty: true, deadline: p.deadline, timer: 0, done: !!state.day.done['p:zone'], awarded: state.day.done['p:zone']?.xp };
  }
  function failPenalty(events) {
    const p = sys().penalty, R = lossRules();
    sys().penalty = null;
    const info = levelInfo(state.hero.totalXP), lost = Math.floor(info.into * R.penaltyXp);
    state.hero.totalXP -= lost;
    let stolen = null, deserted = null, wavering = null;
    if (R.soft) {
      const r = {};
      shakeLoyalty(r);
      deserted = r.deserted ? r.deserted[0] : null;
      wavering = r.wavering ? r.wavering[0] : null;
    } else {
      const worn = Object.keys(SLOTS).map(equippedItem).filter(Boolean);
      if (worn.length) { const it = pick(worn); state.equipped[it.slot] = null; state.inventory = state.inventory.filter(i => i.id !== it.id); stolen = it.name; }
      deserted = desertShadow('strongest');
    }
    const pen = state.motivation.penalty.trim();
    if (pen) for (let i = 0; i < R.forfeits; i++) { const t = addTask({ title: `Forfeit${i ? ' ×2' : ''}: ${pen}`, effort: 'easy', kind: 'task', repeat: 'once' }); if (t) { t.forfeit = true; t.forfeitWhy = 'penalty'; } }
    state.stats.penaltyFailed = (state.stats.penaltyFailed || 0) + 1;
    events.push({ type: 'penaltyFailed', title: p.title, xpLost: lost, stolen, deserted, wavering, forfeit: pen || null, times: R.forfeits });
  }

  /* ---------- Gates ---------- */
  function giveKey(rank, events, { red } = {}) {
    if (!rank) {
      const r = levelRankIdx(level());
      rank = GATE_ORDER[clamp(r + pick([-1, 0, 0, 0, 1]), 0, GATE_ORDER.length - 1)];
    }
    const key = { id: uid(), rank, red: red ?? Math.random() < 0.08, found: todayKey() };
    if (sys().keys.length >= MAX_KEYS) {
      const g = Math.round(GATE_RANKS[rank].gold / 2);
      addGold(g);
      if (events) events.push({ type: 'keyOverflow', rank, gold: g });
      return null;
    }
    sys().keys.push(key);
    if (events) events.push({ type: 'gateKey', key });
    return key;
  }
  function openGate(keyId) {
    const S = sys();
    if (S.gate) return { ok: false, reason: 'busy' };
    const k = S.keys.find(x => x.id === keyId);
    if (!k) return { ok: false };
    const R = GATE_RANKS[k.rank], lv = level(), diff = state.hero.difficulty;
    const pool = shuffle(WORKOUTS.filter(w => !['walk', 'stretch'].includes(w.id))).slice(0, R.n);
    const steps = pool.map(w => ({ exId: w.id, name: w.name, icon: w.icon, unit: w.unit, attr: w.attr, amount: workoutAmount(w, lv, diff, R.mult * (k.red ? 1.15 : 1)), done: false }));
    const minutes = Math.round(R.minutes * (k.red ? 0.8 : 1));
    S.keys = S.keys.filter(x => x.id !== keyId);
    S.gate = { id: k.id, rank: k.rank, red: k.red, steps, startedAt: Date.now(), endsAt: Date.now() + minutes * 60000, minutes };
    save();
    return { ok: true, gate: S.gate };
  }
  function gateStep(i) {
    const G = sys().gate;
    if (!G || !G.steps[i] || G.steps[i].done) return [];
    if (Date.now() > G.endsAt) return systemTick();
    const st = G.steps[i];
    st.done = true;
    state.stats.workouts++;
    state.attrs[st.attr] = (state.attrs[st.attr] || 0) + 1;
    state.stats.reps[st.exId] = Math.round(((state.stats.reps[st.exId] || 0) + st.amount) * 10) / 10;
    const events = [];
    if (G.steps.every(s => s.done)) clearGate(events);
    save();
    return events;
  }
  function clearGate(events) {
    const G = sys().gate, R = GATE_RANKS[G.rank], m = G.red ? 2 : 1, gs = gearStats(), lvBefore = level();
    sys().gate = null;
    const xp = Math.round(R.xp * m * levelXpScale(lvBefore)), gold = Math.round(R.gold * m * (1 + gs.gold / 100));
    state.hero.totalXP += xp; addGold(gold);
    const rarities = [null, 'rare', 'epic'], ri = Math.min(2, rarities.indexOf(R.rarity) + (G.red ? 1 : 0));
    const item = makeItem(level(), state.hero.difficulty, { minRarity: rarities[ri] || undefined, legendaryChance: G.rank === 'S' ? 0.3 : G.red ? 0.15 : undefined });
    const autoEquip = giveItem(item);
    state.stats.gatesCleared = (state.stats.gatesCleared || 0) + 1;
    if (G.red) state.stats.redCleared = (state.stats.redCleared || 0) + 1;
    events.push({ type: 'gateClear', rank: G.rank, red: G.red, xp, gold, item, autoEquip });
    addEssence(R.essence * m, events, `${G.red ? 'Red ' : ''}${G.rank}-rank gate`);
    if (level() > lvBefore) events.push({ type: 'levelup', from: lvBefore, to: level(), skillPoint: Math.floor(level() / 5) > Math.floor(lvBefore / 5) });
    events.push(...checkHidden(), ...checkAchievements());
  }
  function failGate(events, gaveUp = false) {
    const G = sys().gate;
    sys().gate = null;
    if (G.red) {
      const info = levelInfo(state.hero.totalXP), lost = Math.floor(info.into / 2);
      state.hero.totalXP -= lost;
      const deserted = desertShadow('random');
      state.hero.hp = Math.max(1, state.hero.hp - Math.round(heroMaxHP() * 0.5));
      events.push({ type: 'gateFail', rank: G.rank, red: true, xpLost: lost, deserted });
    } else if (!gaveUp) {
      const dmg = Math.round(heroMaxHP() * 0.2);
      state.hero.hp = Math.max(1, state.hero.hp - dmg);
      events.push({ type: 'gateFail', rank: G.rank, red: false, dmg });
    } else events.push({ type: 'gateFail', rank: G.rank, red: false, gaveUp: true });
  }
  function leaveGate() {
    const G = sys().gate;
    if (!G || G.red) return [];
    const events = [];
    failGate(events, true);
    save();
    return events;
  }

  /* ---------- Shadow Army ---------- */
  const jobId = () => sys().job;
  function extractChance(tier) {
    const wk = weekKey(), days = state.history.filter(h => weekKey(h.key) === wk && !h.sick);
    const met = days.filter(h => h.met).length + (progress().met ? 1 : 0);
    const great = days.filter(h => (h.grade ?? -1) >= 2).length + (dayGrade() >= 2 ? 1 : 0);
    const missed = days.filter(h => !h.met && !h.rest).length;
    return clamp(25 + met * 6 + great * 6 - missed * 10 - tier * 2 + (jobId() === 'monarch' ? 15 : 0), 10, 90);
  }
  function openExtraction(boss) {
    sys().extract = { tier: boss.tier, name: boss.name, week: boss.week, tries: jobId() === 'monarch' ? 4 : 3, chance: extractChance(boss.tier), fails: 0 };
  }
  function extractInfo() {
    const x = sys().extract;
    if (!x) return null;
    if (x.week !== weekKey()) { sys().extract = null; return null; }
    return { ...x, chance: extractChance(x.tier), has: sys().shadows.find(s => s.tier === x.tier) || null };
  }
  /* ARISE: one attempt. Fail all attempts and this boss's shadow is gone for good. */
  function extract() {
    const x = extractInfo();
    if (!x) return null;
    const ok = Math.random() * 100 < x.chance;
    const res = { ok, tier: x.tier, name: x.name, events: [] };
    if (ok) {
      sys().extract = null;
      let sh = sys().shadows.find(s => s.tier === x.tier);
      if (sh) { sh.grade = Math.min(3, sh.grade + 1); sh.loyalty = SHADOW_LOYALTY; res.upgraded = sh.grade; }
      else { sh = { tier: x.tier, grade: 1, loyalty: SHADOW_LOYALTY, at: todayKey() }; sys().shadows.push(sh); }
      res.shadow = sh;
      state.stats.extracted = (state.stats.extracted || 0) + 1;
      res.events.push(...checkHidden(), ...checkAchievements());
    } else {
      sys().extract.tries--; sys().extract.fails++;
      res.left = sys().extract.tries;
      if (res.left <= 0) { sys().extract = null; res.lost = true; }
    }
    save();
    return res;
  }
  function shadowBonus(sh) {
    const S = SHADOWS[sh.tier], m = sh.grade * (jobId() === 'monarch' ? 1.5 : 1), out = {};
    for (const [k, v] of Object.entries(S.bonus)) out[k] = Math.round(v * m * 10) / 10;
    return out;
  }
  /* Who leaves: the strongest shadow (penalty zone) or a random one (missed day / red gate). */
  function desertShadow(which) {
    const list = sys().shadows;
    if (!list.length) return null;
    const sh = which === 'strongest' ? list.slice().sort((a, b) => b.grade - a.grade || b.tier - a.tier)[0] : pick(list);
    sys().shadows = list.filter(s => s !== sh);
    state.stats.deserted = (state.stats.deserted || 0) + 1;
    return { tier: sh.tier, grade: sh.grade, name: SHADOWS[sh.tier].name };
  }
  function shakeLoyalty(report) {
    const list = sys().shadows;
    if (!list.length) return;
    const sh = pick(list);
    sh.loyalty--;
    if (sh.loyalty <= 0) {
      sys().shadows = list.filter(s => s !== sh);
      state.stats.deserted = (state.stats.deserted || 0) + 1;
      (report.deserted = report.deserted || []).push({ tier: sh.tier, grade: sh.grade, name: SHADOWS[sh.tier].name });
    } else (report.wavering = report.wavering || []).push({ tier: sh.tier, name: SHADOWS[sh.tier].name, loyalty: sh.loyalty });
  }

  /* ---------- Rank-up exam & job change ---------- */
  function examInfo() {
    const S = sys(), lv = level(), cap = levelRankIdx(lv);
    if (S.exam) return { ...S.exam, active: true, target: HUNTER_RANKS[S.exam.target] };
    if (cap > S.rankIdx) return { available: !S.examRetry || S.examRetry <= todayKey(), retry: S.examRetry, target: HUNTER_RANKS[S.rankIdx + 1] };
    return null;
  }
  function startExam() {
    const S = sys(), e = examInfo();
    if (!e || e.active || !e.available) return { ok: false };
    S.exam = { target: S.rankIdx + 1, start: todayKey(), passed: 0 };
    S.examRetry = null;
    state.day.exam = makeExamQuest();
    save();
    return { ok: true };
  }
  function makeExamQuest() {
    const w = pick(WORKOUTS.filter(x => !['walk', 'stretch'].includes(x.id)));
    const t = sys().exam ? sys().exam.target : 1;
    const amount = workoutAmount(w, level(), state.hero.difficulty, 1.3 + t * 0.1);
    return { exId: w.id, icon: w.icon, unit: w.unit, attr: w.attr, amount, title: `Exam: ${amount} ${w.name.toLowerCase()}`, xp: Math.round(workoutXP(w, level(), state.hero.difficulty) * 1.5) };
  }
  function examQuest() {
    const x = state.day.exam;
    if (!x || !sys().exam || state.day.sick || state.day.rest) return null;
    return { key: 'x:exam', kind: 'workout', title: x.title, icon: '📋', exId: x.exId, attr: x.attr, amount: x.amount, detail: `${x.amount} ${x.unit} · RANK EXAM`, xp: x.xp, gold: 20, exam: true, timer: 0, done: !!state.day.done['x:exam'], awarded: state.day.done['x:exam']?.xp };
  }
  function jobInfo() {
    const S = sys(), lv = level();
    if (S.job) return { job: S.job };
    if (S.jobReady) return { ready: true };
    if (S.jobTrial) return { trial: S.jobTrial };
    if (lv >= JOB_LEVEL) return { available: !S.jobRetry || S.jobRetry <= todayKey(), retry: S.jobRetry };
    return { locked: true, level: JOB_LEVEL };
  }
  function startJobTrial() {
    const j = jobInfo();
    if (!j.available) return { ok: false };
    sys().jobTrial = { start: todayKey(), days: 0 };
    sys().jobRetry = null;
    save();
    return { ok: true };
  }
  function chooseJob(id) {
    if (!sys().jobReady || !JOBS[id]) return { ok: false };
    sys().job = id; sys().jobReady = false;
    if (id === 'monarch' && sys().extract) sys().extract.tries++;
    save();
    return { ok: true, events: checkAchievements() };
  }
  /* Runs when a day is settled: trials, shadows and the Penalty Zone. */
  function settleSystem(d, p, report, today) {
    const S = sys(), grade = progress(d).met ? dayGrade(d) : -1, failed = !p.met && !d.rest && !d.sick;
    // An unopened reward box isn't lost: you get the gold and the Essence.
    if (p.met && d.chest === 'closed' && !d.sick) {
      const g = d.rest ? 0 : grade, G = BOX_GRADES[Math.max(0, g)];
      addGold(boxOptions(g)[0].gold);
      if (G.essence) { S.essence += G.essence; state.stats.essenceEarned = (state.stats.essenceEarned || 0) + G.essence; }
      if (g === 3) state.stats.platinum = (state.stats.platinum || 0) + 1;
      report.autoBox = { grade: g };
    }
    if (p.met && d.metAt && new Date(d.metAt).getHours() < 8 && !d.rest && !d.sick) state.stats.dawnWins = (state.stats.dawnWins || 0) + 1;
    // Shadows: missed days shake their loyalty, great days restore it.
    if (failed) shakeLoyalty(report);
    else if (grade >= 2) for (const sh of S.shadows) sh.loyalty = Math.min(SHADOW_LOYALTY, sh.loyalty + 1);
    // An open Penalty Zone that was never done fails now.
    if (S.penalty && S.penalty.day === d.key && !d.done['p:zone']) { const ev = []; failPenalty(ev); report.penaltyFailed = ev[0]; }
    // Rank exam
    if (S.exam && !d.sick) {
      const ok = p.met && grade >= 1 && !!d.done['x:exam'] && !d.rest;
      if (d.rest) { /* rest days pause the exam */ }
      else if (ok) {
        S.exam.passed++;
        if (S.exam.passed >= EXAM_DAYS) {
          const from = S.rankIdx; S.rankIdx = S.exam.target; S.exam = null;
          S.essence += 3; state.stats.essenceEarned = (state.stats.essenceEarned || 0) + 3;
          report.rankUp = { from, to: S.rankIdx };
        }
      } else { S.exam = null; const r = keyToDate(today); r.setDate(r.getDate() + 2); S.examRetry = todayKey(r); report.examFailed = true; }
    }
    // Job change trial
    if (S.jobTrial && !d.sick) {
      if (p.met) { S.jobTrial.days++; if (S.jobTrial.days >= JOB_TRIAL_DAYS) { S.jobTrial = null; S.jobReady = true; report.jobReady = true; } }
      else { S.jobTrial = null; const r = keyToDate(today); r.setDate(r.getDate() + 3); S.jobRetry = todayKey(r); report.jobFailed = true; }
    }
    return failed;
  }
  /* Checked every minute by the app: penalty deadline and gate timer. */
  /* ---------- Guild raid ---------- */
  /* How much of your own weekly goal you've done, 0-150. Sick days shrink the goal instead of counting against you. */
  function raidShare(week = weekKey()) {
    const R = requirements(level(), state.hero.difficulty), need = R.workouts + R.tasks;
    let done = 0, sick = 0;
    const add = (n, isSick) => { if (isSick) sick++; else done += Math.min(n, need * 1.5); };
    for (const h of state.history) if (weekKey(h.key) === week) add(h.done || 0, h.sick);
    if (state.day && weekKey(state.day.key) === week) { const p = progress(); add((p.workouts || 0) + (p.tasks || 0), state.day.sick); }
    const goal = need * Math.max(1, RAID.goalDays - sick);
    return Math.max(0, Math.min(150, Math.round(done / goal * 100)));
  }
  /* Loot for a fallen raid boss, once per week. The caller checks that it fell. */
  const raidClaimed = (week) => (sys().raids || []).includes(week);
  function claimRaid(week, bossName) {
    if (raidClaimed(week)) return [];
    sys().raids = [...(sys().raids || []), week].slice(-12);
    const lvBefore = level(), xp = Math.round(RAID.xp * levelXpScale(lvBefore)), gold = Math.round(RAID.gold * (1 + gearStats().gold / 100));
    state.hero.totalXP += xp; addGold(gold);
    const item = makeItem(level(), state.hero.difficulty, { minRarity: 'epic' });
    const autoEquip = giveItem(item);
    state.stats.raids = (state.stats.raids || 0) + 1;
    const events = [{ type: 'raidLoot', name: bossName, xp, gold, item, autoEquip }];
    addEssence(RAID.essence, events, 'Raid boss');
    if (level() > lvBefore) events.push({ type: 'levelup', from: lvBefore, to: level(), skillPoint: Math.floor(level() / 5) > Math.floor(lvBefore / 5) });
    events.push(...checkAchievements());
    save();
    return events;
  }

  /* ---------- Endless Tower ---------- */
  /* What waits on a floor. The same for every try, so failing doesn't reroll it. */
  function towerFloor(n) {
    const guardian = n % TOWER.guardianEvery === 0, lv = level(), diff = state.hero.difficulty;
    const mix = (id) => Math.imul(hashStr(`${n}|${id}|${state.hero.name}`) ^ (n * 7919), 2654435761) >>> 0;
    const count = guardian ? 4 : n > 20 ? 3 : 2;
    const mult = Math.min(TOWER.maxMult, TOWER.start + TOWER.grow * (n - 1)) * (guardian ? 1.15 : 1);
    const steps = WORKOUTS.filter(w => !['walk', 'stretch'].includes(w.id)).sort((a, b) => mix(a.id) - mix(b.id)).slice(0, count)
      .map(w => ({ exId: w.id, name: w.name, icon: w.icon, unit: w.unit, attr: w.attr, amount: workoutAmount(w, lv, diff, mult), done: false }));
    const big = guardian ? 3 : 1;
    return { floor: n, guardian, steps, minutes: guardian ? TOWER.guardianMinutes : TOWER.minutes,
      xp: Math.round((40 + n * 3) * DIFFICULTIES[diff].xp * levelXpScale(lv) * big), gold: (25 + n * 2) * big, essence: guardian ? 2 + Math.floor(n / 50) : 0 };
  }
  function towerInfo() {
    const T = sys().tower, left = Math.max(0, TOWER.perDay - (T.day === todayKey() ? T.today : 0));
    const next = towerFloor(T.floor + 1);
    return { floor: T.floor, run: T.run, left, sick: !!state.day.sick, next, nextGuardian: Math.ceil((T.floor + 1) / TOWER.guardianEvery) * TOWER.guardianEvery };
  }
  /* Start the next floor, or go back into the one that is running. */
  function startClimb() {
    const I = towerInfo();
    if (I.run) return { ok: true, run: I.run };
    if (I.sick) return { ok: false, reason: 'sick' };
    if (!I.left) return { ok: false, reason: 'limit' };
    const F = I.next;
    sys().tower.run = { id: uid(), floor: F.floor, steps: F.steps, endsAt: Date.now() + F.minutes * 60000 };
    save();
    return { ok: true, run: sys().tower.run };
  }
  function towerStep(i) {
    const run = sys().tower.run;
    if (!run || !run.steps[i] || run.steps[i].done) return [];
    if (Date.now() > run.endsAt) return systemTick();
    const st = run.steps[i];
    st.done = true;
    state.stats.workouts++;
    state.attrs[st.attr] = (state.attrs[st.attr] || 0) + 1;
    state.stats.reps[st.exId] = Math.round(((state.stats.reps[st.exId] || 0) + st.amount) * 10) / 10;
    const events = [];
    if (run.steps.every(s => s.done)) clearFloor(events);
    save();
    return events;
  }
  function clearFloor(events) {
    const T = sys().tower, F = towerFloor(T.run.floor), gs = gearStats(), lvBefore = level();
    T.run = null;
    T.floor = F.floor;
    if (T.day !== todayKey()) { T.day = todayKey(); T.today = 0; }
    T.today++;
    const gold = Math.round(F.gold * (1 + gs.gold / 100));
    state.hero.totalXP += F.xp; addGold(gold);
    let item = null, autoEquip = false;
    if (F.guardian) {
      item = makeItem(level(), state.hero.difficulty, { minRarity: F.floor >= 30 ? 'epic' : 'rare' });
      autoEquip = giveItem(item);
    }
    events.push({ type: 'towerClear', floor: F.floor, guardian: F.guardian, xp: F.xp, gold, item, autoEquip });
    addEssence(F.essence, events, `Tower floor ${F.floor}`);
    if (level() > lvBefore) events.push({ type: 'levelup', from: lvBefore, to: level(), skillPoint: Math.floor(level() / 5) > Math.floor(lvBefore / 5) });
    events.push(...checkHidden(), ...checkAchievements());
  }
  function systemTick() {
    if (!state || !state.sys) return [];
    const S = sys(), events = [], now = Date.now();
    if (S.penalty && S.penalty.day === state.day.key && S.penalty.deadline && now > S.penalty.deadline && !state.day.done['p:zone']) failPenalty(events);
    if (S.gate && now > S.gate.endsAt) failGate(events);
    if (S.tower.run && now > S.tower.run.endsAt) { events.push({ type: 'towerFail', floor: S.tower.run.floor }); S.tower.run = null; }
    if (events.length) save();
    return events;
  }

  /* ---------- Hidden quests ---------- */
  function hiddenInfo() {
    return HIDDEN_QUESTS.map(h => {
      const st = sys().hidden[h.id] || {}, cur = h.stat(state);
      return { ...h, cur: Math.min(cur, h.need), found: !!st.found, done: !!st.done };
    });
  }
  function checkHidden() {
    const out = [];
    if (!state || !state.sys) return out;
    for (const h of HIDDEN_QUESTS) {
      const st = sys().hidden[h.id] = sys().hidden[h.id] || {};
      if (st.done) continue;
      const cur = h.stat(state);
      if (!st.found && (cur >= Math.max(1, h.show) || (h.show === 0 && h.near && h.near(state)) || cur >= h.need)) { st.found = todayKey(); out.push({ type: 'hiddenFound', quest: h }); }
      if (cur >= h.need) {
        st.done = todayKey();
        addGold(h.gold);
        sys().essence += h.essence; state.stats.essenceEarned = (state.stats.essenceEarned || 0) + h.essence;
        out.push({ type: 'hiddenDone', quest: h });
      }
    }
    return out;
  }

  /* ---------- Gift Vault ---------- */
  function addVault(name, cost) {
    name = String(name || '').trim().slice(0, 80); cost = clamp(Math.round(+cost || 0), 1, 999);
    if (!name) return null;
    const v = { id: uid(), name, cost, added: todayKey(), claimed: null };
    sys().vault.push(v); save();
    return v;
  }
  function removeVault(id) { sys().vault = sys().vault.filter(v => v.id !== id || v.claimed); save(); }
  function claimVault(id) {
    const v = sys().vault.find(x => x.id === id);
    if (!v || v.claimed) return { ok: false };
    if (sys().essence < v.cost) return { ok: false, reason: 'essence' };
    sys().essence -= v.cost; v.claimed = todayKey();
    state.stats.vaultClaimed = (state.stats.vaultClaimed || 0) + 1;
    save();
    return { ok: true, gift: v };
  }

  /* Training mode: sets already done for each quest today. */
  const trainingSets = (key) => (state.day.training && state.day.training[key]) || 0;
  function setTrainingSets(key, n) {
    state.day.training = state.day.training || {};
    if (n) state.day.training[key] = n; else delete state.day.training[key];
    save();
  }
  function markDay(k) { if (state.day) { state.day[k] = true; save(); } }

  /* ---------- persistence ---------- */
  function migrate(s) {
    s.version = 2;
    s.hero.gold ??= 0;
    s.hero.wounds ??= 0; s.hero.healWins ??= 0; s.hero.anger ??= 0;
    s.hero.wounds = Math.min(s.hero.wounds, (DIFFICULTIES[s.hero.difficulty].soft || BATTLE).maxWounds);
    for (const t of s.tasks || []) t.when ??= 'any';
    s.consumables = { potion: 0, shield: 0, ...(s.consumables || {}) };
    s.skills = { warrior: 0, scholar: 0, tank: 0, lucky: 0, ...(s.skills || {}) };
    s.attrs = { str: 0, end: 0, dis: 0, ...(s.attrs || {}) };
    s.stats = { workouts: 0, tasks: 0, enemies: 0, crits: 0, bosses: 0, chests: 0, potions: 0, challenges: 0, goldEarned: 0, maxCombo: 0, swaps: 0, timers: 0, earlyWins: 0, reps: {}, ...(s.stats || {}) };
    s.bestiary ??= {};
    s.customExercises ??= {};
    s.fit ??= {};
    s.habits ??= {};
    s.meta ??= { updatedAt: Date.now() };
    if (!s.pets) {
      s.pets = {};
      // Keep the pet you already had; the others are now earned as eggs.
      if (s.look && s.look.pet) s.pets[s.look.pet] = { status: 'hatched', level: 1, xp: 0 };
    }
    s.achievements ??= {};
    s.look = { hair: 0, hairColor: 0, skin: 0, cape: null, pet: null, body: 0, beard: 0, glasses: 0, ...(s.look || {}) };
    for (const p of Object.values(s.pets || {})) { p.mood ??= 60; p.quests ??= 0; }
    s.petAcc ??= { owned: [] };
    s.settings = { restDay: null, reminders: false, reminderTime: '18:00', lastReminded: null, taunts: 'normal', jumpToBattle: true, pushTimes: ['09:00', '13:00', '17:00', '20:30'], ...(s.settings || {}) };
    s.boss ??= null;
    const rename = (name) => { if (!name) return name; const i = OLD_ENEMY_NAMES.findIndex(o => name.includes(o)); return i >= 0 ? name.replace(OLD_ENEMY_NAMES[i], ENEMIES[i].name) : name; };
    if (s.day && s.day.enemy) s.day.enemy.name = rename(s.day.enemy.name);
    if (s.boss) s.boss.name = rename(s.boss.name);
    for (const h of s.history || []) h.enemy = rename(h.enemy);
    if (s.boss && s.boss.hits != null) { s.boss.maxHp = s.boss.maxHits * 100; s.boss.hp = s.boss.hits * 100; delete s.boss.hits; delete s.boss.maxHits; }
    for (const it of s.inventory) {
      it.base ??= baseOf(it);
      if (!it.effects) {
        it.effects = rollEffects(it.slot, it.rarity, it.tier);
        if (it.rarity === 'legendary') it.unique = pick(Object.keys(UNIQUES));
        if (it.effects.length) it.name = itemName(it);
      }
    }
    s.motivation = { ...DEFAULT_MOTIVATION, ...(s.motivation || {}) };
    // The System: existing heroes keep the rank they already earned.
    if (!s.sys) { s.sys = SYS_DEFAULT(); s.sys.rankIdx = levelRankIdx(levelInfo(s.hero.totalXP).level); }
    else s.sys = { ...SYS_DEFAULT(), ...s.sys };
    linkWater(s.tasks);
    if (s.day) {
      const d = s.day;
      // The water quest was already ticked off before the counter existed: show it as reached.
      if (d.water == null) { const wt = s.tasks.find(t => t.water); d.water = wt && d.done['t:' + wt.id] ? WATER.goal : 0; d.waterAt = 0; }
      if (!('noon' in d)) { d.noon = 'safe'; d.noonDmg = 0; }   // no surprise attack on the day of the update
      d.quick ??= []; d.quickDone ??= 0;
      d.combo ??= 0; d.lastAt ??= 0; d.swaps ??= 1; d.chest ??= 'closed'; d.rest ??= false; d.sick ??= null; d.recovery ??= [];
      if (!d.challenge) {
        d.challenge = makeChallenge(d.key, s, 1);
      }
      for (const w of d.workouts) w.attr ??= (WORKOUTS.find(x => x.id === w.exId) || {}).attr || 'str';
    }
    return s;
  }
  function freshState(name, difficulty) {
    return migrate({
      hero: { name, difficulty, totalXP: 0, hp: 100, streak: 0, bestStreak: 0, created: todayKey(), gold: 0 },
      tasks: DEFAULT_TASKS.map(t => ({ ...t, id: uid(), repeat: 'daily', day: todayKey() })),
      inventory: [],
      equipped: { weapon: null, helmet: null, armor: null, shield: null, boots: null },
      day: null, history: [],
    });
  }
  function start(name, difficulty, look) {
    state = freshState(String(name || 'Hero').trim().slice(0, 20) || 'Hero', DIFFICULTIES[difficulty] ? difficulty : 'beginner');
    if (look) setLook(look);
    const sword = { id: uid(), slot: 'weapon', rarity: 'common', bonus: 2, name: 'Wooden Sword', base: 'Sword', tier: 0, effects: [], found: todayKey() };
    state.inventory.push(sword);
    state.equipped.weapon = sword.id;
    state.consumables.potion = 1;
    newDay(todayKey());
    state.day.vsShown = true;
    ensureBoss(todayKey());
    save();
  }
  function validSave(s) { return s && s.hero && DIFFICULTIES[s.hero.difficulty] && Array.isArray(s.tasks) && Array.isArray(s.inventory); }
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const s = JSON.parse(raw);
      if (!validSave(s)) return false;
      state = migrate(s);
      save(false);
      return true;
    } catch { return false; }
  }
  let saveHook = null;
  function onSave(fn) { saveHook = fn; }
  function save(touch = true) {
    if (!state) return;
    if (touch) { state.meta = state.meta || {}; state.meta.updatedAt = Date.now(); }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
    if (touch && saveHook) { try { saveHook(state); } catch { /* ignore */ } }
  }
  /* Replace the whole save with one from the cloud (keeps its timestamp, doesn't trigger an upload). */
  function replaceState(s) {
    if (!validSave(s)) return false;
    state = migrate(s);
    save(false);
    return true;
  }
  function reset() { try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ } state = null; }
  function exportData() { return JSON.stringify({ app: 'questfit', exported: new Date().toISOString(), save: state }); }
  function importData(text) {
    let obj;
    try { obj = JSON.parse(text); } catch { return false; }
    const s = obj && obj.app === 'questfit' ? obj.save : obj;
    if (!validSave(s)) return false;
    state = migrate(s);
    save();
    return true;
  }
  function setDifficulty(diffId) {
    if (!DIFFICULTIES[diffId]) return;
    state.hero.difficulty = diffId;
    const old = state.day;
    const keepDone = Object.fromEntries(Object.entries(old.done).filter(([k]) => !k.startsWith('w:')));
    newDay(todayKey());
    Object.assign(state.day, { done: keepDone, lootGiven: old.lootGiven, bonusXP: old.bonusXP, streakCounted: old.streakCounted, chest: old.chest, swaps: old.swaps, challenge: old.done['c:daily'] ? old.challenge : state.day.challenge, fit: old.fit, water: old.water, waterAt: old.waterAt, noon: old.noon, noonDmg: old.noonDmg });
    save();
  }
  function rename(name) { name = String(name || '').trim().slice(0, 20); if (name) { state.hero.name = name; save(); } }

  return {
    get state() { return state; },
    todayKey, keyToDate, weekKey, daysLeftInWeek, hashStr, levelInfo, xpToNext, rankFor, nextRank, maxHP, heroMaxHP, requirements,
    boxState, openBox, pickBox, boxStars, dayGrade, penaltyQuest, systemTick, openGate, gateStep, leaveGate, extractInfo, extract, shadowBonus, examInfo, startExam, jobInfo, startJobTrial, chooseJob, hiddenInfo, checkHidden, addVault, removeVault, claimVault, levelRankIdx,
    gearBonus, gearStats, setCounts, hunterRank, unequip, unequipAll, setSick, clearSick, sickBlock, sickDayNumber, petMood, petName, petForm, renamePet, petMoveReady, usePetMove, buyAccessory, wearAccessory, accUnlocked, makeSetItem, dropOdds, reforge, reforgePrice, setInfo, equippedItem, sellPrice, critChance, comboMult, comboActive, comboLeftMs,
    quests, challengeQuest, quickQuests, rollQuick, acceptQuick, removeQuick, quickFullLeft, payGold, progress, complete, undo, swapWorkout, openChest, addTask, removeTask, equip, discard,
    buy, shopPrice, usePotion, skillPoints, spendSkill, resetSkills, lookUnlocked, setLook, checkAchievements,
    exerciseInfo, allExercises, resolveExercise, scheduledOn, upcomingTasks, tomorrowKey, habitInfo, setNote, dayItems, weekReview, lastWeekKey,
    overloadSuggestion, acceptOverload, snoozeOverload, activePet, setPet, onSave, replaceState, detectExercise, updateTask, unlinkedWorkouts, dismissLinking, addReps,
    raidShare, raidClaimed, claimRaid, towerInfo, startClimb, towerStep, trainingSets, setTrainingSets, lossRules, angerAt, foeBars, battleInfo, noonDue, noonStrike, waterInfo, addWater, addWaterQuest, syncWater, markDay, stakes, setMotivation, hasMotivation, setSetting, ensureToday, start, load, reset, exportData, importData,
    setDifficulty, rename, workoutAmount, rateFit, canRate, fitAnswer,
  };
})();
