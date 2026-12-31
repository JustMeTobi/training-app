/* QuestFit — rendering & interaction */
'use strict';

(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n).toLocaleString();
  let currentTab = 'quests';
  let editingTasks = false;
  let addOpen = false;
  let justDone = null;
  let calOffset = 0;
  let backpackFilter = 'all';     // gear tab: which slot the backpack shows            // months back from the current month
  let installPrompt = null;     // beforeinstallprompt event

  /* ================= top-level render ================= */
  function renderAll() {
    const s = Game.state;
    const D = DIFFICULTIES[s.hero.difficulty];
    $('#diff-badge').textContent = `${D.icon} ${D.label}`;
    $('#diff-badge').className = `diff-badge diff-${D.id}`;
    $('#date-label').textContent = new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    setGold(s.hero.gold);
    renderHero();
    renderBattle();
    renderBoss();
    renderQuests();
    renderGear();
    renderShop();
    renderHeroTab();
    renderJourney();
    const sp = Game.skillPoints().free;
    $('#hero-dot').hidden = !sp;
  }

  /* ---------- counting numbers ---------- */
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countTo(el, from, to, ms = 900, format = fmt) {
    if (!el) return;
    if (el._raf) cancelAnimationFrame(el._raf);
    if (from === to || reduceMotion()) { el.textContent = format(to); return; }
    const t0 = performance.now();
    let lastTick = 0;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      el.textContent = format(Math.round(from + (to - from) * e));
      if (now - lastTick > 70 && k < 1 && to > from) { lastTick = now; Sound.play('tickUp'); }
      if (k < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  }
  let shownGold = null;
  function setGold(g) {
    const lab = $('#gold-label');
    if (!lab.querySelector('#gold-num')) lab.innerHTML = `<span class="ico">${Icons.svg('coin')}</span><b id="gold-num">${fmt(g)}</b>`;
    const num = $('#gold-num');
    if (shownGold != null && g !== shownGold) {
      countTo(num, shownGold, g, 1000);
      if (g > shownGold) setTimeout(() => animate(lab, 'bump'), 650);
    } else num.textContent = fmt(g);
    shownGold = g;
  }
  /* Coins fly from where you earned them into the gold counter. */
  function flyCoins(anchor, amount) {
    const target = $('#gold-label');
    if (!anchor || !target || reduceMotion()) return;
    const a = anchor.getBoundingClientRect(), b = target.getBoundingClientRect();
    const sx = a.left + a.width / 2, sy = a.top + (a.height || 0) / 2;
    const n = Math.max(3, Math.min(8, Math.round(amount / 8)));
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div');
      c.className = 'fly-coin';
      c.innerHTML = Icons.svg('coin');
      document.body.appendChild(c);
      const dx = b.left + b.width / 2 - sx, dy = b.top + b.height / 2 - sy;
      const spreadX = (Math.random() - 0.5) * 70, spreadY = -20 - Math.random() * 40;
      c.style.left = sx + 'px'; c.style.top = sy + 'px';
      const anim = c.animate([
        { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
        { transform: `translate(calc(-50% + ${spreadX}px), calc(-50% + ${spreadY}px)) scale(1.1)`, opacity: 1, offset: 0.3 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: 1, offset: 0.92 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.3)`, opacity: 0 },
      ], { duration: 750 + i * 45, delay: i * 55, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' });
      anim.onfinish = () => { c.remove(); if (i === 0) Sound.play('coin'); };
    }
  }

  /* ================= side column ================= */
  let shownXp = null;
  function renderHero() {
    const s = Game.state;
    const info = Game.levelInfo(s.hero.totalXP);
    const rank = Game.rankFor(info.level);
    const hpMax = Game.heroMaxHP();
    const hpPct = Math.max(0, Math.min(1, s.hero.hp / hpMax));
    const bi = Game.battleInfo(), woundPct = bi.wounds * BATTLE.wound * 100;
    const canPotion = s.consumables.potion > 0 && s.hero.hp < hpMax;
    $('#hero-card').innerHTML = `
      <div class="hero-art ${hpPct < 0.3 ? 'hurt' : ''}" id="hero-art">${Art.hero(s, info.level, { mood: hpPct < 0.3 ? 'hurt' : 'normal' })}</div>
      <div class="hero-info">
        <div class="hero-name">${hunterBadge(info.level)}<span class="hero-name-text">${esc(s.hero.name)}</span></div>
        <div class="hero-rank">${esc(Game.hunterRank(info.level).title)} · ${esc(rank.title)}</div>
        <div class="level-badge" title="Your level"><small>LVL</small><b>${info.level}</b></div>
        <div class="bar-label"><span>XP</span><span><b id="xp-num">${fmt(info.into)}</b> / ${fmt(info.need)}</span></div>
        <div class="bar xp-bar" id="xp-bar"><div class="fill" style="width:${(info.pct * 100).toFixed(1)}%"></div></div>
        <div class="bar-label"><span>HP</span><span>${Math.max(0, s.hero.hp)} / ${hpMax}</span></div>
        <div class="bar hp-bar ${hpPct < 0.3 ? 'low' : ''}"><div class="fill" style="width:${(hpPct * (100 - woundPct)).toFixed(1)}%"></div>${woundPct ? `<div class="wounded" style="width:${woundPct}%"></div>` : ''}</div>
        <div class="hero-chips">
          ${bi.wounds ? `<span class="chip chip-danger" title="Win ${BATTLE.healWins} days in a row to heal. Potions and gear can't.">🩹 Wounded: −${woundPct}% max HP · ${BATTLE.healWins - bi.healWins} win${BATTLE.healWins - bi.healWins === 1 ? '' : 's'} to heal</span>` : ''}
          <span class="chip" title="Days in a row you beat the enemy">🔥 ${s.hero.streak} day streak</span>
          ${s.sys.tower.floor ? `<span class="chip" title="Highest floor in the Endless Tower">🗼 Floor ${s.sys.tower.floor}</span>` : ''}
          ${s.sys.essence ? `<span class="chip chip-essence" title="Essence for your Gift Vault">💠 ${s.sys.essence}</span>` : ''}
          ${s.sys.job ? `<span class="chip" style="--c:${JOBS[s.sys.job].color}" title="Your job">${JOBS[s.sys.job].icon} ${JOBS[s.sys.job].name}</span>` : ''}
          ${hpPct < 0.3 ? '<span class="chip chip-danger">🩸 Low HP — win today!</span>' : ''}
          <span class="chip" title="Bonus XP from gear and set bonus">✨ +${Game.gearBonus()}% XP</span>
          ${Game.gearStats().power ? `<span class="chip" title="Extra damage to bosses from gear">⚔️ +${Game.gearStats().power}% dmg</span>` : ''}
          ${[...Game.gearStats().uniques].map(u => `<span class="chip chip-unique" style="--c:${UNIQUES[u].color}" title="${esc(UNIQUES[u].desc)}">${UNIQUES[u].icon} ${UNIQUES[u].name}</span>`).join('')}
          ${s.consumables.shield ? `<span class="chip" title="Streak shields: saves your streak once each">🛡️ ×${s.consumables.shield}</span>` : ''}
          ${s.consumables.potion ? `<button class="chip chip-btn" id="potion-btn" ${canPotion ? '' : 'disabled'} title="${canPotion ? 'Drink a potion: restores 40% HP' : 'HP is full'}">🧪 ×${s.consumables.potion}${canPotion ? ' Drink' : ''}</button>` : ''}
        </div>
      </div>`;
    // XP bar fills up smoothly with a shine, and the number counts up.
    const prev = shownXp;
    shownXp = { level: info.level, pct: info.pct, into: info.into, total: s.hero.totalXP };
    if (prev && s.hero.totalXP > prev.total && !reduceMotion()) {
      const bar = $('#xp-bar'), fill = bar.querySelector('.fill');
      const from = prev.level === info.level ? prev.pct : 0;
      fill.style.transition = 'none'; fill.style.width = (from * 100).toFixed(1) + '%';
      void fill.offsetWidth;
      fill.style.transition = 'width .9s cubic-bezier(.2,.8,.2,1)'; fill.style.width = (info.pct * 100).toFixed(1) + '%';
      animate(bar, 'shine');
      countTo($('#xp-num'), prev.level === info.level ? prev.into : 0, info.into, 900);
    }
  }

  function hunterBadge(lv, cls = '') {
    const H = Game.hunterRank(lv);
    return `<span class="hunter-badge rank-${H.rank} ${cls}" style="--rc:${H.color}" title="${H.title}">${H.rank}</span>`;
  }

  /* ---------- jump to the battle when a quest is done ---------- */
  /* If the arena is off-screen, scroll it into view and play the attack. It stays there afterwards. */
  function withArenaInView(run) {
    const arena = document.getElementById('arena');
    const enabled = Game.state.settings.jumpToBattle !== false && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!arena || !enabled) { run(); return; }
    const header = document.querySelector('.topbar').offsetHeight;
    const r = arena.getBoundingClientRect();
    const visible = r.top >= header - 10 && r.bottom <= window.innerHeight + 10;
    if (visible) { run(); return; }
    // Scroll up to the fight and stay there; you scroll back down yourself.
    const target = Math.max(0, window.scrollY + r.top - header - 12);
    window.scrollTo({ top: target, behavior: 'smooth' });
    setTimeout(run, 420);
  }

  /* ---------- enemy voice ---------- */
  let lastTauntAt = 0, lastActivity = Date.now();
  function tauntCtx() {
    const s = Game.state, m = s.motivation, d = s.day, p = Game.progress();
    const weakest = Object.entries(s.attrs).sort((a, b) => a[1] - b[1])[0];
    const pet = Game.activePet() ? Game.petName(s.look.pet) : '';
    const left = Math.max(0, d.req.workouts - p.workouts) + Math.max(0, d.req.tasks - p.tasks);
    return {
      tier: d.enemy.tier, mode: s.settings.taunts || 'normal', name: s.hero.name,
      forfeit: m.penalty || null, reward: m.dailyReward || null, why: m.why || null,
      streak: s.hero.streak >= 2 ? s.hero.streak : null,
      stat: weakest && weakest[1] < 20 ? ATTRS[weakest[0]].label : null, statLv: weakest ? Math.floor(weakest[1] / 10) + 1 : 1,
      left: left || null, pet: pet || null,
    };
  }
  function speak(situation) {
    const line = Taunts.line(situation, tauntCtx());
    lastTauntAt = Date.now();
    if (line) Arena.say(line, { shout: ['crit', 'cocky', 'combo'].includes(situation) }); else Arena.hideBubble();
    // Your pet sometimes answers the enemy.
    const d = Game.state.day, ap = Game.activePet();
    if (line && ap && !d.rest && !d.sick && !['beaten', 'sleeping', 'sick'].includes(situation) && Math.random() < 0.35)
      setTimeout(() => Arena.petSay(Taunts.petLine(ap.id, 'reply', { name: Game.state.hero.name })), 1700);
  }
  function greet() {
    const d = Game.state.day, p = Game.progress(), st = Game.stakes();
    speak(d.sick ? 'sick' : d.rest ? 'sleeping' : p.met ? 'beaten' : st.knockout ? 'cocky' : p.pct >= 0.66 ? 'nervous' : Taunts.greetSituation(new Date().getHours()));
  }
  function tauntText() { return Taunts.line('idle', { ...tauntCtx(), mode: 'normal' }) || 'Your quests are waiting!'; }

  function comboText() {
    if (!Game.comboActive()) return '';
    const d = Game.state.day, ms = Game.comboLeftMs();
    const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
    return `⚡ Combo ×${d.combo} · next quest +${Math.round((Game.comboMult(d.combo + 1) - 1) * 100)}% XP · ${m}:${String(s).padStart(2, '0')} left`;
  }

  let lastEnemyPct = null;
  function renderBattle() {
    const s = Game.state, d = s.day, p = Game.progress();
    const card = $('#battle-card');
    if (!card.querySelector('#arena-slot')) {
      card.innerHTML = '<div id="battle-top"></div><div id="arena-slot"></div><div id="battle-info"></div>';
      card.querySelector('#arena-slot').appendChild(Arena.mount());
    }
    Arena.update(s);
    const bi = Game.battleInfo();
    const hp = Math.round(d.enemy.maxHp * bi.hp);
    const defeated = p.met;
    const pct = bi.hp * 100;
    const startPct = lastEnemyPct == null ? pct : lastEnemyPct;
    lastEnemyPct = pct;
    const meter = (label, icon, got, need) => {
      if (!need) return '';
      const ok = got >= need;
      const pips = Array.from({ length: need }, (_, i) => `<i class="pip ${i < got ? 'on' : ''}"></i>`).join('');
      return `<div class="goal ${ok ? 'ok' : ''}"><span class="goal-label">${icon} ${label}</span><span class="pips">${pips}</span><span class="goal-num">${Math.min(got, need)}/${need}${ok ? ' ✓' : ''}</span></div>`;
    };
    const head = d.sick
      ? '<span class="rest-tag sick-tag">🤒 SICK DAY</span>'
      : d.rest
      ? '<span class="rest-tag">😴 REST DAY</span>'
      : defeated ? '<span class="defeated-tag">DEFEATED</span>' : `<span class="enemy-atk" title="Damage you take tonight if the goal isn't met">${bi.mult > 1 ? `<b class="angry-tag">😡 ×${bi.mult}</b> ` : ''}⚔️ hits for ${Math.round(d.enemy.attack * bi.mult)}</span>`;
    const armorLeft = Math.max(0, d.req.tasks - p.tasks);
    const armorBar = !d.req.tasks ? '' : `
        <div class="bar-label"><span>🛡️ Armor</span><span>${armorLeft ? `${armorLeft} / ${d.req.tasks}` : 'BROKEN'}</span></div>
        <div class="armor-bar ${armorLeft ? '' : 'broken'}">${Array.from({ length: d.req.tasks }, (_, i) => `<i class="${i < armorLeft ? 'on' : ''}"></i>`).join('')}</div>`;
    const tip = defeated || d.rest || d.sick ? '' : !armorLeft
      ? '💥 Armor broken! Workouts hit at full power.'
      : p.workouts >= d.req.workouts ? '📜 Finish your tasks to break the armor and finish it off.' : '📜 Tasks break the armor. Until then, workouts do less damage.';
    card.querySelector('#battle-top').innerHTML = `
      <div class="battle-head"><span class="eyebrow">Today's enemy</span>${head}</div>
      ${s.motivation.why ? `<div class="why-quote">💭 <span>“${esc(s.motivation.why)}”</span></div>` : ''}`;
    card.querySelector('#battle-info').innerHTML = `
      <div class="enemy-info arena-info">
        <div class="enemy-name">${esc(Art.enemyName(d.enemy))}${d.sick ? ' <small class="muted">(home sick)</small>' : ''}</div>
        ${d.sick ? `<div class="bar-label"><span>Recovery</span><span>${Math.min(p.recovery, p.need)} / ${p.need}</span></div>
        <div class="bar recovery-bar"><div class="fill" style="width:${(p.pct * 100).toFixed(1)}%"></div></div>
        <div class="goals">${meter('Recovery quests', '💊', p.recovery, p.need)}</div>` : `
        ${armorBar}
        <div class="bar-label"><span>Enemy HP</span><span>${hp} / ${d.enemy.maxHp}</span></div>
        <div class="bar enemy-bar"><div class="fill" id="enemy-fill" style="width:${startPct.toFixed(1)}%"></div></div>
        <div class="goals">
          ${meter('Workouts', '🏋️', p.workouts, d.req.workouts)}
          ${meter('Tasks', '📜', p.tasks, d.req.tasks)}
        </div>
        ${tip ? `<p class="battle-tip">${tip}</p>` : ''}`}
      </div>
      ${petMoveButton()}
      <div class="combo-meter" id="combo-meter" ${comboText() ? '' : 'hidden'}>${comboText()}</div>
      ${bi.noonOpen ? `<div class="noon-box">⏰ <span><b>First strike at ${BATTLE.noonHour}:00</b> (−${bi.noonDamage} HP). Finish any quest before then to stop it.</span></div>` : bi.noonDmg ? `<div class="noon-box hit">💥 <span>The enemy struck at noon: <b>−${bi.noonDmg} HP</b></span></div>` : ''}
      <div class="countdown ${defeated || d.rest || d.sick ? 'safe' : ''}" title="When today's quests reset">
        <span>${defeated || d.rest || d.sick ? '🌙 New day in' : '⏳ Enemy strikes in'}</span>
        <b id="day-countdown">${countdownText()}</b>
      </div>
      ${stakesWrap(d.sick ? sickBox(p) : d.rest ? restBox(p) : stakesBox(), d, p)}
      ${!d.sick && !Game.sickBlock() ? '<button type="button" class="link-btn sick-link" id="sick-link">🤒 Feeling sick?</button>' : ''}
      <button class="btn ${Game.hasMotivation() ? 'btn-ghost' : 'btn-primary'} btn-block-sm" id="reasons-btn">${Game.hasMotivation() ? '✏️ My reasons & rewards' : '🎯 Set your reason, rewards & forfeit'}</button>`;
    if (startPct !== pct) {
      // Drain the bar smoothly once the attack lands.
      const delay = Arena.isBusy() ? 450 : 30;
      setTimeout(() => { const f = document.getElementById('enemy-fill'); if (f) f.style.width = pct.toFixed(1) + '%'; }, delay);
    }
  }

  let stakesOpen = window.innerWidth >= 900;
  function stakesWrap(inner, d, p) {
    const st = Game.stakes();
    let summary;
    if (d.sick) summary = p.met ? '🤒 Recovered · streak paused, not lost' : `🤒 Sick day · ${p.need - p.recovery} recovery quest${p.need - p.recovery === 1 ? '' : 's'} to heal up`;
    else if (d.rest) summary = p.met ? '😴 Rest day done · streak continues' : '😴 Rest day · 1 light activity keeps your streak';
    else if (p.met) summary = '🏆 Goal complete · rewards earned';
    else summary = `<span class="sum-win">Win: 🎒 gear · 🪙 · 🔥→${Game.state.hero.streak + 1}</span><span class="sum-lose ${st.knockout ? 'ko' : ''}">Lose: ${st.knockout ? '💀 KNOCKOUT' : `💔 −${st.dmg} HP`}</span>`;
    return `<details class="stakes-wrap" id="stakes-wrap" ${stakesOpen ? 'open' : ''}><summary>${summary}</summary>${inner}</details>`;
  }
  function petMoveButton() {
    const ap = Game.activePet();
    if (!ap) return '';
    const P = PETS[ap.id], ready = Game.petMoveReady();
    return `<button type="button" class="pet-move-btn ${ready ? 'ready' : ''}" id="pet-move-btn" ${ready ? '' : 'disabled'} title="${esc(P.move.desc)}">
      <span class="pm-art">${petArt(ap.id, ap.level, { acc: ap.acc })}</span>
      <span class="pm-text"><b>${P.move.icon} ${P.move.name}</b><small>${ready ? esc(P.move.desc) : `${esc(Game.petName(ap.id))} is resting. Ready again tomorrow.`}</small></span>
    </button>`;
  }
  function sickBox(p) {
    const d = Game.state.day, L = SICK_LEVELS[d.sick];
    return `<div class="stakes win-box rest-box sick-box">
      <div class="stakes-title">${L.icon} Sick day (${L.label})</div>
      <ul>
        <li>No workouts today, and the enemy is home sick too: <b>no damage tonight</b>.</li>
        <li>${p.met ? '✅ Recovery done. You\'ll heal 40% HP tomorrow.' : `Finish <b>${p.need} recovery quest${p.need > 1 ? 's' : ''}</b> to heal 40% HP tomorrow.`}</li>
        <li>🔥 Your streak is paused: it won't break, and it won't grow today.</li>
        ${d.sickDay >= LONG_SICK ? `<li>💚 Sick day ${d.sickDay}. No pressure: the only quest is getting better. When you're back, a welcome-back gift is waiting.</li>` : d.sickDay > 1 ? `<li class="muted">Sick day ${d.sickDay}. Hang in there.</li>` : ''}
      </ul>
      ${p.recovery ? '' : '<button class="btn btn-small btn-ghost" id="unsick-btn">💪 Feeling better? Back to a normal day</button>'}
    </div>`;
  }
  function restBox(p) {
    return `<div class="stakes win-box rest-box">
      <div class="stakes-title">😴 Rest day</div>
      <ul>
        <li>The enemy is asleep: no damage tonight.</li>
        <li>${p.met ? '✅ Light activity done. Your streak continues!' : 'Do <b>one light activity</b> below to keep your streak going.'}</li>
        <li>💚 Resting heals extra HP tomorrow.</li>
      </ul></div>`;
  }

  function stakesBox() {
    const s = Game.state, m = s.motivation, st = Game.stakes();
    const streakLine = () => {
      if (!m.streakReward) return '';
      const left = m.streakGoal - (s.hero.streak % m.streakGoal);
      if (st.met && left === m.streakGoal) return `<li>🏆 Streak reward earned: <b>${esc(m.streakReward)}</b></li>`;
      return `<li>🏆 ${left} more win${left > 1 ? 's' : ''} in a row for: <b>${esc(m.streakReward)}</b></li>`;
    };
    if (st.met) {
      return `<div class="stakes win-box">
        <div class="stakes-title">🏆 Victory! Daily goal complete</div>
        <ul>
          ${m.dailyReward ? `<li>🎁 You earned: <b>${esc(m.dailyReward)}</b>. Go enjoy it!</li>` : ''}
          <li>🔥 Streak is safe at ${s.hero.streak} day${s.hero.streak === 1 ? '' : 's'}</li>
          ${streakLine()}
          <li>➕ Extra quests still give XP, gold and boss damage</li>
        </ul></div>`;
    }
    return `<div class="stakes">
      <div class="stakes-col win">
        <div class="stakes-title">If you win today</div>
        <ul>
          ${m.dailyReward ? `<li>🎁 <b>${esc(m.dailyReward)}</b></li>` : ''}
          <li>🎒 New gear + 🪙 gold</li>
          <li>🔥 Streak → ${s.hero.streak + 1}</li>
          ${streakLine()}
        </ul>
      </div>
      <div class="stakes-col lose ${st.knockout ? 'danger' : ''}">
        <div class="stakes-title">If you lose tonight</div>
        <ul>
          <li>💔 −${st.dmg} HP <small>(${Math.max(0, s.hero.hp)} → ${Math.max(0, st.hpAfter)})</small></li>
          ${st.newWound ? `<li>🩹 A wound: −${BATTLE.wound * 100}% max HP until you win ${BATTLE.healWins} days in a row</li>` : ''}
          ${Game.angerAt(Game.battleInfo().anger + 1) > Game.angerAt(Game.battleInfo().anger) ? `<li>😡 The next enemy hits harder (×${Game.angerAt(Game.battleInfo().anger + 1)})</li>` : ''}
          ${s.hero.streak ? (st.shield ? `<li>🛡️ A streak shield will save your ${s.hero.streak}-day streak</li>` : `<li>🔥 Lose your ${s.hero.streak}-day streak</li>`) : ''}
          ${st.phoenix && st.hpAfter <= 0 ? '<li>🔥 Phoenix will save you from the knockout (1 HP left)</li>' : ''}
          ${Game.gearStats().armor ? `<li>🛡️ Armor blocks ${Game.gearStats().armor}% of the damage</li>` : ''}
          ${st.knockout ? `<li class="ko">💀 <b>KNOCKOUT!</b> ${st.xpLoss ? `−${st.xpLoss} XP and ` : ''}the enemy steals a piece of your gear</li>
            ${m.penalty ? `<li class="ko">⚖️ You owe: <b>${esc(m.penalty)}</b></li>` : ''}` : ''}
        </ul>
      </div>
      ${st.knockout ? '' : `<p class="ko-rule">At 0 HP you get knocked out: you lose XP and a piece of gear${m.penalty ? `, and you owe your forfeit (<b>${esc(m.penalty)}</b>)` : ''}. Potions in the shop restore HP.</p>`}
    </div>`;
  }

  function renderBoss() {
    const b = Game.state.boss;
    if (!b) { $('#boss-card').hidden = true; return; }
    $('#boss-card').hidden = false;
    const left = Game.daysLeftInWeek();
    const pct = b.hp / b.maxHp;
    $('#boss-card').innerHTML = `
      <div class="battle-head"><span class="eyebrow">👑 Weekly boss</span>
        ${b.defeated ? '<span class="defeated-tag">DEFEATED</span>' : `<span class="boss-time">${left === 1 ? 'Last day!' : `${left} days left`}</span>`}</div>
      <div class="battle-row boss-row">
        <div class="enemy-art boss-art ${b.defeated ? 'is-defeated' : ''}" id="boss-art">${Art.enemy(b.tier, { boss: true })}</div>
        <div class="enemy-info">
          <div class="enemy-name">${esc(b.name)}</div>
          <div class="bar-label"><span>Boss HP</span><span>${fmt(b.hp)} / ${fmt(b.maxHp)}</span></div>
          <div class="bar boss-bar"><div class="fill" style="width:${(pct * 100).toFixed(1)}%"></div></div>
          <p class="muted tiny">${b.defeated ? 'Beaten! A new boss arrives on Monday.' : `Each quest deals ${Math.round(100 * (1 + Game.gearStats().power / 100))} damage (crits more). Power gear hits harder. Beat it by Sunday midnight for Epic+ gear and gold.`}</p>
        </div>
      </div>`;
  }

  function countdownText() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const secs = Math.max(0, Math.floor((midnight - now) / 1000));
    const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  }

  /* ================= quests tab ================= */
  const noteOf = (key) => (Game.state.day.done[key] || {}).note || '';
  function speedText(until) {
    const ms = until - Date.now();
    if (ms <= 0) return 'no speed bonus';
    const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
    return `⚡ ${m}:${String(s).padStart(2, '0')} for +25% XP`;
  }
  function fmtSecs(t) { return t >= 60 ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : `${t}s`; }

  /* Finished exercise: one tap tells the app if the amount fits you. */
  function fitRow(q) {
    if (!Game.canRate(q.key)) return '';
    const cur = Game.fitAnswer(q.key);
    return `<div class="fit-row" role="group" aria-label="How was it?">${[[1, 'Too easy'], [0, 'Just right'], [-1, 'Too hard']].map(([v, l]) => `<button class="fit-btn ${cur === v ? 'on' : ''}" data-fit="${v}" data-fit-key="${q.key}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  }
  function questRow(q) {
    const kindLabel = q.challenge ? 'Daily challenge' : q.kind === 'workout' ? 'Workout' : 'Task';
    let detail = q.challenge ? `${kindLabel}${q.fits ? ' · set for your level' : ''} · +${q.gold} gold` : `${esc(q.detail)} · ${kindLabel}`;
    if (q.habit && q.taskId) {
      const h = Game.habitInfo(q.taskId);
      if (h.streak >= 2) detail += ` · <span class="habit-streak" title="Habit streak">🔥${h.streak}</span>`;
      if (h.level.n > 0) detail += ` <span class="habit-lv" title="${h.level.name} habit (${h.total} times)">${h.level.icon}</span>`;
    }
    if (q.quick) detail = `${q.go ? '🚌 On the go' : `🎲 Quick ${kindLabel.toLowerCase()}`} · ${QUICK_TIMES[q.time].label}${q.monster && !q.done ? ` · 👾 ${esc(q.monster.name)}` : ''}${q.done ? '' : ` · <span class="speed" data-speed="${q.speedUntil}">${speedText(q.speedUntil)}</span>`}`;
    if (q.done) {
      return `<li class="quest done ${q.challenge ? 'challenge' : ''} ${q.quick ? 'quick' : ''} ${q.key === justDone ? 'just-done' : ''}" data-key="${q.key}">
        <span class="check" aria-hidden="true">✓</span>
        <div class="q-body"><div class="q-title">${q.icon} ${esc(q.title)}</div><div class="q-detail">${detail}${q.crit ? ' · <b class="crit-tag">💥 CRIT</b>' : ''}</div>${noteOf(q.key) ? `<div class="q-note">📝 ${esc(noteOf(q.key))}</div>` : ''}${fitRow(q)}</div>
        <span class="xp-chip earned">+${q.awarded} XP</span>
        <span class="done-actions"><button class="note-btn" data-note="${q.key}" aria-label="Add a note to ${esc(q.title)}" title="Add a note">📝</button>${q.water ? '' : `<button class="undo-btn" data-undo="${q.key}" aria-label="Undo ${esc(q.title)}">Undo</button>`}</span>
      </li>`;
    }
    const d = Game.state.day;
    const actions = [];
    if (q.forfeit && !q.done) actions.push(`<button class="q-action" data-forfeit-info="${q.forfeit}" title="Why is this here?" aria-label="Why is ${esc(q.title)} on my list?">❔</button>`);
    if (q.timer) actions.push(`<button class="q-action" data-timer="${q.key}" title="Start a ${fmtSecs(q.timer)} timer" aria-label="Start timer for ${esc(q.title)}">⏱️</button>`);
    if (q.generated && q.kind !== 'recovery' && d.swaps > 0) actions.push(`<button class="q-action" data-swap="${q.key}" title="Swap for a different workout (1 per day)" aria-label="Swap ${esc(q.title)}">🔄</button>`);
    if (q.quick) actions.push(`<button class="q-action del" data-unquick="${q.quickId}" title="Remove this Quick Quest" aria-label="Remove ${esc(q.title)}">✖</button>`);
    if (editingTasks && !q.generated && !q.challenge && !q.quick) actions.push(`<button class="q-action" data-edit="${q.taskId}" aria-label="Edit ${esc(q.title)}">✏️</button>`);
    if (editingTasks && !q.generated && !q.challenge && !q.quick) actions.push(`<button class="q-action del" data-del="${q.taskId}" aria-label="Delete ${esc(q.title)}">🗑️</button>`);
    if (q.penalty) detail = `PENALTY ZONE · before ${timeOf(q.deadline)} · <span data-until="${q.deadline}">${fmtLeft(q.deadline - Date.now())}</span>`;
    if (q.exam) detail = `${esc(q.detail)}`;
    return `<li class="quest ${q.challenge ? 'challenge' : ''} ${q.quick ? 'quick' : ''} ${q.penalty ? 'penalty-q' : ''} ${q.exam ? 'exam-q' : ''}" data-key="${q.key}">
      <button class="quest-btn" data-complete="${q.key}" aria-label="Complete ${esc(q.title)}">
        <span class="check" aria-hidden="true"></span>
        <span class="q-body"><span class="q-title">${q.icon} ${esc(q.title)}</span><span class="q-detail">${detail}</span></span>
        <span class="xp-chip">+${q.xp} XP</span>
      </button>${actions.length ? `<div class="q-actions">${actions.join('')}</div>` : ''}
    </li>`;
  }

  /* ---------- water counter ---------- */
  const liters = (ml) => `${(ml / 1000).toFixed(ml % 100 ? 2 : 1)} L`;
  const amountText = (ml) => ml < 1000 ? `${ml} ml` : liters(ml);
  /* A pixel bottle with 20 rows of water: every row is 100 ml, so each tap on + fills one row. */
  const BOTTLE_ROWS = WATER.goal / WATER.step;
  function waterBottle(ml) {
    const n = Math.min(BOTTLE_ROWS, Math.floor(ml / WATER.step)), top = 7, W = 14;
    const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
    let s = r(4, 0, 6, 1, '#1a1028') + r(3, 1, 8, 3, '#1a1028') + r(4, 1, 6, 2, '#ff8a1e') + r(4, 1, 2, 1, '#ffc93c') + r(4, 3, 6, 1, '#c25a0a');
    s += r(3, 4, 8, 1, '#1a1028') + r(4, 4, 6, 1, '#8fb6e8') + r(1, 5, 12, 1, '#1a1028') + r(4, 5, 6, 1, '#4a6da8') + r(0, 6, W, 22, '#1a1028');
    s += r(1, 6, 12, 21, '#1b3363');                                        // empty glass
    if (n) {
      const y = top + BOTTLE_ROWS - n;
      s += r(1, y, 12, n, '#2fb6ff') + r(11, y, 2, n, '#1a5fd1') + r(1, y, 12, 1, '#bff4ff');
    }
    for (let i = 5; i < BOTTLE_ROWS; i += 5) s += r(9, top + BOTTLE_ROWS - i, 4, 1, '#eef4ff');   // a mark every half liter
    s += r(2, 8, 1, 12, '#dff6ff') + r(2, 22, 1, 2, '#dff6ff');               // shine, light from the top left
    return `<svg viewBox="0 0 ${W} 28" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
  }
  function waterCard() {
    const w = Game.waterInfo(), q = w.quest;
    const h = q && Game.habitInfo(q.taskId);
    const status = w.full ? (w.ml > w.goal ? `Goal reached, plus ${amountText(w.ml - w.goal)} extra` : 'Goal reached. Well done!') : `${amountText(w.left)} left`;
    const chip = q ? (q.done ? `<span class="xp-chip earned">+${q.awarded} XP</span>` : `<span class="xp-chip">+${q.xp} XP</span>`) : '';
    const edit = editingTasks && q && !q.done ? `<button type="button" class="q-action" data-edit="${q.taskId}" aria-label="Edit ${esc(q.title)}">✏️</button><button type="button" class="q-action del" data-del="${q.taskId}" aria-label="Delete ${esc(q.title)}">🗑️</button>` : '';
    return `<section class="water card ${w.full ? 'full' : ''}" id="water-card" aria-label="Water counter">
      <div class="water-bottle">${waterBottle(w.ml)}</div>
      <div class="water-body">
        <div class="water-head"><h3>💧 Water today</h3>${chip}</div>
        <div class="water-num" role="status"><b>${liters(w.ml)}</b> <span>of ${liters(w.goal)}</span></div>
        <div class="water-sub">${status}${w.at ? ` · last at ${timeOf(w.at)}` : ''}${h && h.streak >= 2 ? ` · <span class="habit-streak" title="Habit streak">🔥${h.streak}</span>` : ''}</div>
      </div>
      <div class="water-btns">
        <button type="button" class="water-btn minus" data-water="-${WATER.step}" ${w.ml ? '' : 'disabled'} aria-label="Remove ${WATER.step} milliliters">−</button>
        <button type="button" class="water-btn plus" data-water="${WATER.step}" aria-label="Add ${WATER.step} milliliters"><b>+</b> ${WATER.step} ml</button>
        <button type="button" class="water-btn" data-water="${WATER.glass}" aria-label="Add a glass, ${WATER.glass} milliliters"><span>Glass</span> <small>${WATER.glass} ml</small></button>
      </div>
      ${edit ? `<div class="water-edit">${edit}</div>` : ''}
      ${w.hasQuest ? '' : '<button type="button" class="link-btn water-link" id="water-quest">＋ Make it a daily quest and earn XP</button>'}
    </section>`;
  }
  function drinkWater(ml) {
    const card = document.getElementById('water-card'), wasDone = !!(Game.waterInfo().quest || {}).done;
    const chip = card.querySelector('.xp-chip') || card, rect = chip.getBoundingClientRect(), capY = window.scrollY;
    const { change, events } = Game.addWater(ml);
    if (!change) return;
    const w = Game.waterInfo(), isDone = !!(w.quest || {}).done;
    if (change > 0) Sound.play('water', Math.min(1, w.ml / w.goal)); else Sound.play('undo');
    if (isDone !== wasDone) renderAll();                 // the quest was ticked off (or reopened): everything changes
    else card.outerHTML = waterCard();                   // a normal sip only redraws this card
    const now = document.getElementById('water-card');
    floatText(now.querySelector('.water-bottle'), `${change > 0 ? '+' : '−'}${Math.abs(change)} ml`, 'water-float', 10);
    animate(now.querySelector('.water-num b'), 'water-pop');
    const btn = now.querySelector(`[data-water="${ml}"]`);
    if (btn && !btn.disabled) btn.focus({ preventScroll: true });
    if (events.length) withArenaInView(() => handleEvents(events, { getBoundingClientRect: () => ({ left: rect.left, width: rect.width, top: rect.top + capY - window.scrollY }) }));
    else if (isDone !== wasDone) toast('💧 Under 2 liters again: the water quest is open');
    else if (!w.hasQuest && w.full && w.ml - change < w.goal) toast('💧 2 liters done. Well done!');
  }

  function sickQuestGroups(qs, p) {
    const rec = qs.filter(q => !q.done && q.kind === 'recovery'), tasks = qs.filter(q => !q.done && q.kind === 'task' && !q.water);
    return `<div class="group sick-group">
        <div class="group-head"><h3>💊 Recovery quests</h3><span class="req ${p.met ? 'ok' : ''}">${p.met ? '✓ recovered' : `${p.need - p.recovery} more needed`}</span></div>
        ${rec.length ? `<ul class="quest-list">${rec.map(questRow).join('')}</ul>` : `<p class="empty">${p.met ? 'All recovery quests done. Rest up! 💚' : 'Your next one is in the card at the top ⬆️'}</p>`}
      </div>
      ${tasks.length ? `<details class="group fold-group" data-fold="sicktasks" ${folds.sicktasks ? 'open' : ''}>
        <summary class="group-head"><h3>📜 My tasks</h3><span class="req ok">optional today</span></summary>
        <ul class="quest-list">${tasks.map(questRow).join('')}</ul></details>` : ''}`;
  }
  /* The one quest to do now: Penalty Zone, exam, then what today's goal still needs (quests for this time of day first). */
  const skipped = new Set();
  const slotNow = () => { const h = new Date().getHours(); return Object.keys(TIMES_OF_DAY).find(k => h >= TIMES_OF_DAY[k].from && h < TIMES_OF_DAY[k].to); };
  function nextQuest(qs, p, d) {
    const slot = slotNow();
    const open = qs.filter(q => !q.done && !q.water);
    const rank = (q) => {
      if (q.penalty) return 0;
      if (q.exam) return 1;
      if (d.sick) return q.kind === 'recovery' ? 2 : 9;
      const needed = q.kind === 'workout' ? p.workouts < d.req.workouts : p.tasks < d.req.tasks;
      const fits = q.when === slot ? 0 : q.kind === 'workout' ? 1 : q.when === 'any' ? 2 : 3;
      return (needed ? 2 : 6) + fits / 10;
    };
    const list = open.sort((a, b) => rank(a) - rank(b));
    let left = list.filter(q => !skipped.has(q.key));
    if (!left.length) { skipped.clear(); left = list; }
    return { q: left[0], more: list.length > 1 };
  }
  function nextCard(n, p, d, waterLeft) {
    const title = d.sick ? (p.met ? 'Recovery done! 💚' : 'Sick day 🤒') : p.met ? 'Daily goal complete! 🎉' : d.rest ? 'Rest day 😴' : 'Next quest';
    const goals = d.sick ? `💊 ${Math.min(p.recovery, p.need)}/${p.need} recovery` : d.rest ? `🧘 ${Math.min(p.workouts, 1)}/1 light activity` : `🏋️ ${Math.min(p.workouts, d.req.workouts)}/${d.req.workouts} workouts · 📜 ${Math.min(p.tasks, d.req.tasks)}/${d.req.tasks} tasks`;
    const head = `<div class="next-head"><b>${title}</b><span>${goals}</span></div>`;
    const q = n.q;
    if (!q) return `<div class="next-card">${head}<p class="next-empty">${waterLeft ? 'Only your water is left. Keep sipping! 💧' : 'Everything on your list is done. 💪'}</p></div>`;
    const kind = q.penalty ? `⚠️ PENALTY ZONE · before ${timeOf(q.deadline)}` : `${esc(q.detail || '')}${q.penalty || q.exam || q.kind === 'recovery' ? '' : ` · ${q.kind === 'workout' ? 'Workout' : q.kind === 'recovery' ? 'Recovery' : 'Task'}`}`;
    return `<div class="next-card quest ${q.penalty ? 'penalty-q' : ''}" data-key="${q.key}">${head}
      <div class="next-main"><span class="check" aria-hidden="true"></span><span class="q-body"><span class="q-title">${q.icon} ${esc(q.title)}</span><span class="q-detail">${kind}</span></span><span class="xp-chip">+${q.xp} XP</span></div>
      <button class="btn btn-primary btn-block next-done" data-complete="${q.key}">✓ Done</button>
      <div class="next-actions">
        ${q.kind === 'workout' ? '<button class="btn btn-ghost btn-small" data-train-now>⚔️ Train</button>' : ''}
        ${q.generated && q.kind !== 'recovery' && d.swaps > 0 ? `<button class="btn btn-ghost btn-small" data-swap="${q.key}">🔄 Swap</button>` : ''}
        ${q.forfeit ? `<button class="btn btn-ghost btn-small" data-forfeit-info="${q.forfeit}">❔ Why?</button>` : ''}
        ${n.more ? `<button class="btn btn-ghost btn-small" data-skip-next="${q.key}">Skip for now ›</button>` : ''}
      </div>
    </div>`;
  }
  /* Your own quests, sorted into morning, day, evening and any time. Only the current time is open. */
  function taskSlots(items, p, d, emptyMsg) {
    const need = d.req.tasks, got = p.tasks;
    const head = `<div class="group-head"><h3>📜 Tasks</h3>${need ? `<span class="req ${got >= need ? 'ok' : ''}">${got >= need ? '✓ goal met' : `${need - got} more needed`}</span>` : '<span class="req ok">optional today</span>'}</div>`;
    if (!items.length) return `<div class="group">${head}<p class="empty">${emptyMsg}</p></div>`;
    if (editingTasks) return `<div class="group">${head}<ul class="quest-list">${items.map(questRow).join('')}</ul></div>`;
    const now = slotNow();
    const slots = Object.keys(TIMES_OF_DAY).map(k => ({ k, list: items.filter(q => (q.when || 'any') === k) })).filter(x => x.list.length);
    const nowHas = slots.some(x => x.k === now);
    const body = slots.map(({ k, list }) => {
      const T = TIMES_OF_DAY[k], id = `slot-${k}-${now}`;
      const open = folds[id] !== undefined ? folds[id] : k === now || slots.length === 1 || (k === 'any' && !nowHas);
      const all = skipped.has('all:' + k) || list.length <= 5;
      return `<details class="tod fold-group" data-fold="${id}" ${open ? 'open' : ''}><summary class="tod-head"><span>${T.icon} ${T.label}</span><em>${list.length}</em></summary>
        <ul class="quest-list">${(all ? list : list.slice(0, 5)).map(questRow).join('')}</ul>
        ${all ? '' : `<button class="btn btn-ghost btn-small tod-more" data-show-all="${k}">Show all ${list.length}</button>`}</details>`;
    }).join('');
    const tip = slots.length === 1 && slots[0].k === 'any' && items.length > 5 ? '<p class="muted tiny">💡 Tap “Edit my quests” and give each one a time of day to shorten this list.</p>' : '';
    return `<div class="group">${head}${body}${tip}</div>`;
  }
  function renderQuests() {
    const s = Game.state, d = s.day, p = Game.progress();
    const qs = Game.quests();
    const ch = Game.challengeQuest();
    const quick = Game.quickQuests();
    const quickTodo = quick.filter(q => !q.done);
    const done = [...qs, ch, ...quick].filter(q => q.done).sort((a, b) => (d.done[b.key].at - d.done[a.key].at));
    const total = qs.length;
    const doneCount = qs.filter(q => q.done).length;
    $('#tab-count').textContent = `${doneCount}/${total}`;
    // The quest in the "Next" card is left out of the lists below (not while editing: then everything is listed).
    const next = editingTasks ? null : nextQuest(qs, p, d);
    const inNext = (q) => next && next.q && next.q.key === q.key;
    const todo = qs.filter(q => !q.done && !inNext(q));
    const todoW = todo.filter(q => q.kind === 'workout' && !q.penalty && !q.exam);
    const sysQ = todo.filter(q => q.penalty || q.exam);
    const todoT = todo.filter(q => q.kind === 'task' && !q.water);   // water has its own card
    const waterLeft = qs.some(q => q.water && !q.done);
    const taskShortfall = Math.max(0, d.req.tasks - qs.filter(q => q.kind === 'task').length);
    const group = (title, need, got, items, emptyMsg) => `
      <div class="group">
        <div class="group-head"><h3>${title}</h3>${need ? `<span class="req ${got >= need ? 'ok' : ''}">${got >= need ? '✓ goal met' : `${need - got} more needed`}</span>` : '<span class="req ok">optional today</span>'}</div>
        ${items.length ? `<ul class="quest-list">${items.map(questRow).join('')}</ul>` : `<p class="empty">${emptyMsg}</p>`}
      </div>`;

    $('#tab-quests').innerHTML = `
      ${gatePanel()}
      ${next ? nextCard(next, p, d, waterLeft) : ''}
      ${sysQ.length ? `<div class="group sys-group"><div class="group-head"><h3>${sysQ.some(q => q.penalty) ? '⚠️ Penalty Zone' : '📋 Rank exam'}</h3><span class="req">${sysQ.some(q => q.penalty) ? 'survive it' : 'extra · not part of the daily goal'}</span></div><ul class="quest-list">${sysQ.map(questRow).join('')}</ul></div>` : ''}
      <div class="action-row slim ${d.chest !== 'open' ? 'has-chest' : ''}">
        ${boxBanner()}
        <button class="quick-btn" id="quick-btn">
          <span class="quick-dice">🎲</span>
          <span><b>Quick Quest</b><small>${Game.quickFullLeft()}/${QUICK_FULL_PER_DAY} full rewards</small></span>
        </button>
      </div>
      ${waterCard()}
      ${systemBoard()}
      ${overloadCard()}
      ${quickTodo.length ? `<div class="group"><div class="group-head"><h3>🎲 Quick Quests</h3><span class="req ok">bonus · not part of the daily goal</span></div><ul class="quest-list">${quickTodo.map(questRow).join('')}</ul></div>` : ''}
      ${d.sick ? sickQuestGroups(todo, p) : ''}
      ${!ch.done && !d.sick ? `<div class="group"><div class="group-head"><h3>⭐ Daily challenge</h3><span class="req">bonus · counts as ${ch.kind}</span></div><ul class="quest-list">${questRow(ch)}</ul></div>` : ''}
      ${d.sick || editingTasks ? '' : trainButton()}
      ${d.sick ? '' : group(d.rest ? '🧘 Light activity' : '🏋️ Workouts', d.req.workouts, p.workouts, todoW, next && next.q && next.q.kind === 'workout' ? 'Your last workout is in the card at the top ⬆️' : 'All workouts done — nice work! 💪')}
      ${d.sick ? '' : taskSlots(todoT, p, d, next && next.q && next.q.kind === 'task' ? 'Your last task is in the card at the top ⬆️' : waterLeft ? 'Only your water is left. Keep sipping! 💧' : 'No tasks left. Add one below!')}
      ${taskShortfall && !d.sick ? `<p class="warn">⚠️ You need ${taskShortfall} more task${taskShortfall > 1 ? 's' : ''} on your list to be able to beat today's enemy.</p>` : ''}
      <div class="quest-tools">
        <button class="btn btn-primary" id="add-toggle">${addOpen ? '✕ Close' : '＋ Add quest'}</button>
        <button class="btn btn-ghost" id="edit-toggle">${editingTasks ? '✓ Done editing' : '✏️ Edit my quests'}</button>
        ${d.swaps > 0 && !d.sick ? '<span class="muted tiny tool-hint">🔄 1 workout swap left today · ⏱️ timer on timed workouts</span>' : ''}
      </div>
      ${addOpen ? addForm() : ''}
      ${upcomingHTML()}
      ${done.length ? `<details class="group done-group fold-group" data-fold="done" ${folds.done === false ? '' : 'open'}>
        <summary class="group-head"><h3>✅ Completed today</h3><span class="req ok">${done.length} done</span></summary>
        <ul class="quest-list">${done.map(questRow).join('')}</ul>
      </details>` : ''}`;
  }

  /* Exercise + amount fields shared by the add form, edit popup and link popup. */
  function exerciseFields(prefix, exId, amount, { required = false } = {}) {
    const ex = exId ? Game.exerciseInfo(exId) : null;
    const opts = Game.allExercises().map(x => `<option value="${x.id}" ${x.id === exId ? 'selected' : ''}>${esc(x.name)} (${x.unit})</option>`).join('');
    return `<div class="field-row ex-fields" data-prefix="${prefix}">
      <label class="field"><span>Exercise <small class="muted">(counts in your stats)</small></span>
        <select name="${prefix}exId" class="ex-select">${required ? '' : '<option value="">— Not tracked —</option>'}${opts}<option value="other" ${exId === 'other' ? 'selected' : ''}>➕ Other…</option></select></label>
      <label class="field field-narrow"><span>Amount <small class="muted ex-unit">${ex ? ex.unit : ''}</small></span>
        <input name="${prefix}amount" type="number" inputmode="decimal" min="0" step="any" value="${amount ?? ''}" placeholder="e.g. 30"></label>
    </div>
    <div class="field-row ex-other" data-prefix="${prefix}" ${exId === 'other' ? '' : 'hidden'}>
      <label class="field"><span>Exercise name</span><input name="${prefix}customName" maxlength="40" placeholder="e.g. Pull-ups"></label>
      <label class="field field-narrow"><span>Unit</span><select name="${prefix}customUnit">${CUSTOM_UNITS.map(u => `<option>${u}</option>`).join('')}</select></label>
    </div>`;
  }
  function readExercise(fd, prefix = '') {
    return { exId: fd.get(prefix + 'exId') || null, amount: fd.get(prefix + 'amount'), customName: fd.get(prefix + 'customName'), customUnit: fd.get(prefix + 'customUnit') };
  }
  /* Keep unit label and "Other…" fields in sync with the exercise dropdown. */
  function syncExerciseFields(root) {
    root.querySelectorAll('.ex-fields').forEach(row => {
      const sel = row.querySelector('.ex-select'), other = root.querySelector(`.ex-other[data-prefix="${row.dataset.prefix}"]`);
      const info = sel.value && sel.value !== 'other' ? Game.exerciseInfo(sel.value) : null;
      row.querySelector('.ex-unit').textContent = info ? info.unit : sel.value === 'other' ? '' : '';
      if (other) other.hidden = sel.value !== 'other';
    });
  }
  function applyDetection(form, prefix, title) {
    const d = Game.detectExercise(title);
    const sel = form.querySelector(`[name="${prefix}exId"]`), amt = form.querySelector(`[name="${prefix}amount"]`);
    if (!sel || sel.dataset.touched) return;
    if (d.exId) sel.value = d.exId;
    if (d.customName) { const n = form.querySelector(`[name="${prefix}customName"]`); if (n) n.value = d.customName; const un = form.querySelector(`[name="${prefix}customUnit"]`); if (un) un.value = d.customUnit; }
    if (d.amount != null && !amt.dataset.touched) amt.value = d.amount;
    syncExerciseFields(form);
  }

  function overloadCard() {
    const o = Game.overloadSuggestion();
    if (!o) return '';
    return `<div class="overload-card">
      <span class="ol-icon">💪</span>
      <div><b>Ready for more?</b><small>You've done <b>${esc(o.title)}</b> ${o.count} times at ${o.from} ${o.unit}. Your body has adapted. Try <b>${o.to} ${o.unit}</b>?</small>
        <div class="btn-row"><button class="btn btn-primary btn-small" data-overload="${o.id}" data-to="${o.to}">⬆️ Raise to ${o.to}</button><button class="btn btn-ghost btn-small" data-ol-snooze="${o.id}">Not yet</button></div></div>
    </div>`;
  }
  function repeatFields(repeat = 'daily', days = [], { allowOnce = true } = {}) {
    const order = [1, 2, 3, 4, 5, 6, 0];
    return `<label class="field"><span>Repeat</span>
        <select name="repeat" class="repeat-select"><option value="daily" ${repeat === 'daily' ? 'selected' : ''}>Every day</option><option value="days" ${repeat === 'days' ? 'selected' : ''}>Certain days…</option>${allowOnce ? `<option value="once" ${repeat === 'once' ? 'selected' : ''}>Today only</option><option value="tomorrow">Tomorrow only</option><option value="date">On a date…</option>` : ''}</select></label>
      ${allowOnce ? `<label class="field date-pick" hidden><span>Which day?</span><input type="date" name="date" min="${Game.tomorrowKey()}" value="${Game.tomorrowKey()}"></label>` : ''}
      <div class="day-picker" ${repeat === 'days' ? '' : 'hidden'}>${order.map(i => `<label class="day-chip"><input type="checkbox" name="days" value="${i}" ${days.includes(i) ? 'checked' : ''}><span>${DAY_NAMES[i]}</span></label>`).join('')}</div>`;
  }
  function syncRepeat(form) {
    const sel = form.querySelector('.repeat-select'), dp = form.querySelector('.day-picker'), dt = form.querySelector('.date-pick');
    if (sel && dp) dp.hidden = sel.value !== 'days';
    if (sel && dt) dt.hidden = sel.value !== 'date';
  }

  function dayLabel(key) {
    if (key === Game.tomorrowKey()) return 'tomorrow';
    return Game.keyToDate(key).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
  }
  function upcomingHTML() {
    const list = Game.upcomingTasks();
    if (!list.length) return '';
    return `<div class="group upcoming"><div class="group-head"><h3>📅 Coming up</h3><span class="req ok">shows up on that day only</span></div>
      <ul class="upcoming-list">${list.map(t => `<li><span>${t.kind === 'workout' ? '🏋️' : '📜'} ${esc(t.title)}</span><b>${dayLabel(t.day)}</b><button class="q-action del" data-del="${t.id}" aria-label="Delete ${esc(t.title)}" title="Delete">🗑️</button></li>`).join('')}</ul></div>`;
  }

  const whenField = (cur) => `<label class="field"><span>When?</span><select name="when">${Object.entries(TIMES_OF_DAY).map(([k, t]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${t.icon} ${t.label}</option>`).join('')}</select></label>`;
  function addForm() {
    return `<form class="add-form card" id="add-form" autocomplete="off">
      <label class="field"><span>What do you want to do?</span>
        <input name="title" maxlength="80" placeholder="e.g. 30 push-ups or Meditate 10 minutes" required></label>
      <div class="field-row">
        <label class="field"><span>Type</span>
          <select name="kind"><option value="task">📜 Task</option><option value="workout">🏋️ Workout</option></select></label>
        <label class="field"><span>Effort</span>
          <select name="effort">${Object.entries(EFFORTS).map(([k, e]) => `<option value="${k}" ${k === 'medium' ? 'selected' : ''}>${e.label} (${e.xp} base XP)</option>`).join('')}</select></label>
      </div>
      ${repeatFields('daily', [new Date().getDay()])}
      ${whenField('any')}
      <div id="add-ex" hidden>${exerciseFields('', null, null)}<p class="muted tiny ex-hint">💡 Pick the exercise and amount so your reps count in your stats. Typing "40 push-ups" fills this in for you.</p></div>
      <button class="btn btn-primary" type="submit">Add quest</button>
    </form>`;
  }

  /* ================= foldable sections ================= */
  /* A card you can fold in and out by tapping its title; the open/closed choice is remembered. */
  const FOLD_KEY = 'questfit.folds';
  let folds = {};
  try { folds = JSON.parse(localStorage.getItem(FOLD_KEY) || '{}'); } catch { folds = {}; }
  function fold(id, title, right, body, { open = true, cls = '', tag = 'details', elId = '' } = {}) {
    const isOpen = id in folds ? folds[id] : open;
    return `<${tag} class="fold ${cls}" data-fold="${id}" ${elId ? `id="${elId}"` : ''} ${isOpen ? 'open' : ''}>
      <summary class="fold-head"><h2>${title}</h2>${right ? `<span class="fold-right">${right}</span>` : ''}</summary>
      <div class="fold-body">${body}</div></${tag}>`;
  }
  function openFold(id) { folds[id] = true; secWant = id; try { localStorage.setItem(FOLD_KEY, JSON.stringify(folds)); } catch { /* ignore */ } }

  /* Gear and Journey: one row of section buttons, and only the chosen card is shown (saves a lot of scrolling). */
  const SEC_KEY = 'questfit.sections';
  let secState = {}, secWant = null;
  try { secState = JSON.parse(localStorage.getItem(SEC_KEY) || '{}'); } catch { secState = {}; }
  /* The glowing highlight slides under the chosen button. */
  // Keep every menu highlight in place when its size changes (tab opened, font loaded, phone rotated).
  const menuRO = typeof ResizeObserver !== 'undefined' ? new ResizeObserver((entries) => entries.forEach(({ target: bar }) => {
    const on = bar.querySelector('.sec-btn.on, .lt-btn.on, .tab.active');
    if (bar.classList.contains('tabs')) placeTabGlider(false); else glide(bar, on, false);
  })) : null;
  function watchMenu(bar) { if (menuRO && bar && !bar.dataset.ro) { bar.dataset.ro = '1'; menuRO.observe(bar); } }
  function glide(bar, btn, smooth) {
    watchMenu(bar);
    const g = bar.querySelector('.sec-glider, .lt-glider');
    // Until the highlight can be measured, the chosen button paints its own orange background (never dark on dark).
    bar.classList.toggle('glided', !!(g && btn && btn.offsetWidth));
    if (!g || !btn || !btn.offsetWidth) return;
    g.style.transition = smooth ? '' : 'none';
    g.style.width = btn.offsetWidth + 'px';
    g.style.height = btn.offsetHeight + 'px';
    g.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop}px)`;
    if (!smooth) { void g.offsetWidth; g.style.transition = ''; }
  }
  function centerIn(bar, btn, smooth) {
    if (!btn || bar.scrollWidth <= bar.clientWidth) return;
    bar.scrollTo({ left: btn.offsetLeft - (bar.clientWidth - btn.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
  }
  /* Section menu: every section is a tile you can see at once (no sliding), and related sections share one box.
     groups: [{ id, icon, label, folds: [fold ids] }]. */
  function sectionize(root, key, def, groups) {
    const cards = [...root.querySelectorAll(':scope > .fold')];
    if (cards.length < 2) return;
    const byId = Object.fromEntries(cards.map(f => [f.dataset.fold, f]));
    groups = (groups || cards.map(f => ({ id: f.dataset.fold, folds: [f.dataset.fold] }))).map(g => ({ ...g, folds: g.folds.filter(id => byId[id]) })).filter(g => g.folds.length);
    const gOf = (foldId) => (groups.find(g => g.id === foldId || g.folds.includes(foldId)) || {}).id;
    if (secWant && gOf(secWant)) { secState[key] = gOf(secWant); secWant = null; }
    const active = groups.some(g => g.id === secState[key]) ? secState[key] : (gOf(def) || groups[0].id);
    // One box per group: its sections are stacked inside with thin dividers.
    const boxes = groups.map(g => {
      const box = document.createElement('div');
      box.className = `sec-group card ${g.folds.length > 1 ? 'multi' : ''}`;
      box.dataset.group = g.id;
      byId[g.folds[0]].before(box);
      g.folds.forEach(id => { const f = byId[id]; f.classList.add('sec-card', 'in-group'); f.classList.remove('card'); f.open = true; box.appendChild(f); });
      box.hidden = g.id !== active;
      return box;
    });
    const info = (g) => {
      const rights = g.folds.map(id => byId[id].querySelector(':scope > .fold-head .fold-right')).filter(Boolean);
      const hot = rights.some(r => r.querySelector('.chip-gold'));
      const txt = rights.map(r => r.textContent.replace(/[^\d/]/g, '').trim()).find(t => t && t.length <= 5) || '';
      const icon = g.icon || byId[g.folds[0]].querySelector('.fold-head h2').innerHTML.split(' ')[0];
      const label = g.label || byId[g.folds[0]].querySelector('.fold-head h2').textContent.replace(/^\S+\s/, '');
      return { hot, txt, icon, label };
    };
    const bar = document.createElement('div');
    bar.className = 'sec-tiles';
    bar.style.setProperty('--n', groups.length > 5 ? 3 : groups.length);
    bar.setAttribute('role', 'tablist');
    bar.innerHTML = groups.map(g => { const I = info(g); return `<button type="button" role="tab" class="sec-tile ${g.id === active ? 'on' : ''} ${I.hot ? 'hot' : ''}" data-sec="${g.id}" aria-selected="${g.id === active}"><span class="st-icon">${I.icon}</span><span class="st-label">${I.label}</span>${I.txt ? `<small class="st-badge">${I.txt}</small>` : ''}</button>`; }).join('');
    boxes[0].before(bar);
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sec]');
      if (!b || b.classList.contains('on')) return;
      secState[key] = b.dataset.sec;
      try { localStorage.setItem(SEC_KEY, JSON.stringify(secState)); } catch { /* ignore */ }
      bar.querySelectorAll('[data-sec]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      boxes.forEach(box => {
        box.hidden = box.dataset.group !== b.dataset.sec;
        if (box.hidden) return;
        animate(box, 'sec-in');
        box.querySelectorAll('.lt-bar').forEach(lb => { const ab = lb.querySelector('.lt-btn.on'); glide(lb, ab, false); centerIn(lb, ab, false); });
      });
      Sound.play('click');
    });
  }
  /* Jump to a section from anywhere (e.g. the System board on the Quests tab). */
  function goSection(tab, foldId) {
    openFold(foldId); switchTab(tab); renderAll();
    requestAnimationFrame(() => { const t = document.querySelector(`#tab-${tab} .sec-tiles`); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 150, behavior: 'smooth' }); });
  }

  /* ================= gear tab ================= */
  function effectsList(it) {
    const lines = (it.effects || []).map(e => `<li style="--c:${EFFECTS[e.id].color}">${EFFECTS[e.id].icon} ${EFFECTS[e.id].desc(e.value)}</li>`);
    if (it.unique) { const U = UNIQUES[it.unique]; lines.push(`<li class="unique" style="--c:${U.color}">${U.icon} <b>${U.name}:</b> ${U.desc}</li>`); }
    return lines.length ? `<ul class="fx-list">${lines.join('')}</ul>` : '';
  }
  function itemCard(it, equipped) {
    const R = RARITIES[it.rarity];
    const canReforge = it.rarity !== 'common';
    return `<div class="item rarity-${it.rarity} ${equipped ? 'equipped' : ''}">
      <div class="item-art">${Art.item(it)}</div>
      <div class="item-body">
        <div class="item-name" style="color:${R.color}">${esc(it.name)}</div>
        <div class="item-meta">${R.label} ${SLOTS[it.slot].label} · <b>+${it.bonus}% XP</b></div>
        ${it.set && GEAR_SETS[it.set] ? `<div class="item-set">${GEAR_SETS[it.set].icon} ${esc(GEAR_SETS[it.set].name)} set · ${(Game.setCounts()[it.set] || 0)}/5 worn</div>` : ''}
        ${effectsList(it)}
      </div>
      <div class="item-actions">
        ${equipped ? `<span class="equipped-tag">Equipped</span><button class="btn btn-small btn-ghost" data-unequip="${it.slot}">Unequip</button>` : `<button class="btn btn-small btn-primary" data-equip="${it.id}">Equip</button>
        <button class="btn btn-small btn-ghost" data-sell="${it.id}" title="Sell for ${Game.sellPrice(it)} gold">🪙${Game.sellPrice(it)}</button>`}
        ${canReforge ? `<button class="btn btn-small btn-ghost" data-reforge="${it.id}" title="Re-roll this item's effects for ${Game.reforgePrice(it)} gold">🔨 ${Game.reforgePrice(it)}</button>` : ''}
      </div>
    </div>`;
  }

  function gearPowersHTML() {
    const gs = Game.gearStats();
    const rows = Object.entries(EFFECTS).filter(([k]) => gs[k] > 0).map(([k, E]) => `<div class="power" style="--c:${E.color}"><span>${E.icon}</span><b>${E.label}</b><small>${E.desc(gs[k])}</small></div>`);
    const uniq = [...gs.uniques].map(u => { const U = UNIQUES[u]; return `<div class="power unique" style="--c:${U.color}"><span>${U.icon}</span><b>${U.name}</b><small>${U.desc}</small></div>`; });
    return rows.length || uniq.length ? `<div class="powers">${uniq.join('')}${rows.join('')}</div>`
      : '<p class="muted">No special effects yet. <b>Rare</b> gear has 1 effect, <b>Epic</b> has 2, and <b>Legendary</b> has 2 plus a unique power.</p>';
  }

  /* Special sets: only from weekly bosses and the Anime crate. */
  function specialSetsHTML() {
    const s = Game.state, worn = Game.setCounts();
    return `<p class="muted tiny">Special set pieces only drop from the <b>weekly boss</b> (40% chance) and the <b>🎌 Anime crate</b> in the Shop. Wear 3 or 5 pieces of one set for its bonus.</p>
      <div class="sets">${Object.entries(GEAR_SETS).map(([id, G]) => {
        const have = new Set(s.inventory.filter(i => i.set === id).map(i => i.slot));
        const n = worn[id] || 0;
        const pieces = Object.keys(SLOTS).map(sl => `<i class="set-pip ${have.has(sl) ? 'on' : ''} ${(Game.equippedItem(sl) || {}).set === id ? 'worn' : ''}" title="${esc(G.pieces[sl])}${have.has(sl) ? '' : ' (not found yet)'}">${SLOTS[sl].icon}</i>`).join('');
        return `<div class="set-card ${n >= 3 ? 'active' : ''} ${have.size ? '' : 'unknown'}">
          <div class="set-head"><b>${G.icon} ${esc(G.name)}</b><small>${esc(G.style)} · ${have.size}/5 found</small></div>
          <div class="set-pips">${pieces}</div>
          <small class="${n >= 3 ? 'ok' : 'muted'}">3 pieces: ${esc(G.text[3])}</small>
          <small class="${n >= 5 ? 'ok' : 'muted'}">5 pieces: ${esc(G.text[5])}</small>
        </div>`;
      }).join('')}</div>`;
  }

  function lockText(req) {
    if (!req) return '';
    if (req.level) return `Reach level ${req.level}`;
    const a = ACHIEVEMENTS.find(x => x.id === req.ach);
    return a ? `Earn “${a.name}”` : 'Locked';
  }

  function petArt(id, lv, opts = {}) { return PetArt.svg(id, lv, opts); }
  function petsHTML() {
    const s = Game.state;
    return Object.entries(PETS).map(([id, P]) => {
      const p = s.pets[id];
      if (p && p.status === 'hatched') {
        const active = s.look.pet === id, max = p.level >= PET_MAX_LEVEL, mood = Game.petMood(id);
        const form = Game.petForm(id, p.level), name = Game.petName(id);
        const nextEvo = p.level < 5 ? `evolves at Lv 5 into ${PETS[id].forms[1]}` : p.level < 10 ? `evolves at Lv 10 into ${PETS[id].forms[2]}` : 'fully evolved';
        return `<div class="pet-card ${active ? 'active' : ''}">
          <div class="pet-art big">${petArt(id, p.level, { acc: p.acc })}</div>
          <div class="pet-body">
            <b>${esc(name)} <button type="button" class="pet-rename" data-rename="${id}" title="Rename" aria-label="Rename ${esc(name)}">✏️</button> <span class="pet-lv">Lv ${p.level}</span></b>
            <small class="pet-species">${P.icon} ${esc(form)} · ${nextEvo}</small>
            <div class="bar pet-bar"><div class="fill" style="width:${max ? 100 : Math.round(p.xp / petXpNeed(p.level) * 100)}%"></div></div>
            <small>${max ? 'Max level!' : `${p.xp}/${petXpNeed(p.level)} quests to Lv ${p.level + 1}`} · <b>${P.bonusText(p.level)}${mood.happy ? ' (+25% happy)' : ''}</b></small>
            <small class="pet-mood">${mood.icon} ${mood.label} <span class="mood-bar"><i style="width:${mood.value}%"></i></span></small>
            <small class="pet-move-info">${P.move.icon} <b>${P.move.name}:</b> ${P.move.desc} (once a day)</small>
          </div>
          ${active ? '<button class="btn btn-small btn-ghost" data-pet="">With you ✓</button>' : `<button class="btn btn-small btn-primary" data-pet="${id}">Bring along</button>`}
        </div>`;
      }
      if (p && p.status === 'egg') {
        return `<div class="pet-card egg"><div class="pet-art egg-art">🥚</div>
          <div class="pet-body"><b>${P.name} egg</b><div class="bar pet-bar"><div class="fill egg-fill" style="width:${Math.round(p.progress / PET_HATCH * 100)}%"></div></div>
          <small>Hatches after ${PET_HATCH - p.progress} more quest${PET_HATCH - p.progress === 1 ? '' : 's'}</small></div></div>`;
      }
      return `<div class="pet-card locked"><div class="pet-art egg-art">🔒</div><div class="pet-body"><b>??? egg${P.legendary ? ' <span class="legend-tag">legendary</span>' : ''}</b><small>Earn it: ${esc(P.egg)}</small><small class="muted">Bonus when raised: ${P.bonusText(1).replace(/\d+(\.\d+)?/, '…')}</small></div></div>`;
    }).join('');
  }
  function petAccHTML() {
    const s = Game.state, ap = Game.activePet(), owned = (s.petAcc && s.petAcc.owned) || [];
    return `<div class="pet-acc-row">
      <small class="muted">🎀 Accessories ${ap ? `for <b>${esc(Game.petName(ap.id))}</b>` : '(bring a pet along to try them on)'}</small>
      <div class="opts">${PET_ACCESSORIES.map(a => {
        const have = owned.includes(a.id), ok = Game.accUnlocked(a), worn = ap && s.pets[ap.id].acc === a.id;
        if (have) return `<button type="button" class="look-opt ${worn ? 'on' : ''}" data-acc-wear="${a.id}" ${ap ? '' : 'disabled'}>${a.icon} ${a.name}</button>`;
        if (!ok) return `<button type="button" class="look-opt locked" disabled title="Find a ${GEAR_SETS[a.needSet].name} set piece first">🔒 ${a.name}<small>needs a ${GEAR_SETS[a.needSet].name} piece</small></button>`;
        return `<button type="button" class="look-opt" data-acc-buy="${a.id}">${a.icon} ${a.name} <small>🪙 ${a.price}</small></button>`;
      }).join('')}</div></div>`;
  }


  function renderGear() {
    const s = Game.state, L = s.look;
    const set = Game.setInfo();
    const slots = Object.keys(SLOTS).map(slot => {
      const it = Game.equippedItem(slot);
      return `<button type="button" class="slot ${it ? 'rarity-' + it.rarity : 'empty'} ${backpackFilter === slot ? 'filtering' : ''}" data-slot-filter="${slot}" title="Show spare ${SLOTS[slot].label.toLowerCase()}s">
        <div class="slot-icon">${it ? `<div class="slot-art">${Art.item(it)}</div>` : SLOTS[slot].icon}</div>
        <div class="slot-label">${SLOTS[slot].label}</div>
        <div class="slot-item">${it ? esc(it.name) : 'Empty'}</div>
        ${it ? `<div class="slot-bonus">+${it.bonus}%</div>` : ''}
      </button>`;
    }).join('');
    const inv = s.inventory.slice().sort((a, b) => RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity) || b.bonus - a.bonus);
    const swatch = (attr, list, cur) => list.map((c, i) => `<button class="swatch ${i === cur ? 'on' : ''}" style="background:${c}" data-look="${attr}" data-val="${i}" aria-label="${attr} ${i + 1}"></button>`).join('');
    const unlockList = (attr, list, cur) => [`<button class="look-opt ${!cur ? 'on' : ''}" data-look="${attr}" data-val="">None</button>`]
      .concat(list.map(o => {
        const ok = Game.lookUnlocked(o.req);
        return `<button class="look-opt ${cur === o.id ? 'on' : ''} ${ok ? '' : 'locked'}" ${ok ? `data-look="${attr}" data-val="${o.id}"` : 'disabled'} title="${ok ? o.name : lockText(o.req)}">
          ${o.color ? `<i class="cape-dot" style="background:${o.color}"></i>` : ''}${ok ? esc(o.name) : `🔒 ${esc(o.name)}`}${ok ? '' : `<small>${esc(lockText(o.req))}</small>`}</button>`;
      })).join('');

    const shown = backpackFilter === 'all' ? inv : inv.filter(it => it.slot === backpackFilter);
    const filters = [['all', '🎒 All', inv.length], ...Object.entries(SLOTS).map(([k, v]) => [k, `${v.icon} ${v.label}`, inv.filter(it => it.slot === k).length])]
      .map(([k, l, n]) => `<button class="look-opt ${backpackFilter === k ? 'on' : ''}" data-bp-filter="${k}" ${n || k === 'all' ? '' : 'disabled'}>${l} <small>${n}</small></button>`).join('');
    const powers = Game.gearStats();
    const powerCount = Object.keys(EFFECTS).filter(k => powers[k] > 0).length + powers.uniques.size;
    const pet = Game.activePet() ? `${PETS[s.look.pet].icon} ${esc(Game.petName(s.look.pet))} Lv ${s.pets[s.look.pet].level}` : '';
    const eggs = Object.values(s.pets).filter(p => p.status === 'egg').length;

    $('#tab-gear').innerHTML = `
      ${fold('equipped', 'Equipped', `<span class="chip">✨ +${Game.gearBonus()}% XP</span>`, `
        <div class="slots">${slots}</div>
        <p class="muted tiny">Tap a slot to see your spare gear for it.${Object.values(s.equipped).some(Boolean) ? ' <button type="button" class="link-btn" id="unequip-all">Take everything off</button>' : ''}</p>
        <div class="set-info ${set.bonus ? 'active' : ''}">
          <b>🧩 Gear sets:</b> wear matching materials for a bonus: 3 pieces = <b>+4%</b>, all 5 = <b>+12%</b> XP.
          ${set.count >= 2 ? `<br>You're wearing <b>${set.count} ${esc(set.material)}</b> piece${set.count > 1 ? 's' : ''}${set.bonus ? ` → <b class="ok">+${set.bonus}% set bonus!</b>` : ` (${3 - set.count} more for a bonus)`}` : ''}
        </div>`, { cls: 'card' })}
      ${fold('backpack', '🎒 Backpack', `<span class="muted">${inv.length} item${inv.length === 1 ? '' : 's'}</span>`, `
        <div class="opts bp-filters">${filters}</div>
        <p class="muted tiny">Sell spares for gold · 🔨 reforge to re-roll effects</p>
        <div class="items">${shown.map(it => itemCard(it, s.equipped[it.slot] === it.id)).join('') || '<p class="empty">Nothing here yet. Beat enemies and open chests to earn loot!</p>'}</div>`, { cls: 'card', elId: 'backpack' })}
      ${fold('sets', '🎌 Special sets', (() => { const w = Object.values(Game.setCounts()).filter(n => n >= 3).length; return w ? `<span class="chip chip-gold">${w} bonus active</span>` : ''; })(), specialSetsHTML(), { cls: 'card', open: false })}
      ${fold('pets', '🐾 Pets', pet ? `<span class="chip">${pet}</span>` : eggs ? `<span class="chip">🥚 ×${eggs}</span>` : '', `
        <p class="muted tiny">Earn eggs, hatch them with quests, raise your pet to level ${PET_MAX_LEVEL}.</p>
        <div class="pets">${petsHTML()}</div>
        ${Object.values(s.pets).some(p => p.status === 'hatched') ? petAccHTML() : ''}`, { cls: 'card', elId: 'pets-card' })}
      ${fold('powers', '⚡ Gear powers', powerCount ? `<span class="chip">${powerCount} active</span>` : '', gearPowersHTML(), { cls: 'card', open: false })}
      ${fold('appearance', '🎨 Appearance', '', `
        <div class="look-grid">
          <div class="look-preview">${Art.hero(s, Game.levelInfo(s.hero.totalXP).level, { noGear: lookBare })}
            ${Object.values(s.equipped).some(Boolean) ? `<button type="button" class="look-bare-btn ${lookBare ? 'on' : ''}" id="look-bare">${lookBare ? '🛡️ Show my gear' : '👀 Hide gear'}</button>` : ''}</div>
          <div class="look-controls">
            ${lookTabs('app', [
              ['Body', `<div class="opts">${LOOKS.bodies.map((h, i) => `<button class="look-opt ${i === (L.body || 0) ? 'on' : ''}" data-look="body" data-val="${i}">${h}</button>`).join('')}</div>`],
              ['Hair', lookThumbs(L, 'hair', LOOKS.hairStyles, L.hair, 'head')],
              ['Facial hair', lookThumbs(L, 'beard', LOOKS.beards, L.beard, 'face')],
              ['Glasses', lookThumbs(L, 'glasses', LOOKS.glasses, L.glasses, 'face')],
              ['Hair color', `<div class="opts">${swatch('hairColor', LOOKS.hairColors, L.hairColor)}</div>`],
              ['Eyes', `${lookThumbs(L, 'eyeShape', LOOKS.eyeShapes, L.eyeShape, 'face')}
                <p class="opts-label">Eye color</p><div class="opts">${LOOKS.eyes.map(k => `<button class="swatch ${(L.eyes || 'blue') === k ? 'on' : ''}" style="background:${LOOKS.eyeColors[k]}" data-look="eyes" data-val="${k}" aria-label="${k} eyes" title="${k === 'odd' ? 'Odd eyes (two colors)' : k}"></button>`).join('')}</div>`],
              ['Skin', `<div class="opts">${swatch('skin', LOOKS.skins, L.skin)}</div>`],
              ['Scarf', `<div class="opts">${LOOKS.scarves.map(c => `<button class="swatch ${(L.scarf || LOOKS.scarves[0]) === c ? 'on' : ''}" style="background:${c}" data-look="scarf" data-val="${c}" aria-label="scarf color"></button>`).join('')}</div>`],
              ['Cape', `<div class="opts">${unlockList('cape', LOOKS.capes, L.cape)}</div>`],
            ])}
          </div>
        </div>`, { cls: 'card', open: false })}`;
    sectionize($('#tab-gear'), 'gear', 'equipped', [
      { id: 'equipped', icon: '🛡️', label: 'Equipped', folds: ['equipped', 'powers'] },
      { id: 'backpack', icon: '🎒', label: 'Backpack', folds: ['backpack'] },
      { id: 'sets', icon: '🎌', label: 'Sets', folds: ['sets'] },
      { id: 'pets', icon: '🐾', label: 'Pets', folds: ['pets'] },
      { id: 'appearance', icon: '🎨', label: 'Look', folds: ['appearance'] },
    ]);
  }

  /* Look options as small pictures of your own hero wearing that option. dk = the data attribute the click handler reads. */
  const lookThumbs = (look, attr, list, cur, kind, dk = 'look') => `<div class="opts thumbs">${list.map((name, i) =>
    `<button type="button" class="look-opt look-thumb ${i === (cur || 0) ? 'on' : ''}" data-${dk}="${attr}" data-val="${i}" title="${esc(name)}">${Art.lookThumb(look, { [attr]: i }, kind)}<span>${esc(name)}</span></button>`).join('')}</div>`;
  let lookBare = false;   // Appearance preview: show the hero without gear, so a helmet doesn't hide the hair

  /* Character options as buttons: tap a category to show only its choices. */
  const lookTabState = {};
  function lookTabs(id, rows) {
    const on = Math.min(lookTabState[id] || 0, rows.length - 1);
    return `<div class="look-tabs" data-lt="${id}">
      <div class="lt-bar"><span class="lt-glider" aria-hidden="true"></span>${rows.map(([l], i) => `<button type="button" class="lt-btn ${i === on ? 'on' : ''}" data-lt-tab="${i}">${l}</button>`).join('')}</div>
      ${rows.map(([, html], i) => `<div class="lt-panel" data-lt-panel="${i}" ${i === on ? '' : 'hidden'}>${html}</div>`).join('')}
    </div>`;
  }
  // Place each character-option highlight when its bar appears (bars are re-drawn on every change).
  new MutationObserver(() => document.querySelectorAll('.lt-bar').forEach(bar => {
    if (bar.dataset.placed || !bar.offsetWidth) return;   // hidden bars are placed when their card opens
    bar.dataset.placed = '1';
    requestAnimationFrame(() => { const b = bar.querySelector('.lt-btn.on'); glide(bar, b, false); centerIn(bar, b, false); });
  })).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', () => {
    document.querySelectorAll('.sec-bar').forEach(bar => glide(bar, bar.querySelector('.sec-btn.on'), false));
    document.querySelectorAll('.lt-bar').forEach(bar => glide(bar, bar.querySelector('.lt-btn.on'), false));
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-lt-tab]');
    if (!t) return;
    const box = t.closest('.look-tabs'), i = +t.dataset.ltTab;
    lookTabState[box.dataset.lt] = i;
    box.querySelectorAll('[data-lt-tab]').forEach(b => b.classList.toggle('on', +b.dataset.ltTab === i));
    box.querySelectorAll('[data-lt-panel]').forEach(pn => { pn.hidden = +pn.dataset.ltPanel !== i; if (!pn.hidden) animate(pn, 'sec-in'); });
    const bar = box.querySelector('.lt-bar');
    glide(bar, t, true); centerIn(bar, t, true);
    Sound.play('click');
  });

  /* ================= shop tab ================= */
  /* "What's inside?" for crates and eggs: the real odds the game uses, what each rarity gives, and what you can still get. */
  const CRATE_INFO = ['crate', 'epic', 'anime', 'egg'];
  const pct = (n) => `${n >= 10 || n === 0 ? Math.round(n) : Math.round(n * 10) / 10}%`;
  function oddsStack(o) {
    const seg = RARITY_ORDER.filter(k => o[k] > 0).map(k => `<i style="width:${o[k]}%;background:${RARITIES[k].color}" title="${RARITIES[k].label} ${pct(o[k])}"></i>`).join('');
    const legend = RARITY_ORDER.filter(k => o[k] > 0).map(k => `<span><i style="background:${RARITIES[k].color}"></i>${RARITIES[k].label} <b>${pct(o[k])}</b></span>`).join('');
    return `<div class="odds-stack">${seg}</div><div class="odds-legend">${legend}</div>`;
  }
  function crateInfo(id) {
    const s = Game.state, lv = Game.levelInfo(s.hero.totalXP).level, shop = SHOP.find(x => x.id === id);
    const base = Math.floor((lv - 1) / 4), M = MATERIALS.length - 1;
    const tiers = (k) => { const off = RARITY_ORDER.indexOf(k) - 1; return [Math.max(0, Math.min(M, base - 1 + off)), Math.max(0, Math.min(M, base + 1 + off))]; };
    const matRange = ([a, b]) => a === b ? MATERIALS[a] : `${MATERIALS[a]}–${MATERIALS[b]}`;
    const rarityRows = (odds, tierFor) => RARITY_ORDER.map(k => {
      const R = RARITIES[k], [ta, tb] = tierFor(k), n = EFFECT_COUNT[k] || 0, p = odds[k] || 0;
      const perks = [`+${R.min + Math.floor(ta / 2)}–${R.max + Math.floor(tb / 2)}% XP`, n ? `${n} effect${n > 1 ? 's' : ''}` : 'no effects', k === 'legendary' ? '+ a unique power' : ''].filter(Boolean).join(' · ');
      return `<div class="ci-row ${p ? '' : 'off'}" style="--rc:${R.color}">
        <div class="ci-top"><b>${R.label}</b><span class="ci-pct">${p ? pct(p) : 'never'}</span></div>
        <div class="ci-bar"><i style="width:${Math.max(p, p ? 1.5 : 0)}%"></i></div>
        ${p ? `<small>${matRange([ta, tb])} · ${perks}</small>` : ''}</div>`;
    }).join('');
    const tierMid = base;   // pictures use the material most drops have at your level
    const gallery = Object.entries(SLOTS).map(([slot, S]) => `<div class="ci-slot"><span>${S.label}</span><div>${S.bases.map(b => `<span class="ci-pic" title="${esc(b)}">${Art.item({ slot, base: b, tier: Math.max(0, Math.min(M, tierMid)), rarity: 'rare', effects: [] })}</span>`).join('')}</div></div>`).join('');
    let title = `${shop.icon} ${shop.name}`, body = '';
    if (id === 'crate' || id === 'epic') {
      const o = id === 'epic' ? { common: 0, rare: 0, epic: 90, legendary: 10 } : Game.dropOdds();
      body = `<p class="muted">${id === 'epic' ? 'Always Epic or Legendary.' : 'Same odds as enemies and daily chests, with your current luck.'} One piece of gear, any of the 5 slots (20% each), made for your level (${lv}).</p>
        <h3 class="ci-h">Chances</h3>${oddsStack(o)}<div class="ci-rows">${rarityRows(o, tiers)}</div>
        <h3 class="ci-h">Shapes you can get</h3><div class="ci-gallery">${gallery}</div>
        <p class="muted tiny">Higher rarity also means a better material (it looks cooler, too). Legendary powers: ${Object.values(UNIQUES).map(u => `${u.icon} ${u.name}`).join(' · ')}.</p>`;
    } else if (id === 'anime') {
      const owned = new Set(s.inventory.filter(i => i.set).map(i => i.set + '|' + i.slot));
      const total = Object.keys(GEAR_SETS).length * Object.keys(SLOTS).length, missing = total - owned.size;
      const fresh = missing ? Math.round((0.75 + 0.25 * missing / total) * 100) : 0;
      const setTier = Math.max(0, Math.min(M, base + 1));
      const sets = Object.entries(GEAR_SETS).map(([sid, G]) => {
        const have = Object.keys(SLOTS).filter(sl => owned.has(sid + '|' + sl)).length;
        return `<div class="ci-set"><div class="ci-set-head"><b>${G.icon} ${esc(G.name)}</b><span class="${have === 5 ? 'ok' : 'muted'}">${have}/5</span></div>
          <div class="ci-set-pics">${Object.keys(SLOTS).map(sl => `<span class="ci-pic ${owned.has(sid + '|' + sl) ? 'have' : ''}" title="${esc(G.pieces[sl])}${owned.has(sid + '|' + sl) ? ' (you have it)' : ''}">${Art.item({ slot: sl, set: sid, base: G.pieces[sl], tier: setTier, rarity: 'epic', effects: [] })}</span>`).join('')}</div>
          <small class="muted">3 pieces: ${esc(G.text[3])} · 5: ${esc(G.text[5])}</small></div>`;
      }).join('');
      const o = { common: 0, rare: 0, epic: 88, legendary: 12 };
      body = `<p class="muted">One piece from a special set. Always Epic or better.</p>
        <h3 class="ci-h">Chances</h3>${oddsStack(o)}
        <div class="ci-callout">${missing ? `🧩 You're missing <b>${missing}</b> of ${total} pieces. Chance the next one is new: <b>${fresh}%</b>` : '🏆 You own every set piece!'}</div>
        <h3 class="ci-h">The sets</h3><div class="ci-sets">${sets}</div>
        <p class="muted tiny">Pieces you already have are marked ✓. Weekly bosses can drop set pieces too (40% chance).</p>`;
    } else if (id === 'egg') {
      const left = Object.keys(PETS).filter(p => !s.pets[p] && !PETS[p].legendary);
      const each = left.length ? 100 / left.length : 0;
      body = left.length
        ? `<p class="muted">A random pet you don't have yet. It hatches after ${PET_HATCH} quests. Every pet below has the same chance.</p>
          <div class="ci-pets">${left.map(p => `<div class="ci-pet"><span class="ci-pet-art">${PetArt.svg(p, 1)}</span><b>${esc(PETS[p].name)}</b><span class="ci-pct">${pct(each)}</span><small class="muted">${esc(PETS[p].bonusText(1))} at Lv 1</small></div>`).join('')}</div>
          <p class="muted tiny">The legendary Phoenix never comes from an egg you buy: reach a 30-day streak for it.</p>`
        : `<p>You already have every pet an egg can give. 🎉</p><p class="muted tiny">The legendary Phoenix comes from a 30-day streak.</p>`;
    }
    const m = modal(`<div class="sys-msg crate-info"><h2 class="sys-title">${title}</h2><p class="ci-sub">What's inside?</p>${body}</div>
      <div class="modal-actions"><button class="btn btn-primary" data-close>Got it</button></div>`, { sys: 'LOOT TABLE', cls: 'sys-window crate-info-window' });
    return m;
  }
  function renderShop() {
    const s = Game.state;
    const cards = SHOP.map(it => {
      const price = Game.shopPrice(it.id);
      const owned = s.consumables[it.id];
      const maxed = it.max && owned >= it.max;
      const afford = s.hero.gold >= price;
      const info = CRATE_INFO.includes(it.id) ? `<button type="button" class="link-btn crate-info-btn" data-crate-info="${it.id}">🔍 What's inside?</button>` : '';
      return `<div class="shop-item">
        <div class="shop-icon">${ShopArt.svg(it.id) || it.icon}</div>
        <div class="shop-body"><b>${it.name}</b><span>${it.desc}</span>${owned != null ? `<small>You have: ${owned}${it.max ? ` / ${it.max}` : ''}</small>` : ''}${info}</div>
        <button class="btn btn-small ${afford && !maxed ? 'btn-primary' : 'btn-ghost'}" data-buy="${it.id}" ${afford && !maxed ? '' : 'disabled'}>${maxed ? 'Max' : `🪙 ${fmt(price)}`}</button>
      </div>`;
    }).join('');
    $('#tab-shop').innerHTML = `
      <div class="card">
        <div class="section-head"><h2>🏪 Shop</h2><span class="gold-big">🪙 ${fmt(s.hero.gold)}</span></div>
        <p class="muted">Earn gold from every quest (crits give double), defeating enemies, the weekly boss, daily chests and selling spare gear.</p>
        <div class="shop-list">${cards}</div>
        <div class="odds-box">
          <div class="odds-head"><span>🎲 <b>Your drop odds</b></span><button type="button" class="link-btn" data-crate-info="crate">See details</button></div>
          ${oddsStack(Game.dropOdds())}
          <small class="muted">For enemies, daily chests and gear crates. Luck from your level, difficulty, the Lucky skill and luck gear raises Epic and Legendary a little.</small>
        </div>
      </div>
      <div class="card">
        <h2>🎒 Your supplies</h2>
        <div class="supplies">
          <div class="supply"><span class="supply-art">${ShopArt.svg('potion')}</span><b>${s.consumables.potion}</b> Health potion${s.consumables.potion === 1 ? '' : 's'}
            <button class="btn btn-small btn-primary" id="potion-btn2" ${s.consumables.potion && s.hero.hp < Game.heroMaxHP() ? '' : 'disabled'}>Drink</button></div>
          <div class="supply"><span class="supply-art">${ShopArt.svg('shield')}</span><b>${s.consumables.shield}</b> Streak shield${s.consumables.shield === 1 ? '' : 's'} <small class="muted">used automatically</small></div>
        </div>
      </div>`;
  }

  /* ================= hero tab ================= */
  function renderHeroTab() {
    const s = Game.state;
    const sp = Game.skillPoints();
    const attrs = Object.entries(ATTRS).map(([k, a]) => {
      const pts = s.attrs[k] || 0;
      const lv = Math.floor(pts / 10) + 1;
      return `<div class="attr">
        <div class="attr-head"><span>${a.icon} <b>${a.label}</b></span><span class="attr-lv">Lv ${lv}</span></div>
        <div class="bar attr-bar"><div class="fill" style="width:${(pts % 10) * 10}%;background:${a.color}"></div></div>
        <small>${pts} point${pts === 1 ? '' : 's'} · ${a.blurb}</small>
      </div>`;
    }).join('');
    const skills = Object.entries(SKILLS).map(([k, sk]) => {
      const v = s.skills[k];
      return `<div class="skill">
        <div class="skill-icon">${sk.icon}</div>
        <div class="skill-body"><b>${sk.label}</b><small>${sk.desc}</small>
          <div class="skill-pips">${Array.from({ length: sk.max }, (_, i) => `<i class="pip ${i < v ? 'on' : ''}"></i>`).join('')}</div></div>
        <button class="btn btn-small ${sp.free && v < sk.max ? 'btn-primary' : 'btn-ghost'}" data-skill="${k}" ${sp.free && v < sk.max ? '' : 'disabled'} aria-label="Add point to ${sk.label}">＋</button>
      </div>`;
    }).join('');
    const got = ACHIEVEMENTS.filter(a => s.achievements[a.id]).length;
    const achs = ACHIEVEMENTS.map(a => {
      const on = s.achievements[a.id];
      return `<div class="ach ${on ? 'on' : ''}" title="${esc(a.desc)}${on ? ` · earned ${on}` : ''}"><span class="ach-icon">${on ? a.icon : '🔒'}</span><b>${a.name}</b><small>${a.desc}</small></div>`;
    }).join('');
    const beasts = ENEMIES.map((e, i) => {
      const n = s.bestiary[i] || 0;
      return `<div class="beast ${n ? 'on' : ''}"><div class="beast-art">${Art.enemy(i)}</div><b>${n ? esc(Art.typeName(i)) : '???'}</b><small>${n ? `Defeated ×${n}` : 'Not met yet'}</small></div>`;
    }).join('');
    $('#tab-hero').innerHTML = `
      ${fold('stats', '📊 Hero stats', '', `<p class="muted">These grow from what you actually do in real life.</p><div class="attrs">${attrs}</div>`, { cls: 'card' })}
      ${systemFolds()}
      ${fold('skills', '🌳 Skills', sp.free ? `<span class="chip chip-gold">${sp.free} to spend</span>` : '', `
        <p class="muted">You get a skill point every 5 levels (${sp.total} earned so far).${sp.total ? '' : ' Your first one comes at level 5.'}</p>
        <div class="skills">${skills}</div>
        ${sp.spent ? '<button class="btn btn-ghost btn-small mt" id="reset-skills">↩️ Reset skill points</button>' : ''}`, { cls: 'card' })}
      ${fold('achievements', '🏅 Achievements', `<span class="chip">${got} / ${ACHIEVEMENTS.length}</span>`, `<div class="ach-grid">${achs}</div>`, { cls: 'card', open: false })}
      ${fold('bestiary', '📖 Bestiary', `<span class="chip">${Object.keys(s.bestiary).length} / ${ENEMIES.length}</span>`, `<div class="beast-grid">${beasts}</div>`, { cls: 'card', open: false })}`;
    sectionize($('#tab-hero'), 'hero', 'stats', [
      { id: 'stats', icon: '📊', label: 'Status', folds: ['system', 'stats', 'skills'] },
      { id: 'shadows', icon: '🌑', label: 'Shadows', folds: ['shadows', 'bestiary'] },
      { id: 'gates', icon: '🌀', label: 'Gates', folds: ['gates'] },
      { id: 'tower', icon: '🗼', label: 'Tower', folds: ['tower'] },
      { id: 'goals', icon: '🏅', label: 'Goals', folds: ['hidden', 'achievements'] },
      { id: 'vault', icon: '🎁', label: 'Vault', folds: ['vault'] },
    ]);
  }

  /* ================= journey tab ================= */
  function calendarHTML() {
    const s = Game.state;
    const byKey = Object.fromEntries(s.history.map(h => [h.key, h]));
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth() - calOffset, 1);
    const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7;
    const today = Game.todayKey();
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span class="cal-cell empty"></span>';
    let wins = 0, losses = 0;
    for (let dnum = 1; dnum <= daysIn; dnum++) {
      const k = Game.todayKey(new Date(first.getFullYear(), first.getMonth(), dnum));
      const h = byKey[k];
      let cls = '', icon = '';
      if (h && h.sick) { cls = 'sick'; icon = '🤒'; }
      else if (h) { cls = h.rest && h.met ? 'rest' : h.met ? 'win' : 'loss'; icon = h.rest && h.met ? '😴' : h.met ? '🏆' : '💀'; h.met ? wins++ : losses++; }
      if (k === today) { cls += ' today'; if (Game.progress().met) icon = '🏆'; }
      const notes = h && (h.items || []).some(x => x.n);
      cells += `<button type="button" class="cal-cell ${cls}" data-day="${k}" ${h || k === today ? '' : 'disabled'} title="${k}${h ? ` · ${h.met ? 'won' : 'lost'} vs ${esc(h.enemy)}` : ''}"><i>${dnum}</i>${icon}${notes ? '<em class="cal-note">📝</em>' : ''}</button>`;
    }
    return `<div class="cal-head">
        <button class="btn btn-small btn-ghost" data-cal="1" aria-label="Previous month">‹</button>
        <b>${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b>
        <button class="btn btn-small btn-ghost" data-cal="-1" ${calOffset === 0 ? 'disabled' : ''} aria-label="Next month">›</button>
      </div>
      <div class="cal-grid">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => `<span class="cal-dow">${d}</span>`).join('')}${cells}</div>
      <p class="muted tiny">This month: ${wins} win${wins === 1 ? '' : 's'} · ${losses} loss${losses === 1 ? '' : 'es'}</p>`;
  }

  function habitsHTML() {
    const list = Game.state.tasks.filter(t => t.repeat !== 'once' && !t.forfeit);
    if (!list.length) return '<p class="muted">Add your own quests to track them as habits.</p>';
    return `<div class="habits">${list.map(t => {
      const h = Game.habitInfo(t.id);
      const sched = t.repeat === 'days' ? (t.days || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(i => DAY_NAMES[i]).join(' · ') : 'Every day';
      return `<div class="habit">
        <div class="habit-top"><b>${t.kind === 'workout' ? '🏋️' : '📜'} ${esc(t.title)}</b><span class="habit-badge" title="${h.level.name} habit">${h.level.icon} ${h.level.name}</span></div>
        <div class="habit-stats"><span>🔥 <b>${h.streak}</b> streak</span><span>🏆 best ${h.best}</span><span>✅ ${h.total} times</span>${h.rate != null ? `<span>📊 <b>${h.rate}%</b> (30 days)</span>` : ''}</div>
        ${h.rate != null ? `<div class="bar habit-bar"><div class="fill" style="width:${h.rate}%;background:${h.rate >= 80 ? 'var(--green)' : h.rate >= 50 ? 'var(--gold)' : 'var(--red)'}"></div></div>` : ''}
        <small class="muted">${sched}${h.next ? ` · ${h.toNext} more to ${h.next.icon} ${h.next.name}` : ' · max level!'}</small>
      </div>`;
    }).join('')}</div>`;
  }

  function weeklyChart() {
    const s = Game.state;
    const weeks = [];
    const thisWeek = Game.weekKey();
    for (let i = 7; i >= 0; i--) {
      const d = Game.keyToDate(thisWeek); d.setDate(d.getDate() - i * 7);
      weeks.push({ key: Game.todayKey(d), label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), n: 0 });
    }
    for (const h of s.history) {
      const w = weeks.find(x => x.key === Game.weekKey(h.key));
      if (w) w.n += h.workouts ?? 0;
    }
    weeks[weeks.length - 1].n += Game.progress().workouts;
    const max = Math.max(4, ...weeks.map(w => w.n));
    const W = 320, H = 140, bw = 28, gap = (W - 20 - bw * 8) / 7;
    const bars = weeks.map((w, i) => {
      const h = Math.round((w.n / max) * (H - 40));
      const x = 10 + i * (bw + gap), y = H - 22 - h;
      return `<g><title>Week of ${w.label}: ${w.n} workouts</title>
        <rect x="${x}" y="${y}" width="${bw}" height="${Math.max(h, 2)}" rx="4" fill="${i === 7 ? 'var(--gold)' : 'var(--blue)'}"/>
        ${w.n ? `<text x="${x + bw / 2}" y="${y - 4}" text-anchor="middle" class="chart-num">${w.n}</text>` : ''}
        <text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" class="chart-lbl">${w.label.replace(/\s.*/, '')}</text></g>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Workouts per week, last 8 weeks">
      <line x1="6" x2="${W - 6}" y1="${H - 22}" y2="${H - 22}" stroke="var(--line)"/>${bars}</svg>`;
  }

  function renderJourney() {
    const s = Game.state, diff = s.hero.difficulty;
    const info = Game.levelInfo(s.hero.totalXP);
    const from = Math.max(1, info.level - 2), to = info.level + 10;
    let prev = null, rows = '';
    for (let L = from; L <= to; L++) {
      const req = Game.requirements(L, diff);
      const rank = RANKS.find(r => r.level === L);
      const harder = prev && (req.workouts > prev.workouts || req.tasks > prev.tasks);
      const st = L < info.level ? 'past' : L === info.level ? 'current' : 'future';
      rows += `<li class="lvl ${st}">
        <span class="lvl-num">${L}</span>
        <span class="lvl-body">
          <b>${st === 'current' ? 'You are here' : st === 'past' ? 'Cleared' : `${fmt(Game.xpToNext(L - 1))} XP to reach`}</b>
          ${rank ? `<span class="rank-tag">🏅 ${rank.title}</span>` : ''}
          ${L % 5 === 0 ? '<span class="rank-tag">🌳 skill point</span>' : ''}
          ${harder ? '<span class="harder-tag">⬆ harder</span>' : ''}
          <small>Daily: ${req.workouts} workouts · ${req.tasks} tasks · push-ups ×${Game.workoutAmount(WORKOUTS[0], L, diff)}</small>
        </span>
      </li>`;
      prev = req;
    }
    const nr = Game.nextRank(info.level);
    const reps = Object.entries(s.stats.reps).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([id, n]) => {
      const w = Game.exerciseInfo(id);
      return w ? `<li><span>${w.icon} ${esc(w.name)}</span><b>${fmt(n)} ${w.unit.replace(' / leg', '')}</b></li>` : '';
    }).join('');
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const st = s.settings;
    const notifState = !('Notification' in window) ? 'unsupported' : Notification.permission;

    const ci = Cloud.info();
    $('#tab-journey').innerHTML = `
      ${fold('habits', '📈 My habits', '', `<div class="btn-row fold-actions"><button class="btn btn-ghost btn-small" id="review-btn">📊 Last week's review</button></div>${habitsHTML()}`, { cls: 'card' })}
      ${fold('calendar', '📅 Calendar', '', `<p class="muted tiny">Tap a day to see what you did and your notes.</p>${calendarHTML()}`, { cls: 'card' })}
      ${fold('progress', '📈 Progress', '', `
        <h3 class="sub">Workouts per week</h3>
        ${weeklyChart()}
        <div class="stats mt">
          <div class="stat"><b>${fmt(s.stats.workouts)}</b><span>Workouts</span></div>
          <div class="stat"><b>${fmt(s.stats.tasks)}</b><span>Tasks</span></div>
          <div class="stat"><b>${fmt(s.stats.enemies)}</b><span>Enemies beaten</span></div>
          <div class="stat"><b>${fmt(s.stats.bosses)}</b><span>Bosses beaten</span></div>
          <div class="stat"><b>${s.hero.bestStreak}</b><span>Best streak</span></div>
          <div class="stat"><b>${fmt(s.stats.crits)}</b><span>Critical hits</span></div>
          <div class="stat"><b>×${s.stats.maxCombo}</b><span>Best combo</span></div>
          <div class="stat"><b>${fmt(s.stats.goldEarned)}</b><span>Gold earned</span></div>
        </div>
        <h3 class="sub mt">Lifetime totals</h3>
        ${reps ? `<ul class="reps">${reps}</ul>` : '<p class="muted">Complete workouts to see your lifetime totals, like “You\'ve done 2,340 push-ups!”</p>'}
        <button class="btn btn-ghost btn-small mt" id="add-reps">➕ Add missing reps</button>`, { cls: 'card' })}
      ${fold('road', '🗺️ Level road', nr ? `<span class="chip">Next: ${nr.title} at Lv ${nr.level}</span>` : '', `
        <p class="muted">The higher your level, the more quests you need each day and the bigger your workouts get. Enemies get tougher too.</p>
        <ol class="level-road">${rows}</ol>`, { cls: 'card', open: false })}
      ${fold('settings', '⚙️ Settings', '', `
        <form id="rename-form" class="inline-form">
          <label class="field"><span>Hero name</span><input name="name" maxlength="20" value="${esc(s.hero.name)}"></label>
          <button class="btn btn-ghost" type="submit">Save</button>
        </form>
        <div class="field"><span>Difficulty</span>
          <div class="diff-switch">${Object.values(DIFFICULTIES).map(D => `<button class="btn ${D.id === diff ? 'btn-primary' : 'btn-ghost'}" data-diff="${D.id}">${D.icon} ${D.label}</button>`).join('')}</div>
        </div>
        <label class="field"><span>😴 Weekly rest day <small class="muted">(applies from the next day)</small></span>
          <select id="rest-day"><option value="">No rest day</option>${days.map((d, i) => `<option value="${i}" ${st.restDay === i ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
        ${pushSectionHTML()}
        <div class="field"><span>🔊 Sound</span>
          <div class="sound-settings">
            <label class="vol-row">Volume <input type="range" id="vol" min="0" max="100" step="5" value="${Math.round(Sound.prefs.volume * 100)}"><b id="vol-val">${Math.round(Sound.prefs.volume * 100)}%</b></label>
            <label class="switch"><input type="checkbox" id="snd-sfx" ${Sound.prefs.sfx ? 'checked' : ''}><span>Sound effects</span></label>
            <label class="switch"><input type="checkbox" id="snd-voice" ${Sound.prefs.voice ? 'checked' : ''}><span>Enemy talking blips</span></label>
          </div></div>
        <label class="switch field"><input type="checkbox" id="vibrate-on" ${Anime.vibrateOn ? 'checked' : ''}><span>📳 Vibrate on hits and crits <small class="muted">(Android phones)</small></span></label>
        <label class="switch field"><input type="checkbox" id="jump-battle" ${st.jumpToBattle !== false ? 'checked' : ''}><span>🏟️ Scroll up to the battle scene when I finish a quest</span></label>
        <label class="field"><span>💬 Enemy taunts</span>
          <select id="taunt-mode">${[['off', 'Off'], ['normal', 'Normal'], ['savage', 'Savage (harsh and personal)']].map(([v, l]) => `<option value="${v}" ${(st.taunts || 'normal') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <div class="field"><span>Real-life motivation</span><div><button class="btn btn-ghost" id="reasons-btn2">🎯 Edit reason, rewards & forfeit</button></div></div>
      `, { cls: 'card', open: false, elId: 'settings-card' })}
      ${fold('raid', '⚔️ Guild raid', raid.data ? `<span class="chip">${raidInfo().fallen ? 'Won' : `${Math.min(100, Math.round(raidInfo().dmg / raidInfo().hp * 100))}%`}</span>` : '', `<div id="raid-card">${raidHTML()}</div>`, { cls: 'card' })}
      ${fold('friends', '👥 Friends', friendsState.friends.length ? `<span class="chip">${friendsState.friends.length}</span>` : '', `<div id="friends-card">${friendsHTML()}</div>`, { cls: 'card' })}
      ${fold('cloud', '☁️ Cloud sync', ci.email ? '<span class="chip chip-ok">On</span>' : '<span class="chip">Off</span>', `<div id="cloud-card">${cloudCardHTML()}</div>`, { cls: 'card', open: !ci.email })}
      ${fold('backup', '🔄 Backup & sync codes', '', `
        <p class="muted">Your progress is saved in this browser. To move it to another device (or keep a backup), use a sync code or a backup file.</p>
        <div class="sync-grid">
          <div class="sync-box">
            <b>Sync code</b>
            <small>Copy on this device, paste on the other one.</small>
            <div class="btn-row"><button class="btn btn-primary btn-small" id="copy-code">📋 Copy sync code</button><button class="btn btn-ghost btn-small" id="paste-code">📥 Paste code</button></div>
          </div>
          <div class="sync-box">
            <b>Backup file</b>
            <small>Save a file you can load later or email to yourself.</small>
            <div class="btn-row"><button class="btn btn-primary btn-small" id="export-file">💾 Download backup</button><button class="btn btn-ghost btn-small" id="import-file">📂 Load backup</button></div>
            <input type="file" id="import-input" accept=".json,application/json" hidden>
          </div>
        </div>
      `, { cls: 'card', open: false, elId: 'sync-card' })}
      ${fold('install', '📲 App & data', '', `${installHTML()}<button class="btn btn-danger mt" id="reset-btn">Start over</button>`, { cls: 'card', open: false })}`;
    sectionize($('#tab-journey'), 'journey', 'habits', [
      { id: 'habits', icon: '📈', label: 'Habits', folds: ['habits', 'calendar'] },
      { id: 'progress', icon: '🗺️', label: 'Progress', folds: ['progress', 'road'] },
      { id: 'friends', icon: '👥', label: 'Friends', folds: ['raid', 'friends'] },
      { id: 'settings', icon: '⚙️', label: 'Settings', folds: ['settings', 'cloud', 'backup', 'install'] },
    ]);
    loadFriends();
    loadRaid();
  }

  /* ---------- friends: hero cards, friend codes and a weekly leaderboard ----------
     Your card holds only what friends may see. Cards from friends are untrusted: cleanCard() keeps known values only. */
  /* This week, Monday to Sunday, one letter a day: W won · M missed · R rest day · S sick day · T today, not won yet · - no data / not yet. */
  const WEEK_MARKS = 'WMRST-';
  function weekStats() {
    const s = Game.state, wk = Game.weekKey();
    let q = 0, w = 0;
    const days = Array(7).fill('-'), idx = (k) => (Game.keyToDate(k).getDay() + 6) % 7;
    for (const h of s.history) if (Game.weekKey(h.key) === wk) {
      q += h.done || 0; if (h.met) w++;
      days[idx(h.key)] = h.sick ? 'S' : h.rest && h.met ? 'R' : h.met ? 'W' : 'M';
    }
    if (s.day && Game.weekKey(s.day.key) === wk) {
      const p = Game.progress(); q += (p.workouts || 0) + (p.tasks || 0) + (p.recovery || 0); if (p.met) w++;
      days[idx(s.day.key)] = s.day.sick ? 'S' : p.met ? (s.day.rest ? 'R' : 'W') : 'T';
    }
    return { q, w, days: days.join('') };
  }
  function heroCardData() {
    const s = Game.state;
    if (!s || !s.hero) return null;
    const lv = Game.levelInfo(s.hero.totalXP).level, H = Game.hunterRank(lv), ws = weekStats(), L = s.look || {};
    const gear = {};
    for (const slot of Object.keys(SLOTS)) {
      const it = Game.equippedItem(slot);
      if (it) gear[slot] = { base: it.base || SLOTS[slot].bases.find(b => (it.name || '').split(' ').includes(b)) || SLOTS[slot].bases[0], tier: it.tier || 0, set: it.set || null, rarity: it.rarity, unique: it.unique || null, fx: (it.effects && it.effects[0] && it.effects[0].id) || null, name: it.name };
    }
    const ap = Game.activePet();
    return {
      v: 1, name: s.hero.name, level: lv, rank: H.rank, title: Game.rankFor(lv).title, diff: s.hero.difficulty,
      streak: s.hero.streak, best: s.hero.bestStreak, bosses: s.stats.bosses || 0, ach: Object.keys(s.achievements || {}).length,
      week: Game.weekKey(), wq: ws.q, ww: ws.w, days: ws.days,
      look: { hair: L.hair, hairColor: L.hairColor, skin: L.skin, eyes: L.eyes, eyeShape: L.eyeShape, body: L.body, beard: L.beard, glasses: L.glasses, scarf: L.scarf, cape: L.cape },
      gear, pet: ap ? { id: ap.id, lv: ap.level, acc: ap.acc || null } : null,
      tower: s.sys.tower.floor,
    };
  }
  function cleanCard(c) {
    c = c && typeof c === 'object' ? c : {};
    const num = (v, max) => Math.max(0, Math.min(max, Math.floor(+v || 0)));
    const L = c.look && typeof c.look === 'object' ? c.look : {};
    const look = {
      hair: num(L.hair, LOOKS.hairStyles.length - 1), hairColor: num(L.hairColor, LOOKS.hairColors.length - 1), skin: num(L.skin, LOOKS.skins.length - 1),
      eyes: LOOKS.eyes.includes(L.eyes) ? L.eyes : 'blue', eyeShape: num(L.eyeShape, LOOKS.eyeShapes.length - 1), body: num(L.body, LOOKS.bodies.length - 1),
      beard: num(L.beard, LOOKS.beards.length - 1), glasses: num(L.glasses, LOOKS.glasses.length - 1),
      scarf: LOOKS.scarves.includes(L.scarf) ? L.scarf : LOOKS.scarves[0], cape: LOOKS.capes.some(x => x.id === L.cape) ? L.cape : null,
    };
    const gear = {};
    for (const slot of Object.keys(SLOTS)) {
      const g = c.gear && c.gear[slot];
      if (!g || typeof g !== 'object') continue;
      const set = GEAR_SETS[g.set] ? g.set : null;
      gear[slot] = {
        slot, set, base: set ? GEAR_SETS[set].pieces[slot] : SLOTS[slot].bases.includes(g.base) ? g.base : SLOTS[slot].bases[0],
        tier: num(g.tier, MATERIALS.length - 1), rarity: RARITIES[g.rarity] ? g.rarity : 'common', unique: UNIQUES[g.unique] ? g.unique : null,
        effects: EFFECTS[g.fx] ? [{ id: g.fx, value: 0 }] : [], name: String(g.name || '').slice(0, 60),
      };
    }
    const pet = c.pet && PETS[c.pet.id] ? { id: c.pet.id, lv: Math.max(1, num(c.pet.lv, PET_MAX_LEVEL)), acc: PetArt.ACC[c.pet.acc] ? c.pet.acc : null } : null;
    const rank = HUNTER_RANKS.find(h => h.rank === c.rank) || HUNTER_RANKS[0];
    const thisWeek = c.week === Game.weekKey();
    return {
      name: String(c.name || 'Hero').slice(0, 20), level: Math.max(1, num(c.level, 999)), rank, title: String(c.title || '').slice(0, 24),
      diff: DIFFICULTIES[c.diff] ? c.diff : 'beginner', streak: num(c.streak, 99999), best: num(c.best, 99999), bosses: num(c.bosses, 99999), ach: num(c.ach, 999),
      wq: thisWeek ? num(c.wq, 9999) : 0, ww: thisWeek ? num(c.ww, 7) : 0, look, gear, pet, tower: num(c.tower, 9999),
      days: thisWeek && typeof c.days === 'string' ? [...c.days.slice(0, 7).padEnd(7, '-')].map(ch => (WEEK_MARKS.includes(ch) ? ch : '-')).join('') : '-------',
    };
  }
  const DAY_MARK = { W: ['won', '✓', 'Won'], M: ['missed', '✕', 'Missed'], R: ['rest', 'z', 'Rest day'], S: ['sick', '+', 'Sick day'], T: ['today', '', 'Today, not won yet'], '-': ['none', '', 'No data yet'] };
  function weekRow(days, big = false) {
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return `<span class="fr-week ${big ? 'big' : ''}" aria-label="This week">${[...days].map((d, i) => { const [cls, sym, label] = DAY_MARK[d] || DAY_MARK['-']; return `<i class="fw ${cls}" title="${names[i]}: ${label}"><em>${names[i][0]}</em>${sym}</i>`; }).join('')}</span>`;
  }
  const rankBadge = (H, cls = '') => `<span class="hunter-badge rank-${H.rank} ${cls}" style="--rc:${H.color}" title="${esc(H.title)}">${H.rank}</span>`;
  function cardHero(c) {
    const look = { ...c.look, pet: c.pet ? c.pet.id : null };
    const pets = c.pet ? { [c.pet.id]: { status: 'hatched', level: c.pet.lv, acc: c.pet.acc } } : {};
    return Art.hero({ look, pets }, c.level, { gear: c.gear });
  }

  /* Friends come from the cloud, or from a demo list in the preview build (window.QUESTFIT_FRIENDS_DEMO). */
  const Social = {
    demo: () => window.QUESTFIT_FRIENDS_DEMO || null,
    ready: () => !!Social.demo() || !!Cloud.user(),
    async list() {
      const d = Social.demo();
      if (d) return { me: { user_id: 'me', friend_code: d.code, card: heroCardData() }, friends: d.friends };
      await Cloud.publishCard(heroCardData());
      return Cloud.friendsList();
    },
    async add(code) { const d = Social.demo(); if (d) return d.add(code); return Cloud.addFriend(code); },
    async remove(id) { const d = Social.demo(); if (d) return d.remove(id); return Cloud.removeFriend(id); },
  };
  const friendsState = { loading: false, error: '', me: null, friends: [], at: 0 };
  async function loadFriends(force = false) {
    if (!Social.ready() || friendsState.loading) return;
    if (!force && friendsState.at && Date.now() - friendsState.at < 60000) return;
    friendsState.loading = true; friendsState.error = ''; renderFriends();
    try { const r = await Social.list(); friendsState.me = r.me; friendsState.friends = r.friends; friendsState.at = Date.now(); }
    catch (e) { friendsState.error = /qf_profiles|relation|schema cache|function/i.test(e.message) ? 'Friends are not switched on in the cloud yet.' : e.message; }
    finally { friendsState.loading = false; renderFriends(); }
  }
  /* ---------- guild raid ---------- */
  const Raid = {
    demo: () => window.QUESTFIT_RAID_DEMO || null,
    ready: () => !!Raid.demo() || !!Cloud.user(),
    state: () => Raid.demo() ? Promise.resolve(Raid.demo().state()) : Cloud.raidState(Game.weekKey()),
    create: (name) => Raid.demo() ? Promise.resolve(Raid.demo().create(name)) : Cloud.raidCreate(name, heroCardData()),
    join: (code) => Raid.demo() ? Promise.resolve(Raid.demo().join(code)) : Cloud.raidJoin(code, heroCardData()),
    leave: () => Raid.demo() ? Promise.resolve(Raid.demo().leave()) : Cloud.raidLeave(),
    report: () => Raid.demo() ? Promise.resolve() : Cloud.raidReport(Game.weekKey(), Game.raidShare(), heroCardData()),
  };
  const raid = { loading: false, error: '', data: null, at: 0, sent: '', timer: null };
  async function loadRaid(force = false) {
    if (!Raid.ready() || raid.loading) return;
    if (!force && raid.at && Date.now() - raid.at < 60000) return;
    raid.loading = true; raid.error = ''; renderRaid();
    try {
      let data = await Raid.state();
      if (data) { await Raid.report(); data = await Raid.state(); }
      raid.data = data;
    } catch (e) { raid.error = /qf_raid|relation|schema cache|function/i.test(e.message) ? 'Raids are not switched on in the cloud yet.' : e.message; }
    // The time is stamped also after a failure, so the redraw below can't start another try right away.
    finally { raid.loading = false; raid.at = Date.now(); if (!$('#app').hidden) renderAll(); }
  }
  /* After quests: send your new number a little later (they often come in bursts). */
  function scheduleRaid() {
    if (!raid.data || Raid.demo()) return;
    const now = `${Game.weekKey()}:${Game.raidShare()}`;
    if (now === raid.sent) return;
    clearTimeout(raid.timer);
    raid.timer = setTimeout(() => Raid.report().then(() => { raid.sent = now; raid.at = 0; }).catch(() => {}), 8000);
  }
  /* The raid as it stands: who is in, how much damage, and whether this or last week's boss can be looted. */
  function raidInfo() {
    const g = raid.data;
    if (!g) return null;
    const week = Game.weekKey(), prev = (() => { const d = Game.keyToDate(week); d.setDate(d.getDate() - 7); return Game.todayKey(d); })();
    const bossFor = (wk) => RAID.bosses[Math.round(Game.keyToDate(wk).getTime() / 6048e5) % RAID.bosses.length];
    const members = (g.members || []).map(m => ({ me: !!m.me, c: cleanCard(m.card), joined: String(m.joined || ''), share: Math.max(0, Math.min(150, m.me && !Raid.demo() ? Game.raidShare() : +m.share || 0)), last: Math.max(0, Math.min(150, +m.last || 0)) }));
    // Players who join late in a week add damage but no HP, so a newcomer can't revive a fallen boss.
    const hpFor = (wk) => { const d = Game.keyToDate(wk); d.setDate(d.getDate() + 2); const by = Game.todayKey(d); return Math.max(RAID.minMembers, members.filter(m => m.joined <= by).length) * RAID.perMember; };
    const sum = (k) => members.reduce((n, m) => n + m[k], 0);
    const hp = hpFor(week), dmg = sum('share'), active = members.length >= RAID.minMembers, me = members.find(m => m.me) || { share: 0, last: 0 };
    const fallen = active && dmg >= hp;
    const lastFallen = active && sum('last') >= hpFor(prev);
    const claim = fallen && me.share > 0 && !Game.raidClaimed(week) ? { week, name: bossFor(week).name }
      : lastFallen && me.last > 0 && !Game.raidClaimed(prev) ? { week: prev, name: bossFor(prev).name } : null;
    return { name: String(g.name || 'Guild').slice(0, 24), code: String(g.code || '').slice(0, 12), members, boss: bossFor(week), hp, dmg, active, fallen, claim, claimed: Game.raidClaimed(week) };
  }
  function raidHTML() {
    if (!Raid.ready()) return `<p class="muted">Fight one big boss together every week. Raids need cloud sync, so everyone has an account.</p>
      <button type="button" class="btn btn-primary" data-sec-go="cloud">☁️ Log in to cloud sync</button>`;
    const R = raidInfo(), err = raid.error ? `<p class="fr-error">⚠️ ${esc(raid.error)}</p>` : '';
    if (!R) return `${err}${raid.loading ? '<p class="muted">Loading…</p>' : `<p class="muted">Make a guild and send the code to your brother or friends (up to ${RAID.maxMembers}), or join theirs. Together you fight one boss each week.</p>
      <form class="fr-add" id="raid-join"><input name="code" maxlength="12" placeholder="Guild code, e.g. GD-7K2M9P" autocomplete="off" autocapitalize="characters" aria-label="Guild code" required><button class="btn btn-primary btn-small" type="submit">Join</button></form>
      <form class="fr-add" id="raid-create"><input name="name" maxlength="24" placeholder="Name your own guild" autocomplete="off" aria-label="Guild name" required><button class="btn btn-ghost btn-small" type="submit">Create</button></form>
      <p class="muted tiny">Guild members see your name, level, rank, streak, look, gear and how much of your weekly goal you've done. Never your tasks or notes.</p>`}`;
    const left = Math.max(0, R.hp - R.dmg), days = Game.daysLeftInWeek();
    return `${err}
      <div class="raid-boss ${R.fallen ? 'down' : ''}">
        <div class="raid-art">${Art.enemy(R.boss.tier, { sleeping: R.fallen })}</div>
        <b class="raid-name">${esc(R.boss.name)}</b>
        <div class="raid-hp"><div class="fill" style="width:${(left / R.hp * 100).toFixed(1)}%"></div><span>${R.fallen ? 'DEFEATED!' : `${left} / ${R.hp} HP`}</span></div>
        <small>${!R.active ? 'Invite at least one more player to start the raid.' : R.fallen ? 'Your guild brought it down. A new boss arrives Monday.' : `${days} day${days > 1 ? 's' : ''} left · every quest you do hurts it`}</small>
        ${R.claim ? `<button type="button" class="btn btn-primary btn-block" id="raid-claim">🎁 Claim raid loot</button>` : R.claimed ? '<small>✓ Loot claimed</small>' : ''}
      </div>
      <ul class="raid-members">${R.members.map(m => `<li class="${m.me ? 'me' : ''}"><span class="fr-face">${Art.lookThumb(m.c.look, {}, 'face')}</span>
        <span class="raid-who"><b>${rankBadge(m.c.rank, 'small')}<span>${esc(m.c.name)}</span>${m.me ? '<small>(you)</small>' : ''}</b><span class="bar"><span class="fill" style="width:${Math.round(m.share / 1.5)}%"></span><i></i></span></span>
        <span class="raid-share"><b>${m.share}%</b><small>of goal</small></span></li>`).join('')}</ul>
      <div class="fr-code"><div><small>${esc(R.name)} · guild code</small><b>${esc(R.code)}</b></div><button type="button" class="btn btn-ghost btn-small" id="raid-copy">📋 Copy</button></div>
      <p class="muted tiny">Damage is how much of your own weekly goal you've done (up to 150%), so every difficulty counts the same. If the boss survives, nothing is lost.</p>
      <div class="raid-foot"><button type="button" class="link-btn" id="raid-refresh">${raid.loading ? 'Loading…' : '🔄 Refresh'}</button><button type="button" class="link-btn" id="raid-leave">Leave guild</button></div>`;
  }
  function renderRaid() { const el = document.getElementById('raid-card'); if (el) el.innerHTML = raidHTML(); }
  async function raidAction(run, ok) {
    try { await run(); Sound.play('buy'); if (ok) toast(ok); raid.data = null; await loadRaid(true); }
    catch (e) { Sound.play('error'); raid.error = /qf_raid|schema cache/i.test(e.message) ? 'Raids are not switched on in the cloud yet.' : e.message; renderRaid(); }
  }
  function friendsHTML() {
    if (!Social.ready()) {
      return `<p class="muted">Add friends with a friend code and see who does the most quests this week. Friends need cloud sync, so everyone has an account.</p>
        <button type="button" class="btn btn-primary" data-sec-go="cloud">☁️ Log in to cloud sync</button>`;
    }
    const F = friendsState, mine = heroCardData(), meCard = cleanCard(mine);
    const code = F.me && F.me.friend_code;
    const rows = [{ id: 'me', c: meCard, me: true }, ...F.friends.map(f => ({ id: f.user_id, c: cleanCard(f.card) }))]
      .sort((a, b) => b.c.wq - a.c.wq || b.c.ww - a.c.ww || b.c.level - a.c.level);
    const medal = ['🥇', '🥈', '🥉'];
    const board = rows.map((r, i) => `<button type="button" class="fr-row ${r.me ? 'me' : ''}" data-friend="${esc(r.id)}">
        <span class="fr-place">${i < 3 && rows.length > 1 ? medal[i] : i + 1}</span>
        <span class="fr-face">${Art.lookThumb(r.c.look, {}, 'face')}</span>
        <span class="fr-who"><b class="fr-name">${rankBadge(r.c.rank, 'small')}<span>${esc(r.c.name)}</span>${r.me ? '<small>(you)</small>' : ''}</b><small>Lv ${r.c.level} · 🔥 ${r.c.streak} day streak${r.c.tower ? ` · 🗼 ${r.c.tower}` : ''}</small></span>
        <span class="fr-score"><b>${r.c.wq}</b><small>quests</small></span>
        ${weekRow(r.c.days)}
      </button>`).join('');
    return `
      <div class="fr-code">
        <div><small>Your friend code</small><b>${code ? esc(code) : F.loading ? '…' : '—'}</b></div>
        ${code ? `<button type="button" class="btn btn-ghost btn-small" id="fr-copy">📋 Copy</button>` : ''}
      </div>
      <form class="fr-add" id="fr-add"><input name="code" maxlength="12" placeholder="Friend's code, e.g. QF-7K2M9P" autocomplete="off" autocapitalize="characters" aria-label="Friend's code"><button class="btn btn-primary btn-small" type="submit">Add friend</button></form>
      ${F.error ? `<p class="fr-error">⚠️ ${esc(F.error)}</p>` : ''}
      <div class="fr-head"><h3>🏆 This week</h3><button type="button" class="link-btn" id="fr-refresh">${F.loading ? 'Loading…' : '🔄 Refresh'}</button></div>
      <div class="fr-board">${board}</div>
      ${F.friends.length ? '' : '<p class="muted tiny">No friends yet. Send someone your code, or add theirs above.</p>'}
      <p class="fr-legend"><span><i class="fw won">✓</i> Won</span><span><i class="fw missed">✕</i> Missed</span><span><i class="fw rest">z</i> Rest</span><span><i class="fw sick">+</i> Sick</span><span><i class="fw today"></i> Today</span></p>
      <p class="muted tiny">Ranked by quests done this week (it resets every Monday). Friends see your name, level, rank, streak, this week's quests, your look and gear. Never your reason, rewards, forfeit, notes or tasks.</p>`;
  }
  function renderFriends() { const el = document.getElementById('friends-card'); if (el) el.innerHTML = friendsHTML(); }
  function friendModal(id) {
    const me = id === 'me', f = me ? null : friendsState.friends.find(x => x.user_id === id);
    if (!me && !f) return;
    const c = cleanCard(me ? heroCardData() : f.card);
    const gear = Object.values(c.gear).map(g => `<li><span class="ci-pic">${Art.item(g)}</span><span><b style="color:${RARITIES[g.rarity].color}">${esc(g.name || g.base)}</b><small>${RARITIES[g.rarity].label}${g.set ? ` · ${esc(GEAR_SETS[g.set].name)}` : ''}</small></span></li>`).join('');
    const m = modal(`<div class="sys-msg fr-card">
        <div class="fr-card-hero">${cardHero(c)}</div>
        <h2 class="sys-title">${rankBadge(c.rank)}${esc(c.name)}</h2>
        <p class="ci-sub">${esc(c.rank.title)}${c.title ? ` · ${esc(c.title)}` : ''} · ${esc(DIFFICULTIES[c.diff].label)}</p>
        <h3 class="ci-h">This week</h3>${weekRow(c.days, true)}
        <div class="fr-stats">
          <div><b>${c.level}</b><small>Level</small></div><div><b>${c.wq}</b><small>Quests this week</small></div>
          <div><b>🔥 ${c.streak}</b><small>Streak (best ${c.best})</small></div><div><b>${c.bosses}</b><small>Bosses beaten</small></div>
        </div>
        ${gear ? `<h3 class="ci-h">Gear</h3><ul class="fr-gear">${gear}</ul>` : '<p class="muted">No gear equipped.</p>'}
        ${c.pet ? `<p class="muted">🐾 Pet: ${esc(PETS[c.pet.id].name)} · Lv ${c.pet.lv}</p>` : ''}
      </div>
      <div class="modal-actions">${me ? '' : '<button class="btn btn-ghost" id="fr-remove">Remove friend</button>'}<button class="btn btn-primary" data-close>Close</button></div>`, { sys: me ? 'YOUR HERO CARD' : 'HUNTER PROFILE', cls: 'sys-window crate-info-window' });
    const rm = m.root.querySelector('#fr-remove');
    if (rm) rm.addEventListener('click', async () => {
      if (rm.dataset.sure !== '1') { rm.dataset.sure = '1'; rm.textContent = `Yes, remove ${c.name}`; rm.classList.add('btn-danger'); return; }
      try { await Social.remove(id); m.close(); toast(`${c.name} removed from your friends`); friendsState.at = 0; loadFriends(true); }
      catch (e) { toast(`⚠️ ${e.message}`); }
    });
  }
  document.addEventListener('click', async (e) => {
    const row = e.target.closest('[data-friend]');
    if (row) { Sound.play('click'); friendModal(row.dataset.friend); return; }
    if (e.target.closest('#fr-refresh')) { loadFriends(true); return; }
    if (e.target.closest('#raid-refresh')) { loadRaid(true); return; }
    if (e.target.closest('#raid-copy')) {
      const code = (raidInfo() || {}).code;
      try { await navigator.clipboard.writeText(code); toast('📋 Guild code copied'); } catch { toast(`Guild code: ${code}`); }
      return;
    }
    if (e.target.closest('#raid-claim')) {
      const R = raidInfo();
      if (R && R.claim) { const ev = Game.claimRaid(R.claim.week, R.claim.name); renderAll(); handleEvents(ev); }
      return;
    }
    if (e.target.closest('#raid-leave')) { if (confirm('Leave this guild? Your damage this week goes with you.')) raidAction(() => Raid.leave(), 'You left the guild'); return; }
    if (e.target.closest('#fr-copy')) {
      const code = friendsState.me && friendsState.me.friend_code;
      try { await navigator.clipboard.writeText(code); toast('📋 Friend code copied'); } catch { toast(`Your code: ${code}`); }
      return;
    }
    const go = e.target.closest('[data-sec-go]');
    if (go) { openFold(go.dataset.secGo); renderAll(); }
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'raid-join' && e.target.id !== 'raid-create') return;
    e.preventDefault();
    const value = e.target.querySelector('input').value.trim();
    if (!value) return;
    e.target.querySelector('button').disabled = true;
    if (e.target.id === 'raid-join') raidAction(() => Raid.join(value), '🤝 You joined the guild');
    else raidAction(() => Raid.create(value), '🏰 Guild created. Send the code to your friends!');
  });
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'fr-add') return;
    e.preventDefault();
    const input = e.target.querySelector('input'), code = input.value.trim().toUpperCase();
    if (!code) return;
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try { await Social.add(code); Sound.play('buy'); toast('🤝 Friend added!'); input.value = ''; await loadFriends(true); }
    catch (err) { Sound.play('error'); friendsState.error = /no hero|not found/i.test(err.message) ? 'No hero has that code. Check it and try again.' : err.message; renderFriends(); }
    finally { btn.disabled = false; }
  });

  /* ---------- cloud sync ---------- */
  const CLOUD_SQL = `create table public.saves (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;
create policy "read own save" on public.saves for select using (auth.uid() = user_id);
create policy "insert own save" on public.saves for insert with check (auth.uid() = user_id);
create policy "update own save" on public.saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.saves from anon;
grant select, insert, update on public.saves to authenticated;`;
  function timeAgo(ms) {
    if (!ms) return 'never';
    const s = Math.round((Date.now() - ms) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.round(s / 60)} min ago`;
    if (s < 86400) return `${Math.round(s / 3600)} h ago`;
    return new Date(ms).toLocaleDateString();
  }
  function cloudStatusText(ci) {
    if (ci.status === 'syncing') return '🔄 Syncing…';
    if (ci.status === 'error') return `⚠️ ${esc(ci.error)}`;
    if (ci.status === 'synced') return `✅ Synced ${timeAgo(ci.lastSync)}`;
    return '';
  }
  function cloudCardHTML() {
    const ci = Cloud.info();
    const head = '';
    if (!ci.configured) {
      return `${head}
        <p class="muted">Keep your phone and computer in sync automatically. It uses a free <b>Supabase</b> database that you create once (about 5 minutes).</p>
        <details class="help-sec cloud-setup"><summary>📋 How to set it up</summary>
          <ol class="setup-steps">
            <li>Go to <b>supabase.com</b>, create a free account and click <b>New project</b>. Pick any name and password and the region closest to you.</li>
            <li>Open <b>SQL Editor</b> → <b>New query</b>, paste this code and click <b>Run</b>:
              <textarea class="code-box" readonly rows="6">${esc(CLOUD_SQL)}</textarea>
              <button type="button" class="btn btn-ghost btn-small" id="copy-sql">📋 Copy code</button></li>
            <li>Optional but easier: <b>Authentication</b> → <b>Sign In / Providers</b> → <b>Email</b>, turn off <b>Confirm email</b>.</li>
            <li>Open <b>Project Settings</b> → <b>API</b> (or "Data API" / "API Keys"). Copy the <b>Project URL</b> and the <b>anon public</b> key and paste them below.</li>
            <li>Do the same on your other device, then log in with the same email and password on both.</li>
          </ol>
        </details>
        <form id="cloud-config-form" class="cloud-form" autocomplete="off">
          <label class="field"><span>Project URL</span><input name="url" placeholder="https://xxxx.supabase.co" inputmode="url"></label>
          <label class="field"><span>anon public key</span><input name="anonKey" placeholder="eyJhbGciOi…"></label>
          <button class="btn btn-primary" type="submit">Save & continue</button>
        </form>`;
    }
    if (!ci.email) {
      return `${head}
        <p class="muted">Log in on every device with the same email and password. Your progress then syncs automatically.</p>
        <form id="cloud-login-form" class="cloud-form" autocomplete="on">
          <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
          <label class="field"><span>Password <small class="muted">(at least 6 characters)</small></span><input name="password" type="password" minlength="6" autocomplete="current-password" required></label>
          <div class="btn-row"><button class="btn btn-primary" type="submit" name="act" value="in">Log in</button><button class="btn btn-ghost" type="submit" name="act" value="up">Create account</button></div>
        </form>
        <p class="tiny cloud-status" id="cloud-status">${cloudStatusText(ci)}</p>
        <p class="muted tiny">Use the email and password from the app, not a login link from the Supabase website. Project: ${esc(ci.host)}</p>
        ${ci.builtIn ? '' : '<button type="button" class="link-btn tiny" id="cloud-reset">Change Supabase project</button>'}`;
    }
    return `${head}
      <p>Logged in as <b>${esc(ci.email)}</b></p>
      <p class="cloud-status" id="cloud-status">${cloudStatusText(ci)}</p>
      <p class="muted tiny">Changes upload a few seconds after you make them, and the app checks for changes from your other device whenever you open it.</p>
      <p class="muted tiny">Project: ${esc(ci.host)}</p>
      <div class="btn-row"><button class="btn btn-primary btn-small" id="cloud-sync">🔄 Sync now</button><button class="btn btn-ghost btn-small" id="cloud-logout">Log out</button></div>`;
  }
  function renderCloudCard() {
    const c = document.getElementById('cloud-card'); if (c) c.innerHTML = cloudCardHTML();
    const chip = document.querySelector('[data-fold="cloud"] .fold-right');
    if (chip) chip.innerHTML = Cloud.info().email ? '<span class="chip chip-ok">On</span>' : '<span class="chip">Off</span>';
  }

  /* Both devices changed since the last sync: let the player pick which one to keep. */
  function cloudConflict(local, remote) {
    return new Promise((resolve) => {
      const sum = (s) => { const i = Game.levelInfo(s.hero.totalXP), n = s.stats ? s.stats.workouts + s.stats.tasks : 0; return `<b>Level ${i.level}</b><span>${(s.hero.totalXP || 0).toLocaleString()} XP · ${n} quest${n === 1 ? '' : 's'} done</span><small class="muted">Last change: ${s.meta && s.meta.updatedAt ? new Date(s.meta.updatedAt).toLocaleString() : 'unknown'}</small>`; };
      const md = modal(`
        <div class="modal-burst">☁️</div>
        <h2>Which progress do you want to keep?</h2>
        <p class="muted">This device and the cloud both have changes. Pick one: the other will be replaced.</p>
        <div class="conflict-grid">
          <button class="conflict-opt" data-keep="local"><span>📱 This device</span>${sum(local)}</button>
          <button class="conflict-opt" data-keep="cloud"><span>☁️ Cloud</span>${sum(remote)}</button>
        </div>`, { dismissable: false });
      md.root.querySelectorAll('[data-keep]').forEach(b => b.addEventListener('click', () => { md.close(); resolve(b.dataset.keep); }));
    });
  }
  function cloudApplied() {
    if ($('#app').hidden) { clearModals(); boot(); toast('☁️ Your progress was loaded from the cloud'); return; }
    const rep = Game.ensureToday();
    renderAll();
    toast('☁️ Updated with progress from your other device');
    if (rep) showReport(rep);
  }
  const LEAKED_NOTE = '⚠️ You are logged in, but this password is on a public list of leaked passwords. Avoid using it on other sites.';
  function cloudLoginModal() {
    const md = modal(`<div class="modal-burst">☁️</div><h2>Log in to cloud sync</h2>
      <form id="cloud-login-form2" class="cloud-form">
        <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="field"><span>Password</span><input name="password" type="password" autocomplete="current-password" required></label>
        <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" type="submit">Log in</button></div>
      </form>`);
    md.root.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try { const r = await Cloud.signIn(f.get('email'), f.get('password')); if (r.leaked) toast(LEAKED_NOTE, '', 9000); if (!Game.state) { Sound.play('error'); toast('No cloud progress found for this account yet.'); } }
      catch (err) { Sound.play('error'); toast(`❌ ${err.message}`); }
    });
  }

  function installHTML() {
    if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) return '<p class="muted">✅ You\'re using the installed app. It works offline too.</p>';
    if (installPrompt) return '<p class="muted">Put QuestFit on your home screen. It opens like a normal app and works offline.</p><button class="btn btn-primary" id="install-btn">📲 Install QuestFit</button>';
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (ios) return '<p class="muted">On iPhone/iPad: open this page in <b>Safari</b>, tap the <b>Share</b> button, then <b>Add to Home Screen</b>.</p>';
    return '<p class="muted">On Android (Chrome): open the browser menu <b>⋮</b> and tap <b>Install app</b> or <b>Add to Home screen</b>. On a computer, look for the install icon in the address bar. (Requires the online version, e.g. GitHub Pages.)</p>';
  }

  /* ================= modals & effects ================= */
  /* Pop-ups. Each one is its own layer: a window that opens on top of another hides it, and closing it brings the
     first one back. Nothing is ever thrown away unseen, so every onClose runs. */
  const layers = [];
  function modal(html, { onClose, dismissable = true, cls = '', sys = '' } = {}) {
    const root = document.createElement('div');
    root.className = 'modal-layer';
    const head = sys ? `<div class="sys-head"><span>[ SYSTEM ]</span><b>${sys}</b></div>` : '';
    root.innerHTML = `<div class="modal-backdrop"><div class="modal ${cls} ${sys ? 'sys-window' : ''}" role="dialog" aria-modal="true">${head}${html}</div></div>`;
    const turn = opening;   // the queued pop-up this window belongs to, if any
    opening = null;
    layers.push(root);
    $('#modal-root').appendChild(root);
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      root.remove();
      if (layers.includes(root)) layers.splice(layers.indexOf(root), 1);
      // Even if onClose fails, the next pop-up must get its turn.
      try { if (onClose) onClose(); } finally { if (turn) endTurn(turn); else nextModal(); }
    };
    if (dismissable) root.querySelector('.modal-backdrop').addEventListener('click', (e) => { if (e.target.classList.contains('modal-backdrop')) close(); });
    root.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
    return { root, close };
  }
  /* Pop-ups that come by themselves (loot, level up, reports) wait in line: one at a time, after the fight
     animation, and never on top of a window that's already open. */
  const queue = [];
  let current = null, opening = null;
  function enqueueModal(fn) { queue.push(fn); nextModal(); }
  function nextModal() {
    if (current || layers.length || !queue.length) return;
    const turn = current = {};
    Arena.whenIdle().then(() => {
      if (current !== turn) return;
      if (layers.length) { current = null; return; }   // you opened a window meanwhile: go on when it closes
      opening = turn;
      try { queue.shift()(() => endTurn(turn)); }
      catch (e) { console.error(e); endTurn(turn); }
      finally { opening = null; }
    });
  }
  function endTurn(turn) { if (current === turn) { current = null; nextModal(); } }
  function clearModals() { layers.length = 0; queue.length = 0; current = null; $('#modal-root').innerHTML = ''; }

  function toast(text, cls = '', ms = 2600) {
    const el = document.createElement('div');
    el.className = `toast ${cls}`;
    el.style.setProperty('--ms', ms + 'ms');
    if (typeof text === 'string') el.textContent = text; else el.appendChild(text);
    const root = $('#toast-root');
    root.appendChild(el);
    while (root.children.length > 3) root.firstElementChild.remove();
    setTimeout(() => el.remove(), ms);
  }
  /* One combined popup instead of a stack of separate ones. */
  function rewardToast(lines) {
    const el = document.createElement('div');
    el.className = 'reward-toast-inner';
    el.innerHTML = `<div class="sys-mini">[ SYSTEM ] QUEST COMPLETE</div><ul>${lines.map(l => `<li>${l}</li>`).join('')}</ul>`;
    toast(el, 'reward-toast', 3200 + lines.length * 700);
  }
  function achievementToast(a) {
    const el = document.createElement('div');
    el.className = 'ach-toast-inner';
    el.innerHTML = `<span class="ach-toast-icon">${a.icon}</span><span><small>Achievement unlocked!</small><b>${esc(a.name)}</b><em>${esc(a.desc)}</em></span>`;
    toast(el, 'ach-toast', 4000);
  }
  function floatText(anchor, text, cls, dy = 0) {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = `float-text ${cls || ''}`;
    el.textContent = text;
    el.style.left = `${Math.min(window.innerWidth - 40, Math.max(40, r.left + r.width / 2))}px`;
    el.style.top = `${r.top + window.scrollY + dy}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }
  /* Check-off: the tick draws itself and a ring of pixel sparks pops out. */
  function checkBurst(check) {
    if (!check) return;
    check.innerHTML = '<svg viewBox="0 0 24 24" class="tick"><path d="M5 12.5 L10 17.5 L19 7"/></svg>';
    if (reduceMotion()) return;
    const r = check.getBoundingClientRect();
    const colors = ['#3ee07a', '#ffc93c', '#bff4ff', '#ff8a1e'];
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('div');
      p.className = 'spark-px';
      p.style.left = r.left + r.width / 2 + 'px'; p.style.top = r.top + r.height / 2 + 'px';
      p.style.background = colors[i % colors.length];
      document.body.appendChild(p);
      const ang = (i / 10) * Math.PI * 2, dist = 26 + Math.random() * 18;
      p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px)) scale(.4)`, opacity: 0 }],
        { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }).onfinish = () => p.remove();
    }
  }
  function animate(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  function lootBlock(it) {
    const R = RARITIES[it.rarity];
    return `<div class="loot rarity-${it.rarity}">
      <div class="loot-art">${Art.item(it)}</div>
      <div class="loot-name" style="color:${R.color}">${esc(it.name)}</div>
      <div class="loot-meta">${R.label} ${SLOTS[it.slot].label} · +${it.bonus}% XP</div>
      ${effectsList(it)}
    </div>`;
  }
  /* Evolution cutscene: the old form glows white, flashes, and the new form appears. */
  function petEvolveModal(ev) {
    enqueueModal((done) => {
      const P = PETS[ev.id], from = P.forms[ev.level >= 10 ? 1 : 0], to = P.forms[ev.level >= 10 ? 2 : 1];
      const acc = Game.state.pets[ev.id].acc, custom = Game.state.pets[ev.id].name;
      Sound.play('charge', 2);
      const m = modal(`<div class="evo-stage">
          <div class="evo-old">${petArt(ev.id, ev.level - 1, { acc })}</div>
          <div class="evo-new">${petArt(ev.id, ev.level, { acc })}</div>
          <div class="evo-flash"></div>
        </div>
        <h2 class="pixel">EVOLUTION!</h2>
        <p class="evo-text">${custom ? `<b>${esc(custom)}</b>` : `Your <b>${esc(from)}</b>`} evolved into <b>${esc(to)}</b>!</p>
        <p class="muted">Bonus now: ${P.bonusText(ev.level)}</p>
        <div class="modal-actions"><button class="btn btn-primary" data-close>Amazing!</button></div>`, { onClose: () => { renderAll(); done(); }, sys: 'EVOLUTION', cls: 'evo-window' });
      setTimeout(() => { if (!m.root.isConnected) return; Sound.play('reveal', ev.level >= 10 ? 'legendary' : 'epic'); Anime.impact(); Anime.vibrate([60, 40, 140]); }, 1600);
    });
  }
  function renamePetModal(id) {
    const m = modal(`<h2>Rename your pet</h2>
      <div class="pet-art big center-art">${petArt(id, Game.state.pets[id].level, { acc: Game.state.pets[id].acc })}</div>
      <label class="field"><span>Name</span><input id="pet-rename-input" maxlength="16" value="${esc(Game.state.pets[id].name || '')}" placeholder="${esc(Game.petForm(id, Game.state.pets[id].level))}"></label>
      <div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" id="pet-rename-save">Save</button></div>`);
    m.root.querySelector('#pet-rename-save').addEventListener('click', () => { Game.renamePet(id, m.root.querySelector('#pet-rename-input').value); m.close(); renderAll(); toast('🐾 Name saved'); });
  }

  /* Loot reveal: the chest shakes, a beam in the rarity's color shoots up and the card flips over.
     Legendary gets a slow build-up and a gold flash; set pieces get a SET PIECE banner. */
  function revealBlock(it, burst) {
    let setBanner = '';
    if (it.set && GEAR_SETS[it.set]) {
      const G = GEAR_SETS[it.set];
      const found = new Set(Game.state.inventory.filter(i => i.set === it.set).map(i => i.slot)).size;
      setBanner = `<div class="set-banner">${G.icon} SET PIECE · ${esc(G.name)} <b>${found}/5</b></div>`;
    }
    return `<div class="reveal r-${it.rarity} charging" title="Tap to open">
      <div class="reveal-beam"></div>
      <div class="reveal-rays"></div>
      <div class="reveal-orb">${burst}</div>
      <div class="reveal-card">${setBanner}${lootBlock(it)}</div>
    </div>`;
  }
  function runReveal(root, it) {
    const st = root.querySelector('.reveal'), modalEl = root.querySelector('.modal');
    if (!st) return;
    modalEl.classList.add('revealing');
    const legendary = it.rarity === 'legendary';
    let opened = false;
    const open = () => {
      if (opened || !st.isConnected) return;
      opened = true;
      st.classList.remove('charging'); st.classList.add('open');
      modalEl.classList.remove('revealing');
      Sound.play('reveal', it.rarity);
      if (legendary || it.set) { Anime.impact(); Anime.vibrate([60, 40, 140]); }
      if (legendary && !reduceMotion()) {
        const f = document.createElement('div'); f.className = 'gold-flash'; document.body.appendChild(f);
        setTimeout(() => f.remove(), 1300);
        Anime.speedLines(null, 'rgba(255,201,60,.95)');
      } else if (it.rarity === 'epic') Anime.vibrate(40);
    };
    if (reduceMotion()) { open(); return; }
    Sound.play('charge', legendary ? 2 : 1);
    st.addEventListener('click', open);
    setTimeout(open, legendary ? 1500 : it.rarity === 'epic' ? 1100 : 750);
  }
  /* Loot popup with an Equip button when the new item isn't auto-equipped. */
  function lootModal({ burst, title, intro, item, autoEquip, extra = '', sound, sys = 'LOOT ACQUIRED', onShow }) {
    enqueueModal((done) => {
      if (sound) Sound.play(sound);
      if (onShow) onShow();
      const cur = item ? Game.equippedItem(item.slot) : null;
      const showEquip = item && !autoEquip && cur?.id !== item.id;
      const better = showEquip && cur && item.bonus > cur.bonus;
      const m = modal(`
        ${item ? '' : `<div class="modal-burst">${burst}</div>`}
        <h2>${title}</h2>
        ${extra}
        ${intro ? `<p>${intro}</p>` : ''}
        ${item ? revealBlock(item, burst) : ''}
        ${item && autoEquip ? '<p class="muted">Equipped automatically — check out your new look!</p>' : showEquip && cur ? `<p class="muted">Currently wearing: ${esc(cur.name)} (+${cur.bonus}%)</p>` : ''}
        <div class="modal-actions">
          ${showEquip ? `<button class="btn ${better ? 'btn-primary' : 'btn-ghost'}" id="loot-equip">Equip${better ? ' (better!)' : ''}</button>` : ''}
          <button class="btn ${!showEquip || !better ? 'btn-primary' : 'btn-ghost'}" data-close>Awesome</button>
        </div>`, { onClose: () => { renderAll(); done(); }, sys });
      if (item) runReveal(m.root, item);
      const eqBtn = m.root.querySelector('#loot-equip');
      if (eqBtn) eqBtn.addEventListener('click', () => { Sound.play('loot'); handleEvents(Game.equip(item.id)); m.close(); });
    });
  }

  function handleEvents(events, anchor) {
    const summary = [], achs = [];
    for (const ev of events || []) {
      if (systemEvent(ev, summary)) continue;
      if (ev.type === 'xp') {
        floatText(anchor, `${ev.crit ? '💥 ' : ''}+${ev.amount} XP`, ev.crit ? 'xp crit' : 'xp');
        setTimeout(() => floatText(anchor, `+${ev.gold} 🪙`, 'gold-float', 26), 150);
        if (ev.gold) setTimeout(() => flyCoins(anchor, ev.gold), 250);
        animate($('#hero-art'), 'attack');
        lastActivity = Date.now();
        const willDefeat = events.some(e => e.type === 'defeat');
        (Game.state.day.sick ? Arena.heal() : Arena.attack({ damage: ev.damage, foeHit: ev.foeHit, crit: ev.crit, combo: ev.combo })).then(() => {
          if (willDefeat || Game.state.day.sick) return;
          const p = Game.progress();
          speak(ev.crit ? 'crit' : ev.combo >= 3 ? 'combo' : p.pct >= 0.66 ? 'nervous' : 'hit');
        });
        if (ev.healed) setTimeout(() => floatText($('#hero-art'), `+${ev.healed} HP`, 'heal'), 300);
        const ap = Game.activePet();
        if (ap && Math.random() < 0.2) setTimeout(() => Arena.petSay(Taunts.petLine(ap.id, 'cheer', { name: Game.state.hero.name })), 900);
        if (ev.speed) summary.push('⚡ Speed bonus: +25% XP');
        if (ev.secondWind) summary.push('🌬️ Second Wind: ×1.5 XP, double damage');
        if (ev.crit) { Sound.play('crit'); summary.push(ev.critMult === 3 ? '🪓 Executioner crit: triple XP & gold' : '💥 Critical hit: double XP & gold'); }
        else Sound.play('check', ev.combo || 1);
        if (ev.combo >= 2) setTimeout(() => { Sound.play('combo', ev.combo); floatText($('#combo-meter') || anchor, `⚡ COMBO ×${ev.combo}`, 'combo-float'); }, 350);
      } else if (ev.type === 'bossHit') {
        setTimeout(() => { animate($('#boss-art'), 'hit'); Sound.play('bossHit'); floatText($('#boss-art'), `-${ev.dmg}`, 'dmg', 10); }, 200);
      } else if (ev.type === 'challenge') {
        summary.push(`⭐ Daily challenge: +${ev.gold} gold`);
      } else if (ev.type === 'bonus') {
        setTimeout(() => Sound.play('bonus'), 250);
        summary.push(`🎯 Daily goal bonus: +${ev.amount} XP`);
      } else if (ev.type === 'achievement') {
        achs.push(ev.ach);
      } else if (ev.type === 'egg') {
        summary.push(`🥚 You earned a ${PETS[ev.id].name} egg! Do ${PET_HATCH} quests to hatch it`);
      } else if (ev.type === 'petLevel') {
        summary.push(`🐾 ${esc(Game.petName(ev.id))} grew to level ${ev.level}: ${PETS[ev.id].bonusText(ev.level)}`);
      } else if (ev.type === 'petEvolve') {
        petEvolveModal(ev);
      } else if (ev.type === 'petMove') {
        const P = PETS[ev.id], name = esc(Game.petName(ev.id));
        Arena.petMove(); Sound.play('achievement'); Anime.vibrate([30, 30, 60]);
        const what = { fetch: `dug up <b>${ev.gold} gold</b>!`, absorb: 'will soak up half of tonight\'s damage.', pounce: 'is ready: your next quest is a <b>guaranteed crit</b>.',
          wisdom: 'shares its wisdom: your next task gives <b>double XP</b>.', firebreath: `blasted the weekly boss for <b>${ev.dmg} damage</b>!`, foxfire: 'lit a lucky fire: today\'s enemy drops <b>Rare or better</b>.',
          shellup: `shielded you and healed <b>${ev.healed} HP</b>.`, hop: 'started a <b>×3 combo</b>. Do a quest now!', overclock: 'is overclocked: your next quest gives <b>+50% XP and gold</b>.', rebirth: `glowed and healed <b>${ev.healed} HP</b>.` }[ev.move];
        toast(`${P.move.icon} ${P.move.name}! ${name} ${what.replace(/<[^>]+>/g, '')}`, '', 4200);
        if (ev.gold) setTimeout(() => flyCoins($('#pet-move-btn') || $('#arena'), ev.gold), 200);
        if (ev.dmg) setTimeout(() => { animate($('#boss-art'), 'hit'); floatText($('#boss-art'), `-${ev.dmg}`, 'dmg', 10); }, 300);
        setTimeout(() => Arena.petSay(Taunts.petLine(ev.id, 'cheer', { name: Game.state.hero.name })), 600);
      } else if (ev.type === 'habitLevel') {
        summary.push(`${ev.level.icon} “${esc(ev.title)}” is now a ${ev.level.name} habit!`);
      } else if (ev.type === 'petHatch') {
        enqueueModal((done) => {
          Sound.play('chest');
          const P = PETS[ev.id];
          const m = modal(`<div class="hatch-anim"><span class="hatch-egg">🥚</span><div class="hatch-pet">${petArt(ev.id, 1)}</div></div>
            <h2>Your egg hatched!</h2><p>Say hi to your new <b>${P.name}</b>! It grows and evolves as you complete quests together.</p>
            <label class="field"><span>Give it a name</span><input id="pet-name" maxlength="16" placeholder="${esc(P.name)}"></label>
            <p class="muted">Bonus: ${P.bonusText(1)} · Special move: ${P.move.icon} ${P.move.name} (${P.move.desc.toLowerCase()})</p>
            <div class="modal-actions"><button class="btn btn-primary" data-close>Welcome! 🐾</button></div>`, { onClose: () => { const n = m.root.querySelector('#pet-name'); if (n && n.value.trim()) Game.renamePet(ev.id, n.value); renderAll(); done(); }, sys: 'NEW COMPANION' });
        });
      } else if (ev.type === 'defeat') {
        Arena.defeat(ev.enemy.tier, ev.rest).then(() => { speak(ev.sick ? 'sick' : ev.rest ? 'sleeping' : 'beaten'); renderBattle(); });
        const m = Game.state.motivation;
        const reward = m.dailyReward ? `<div class="real-reward">🎁 Real-life reward unlocked:<b>${esc(m.dailyReward)}</b></div>` : '';
        if (ev.sick) lootModal({ burst: '💚', title: 'Recovery complete!', sys: 'STATUS: RECOVERING', extra: reward, intro: `Nice work taking care of yourself. You'll heal <b>40% HP</b> tomorrow, your streak is safe, and you got <b>${ev.gold} gold</b>.`, sound: 'victory' });
        else if (ev.rest) lootModal({ burst: '😴', title: 'Rest day complete!', extra: reward, intro: `Your streak continues. You found <b>${ev.gold} gold</b> while resting.`, sound: 'victory' });
        else lootModal({ sys: 'QUEST CLEAR', burst: '🏆', title: 'Enemy defeated!', extra: reward, intro: `You beat the <b>${esc(ev.enemy.name)}</b> and got <b>${ev.gold} gold</b>. It also dropped:`, item: ev.item, autoEquip: ev.autoEquip, sound: 'victory' });
      } else if (ev.type === 'monster') {
        Arena.monster(ev.monster.tier);
        if (ev.item) lootModal({ burst: '👾', title: 'Wandering monster defeated!', intro: `You beat the <b>${esc(ev.monster.name)}</b> that was following you. It dropped:`, item: ev.item, autoEquip: ev.autoEquip, sound: 'victory' });
        else lootModal({ burst: '👾', title: 'Wandering monster defeated!', intro: `You beat the <b>${esc(ev.monster.name)}</b> and found a pouch with <b>${ev.gold} gold</b>!`, sound: 'victory' });
      } else if (ev.type === 'bossDefeat') {
        lootModal({ sys: 'BOSS DEFEATED', onShow: () => { Anime.impact(); Anime.speedLines(null, 'rgba(255,170,60,.9)'); Anime.sfx('defeat', null, { cls: 'screen big', ms: 1500 }); Anime.vibrate([80, 40, 80, 40, 160]); }, burst: '👑', title: 'WEEKLY BOSS DEFEATED!', intro: `You took down the <b>${esc(ev.boss.name)}</b>! +<b>${ev.gold} gold</b> and a guaranteed Epic+ drop:`, item: ev.item, autoEquip: ev.autoEquip, sound: 'victory' });
      } else if (ev.type === 'streakReward') {
        enqueueModal((done) => {
          Sound.play('levelup');
          modal(`
            <div class="modal-burst levelup">🏆</div>
            <h2 class="pixel">${ev.streak}-DAY STREAK!</h2>
            <p>You beat the enemy ${ev.streak} days in a row. You've earned your big reward:</p>
            <div class="real-reward big"><b>${esc(ev.reward)}</b></div>
            <p class="muted">Go claim it. You earned it.</p>
            <div class="modal-actions"><button class="btn btn-primary" data-close>Claimed! 🎉</button></div>`,
            { onClose: () => { renderAll(); done(); }, sys: 'STREAK REWARD' });
        });
      } else if (ev.type === 'levelup') {
        enqueueModal((done) => {
          const diff = Game.state.hero.difficulty;
          const a = Game.requirements(ev.from, diff), b = Game.requirements(ev.to, diff);
          const rank = RANKS.find(r => r.level > ev.from && r.level <= ev.to);
          const unlocks = LOOKS.capes.filter(o => o.req && o.req.level && o.req.level > ev.from && o.req.level <= ev.to);
          const changes = [];
          Sound.play('levelup');
          if (ev.skillPoint) changes.push('🌳 <b>New skill point!</b> Spend it in the Hero tab');
          unlocks.forEach(u => changes.push(`🎨 Unlocked: <b>${esc(u.name)}</b> (Gear → Appearance)`));
          if (b.workouts > a.workouts) changes.push(`Daily workouts: ${a.workouts} → <b>${b.workouts}</b>`);
          if (b.tasks > a.tasks) changes.push(`Daily tasks: ${a.tasks} → <b>${b.tasks}</b>`);
          const puA = Game.workoutAmount(WORKOUTS[0], ev.from, diff), puB = Game.workoutAmount(WORKOUTS[0], ev.to, diff);
          if (puB > puA) changes.push(`Workouts get tougher (push-ups ${puA} → <b>${puB}</b>)`);
          changes.push(`HP fully restored (max ${Game.heroMaxHP()})`);
          Anime.speedLines(null, 'rgba(120,200,255,.9)'); Anime.sfx('levelup', null, { cls: 'screen big levelup-sfx', ms: 1600 }); Anime.vibrate([40, 40, 40, 40, 120]);
          modal(`
            <div class="modal-burst levelup">⬆️</div>
            <h2 class="pixel">LEVEL UP!</h2>
            <div class="big-level">${ev.to}</div>
            ${rank ? `<p class="rank-up">🏅 New rank: <b>${rank.title}</b></p>` : ''}
            <ul class="changes">${changes.map(c => `<li>${c}</li>`).join('')}</ul>
            <p class="muted">New requirements start tomorrow.</p>
            <div class="modal-actions"><button class="btn btn-primary" data-close>Let's go!</button></div>`,
            { onClose: () => { renderAll(); done(); }, sys: 'LEVEL UP', cls: 'levelup-window' });
        });
        const hFrom = Game.hunterRank(ev.from), hTo = Game.hunterRank(ev.to);
        if (hTo.rank !== hFrom.rank) enqueueModal((done) => {
          Sound.play('achievement'); setTimeout(() => Sound.play('levelup'), 500);
          Anime.impact(); Anime.speedLines(null, hTo.color); Anime.vibrate([60, 40, 60, 40, 200]);
          modal(`
            <div class="rankup-stage" style="--rc:${hTo.color}">
              <span class="rankup-old">${hFrom.rank}</span>
              <span class="rankup-arrow">▶</span>
              <span class="rankup-new">${hTo.rank}</span>
            </div>
            <h2 class="pixel">RANK UP!</h2>
            <p class="rankup-title" style="color:${hTo.color}">${hTo.title}</p>
            <p class="muted">${hTo.blurb}</p>
            <div class="modal-actions"><button class="btn btn-primary" data-close>Accept</button></div>`,
            { onClose: () => { renderAll(); done(); }, sys: 'HUNTER RANK', cls: 'rankup-window' });
        });
      }
    }
    if (achs.length) summary.push(`🏅 ${achs.length > 1 ? `${achs.length} achievements` : 'Achievement'}: ${achs.map(a => `${a.icon} ${esc(a.name)}`).join(', ')}`);
    if (summary.length) {
      const show = () => { if (achs.length) Sound.play('achievement'); rewardToast(summary); };
      if (events.some(e => e.type === 'xp')) Arena.whenIdle().then(show); else show();
    }
  }

  /* Once per day: hero vs today's enemy. */
  /* Morning System window: today's daily quest, the reward and the penalty, Solo Leveling style.
     It's also where you say you're sick: the whole day then turns into a recovery day. */
  function briefInner(report) {
    const s = Game.state, d = s.day;
    const lv = Game.levelInfo(s.hero.totalXP).level, H = Game.hunterRank(lv);
    const p = Game.progress(), st = Game.stakes(), m = s.motivation;
    const row = (icon, label, have, need, i) => `<li style="--i:${i}"><span>${icon} ${label}</span><b>[${have}/${need}]</b></li>`;
    const top = `<p class="brief-rank">${hunterBadge(lv, 'small')} ${esc(s.hero.name)} · ${H.title}</p>${yesterdayHTML(report)}`;
    const pz = Game.penaltyQuest(), R = Game.lossRules();
    if (d.sick) {
      const L = SICK_LEVELS[d.sick];
      const list = Game.quests().filter(q => q.kind === 'recovery' && !q.done);
      return `${top}
        <h2 class="brief-title sick">STATUS: SICK</h2>
        <p class="brief-sub">${L.icon} ${L.label} · Recovery quest active. The enemy is home sick too.</p>
        <div class="brief-foe">${Art.enemy(d.enemy.tier, { sleeping: true })}</div>
        <ul class="brief-goals">${row('💊', 'Recovery quests', p.recovery, p.need, 0)}</ul>
        <ul class="brief-list">${list.map((q, i) => `<li style="--i:${i + 1}">${q.icon} ${esc(q.title)}</li>`).join('')}</ul>
        <div class="brief-box reward"><b>REWARD</b><span>Heal 40% HP · a little XP and gold</span></div>
        <div class="brief-box calm"><b>NOTE</b><span>No workouts and no penalty today. Your streak is paused, not lost. Rest well.</span></div>
        ${d.sickDay >= LONG_SICK ? `<div class="brief-box calm"><b>DAY ${d.sickDay}</b><span>Being sick this long is rough. Just one easy quest today, nothing else counts. If it doesn't get better, it's worth checking in with a doctor. A welcome-back gift is waiting when you're well.</span></div>` : ''}`;
    }
    const list = Game.quests().filter(q => !q.done && !q.penalty).slice(0, 4);
    const rows = d.rest
      ? [row('😴', 'Light activity (rest day)', p.workouts, 1, 0)]
      : [row('🏋️', 'Workouts', p.workouts, d.req.workouts, 0), row('📝', 'Tasks', p.tasks, d.req.tasks, 1)];
    return `${top}
      ${pz && !pz.done ? `<div class="brief-box warn penalty-now"><b>PENALTY ZONE</b><span>⚠️ <em>${esc(pz.title)}</em> before <em>${timeOf(pz.deadline)}</em>. Fail it and you lose ${R.soft ? 'a quarter of your level XP and some shadow loyalty, and get your forfeit' : 'half your level XP, a gear piece and your strongest shadow, and your forfeit counts double'}.</span></div>` : ''}
      <h2 class="brief-title">[DAILY QUEST HAS ARRIVED]</h2>
      <p class="brief-sub">${d.rest ? 'Recover your strength.' : `Defeat the <b>${esc(Art.enemyName(d.enemy))}</b>.`}</p>
      ${d.welcomeGift ? `<div class="brief-box reward welcome"><b>WELCOME BACK</b><span>You made it through ${d.welcomeGift.days} sick days. Here's a gift: <em>+${d.welcomeGift.gold} gold</em> and <em>a health potion</em>.</span></div>` : ''}
      ${d.comeback ? `<p class="brief-comeback">💚 Comeback day: workouts are 25% easier${d.comebackLeft > 1 ? ' today and tomorrow' : ''} after being sick.</p>` : ''}
      <div class="brief-foe">${Art.enemy(d.enemy.tier, { sleeping: d.rest })}</div>
      <ul class="brief-goals">${rows.join('')}</ul>
      ${list.length && !d.rest ? `<ul class="brief-list">${list.map((q, i) => `<li style="--i:${i + 2}">${q.icon || '•'} ${esc(q.title)}${q.detail && q.generated ? ` <small>${esc(q.detail)}</small>` : ''}</li>`).join('')}</ul>` : ''}
      <div class="brief-box reward"><b>REWARD</b><span>XP · gold · a gear drop · a Daily Reward Box (Bronze → Platinum: ⏰ before 18:00, ⭐ challenge, 🔥 go beyond)${m.dailyReward ? ` · <em>${esc(m.dailyReward)}</em>` : ''}</span></div>
      ${d.rest ? '' : `<div class="brief-box warn"><b>WARNING</b><span>Failing the daily quest will result in a penalty: <em>−${st.dmg} HP</em>${m.penalty ? `, <em>${esc(m.penalty)}</em>` : ''}, a trip to the <em>Penalty Zone</em>${Game.state.sys.shadows.length ? ' and a shadow\'s loyalty' : ''}.</span></div>`}`;
  }
  function briefActions() {
    const d = Game.state.day, block = Game.sickBlock();
    if (d.sick) return '<button class="btn btn-primary btn-block" data-close>Rest up</button>';
    const n = Game.sickDayNumber();
    return `<button class="btn btn-primary btn-block" data-close>Accept quest</button>
      ${block === 'rest' ? '' : `<button class="btn btn-ghost btn-block sick-btn" id="brief-sick" ${block ? 'disabled' : ''}>🤒 ${n > 1 ? 'Still sick' : 'I\'m sick today'} <small>${n > 1 ? `this would be sick day ${n}` : 'workouts off, recovery quests instead'}</small></button>`}`;
  }
  function sickChoiceHTML(backId) {
    const long = Game.sickDayNumber() >= LONG_SICK;
    return `<p class="sick-ask">How bad is it?</p>
      <div class="sick-choice">${Object.entries(SICK_LEVELS).map(([k, L]) => { const need = long ? 1 : L.need; return `<button class="sick-opt" data-sick="${k}"><span>${L.icon}</span><b>${L.label}</b><small>${L.desc}</small><small class="muted">${need} recovery quest${need > 1 ? 's' : ''} needed</small></button>`; }).join('')}</div>
      <button class="btn btn-ghost btn-small" id="${backId}">Never mind, I'm fine</button>`;
  }
  /* Called in sick later in the day (from the battle card). */
  function sickModal() {
    const m = modal(`<div class="modal-burst">🤒</div><h2>Feeling sick?</h2>
      <p class="muted">Today turns into a sick day: workouts are removed, your tasks become optional, and the enemy won't attack tonight.</p>
      <div class="modal-actions brief-actions">${sickChoiceHTML('sick-back')}</div>`, { sys: 'STATUS CHECK', cls: 'brief-window' });
    m.root.querySelector('#sick-back').addEventListener('click', m.close);
    m.root.querySelectorAll('[data-sick]').forEach(b => b.addEventListener('click', () => {
      const r = Game.setSick(b.dataset.sick);
      m.close();
      if (!r.ok) { toast('A sick day isn\'t possible right now.'); return; }
      Sound.play('potion'); renderAll(); Arena.update(Game.state); speak('sick');
      toast('🤒 Sick day on. Rest up and drink some water!');
    }));
  }
  function penaltyFailedLines(ev) {
    return `${ev.xpLost ? `<li class="loss">Lost ${fmt(ev.xpLost)} XP</li>` : ''}${ev.stolen ? `<li class="loss">Lost your <b>${esc(ev.stolen)}</b></li>` : ''}
      ${ev.deserted ? `<li class="loss">🌑 <b>${esc(ev.deserted.name)}</b> abandoned your Shadow Army</li>` : ''}
      ${ev.wavering ? `<li class="loss">🌑 <b>${esc(ev.wavering.name)}</b>'s loyalty wavers ${loyaltyPips(ev.wavering.loyalty)}</li>` : ''}
      ${ev.forfeit ? `<li class="loss">⚖️ Forfeit${ev.times > 1 ? ' ×2' : ''} added: <b>${esc(ev.forfeit)}</b></li>` : ''}`;
  }
  /* The "Yesterday" part of the morning window: what happened, in a few lines. */
  function yesterdayHTML(report) {
    if (!report) return '';
    const lines = report.days.map(d => d.sick
      ? (d.met ? `<li class="win">💚 You recovered on your sick day and healed ${d.heal} HP</li>` : `<li class="win">🤒 Sick day: no damage, streak paused (+${d.heal} HP)</li>`)
      : d.met ? `<li class="win">${d.rest ? '😴 Rest day done' : `🏆 You beat the ${esc(d.enemy)}`} and recovered ${d.heal} HP</li>`
      : d.rest ? '<li class="loss">😴 No light activity on rest day (no damage)</li>'
      : `<li class="loss">💀 ${d.key === 'skipped' ? 'Skipped day: the' : 'The'} ${esc(d.enemy)} hit you for <b>${d.dmg}</b>${d.absorbed ? ' (your pet absorbed half 🫧)' : ''}${d.mult > 1 ? ` 😡 ×${d.mult}` : ''}</li>`);
    const loss = (t) => lines.push(`<li class="loss">${t}</li>`), win = (t) => lines.push(`<li class="win">${t}</li>`);
    if (report.newWounds) loss(`🩹 Wounded: max HP is down ${Game.state.hero.wounds * BATTLE.wound * 100}%. Win ${BATTLE.healWins} days in a row to heal.`);
    if (report.woundsHealed) win(`🩹 ${BATTLE.healWins} wins in a row: your wounds are healed!`);
    if (report.phoenix) win('🔥 <b>Phoenix!</b> Your gear saved you from a knockout.');
    if (report.petSaved) win(`🐦‍🔥 <b>${esc(Game.petName('phoenix'))}</b> saved your streak!`);
    if (report.shieldUsed) win(`🛡️ A streak shield saved your streak${report.shieldUsed > 1 ? ` (${report.shieldUsed} used)` : ''}!`);
    if (report.knockouts) {
      loss(`💀 <b>Knocked out!</b> HP restored.${report.xpLost ? ` Lost ${fmt(report.xpLost)} XP.` : ''}`);
      report.stolen.forEach(n => loss(`The enemy stole your <b>${esc(n)}</b>`));
      if (report.penalty) loss(`⚖️ Forfeit added: <b>${esc(report.penalty)}</b>`);
    }
    if (report.penaltyFailed) lines.push(penaltyFailedLines(report.penaltyFailed));
    (report.deserted || []).forEach(d => loss(`🌑 <b>${esc(d.name)}</b> lost all loyalty and deserted you`));
    (report.wavering || []).forEach(d => loss(`🌑 <b>${esc(d.name)}</b>'s loyalty wavers ${loyaltyPips(d.loyalty)}`));
    if (report.examFailed) loss('📋 Rank exam failed. Retry in 2 days.');
    if (report.jobFailed) loss('⚔️ Job change trial failed. Retry in 3 days.');
    if (report.autoBox) win(`🎁 Unopened ${BOX_GRADES[Math.max(0, report.autoBox.grade)].name} box: you got its gold${BOX_GRADES[Math.max(0, report.autoBox.grade)].essence ? ' and Essence' : ''}`);
    if (report.bossEscaped) loss(`👑 The ${esc(report.bossEscaped)} escaped.`);
    if (report.newBoss) lines.push(`<li>👑 New weekly boss: <b>${esc(report.newBoss)}</b></li>`);
    return `<div class="brief-yesterday"><b>YESTERDAY</b><ul class="report">${lines.join('')}</ul>${report.review ? '<button class="btn btn-ghost btn-small" id="brief-review">📊 Week in review</button>' : ''}</div>`;
  }
  function dailyBrief(report) {
    enqueueModal((done) => {
      Sound.play(report && report.days.some(d => !d.met && d.dmg) ? 'hurt' : 'bell');
      const m = modal(`<div class="brief">${briefInner(report)}</div><div class="modal-actions brief-actions">${briefActions()}</div>`,
        { onClose: () => { Sound.play('swap'); done(); }, sys: 'NOTIFICATION', cls: 'brief-window' });
      const actions = m.root.querySelector('.brief-actions');
      const wireClose = () => actions.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', m.close));
      m.root.querySelector('.brief').addEventListener('click', (e) => {
        if (e.target.closest('#brief-review')) { m.close(); reviewModal(report.review, true); }
      });
      actions.addEventListener('click', (e) => {
        if (e.target.closest('#brief-sick')) {
          Sound.play('click');
          actions.innerHTML = sickChoiceHTML('brief-back');
          return;
        }
        if (e.target.closest('#brief-back')) { actions.innerHTML = briefActions(); wireClose(); return; }
        const opt = e.target.closest('[data-sick]');
        if (opt) {
          const r = Game.setSick(opt.dataset.sick);
          if (!r.ok) { toast('A sick day isn\'t possible right now.'); return; }
          Sound.play('potion');
          m.root.querySelector('.brief').innerHTML = briefInner(report);
          actions.innerHTML = briefActions(); wireClose();
          renderAll();
        }
      });
    });
  }

  function vsIntro() {
    const s = Game.state;
    const report = morningReport;
    if (!s || !s.day || (s.day.vsShown && !report)) return;
    morningReport = null;
    Game.markDay('vsShown');
    dailyBrief(report);
    enqueueModal((done) => {
      if (s.day.sick) { done(); setTimeout(greet, 200); return; }   // no battle intro when you're sick
      const lv = Game.levelInfo(s.hero.totalXP).level;
      Anime.vsIntro({
        heroSvg: Art.hero(s, lv), heroName: `${esc(s.hero.name)} <small>Lv ${lv}</small>`,
        enemySvg: Art.enemy(s.day.enemy.tier, { sleeping: s.day.rest }), enemyName: esc(Art.enemyName(s.day.enemy)),
        rest: s.day.rest, title: new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }),
      }).then(() => { done(); setTimeout(greet, 200); });
    });
  }

  /* A new day: the report goes into the morning window; big moments follow in their own window. */
  let morningReport = null;
  function showReport(report) {
    if (!report) return;
    morningReport = report;
    vsIntro();
    if (report.rankUp) rankUpModal(report.rankUp.from, report.rankUp.to);
    if (report.jobReady) jobModal();
  }

  function reasonsModal(intro = false, after) {
    const m = Game.state.motivation;
    const md = modal(`
      <div class="modal-burst">🎯</div>
      <h2>Why are you fighting?</h2>
      <p class="muted">Connect the game to your real life. Your reason shows up next to the enemy every day, rewards are things you allow yourself when you win, and the forfeit is what you owe if you get knocked out.</p>
      <form id="reasons-form" autocomplete="off">
        <label class="field"><span>💭 My reason</span>
          <input name="why" maxlength="120" value="${esc(m.why)}" placeholder="e.g. Have energy to play with my kids"></label>
        <label class="field"><span>🎁 Daily reward (when I beat the enemy)</span>
          <input name="dailyReward" maxlength="120" value="${esc(m.dailyReward)}" placeholder="e.g. One episode of my show"></label>
        <div class="field-row">
          <label class="field"><span>🏆 Big reward for a streak</span>
            <input name="streakReward" maxlength="120" value="${esc(m.streakReward)}" placeholder="e.g. New running shoes"></label>
          <label class="field field-narrow"><span>Wins in a row</span>
            <select name="streakGoal">${[3, 5, 7, 14, 30].map(n => `<option value="${n}" ${n === m.streakGoal ? 'selected' : ''}>${n} days</option>`).join('')}</select></label>
        </div>
        <label class="field"><span>⚖️ Forfeit (if I get knocked out)</span>
          <input name="penalty" maxlength="120" value="${esc(m.penalty)}" placeholder="e.g. No sweets tomorrow, or 50 extra push-ups"></label>
        <p class="muted small">A knockout adds the forfeit to your quest list for the next day.</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" data-close>${intro ? 'Skip for now' : 'Cancel'}</button>
          <button class="btn btn-primary" type="submit">Save</button>
        </div>
      </form>`, { onClose: () => { renderAll(); if (after) after(); } });
    md.root.querySelector('#reasons-form').addEventListener('submit', (e) => {
      e.preventDefault();
      Game.setMotivation(Object.fromEntries(new FormData(e.target)));
      Sound.play('loot');
      md.close();
      toast('🎯 Your reasons are saved');
    });
  }

  /* ================= The System (Solo Leveling style) ================= */
  const fmtLeft = (ms) => { const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60; return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}:${String(sec).padStart(2, '0')}`; };
  const timeOf = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const shadowArt = (tier, cls = '') => `<div class="shadow-art ${cls}">${Art.enemy(tier)}</div>`;
  const gradeChip = (g) => { const G = BOX_GRADES[Math.max(0, g)]; return `<span class="grade-chip" style="--gc:${G.color}">${G.name}</span>`; };
  const loyaltyPips = (n) => `<span class="loyal" title="Loyalty ${n}/${SHADOW_LOYALTY}">${Array.from({ length: SHADOW_LOYALTY }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  function sysWindow(title, body, { sys = 'SYSTEM', cls = '', actions = '<button class="btn btn-primary" data-close>Accept</button>', sound = 'bell', onClose, onShow } = {}) {
    enqueueModal((done) => {
      if (sound) Sound.play(sound);
      Anime.vibrate([20, 40, 20]);
      const m = modal(`<div class="sys-msg"><h2 class="sys-title">${title}</h2>${body}</div><div class="modal-actions">${actions}</div>`,
        { onClose: () => { renderAll(); if (onClose) onClose(); done(); }, sys, cls: `sys-window ${cls}` });
      if (onShow) onShow(m);
    });
  }

  /* Explains a forfeit task: what it is, why it's there, what to do. */
  function forfeitInfo(why) {
    const pen = Game.state.motivation.penalty || 'your forfeit';
    const body = why === 'penalty'
      ? `<p>You missed a daily quest and then didn't finish the <b>Penalty Zone</b> quest in time.</p><p>When that happens the System adds <b>your own forfeit${Game.lossRules().forfeits > 1 ? ' twice</b> (“Forfeit” and “Forfeit ×2”)' : '</b>'}: <em>${esc(pen)}</em>.</p>`
      : `<p>Your HP hit 0 and you were <b>knocked out</b>. The System adds <b>your own forfeit</b>: <em>${esc(pen)}</em>.</p>`;
    sysWindow('[FORFEIT]', `${body}
      <div class="brief-box warn" style="opacity:1;animation:none"><b>WHAT TO DO</b><span>Keep the forfeit in real life today, then tick it off. It counts as a task and disappears tomorrow.</span></div>
      <p class="muted small">You chose this forfeit yourself in “My reasons &amp; rewards”.</p>`, { sys: 'FORFEIT', sound: 'click', actions: '<button class="btn btn-primary" data-close>Got it</button>' });
  }

  /* ---------- Daily Reward Box ---------- */
  function boxBanner() {
    const b = Game.boxState(), d = Game.state.day;
    if (b.open) return '';
    if (b.locked) return `<button class="chest-banner box-banner locked" id="chest-btn" title="Daily Reward Box"><span class="chest-icon">${ShopArt.svg('crate')}</span><span><b>Daily Reward Box</b><small>🔒 Clear the daily quest to unlock</small></span></button>`;
    const g = d.rest || d.sick ? 0 : b.grade, G = BOX_GRADES[g], left = d.rest || d.sick ? 0 : 3 - g;
    return `<button class="chest-banner box-banner ready" id="chest-btn" style="--gc:${G.color}" title="Open your reward box"><span class="chest-icon">${ShopArt.svg(g >= 2 ? 'epic' : 'crate')}</span><span><b>${G.name} Reward Box</b><small>${b.offer ? 'Pick your reward' : left ? `Tap to open · ${left} more ★ possible` : 'Max grade! Tap to open'}</small></span></button>`;
  }
  function starsHTML(stars) {
    return `<ul class="box-stars">${BOX_STARS.map((s, i) => `<li class="${stars[i] ? 'on' : ''}"><span>${stars[i] ? '★' : '☆'}</span>${s.icon} ${s.text}</li>`).join('')}</ul>
      <div class="box-ladder">${BOX_GRADES.map((G, i) => `<span style="--gc:${G.color}">${G.name}${G.essence ? ` · 💠${G.essence}` : ''}</span>`).join('<i>▸</i>')}</div>`;
  }
  function boxFlow() {
    const b = Game.boxState(), d = Game.state.day;
    if (b.locked) {
      sysWindow('[DAILY REWARD BOX]', `<p>The box unlocks when you clear today's daily quest. Its grade depends on how you clear it: every ★ raises it one step.</p>${starsHTML(b.stars)}<p class="muted small">Gold and Platinum boxes also give 💠 Essence for your Gift Vault.</p>`, { sys: 'LOCKED', sound: 'click' });
      return;
    }
    if (b.offer) { boxChoose(b.offer); return; }
    const g = d.rest || d.sick ? 0 : b.grade;
    if (g < 3 && !d.rest && !d.sick) {
      sysWindow(`${gradeChip(g)} box ready`, `<p>Opening locks the grade. Earn more ★ first for a better box:</p>${starsHTML(b.stars)}`, {
        sys: 'DAILY REWARD', sound: 'click',
        actions: '<button class="btn btn-ghost" data-close>Keep going</button><button class="btn btn-primary" id="box-open-now">Open now</button>',
        onShow: (m) => m.root.querySelector('#box-open-now').addEventListener('click', () => { m.close(); setTimeout(() => boxChoose(Game.openBox()), 250); }),
      });
      return;
    }
    boxChoose(Game.openBox());
  }
  function boxOptionHTML(o, i) {
    const body = o.kind === 'gold' ? ['🪙', `${fmt(o.gold)} gold`, 'Straight to your purse']
      : o.kind === 'gear' ? ['⚔️', 'Gear drop', o.rarity ? `${RARITIES[o.rarity].label} or better` : 'A random piece']
      : o.kind === 'key' ? ['🗝️', 'Gate key', 'Opens an instant dungeon']
      : ['🧪', `Potion ×${o.potion}${o.shield ? ' + shield' : ''}`, o.shield ? 'Heal and protect your streak' : 'Heals 40% HP'];
    return `<button class="box-opt" data-box-pick="${i}" style="--i:${i}"><span class="bo-icon">${body[0]}</span><b>${body[1]}</b><small>${body[2]}</small></button>`;
  }
  function boxChoose(offer) {
    if (!offer) return;
    const G = BOX_GRADES[offer.grade];
    enqueueModal((done) => {
      Sound.play('chest'); Anime.vibrate([30, 30, 60]);
      if (offer.grade >= 2) Anime.speedLines(null, G.color);
      const m = modal(`<div class="sys-msg"><div class="box-burst" style="--gc:${G.color}">${ShopArt.svg(offer.grade >= 2 ? 'epic' : 'crate')}</div>
        <h2 class="sys-title">[${G.name.toUpperCase()} REWARD BOX]</h2><p>Choose one reward.${G.essence ? ` You also get <b>💠 ${G.essence} Essence</b>.` : ''}</p>
        <div class="box-opts">${offer.options.map(boxOptionHTML).join('')}</div></div>`, { onClose: () => { renderAll(); done(); }, sys: 'DAILY REWARD', cls: 'sys-window', dismissable: false });
      m.root.querySelectorAll('[data-box-pick]').forEach(btn => btn.addEventListener('click', () => {
        const res = Game.pickBox(+btn.dataset.boxPick);
        m.close();
        if (!res) return;
        Sound.play('loot');
        if (res.item) lootModal({ sys: 'DAILY REWARD', burst: '🎁', title: 'Reward issued', intro: 'From your reward box:', item: res.item, autoEquip: res.autoEquip, sound: 'chest' });
        else toast(res.pick.kind === 'gold' ? `🪙 +${fmt(res.pick.gold)} gold` : res.pick.kind === 'supply' ? '🧪 Supplies added' : '🗝️ Gate key acquired', '', 2600);
        handleEvents(res.events);
      }));
    });
  }

  /* System board (Quests tab): the System things you can act on right now, one tap away. */
  function systemBoard() {
    const s = Game.state, S = s.sys, cards = [];
    const card = (go, icon, title, sub, color, { glow = false, pct = null } = {}) => `<button class="sb-card ${glow ? 'glow' : ''}" data-go="${go}" style="--sbc:${color}"><span class="sb-icon">${icon}</span><span><b>${title}</b><small>${sub}</small>${pct != null ? `<div class="bar"><div class="fill" style="width:${Math.min(100, pct * 100)}%"></div></div>` : ''}</span></button>`;
    const x = Game.extractInfo(), ex = Game.examInfo(), job = Game.jobInfo();
    if (x) cards.push(card('hero:shadows', '🌑', 'ARISE', `${x.chance}% · ${x.tries} attempts left`, '#8a6aff', { glow: true }));
    if (job.ready) cards.push(card('hero:stats', '⚔️', 'Choose your job', 'Your trial is complete', '#ffc93c', { glow: true }));
    if (S.keys.length && !S.gate) cards.push(card('hero:gates', '🗝️', `${S.keys.length} gate key${S.keys.length > 1 ? 's' : ''}`, S.keys.some(k => k.red) ? 'A Red Gate is waiting...' : `Best: ${S.keys.map(k => k.rank).sort((a, b) => GATE_ORDER.indexOf(b) - GATE_ORDER.indexOf(a))[0]}-rank`, S.keys.some(k => k.red) ? '#ff3a3a' : '#2fb6ff'));
    if (ex && ex.active) cards.push(card('hero:stats', '📋', `Rank exam ${ex.passed}/${EXAM_DAYS}`, 'Before 18:00 + exam quest', ex.target.color, { pct: ex.passed / EXAM_DAYS }));
    else if (ex && ex.available) cards.push(card('hero:stats', '📋', `Rank up to ${ex.target.rank}`, 'Your reassessment is ready', ex.target.color, { glow: true }));
    if (job.trial) cards.push(card('hero:stats', '⚔️', `Job trial ${job.trial.days}/${JOB_TRIAL_DAYS}`, "Don't miss a day", '#ffc93c', { pct: job.trial.days / JOB_TRIAL_DAYS }));
    else if (job.available) cards.push(card('hero:stats', '⚔️', 'Job change unlocked', 'Start your 7-day trial', '#ffc93c', { glow: true }));
    const hid = Game.hiddenInfo(), open = hid.filter(h => h.found && !h.done).sort((a, b) => b.cur / b.need - a.cur / a.need)[0], next = hid.find(h => !h.found && !h.done);
    if (open) cards.push(card('hero:goals', '❗', open.name, `${open.cur}/${open.need} · ${open.goal}`, '#ffc93c', { pct: open.cur / open.need }));
    else if (next) cards.push(card('hero:goals', '❔', 'Hidden quest', next.clue, '#ffc93c'));
    const gift = S.vault.filter(v => !v.claimed).sort((a, b) => (S.essence / b.cost) - (S.essence / a.cost))[0];
    if (gift) cards.push(card('hero:vault', '🎁', esc(gift.name), `${Math.min(S.essence, gift.cost)}/${gift.cost} 💠${S.essence >= gift.cost ? ' · ready to claim!' : ''}`, '#7ae8ff', { pct: S.essence / gift.cost, glow: S.essence >= gift.cost }));
    else cards.push(card('hero:vault', '🎁', 'Gift Vault', `💠 ${S.essence} · add a real reward`, '#7ae8ff'));
    const rd = raidInfo();
    if (rd && rd.claim) cards.unshift(card('journey:friends', '⚔️', 'Raid boss down!', 'Claim your loot', '#ffc93c', { glow: true }));
    else if (rd && rd.active && !rd.fallen) cards.push(card('journey:friends', '⚔️', 'Guild raid', `${rd.dmg}/${rd.hp} damage`, '#ff5a5a', { pct: rd.dmg / rd.hp }));
    const tw = Game.towerInfo();
    if (cards.length < 4) cards.push(card('hero:tower', '🗼', `Tower · floor ${tw.floor}`, tw.run ? 'A floor is running!' : tw.sick ? 'Closed while sick' : tw.left ? `${tw.left} climb${tw.left > 1 ? 's' : ''} left today` : 'Come back tomorrow', '#ffc93c', { glow: !!tw.run }));
    if (cards.length < 4 && !x) cards.push(card('hero:shadows', '🌑', `Shadow Army · ${S.shadows.length}`, S.shadows.length ? 'Keep them loyal' : 'Beat the weekly boss', '#8a6aff'));
    return `<div class="sys-board"><div class="sb-head"><span>[ SYSTEM ]</span></div>${cards.slice(0, 4).join('')}</div>`;
  }

  /* ---------- Gates ---------- */
  /* ---------- training mode ---------- */
  /* Today's workouts still open (the daily challenge is its own thing). */
  const trainList = () => Game.quests().filter(q => !q.done && q.kind === 'workout').map(q => {
    const ex = q.exId ? Game.exerciseInfo(q.exId) : null;
    return { key: q.key, title: q.title, icon: q.icon, amount: ex && q.amount ? q.amount : 1, unit: ex && q.amount ? ex.unit : 'times', rate: true };
  });
  function trainButton() {
    const n = trainList().length;
    if (!n || Game.state.day.sick) return '';
    const going = Object.keys(Game.state.day.training || {}).some(k => !/^(g|tw):/.test(k));
    return `<button class="btn btn-primary btn-block train-start" id="train-start">⚔️ ${going ? 'Resume' : 'Start'} training <small>${n} exercise${n > 1 ? 's' : ''}</small></button>`;
  }
  const trainHooks = () => ({
    esc, wake: requestWake, sleep: releaseWake,
    onClose: (events) => { renderAll(); if (events.length) handleEvents(events, $('#hero-art')); },
  });
  function startTraining() {
    Sound.play('whoosh');
    Training.open({ title: 'Daily training', items: trainList, finish: (it) => Game.complete(it.key), getDone: Game.trainingSets, setDone: Game.setTrainingSets, hooks: trainHooks() });
  }
  /* A gate run uses the same screen: each step is one exercise, against the gate's timer. */
  function startGateTraining() {
    const G = Game.state.sys.gate;
    if (!G) return;
    const id = (i) => `g:${G.id}:${i}`;
    Sound.play('whoosh');
    Training.open({
      title: `${G.red ? 'Red Gate' : 'Gate'} · ${G.rank}-rank`, deadline: G.endsAt,
      items: () => (Game.state.sys.gate && Game.state.sys.gate.id === G.id ? G.steps.map((s, i) => ({ key: id(i), i, title: s.name, icon: s.icon, amount: s.amount, unit: s.unit, done: Game.state.sys.gate.steps[i].done })).filter(x => !x.done) : []),
      finish: (it) => Game.gateStep(it.i), getDone: Game.trainingSets, setDone: Game.setTrainingSets, hooks: trainHooks(),
    });
  }
  /* ---------- Endless Tower ---------- */
  function climbTower() {
    const r = Game.startClimb();
    if (!r.ok) { Sound.play('error'); toast(r.reason === 'sick' ? 'The Tower is closed while you are sick. Rest up.' : 'No climbs left today. Come back tomorrow.'); return; }
    const run = r.run, live = () => { const x = Game.state.sys.tower.run; return x && x.id === run.id ? x : null; };
    Sound.play('whoosh');
    Training.open({
      title: `Tower · floor ${run.floor}`, deadline: run.endsAt, doneText: `FLOOR ${run.floor} CLEARED`,
      foe: run.floor % TOWER.guardianEvery === 0 ? Math.min(10, run.floor / TOWER.guardianEvery + 3) : (run.floor - 1) % 11,
      items: () => (live() ? live().steps.map((s, i) => ({ key: `tw:${run.id}:${i}`, i, title: s.name, icon: s.icon, amount: s.amount, unit: s.unit, done: s.done })).filter(x => !x.done) : []),
      finish: (it) => Game.towerStep(it.i), getDone: Game.trainingSets, setDone: Game.setTrainingSets,
      hooks: { ...trainHooks(), onClose: (events) => { const ev = [...events, ...Game.systemTick()]; renderAll(); if (ev.length) handleEvents(ev, $('#hero-art')); } },
    });
  }
  function towerHTML() {
    const I = Game.towerInfo(), F = I.run ? { ...I.next, floor: I.run.floor, steps: I.run.steps } : I.next;
    const can = I.run || (I.left && !I.sick);
    return `<div class="tower-top"><div><small>Highest floor</small><b>${I.floor}</b></div><div><small>Climbs today</small><b>${I.left}<em>/${TOWER.perDay}</em></b></div><div><small>Next guardian</small><b>${I.nextGuardian}</b></div></div>
      <div class="tower-floor ${F.guardian ? 'guardian' : ''}">
        <div class="tower-head"><b>${F.guardian ? '👑 Guardian · ' : ''}Floor ${F.floor}</b><span>${I.run ? `<em data-until="${I.run.endsAt}">${fmtLeft(I.run.endsAt - Date.now())}</em> left` : `⏱️ ${F.minutes} min`}</span></div>
        <ul>${F.steps.map(s => `<li class="${s.done ? 'done' : ''}">${s.icon} <b>${s.amount} ${esc(s.unit)}</b> ${esc(s.name)}</li>`).join('')}</ul>
        <p class="muted small">Reward: ${fmt(F.xp)} XP · ${fmt(F.gold)} gold${F.guardian ? ` · a gear drop · 💠 ${F.essence} Essence` : ''}</p>
        <button class="btn btn-primary btn-block" id="tower-climb" ${can ? '' : 'disabled'}>${I.run ? '▶ Back into the floor' : I.sick ? '🤒 Closed while you are sick' : I.left ? '🗼 Climb' : 'Come back tomorrow'}</button>
      </div>
      <p class="muted tiny">Every floor is a little harder than the last, sized to your level. The clock starts when you climb. Running out of time costs nothing: just try again.</p>`;
  }
  function gatePanel() {
    const G = Game.state.sys.gate;
    if (!G) return '';
    const R = GATE_RANKS[G.rank], left = G.steps.filter(s => !s.done).length;
    return `<div class="gate-panel ${G.red ? 'red' : ''}" style="--gr:${G.red ? '#ff3a3a' : R.color}">
      <div class="gate-head"><span class="gate-rank">${G.rank}</span><div><b>${G.red ? 'RED GATE' : 'GATE'} · ${G.rank}-rank dungeon</b><small>${left} left · clear them all before the timer runs out</small></div><span class="gate-timer" data-until="${G.endsAt}">${fmtLeft(G.endsAt - Date.now())}</span></div>
      <ul class="gate-steps">${G.steps.map((s, i) => `<li><button class="gate-step ${s.done ? 'done' : ''}" data-gate-step="${i}" ${s.done ? 'disabled' : ''}><span class="check">${s.done ? '✓' : ''}</span>${s.icon} <b>${s.amount} ${esc(s.unit)}</b> ${esc(s.name)}</button></li>`).join('')}</ul>
      <button class="btn btn-primary btn-block" id="gate-train">⚔️ Train through the gate</button>
      ${G.red ? '<p class="gate-warn">⚠️ You cannot leave a Red Gate. Fail and you lose XP, HP and a shadow.</p>' : '<button class="btn btn-ghost btn-small" id="gate-leave">Leave the gate (the key is lost)</button>'}
    </div>`;
  }
  function enterGate(keyId) {
    const k = Game.state.sys.keys.find(x => x.id === keyId);
    if (!k) return;
    const R = GATE_RANKS[k.rank], mins = Math.round(R.minutes * (k.red ? 0.8 : 1));
    sysWindow(k.red ? '[RED GATE]' : `[${k.rank}-RANK GATE]`, `
      <div class="gate-portal ${k.red ? 'red' : ''}" style="--gr:${k.red ? '#ff3a3a' : R.color}"><span>${k.rank}</span></div>
      <p>${R.n} workouts in <b>${mins} minutes</b>. Clear them all to get <b>${fmt(R.gold * (k.red ? 2 : 1))} gold</b>, <b>${fmt(R.xp * (k.red ? 2 : 1))}+ XP</b>, a ${R.rarity ? RARITIES[R.rarity].label + '+ ' : ''}gear drop and <b>💠 ${R.essence * (k.red ? 2 : 1)} Essence</b>.</p>
      ${k.red ? '<div class="brief-box warn"><b>WARNING</b><span>This is a Red Gate. Once you enter you cannot leave. If time runs out you lose half your level XP, half your HP and a shadow deserts you.</span></div>' : '<p class="muted small">If time runs out you take 20% damage and lose the key.</p>'}
      <p class="muted small">Only enter when you're ready to train right now.</p>`, {
      sys: k.red ? 'DANGER' : 'GATE', cls: k.red ? 'sys-red' : '',
      actions: `<button class="btn btn-ghost" data-close>Not now</button><button class="btn btn-primary" id="gate-enter">Enter</button>`,
      onShow: (m) => m.root.querySelector('#gate-enter').addEventListener('click', () => {
        const r = Game.openGate(keyId);
        m.close();
        if (!r.ok) { toast(r.reason === 'busy' ? 'Finish your current gate first' : 'Gate not available'); return; }
        Sound.play('boss'); Anime.impact(); Anime.vibrate([60, 40, 120]);
        switchTab('quests'); renderAll();
        setTimeout(() => { const p = document.querySelector('.gate-panel'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 200);
      }),
    });
  }

  /* ---------- Shadows: ARISE ---------- */
  function ariseModal() {
    const x = Game.extractInfo();
    if (!x) return;
    enqueueModal((done) => {
      Sound.play('boss');
      const m = modal(`<div class="sys-msg arise">
        <div class="arise-stage">${shadowArt(x.tier, 'rising')}</div>
        <h2 class="sys-title">[SHADOW EXTRACTION]</h2>
        <p>The <b>${esc(x.name)}</b> lies defeated. Command its shadow to rise.</p>
        <div class="arise-odds"><span>Chance</span><b>${x.chance}%</b><span>Attempts</span><b>${x.tries}</b></div>
        <p class="muted small">${x.has ? `You already command ${esc(SHADOWS[x.tier].name)}: success makes it ${SHADOW_GRADES[Math.min(2, x.has.grade)]}.` : `New shadow: <b>${esc(SHADOWS[x.tier].name)}</b> (${SHADOWS[x.tier].text(SHADOWS[x.tier].bonus)}).`} Your chance rises with every daily quest you cleared this week and drops for every day you missed. If every attempt fails, this shadow is lost for good.</p>
        <div class="arise-result" id="arise-result"></div></div>
        <div class="modal-actions"><button class="btn btn-ghost" data-close>Later this week</button><button class="btn btn-primary arise-btn" id="arise-go">ARISE</button></div>`,
        { onClose: () => { renderAll(); done(); }, sys: 'SYSTEM', cls: 'sys-window arise-window' });
      const go = m.root.querySelector('#arise-go'), out = m.root.querySelector('#arise-result'), stage = m.root.querySelector('.arise-stage');
      go.addEventListener('click', () => {
        go.disabled = true;
        Anime.sfx('ARISE', stage, { cls: 'arise-sfx', ms: 1200 }); Anime.vibrate([40, 60, 40, 60, 160]); Sound.play('crit');
        stage.classList.remove('pulse'); void stage.offsetWidth; stage.classList.add('pulse');
        setTimeout(() => {
          const r = Game.extract();
          if (!r) return;
          if (r.ok) {
            Sound.play('levelup'); Anime.impact(); Anime.speedLines(null, 'rgba(138,106,255,.95)');
            stage.innerHTML = shadowArt(r.tier, 'risen');
            out.innerHTML = `<p class="arise-ok">${r.upgraded ? `${esc(SHADOWS[r.tier].name)} grows stronger: <b>${SHADOW_GRADES[r.upgraded - 1]}</b>` : `<b>${esc(SHADOWS[r.tier].name)}</b> has joined your Shadow Army`}</p><p class="muted small">${SHADOWS[r.tier].text(Game.shadowBonus(r.shadow))}. Keep clearing your daily quests: every missed day shakes a shadow's loyalty.</p>`;
            go.remove(); m.root.querySelector('[data-close]').textContent = 'Accept';
            handleEvents(r.events);
          } else {
            Sound.play('hurt'); Anime.vibrate([120]);
            out.innerHTML = r.lost ? '<p class="arise-fail">Extraction failed. <b>The shadow has faded forever.</b></p>' : `<p class="arise-fail">Extraction failed. ${r.left} attempt${r.left === 1 ? '' : 's'} left.</p>`;
            if (r.lost) { go.remove(); m.root.querySelector('[data-close]').textContent = 'Close'; }
            else { go.disabled = false; m.root.querySelector('.arise-odds b:last-of-type').textContent = r.left; }
          }
        }, 900);
      });
    });
  }

  /* ---------- Job change & rank exam ---------- */
  function jobModal() {
    enqueueModal((done) => {
      Sound.play('levelup'); Anime.impact(); Anime.vibrate([60, 40, 60, 40, 200]);
      const m = modal(`<div class="sys-msg"><h2 class="sys-title">[JOB CHANGE]</h2>
        <p>You survived the trial. Choose your job. <b>This choice is permanent.</b></p>
        <div class="job-grid">${Object.entries(JOBS).map(([id, J]) => `<button class="job-opt" data-job="${id}" style="--jc:${J.color}"><span>${J.icon}</span><b>${J.name}</b><small>${J.text}</small></button>`).join('')}</div></div>`,
        { onClose: () => { renderAll(); done(); }, sys: 'JOB CHANGE', cls: 'sys-window', dismissable: false });
      m.root.querySelectorAll('[data-job]').forEach(b => b.addEventListener('click', () => {
        const J = JOBS[b.dataset.job];
        if (!confirm(`Become a ${J.name}? You can't change it later.`)) return;
        const r = Game.chooseJob(b.dataset.job);
        m.close();
        if (r.ok) { Sound.play('achievement'); toast(`${J.icon} You are now a ${J.name}`, '', 3200); handleEvents(r.events); }
      }));
    });
  }
  function rankUpModal(from, to) {
    const hFrom = HUNTER_RANKS[from], hTo = HUNTER_RANKS[to];
    enqueueModal((done) => {
      Sound.play('achievement'); setTimeout(() => Sound.play('levelup'), 500);
      Anime.impact(); Anime.speedLines(null, hTo.color); Anime.vibrate([60, 40, 60, 40, 200]);
      modal(`<div class="rankup-stage" style="--rc:${hTo.color}"><span class="rankup-old">${hFrom.rank}</span><span class="rankup-arrow">▶</span><span class="rankup-new">${hTo.rank}</span></div>
        <h2 class="pixel">REASSESSMENT PASSED</h2><p class="rankup-title" style="color:${hTo.color}">${hTo.title}</p><p class="muted">${hTo.blurb} +💠 3 Essence.</p>
        <div class="modal-actions"><button class="btn btn-primary" data-close>Accept</button></div>`, { onClose: () => { renderAll(); done(); }, sys: 'HUNTER RANK', cls: 'rankup-window' });
    });
  }

  /* ---------- Hero tab: the System sections ---------- */
  function systemFolds() {
    const s = Game.state, S = s.sys, lv = Game.levelInfo(s.hero.totalXP).level;
    const ex = Game.examInfo(), job = Game.jobInfo(), H = Game.hunterRank(lv), x = Game.extractInfo();
    const jobBlock = job.job ? `<div class="sys-row"><span class="sys-big" style="--c:${JOBS[job.job].color}">${JOBS[job.job].icon}</span><div><b>${JOBS[job.job].name}</b><small>${JOBS[job.job].text}</small></div></div>`
      : job.ready ? '<button class="btn btn-primary btn-block" id="job-choose">⚔️ Choose your job</button>'
      : job.trial ? `<div class="sys-row"><span class="sys-big">⚔️</span><div><b>Job change trial · day ${job.trial.days}/${JOB_TRIAL_DAYS}</b><small>Clear the daily quest every day. Miss one and the trial fails (sick days pause it).</small><div class="bar"><div class="fill" style="width:${job.trial.days / JOB_TRIAL_DAYS * 100}%"></div></div></div></div>`
      : job.available ? `<div class="sys-row"><span class="sys-big">⚔️</span><div><b>Job change quest available</b><small>Clear the daily quest ${JOB_TRIAL_DAYS} days in a row to unlock a job: ${Object.values(JOBS).map(j => j.icon + ' ' + j.name).join(', ')}.</small></div></div><button class="btn btn-primary btn-block" id="job-start">Start the trial</button>`
      : job.retry ? `<div class="sys-row"><span class="sys-big">⚔️</span><div><b>Trial failed</b><small>You can try again from ${job.retry}.</small></div></div>`
      : `<div class="sys-row locked"><span class="sys-big">🔒</span><div><b>Job change</b><small>Unlocks at level ${JOB_LEVEL}.</small></div></div>`;
    const examBlock = !ex ? `<div class="sys-row"><span class="hunter-badge rank-${H.rank}" style="--rc:${H.color}">${H.rank}</span><div><b>${H.title}</b><small>${HUNTER_RANKS[S.rankIdx + 1] ? `Next rank exam unlocks at level ${HUNTER_RANKS[S.rankIdx + 1].level}.` : 'The highest rank.'}</small></div></div>`
      : ex.active ? `<div class="sys-row"><span class="hunter-badge" style="--rc:${ex.target.color}">${ex.target.rank}</span><div><b>Rank exam · ${ex.passed}/${EXAM_DAYS} days passed</b><small>Each day: clear the daily quest before 18:00 and do the 📋 exam quest. One failed day ends the exam.</small><div class="bar"><div class="fill" style="width:${ex.passed / EXAM_DAYS * 100}%"></div></div></div></div>`
      : ex.available ? `<div class="sys-row"><span class="hunter-badge" style="--rc:${ex.target.color}">${ex.target.rank}</span><div><b>Reassessment available: ${ex.target.title}</b><small>${EXAM_DAYS} days: clear the daily quest before 18:00 and finish an extra exam quest each day.</small></div></div><button class="btn btn-primary btn-block" id="exam-start">Take the exam</button>`
      : `<div class="sys-row"><span class="hunter-badge" style="--rc:${ex.target.color}">${ex.target.rank}</span><div><b>Exam failed</b><small>Retry from ${ex.retry}.</small></div></div>`;
    const status = `
      <div class="sys-panel">
        <div class="essence-big">💠 <b>${S.essence}</b> <small>Essence</small></div>
        ${examBlock}
        ${jobBlock}
      </div>`;
    const shadows = `
      <p class="muted">Defeat a weekly boss, then extract its shadow. Shadows give permanent bonuses, but every missed daily quest shakes one shadow's loyalty (◆). At 0 it deserts you. Gold and Platinum days restore loyalty to all.</p>
      ${x ? `<div class="arise-cta">${shadowArt(x.tier)}<div><b>${esc(x.name)} can be extracted</b><small>${x.chance}% chance · ${x.tries} attempts · until Sunday</small></div><button class="btn btn-primary arise-btn" id="arise-open">ARISE</button></div>` : ''}
      ${S.shadows.length ? `<div class="shadow-grid">${S.shadows.map(sh => `<div class="shadow-card g${sh.grade}">${shadowArt(sh.tier)}<b>${esc(SHADOWS[sh.tier].name)}</b><small>${SHADOW_GRADES[sh.grade - 1]} · ${SHADOWS[sh.tier].text(Game.shadowBonus(sh))}</small>${loyaltyPips(sh.loyalty)}</div>`).join('')}</div>` : '<p class="empty">No shadows yet. Beat this week\'s boss.</p>'}`;
    const gates = `
      <p class="muted">Keys drop from Gold+ reward boxes, weekly bosses and sometimes enemies. Enter a gate to start a timed workout run. Red Gates can't be left.</p>
      ${S.gate ? '<p class="warn">⚔️ You are inside a gate. Go to Quests.</p>' : ''}
      ${S.keys.length ? `<div class="key-list">${S.keys.map(k => `<button class="gate-key ${k.red ? 'red' : ''}" data-gate-key="${k.id}" style="--gr:${k.red ? '#ff3a3a' : GATE_RANKS[k.rank].color}" ${S.gate ? 'disabled' : ''}><span>${k.rank}</span><b>${k.red ? 'Red Gate' : `${k.rank}-rank gate`}</b><small>${GATE_RANKS[k.rank].n} workouts · ${Math.round(GATE_RANKS[k.rank].minutes * (k.red ? 0.8 : 1))} min</small></button>`).join('')}</div>` : '<p class="empty">No gate keys. Max ' + MAX_KEYS + ' at a time.</p>'}
      <p class="muted tiny">Gates cleared: ${s.stats.gatesCleared || 0}</p>`;
    const open = S.vault.filter(v => !v.claimed).sort((a, b) => (b.cost <= S.essence) - (a.cost <= S.essence) || a.cost - b.cost);
    const claimed = S.vault.filter(v => v.claimed);
    const next = open.find(v => v.cost > S.essence);
    const day = (k) => { try { return new Date(k + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); } catch { return k; } };
    const vcard = (v) => {
      const pct = Math.min(1, S.essence / v.cost), ready = S.essence >= v.cost;
      return `<li class="vcard ${ready ? 'ready' : ''}">
        <div class="vc-top"><span class="vc-icon">🎁</span><div class="vc-name"><b>${esc(v.name)}</b><small>Added ${day(v.added)}</small></div><span class="vc-price">💠 ${v.cost}</span>
          <button type="button" class="vc-del" data-vault-del="${v.id}" aria-label="Remove ${esc(v.name)}" title="Remove">✕</button></div>
        <div class="vc-bar"><div class="fill" style="width:${(pct * 100).toFixed(1)}%"></div></div>
        <div class="vc-foot"><span><b>${Math.min(S.essence, v.cost)}</b> / ${v.cost}</span><span>${ready ? 'Ready to claim!' : `${v.cost - S.essence} to go · ${Math.floor(pct * 100)}%`}</span></div>
        ${ready ? `<button class="btn btn-primary btn-block vc-claim" data-vault-claim="${v.id}">Claim reward</button>` : ''}
      </li>`;
    };
    const vault = `
      <div class="vault-wallet">
        <div class="vw-crystal"><span>💠</span></div>
        <div class="vw-main"><small>YOUR ESSENCE</small><b>${S.essence}</b>
          <span>${open.some(v => v.cost <= S.essence) ? 'A reward is ready to claim!' : next ? `Next: <em>${esc(next.name)}</em> · ${next.cost - S.essence} to go` : 'Add a reward worth fighting for'}</span></div>
      </div>
      <div class="vw-earn"><span>⭐ Gold day <b>+1</b></span><span>💎 Platinum <b>+3</b></span><span>🌀 Gates <b>+1–10</b></span><span>👑 Boss <b>+2</b></span><span>📋 Rank exam <b>+3</b></span><span>❗ Hidden <b>+2–5</b></span></div>
      ${open.length ? `<ul class="vault-cards">${open.map(vcard).join('')}</ul>` : '<p class="vault-empty">🎁 Your vault is empty. Add a real reward you really want, and earn it.</p>'}
      <details class="vault-add" ${open.length ? '' : 'open'}>
        <summary><span>＋</span> Add a reward</summary>
        <form class="va-form" id="vault-form" autocomplete="off">
          <input name="name" maxlength="80" placeholder="What do you want? e.g. New running shoes" required>
          <div class="va-price"><span class="va-label">Price</span>
            ${[[5, 'Treat'], [15, 'Nice'], [40, 'Big'], [100, 'Epic']].map(([n, l]) => `<button type="button" class="va-chip ${n === 15 ? 'on' : ''}" data-vault-preset="${n}"><b>💠 ${n}</b><small>${l}</small></button>`).join('')}
            <input name="cost" type="number" min="1" max="999" value="15" aria-label="Essence price"></div>
          <button class="btn btn-primary btn-block" type="submit">Add to vault</button>
          <p class="muted tiny">A Gold day gives 1 Essence, so 15 is roughly two good weeks.</p>
        </form>
      </details>
      ${claimed.length ? `<div class="vault-trophies"><span class="vt-head">🏆 Claimed rewards</span><div>${claimed.map(v => `<span class="vt-badge" title="Claimed ${day(v.claimed)}">✅ ${esc(v.name)}</span>`).join('')}</div></div>` : ''}`;
    const hid = Game.hiddenInfo();
    const hidden = `
      <p class="muted">Secret quests. Each one has a clue: follow it and the System reveals the quest when you get close.</p>
      <ul class="hidden-list">${hid.map(h => h.found || h.done ? `<li class="${h.done ? 'done' : ''}"><b>${h.done ? '✅' : '❗'} ${esc(h.name)}</b><small>${esc(h.goal)}</small><div class="bar"><div class="fill" style="width:${h.cur / h.need * 100}%"></div></div><small>${h.cur}/${h.need} · reward 💠${h.essence} + ${h.gold} gold</small></li>` : `<li class="hint"><b>❔ Hidden quest</b><em>“${esc(h.clue)}”</em><small>Reward 💠${h.essence}. Follow the clue and the System reveals it.</small></li>`).join('')}</ul>`;
    return `
      ${fold('system', '🔷 Status', `<span class="chip">💠 ${S.essence}</span>`, status, { cls: 'card' })}
      ${fold('shadows', '🌑 Shadow Army', x ? '<span class="chip chip-gold">ARISE</span>' : `<span class="chip">${S.shadows.length}</span>`, shadows, { cls: 'card' })}
      ${fold('tower', '🗼 Endless Tower', `<span class="chip">Floor ${s.sys.tower.floor}</span>`, towerHTML(), { cls: 'card' })}
      ${fold('gates', '🌀 Gates', S.keys.length ? `<span class="chip chip-gold">🗝️ ${S.keys.length}</span>` : '', gates, { cls: 'card' })}
      ${fold('vault', '🎁 Gift Vault', '', vault, { cls: 'card' })}
      ${fold('hidden', '❓ Hidden quests', `<span class="chip">${hid.filter(h => h.done).length}/${hid.length}</span>`, hidden, { cls: 'card' })}`;
  }

  /* ---------- events from the System ---------- */
  function systemEvent(ev, summary) {
    switch (ev.type) {
      case 'essence': summary.push(`💠 +${ev.amount} Essence${ev.why ? ` (${esc(ev.why)})` : ''}`); return true;
      case 'gateKey': summary.push(`🗝️ ${ev.key.red ? '<b>RED</b> gate key' : `${ev.key.rank}-rank gate key`} found! (Hero → Gates)`); return true;
      case 'keyOverflow': summary.push(`🗝️ Key ring full: a ${ev.rank}-rank key was sold for ${ev.gold} gold`); return true;
      case 'boxReady': summary.push('🎁 Daily Reward Box unlocked: earn more ★ before you open it'); return true;
      case 'penaltyCleared': sysWindow('[PENALTY ZONE CLEARED]', '<p>You survived. The penalty is lifted.</p>', { sys: 'SURVIVED', sound: 'victory' }); return true;
      case 'noonHit':
        Arena.foeStrike(ev.dmg).then(() => { speak('cocky'); sysWindow('[SURPRISE ATTACK]', `<p>It's past ${BATTLE.noonHour}:00 and no quest is done yet. The <b>${esc(Art.enemyName(ev.enemy))}</b> struck first: <b>−${ev.dmg} HP</b>.</p><p class="muted">Tomorrow, finish any quest before noon to stop it.</p>`, { sys: 'WARNING', cls: 'sys-red', sound: 'hurt', actions: '<button class="btn btn-primary" data-close>Fight back</button>' }); });
        return true;
      case 'examStep': summary.push('📋 Exam quest done'); return true;
      case 'extractReady': setTimeout(ariseModal, 300); return true;
      case 'penaltyFailed': sysWindow('[PENALTY ZONE FAILED]', `<ul class="report">${penaltyFailedLines(ev)}</ul>`, { sys: 'PENALTY', cls: 'sys-red', sound: 'hurt' }); return true;
      case 'raidLoot': lootModal({ sys: 'RAID CLEARED', onShow: () => { Anime.impact(); Anime.speedLines(null, 'rgba(255,201,60,.9)'); }, burst: '⚔️', title: `${esc(ev.name)} falls!`, intro: `+<b>${fmt(ev.xp)} XP</b> and <b>${fmt(ev.gold)} gold</b>. The raid boss dropped:`, item: ev.item, autoEquip: ev.autoEquip, sound: 'victory' }); return true;
      case 'towerClear':
        if (ev.item) lootModal({ sys: 'GUARDIAN DEFEATED', onShow: () => { Anime.impact(); Anime.speedLines(null, 'rgba(255,201,60,.9)'); }, burst: '🗼', title: `Floor ${ev.floor} cleared!`, intro: `+<b>${fmt(ev.xp)} XP</b> and <b>${fmt(ev.gold)} gold</b>. The guardian dropped:`, item: ev.item, autoEquip: ev.autoEquip, sound: 'victory' });
        else sysWindow(`[FLOOR ${ev.floor} CLEARED]`, `<p>+<b>${fmt(ev.xp)} XP</b> and <b>${fmt(ev.gold)} gold</b>.</p>`, { sys: 'ENDLESS TOWER', sound: 'victory' });
        return true;
      case 'towerFail': sysWindow('[TIME IS UP]', `<p>Floor ${ev.floor} held. Nothing is lost: climb again when you are ready.</p>`, { sys: 'ENDLESS TOWER', sound: 'click' }); return true;
      case 'gateClear': lootModal({ sys: ev.red ? 'RED GATE CLEARED' : 'GATE CLEARED', onShow: () => { Anime.impact(); Anime.speedLines(null, ev.red ? 'rgba(255,70,70,.9)' : 'rgba(120,200,255,.9)'); }, burst: '🌀', title: `${ev.red ? 'Red Gate' : `${ev.rank}-rank gate`} cleared!`, intro: `+<b>${fmt(ev.xp)} XP</b> and <b>${fmt(ev.gold)} gold</b>. The dungeon boss dropped:`, item: ev.item, autoEquip: ev.autoEquip, sound: 'victory' }); return true;
      case 'gateFail': sysWindow(ev.gaveUp ? '[GATE CLOSED]' : '[GATE FAILED]', ev.gaveUp ? '<p>You left the gate. The key crumbled.</p>' : ev.red ? `<ul class="report"><li class="loss">Time ran out inside the Red Gate</li><li class="loss">Lost ${fmt(ev.xpLost)} XP and half your HP</li>${ev.deserted ? `<li class="loss">🌑 <b>${esc(ev.deserted.name)}</b> deserted you</li>` : ''}</ul>` : `<p>Time ran out. You took <b>${ev.dmg}</b> damage escaping the dungeon.</p>`, { sys: ev.gaveUp ? 'GATE' : 'FAILED', cls: ev.gaveUp ? '' : 'sys-red', sound: ev.gaveUp ? 'click' : 'hurt' }); return true;
      case 'hiddenFound': sysWindow('[A HIDDEN QUEST HAS BEEN DISCOVERED]', `<p class="hidden-name">❗ <b>${esc(ev.quest.name)}</b></p><p>${esc(ev.quest.goal)}</p><p class="muted">Reward: 💠 ${ev.quest.essence} Essence and ${ev.quest.gold} gold</p>`, { sys: 'HIDDEN QUEST' }); return true;
      case 'hiddenDone': sysWindow('[HIDDEN QUEST COMPLETE]', `<p class="hidden-name">✅ <b>${esc(ev.quest.name)}</b></p><p>Rewards issued: 💠 <b>${ev.quest.essence}</b> Essence and <b>${ev.quest.gold}</b> gold.</p>`, { sys: 'HIDDEN QUEST', sound: 'achievement' }); return true;
    }
    return false;
  }

  /* ---------- editing custom quests & exercise tracking ---------- */
  function editTaskModal(id) {
    const t = Game.state.tasks.find(x => x.id === id);
    if (!t) return;
    const md = modal(`
      <div class="modal-burst">✏️</div>
      <h2>Edit quest</h2>
      <form id="edit-form" autocomplete="off">
        <label class="field"><span>Name</span><input name="title" maxlength="80" value="${esc(t.title)}" required></label>
        <label class="field"><span>Effort</span><select name="effort">${Object.entries(EFFORTS).map(([k, e]) => `<option value="${k}" ${k === t.effort ? 'selected' : ''}>${e.label} (${e.xp} base XP)</option>`).join('')}</select></label>
        ${t.repeat !== 'once' ? repeatFields(t.repeat, t.days || [], { allowOnce: false }) : ''}
        ${whenField(t.when || 'any')}
        ${t.kind === 'workout' ? exerciseFields('', t.exId, t.amount) + '<p class="muted tiny">Changing the amount applies from now on. Today\'s finished quest keeps its old amount.</p>' : ''}
        <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" type="submit">Save</button></div>
      </form>`, { onClose: renderAll });
    const form = md.root.querySelector('#edit-form');
    form.addEventListener('change', (e) => { if (e.target.classList.contains('ex-select')) syncExerciseFields(form); if (e.target.name === 'repeat') syncRepeat(form); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(form);
      Game.updateTask(id, { title: f.get('title'), effort: f.get('effort'), when: f.get('when'), ...(t.repeat !== 'once' ? { repeat: f.get('repeat'), days: f.getAll('days') } : {}), ...(t.kind === 'workout' ? readExercise(f) : {}) });
      const ev = Game.syncWater();
      Sound.play('loot'); md.close(); toast('✏️ Quest updated'); handleEvents(ev);
    });
  }

  /* One-time popup: connect workouts added before tracking existed to an exercise. */
  function linkWorkoutsModal() {
    const list = Game.unlinkedWorkouts();
    if (!list.length) return;
    enqueueModal((done) => {
      const rows = list.map(t => {
        const d = Game.detectExercise(t.title);
        return `<div class="link-row"><b>🏋️ ${esc(t.title)}</b>${exerciseFields(t.id + '_', d.exId, d.amount)}</div>`;
      }).join('');
      const md = modal(`
        <div class="modal-burst">📊</div>
        <h2>Count your own workouts in your stats</h2>
        <p class="muted">Your own workouts can now count toward your lifetime totals, hero stats and achievements. Check the exercise and fill in how much you do each time.</p>
        <form id="link-form" autocomplete="off">${rows}
          <div class="modal-actions"><button type="button" class="btn btn-ghost" id="link-skip">Don't track these</button><button class="btn btn-primary" type="submit">Save</button></div>
        </form>`, { dismissable: false, onClose: () => { renderAll(); done(); } });
      const form = md.root.querySelector('#link-form');
      list.forEach(t => {
        const d = Game.detectExercise(t.title);
        if (d.customName) { form.querySelector(`[name="${t.id}_exId"]`).value = 'other'; form.querySelector(`[name="${t.id}_customName"]`).value = d.customName; form.querySelector(`[name="${t.id}_customUnit"]`).value = d.customUnit; }
      });
      syncExerciseFields(form);
      form.addEventListener('change', (e) => { if (e.target.classList.contains('ex-select')) syncExerciseFields(form); });
      md.root.querySelector('#link-skip').addEventListener('click', () => { Game.dismissLinking(); md.close(); });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const f = new FormData(form);
        list.forEach(t => Game.updateTask(t.id, readExercise(f, t.id + '_')));
        Sound.play('loot'); md.close(); toast('📊 Your workouts now count in your stats');
      });
    });
  }

  function addRepsModal() {
    const md = modal(`
      <div class="modal-burst">➕</div>
      <h2>Add missing reps</h2>
      <p class="muted">Did a workout that wasn't counted? Add it to your lifetime totals here.</p>
      <form id="reps-form" autocomplete="off">
        ${exerciseFields('', 'pushups', null, { required: true })}
        <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" type="submit">Add</button></div>
      </form>`, { onClose: renderAll });
    const form = md.root.querySelector('#reps-form');
    form.addEventListener('change', (e) => { if (e.target.classList.contains('ex-select')) syncExerciseFields(form); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const { exId, amount } = Game.resolveExercise(readExercise(f));
      if (!exId || !Game.addReps(exId, amount)) { Sound.play('error'); toast('Enter an amount above 0.'); return; }
      const info = Game.exerciseInfo(exId);
      Sound.play('coin'); md.close(); toast(`➕ Added ${amount} ${info.unit} of ${info.name}`);
    });
  }

  /* ---------- notes, day details, weekly review ---------- */
  function noteModal(key) {
    const q = [...Game.quests(), Game.challengeQuest(), ...Game.quickQuests()].find(x => x.key === key);
    const item = q ? { t: q.title } : null;
    const md = modal(`
      <div class="modal-burst">📝</div>
      <h2>Add a note</h2>
      <p class="muted">${item ? esc(item.t) : 'Quest'} · e.g. how it went, how you felt, a new personal best.</p>
      <form id="note-form"><textarea name="note" class="code-box note-box" rows="4" maxlength="280" placeholder="Ran 5.2 km, felt great!">${esc(noteOf(key))}</textarea>
        <div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" type="submit">Save note</button></div></form>`, { onClose: renderAll });
    const ta = md.root.querySelector('textarea'); ta.focus();
    md.root.querySelector('#note-form').addEventListener('submit', (e) => { e.preventDefault(); Game.setNote(key, ta.value); Sound.play('click'); md.close(); toast('📝 Note saved'); });
  }
  function dayModal(key) {
    const today = key === Game.todayKey();
    const h = today ? null : Game.state.history.find(x => x.key === key);
    const items = today ? Game.dayItems() : (h && h.items) || [];
    const reps = today ? {} : (h && h.reps) || {};
    const date = Game.keyToDate(key).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    const result = today ? (Game.state.day.sick ? '🤒 Sick day' : Game.progress().met ? '🏆 Enemy defeated' : '⚔️ Battle in progress') : h ? (h.sick ? `🤒 Sick day${h.met ? ' · recovered' : ''}` : h.rest && h.met ? '😴 Rest day done' : h.met ? `🏆 Beat the ${esc(h.enemy)}` : `💀 Lost to the ${esc(h.enemy)}`) : '';
    const repLines = Object.entries(reps).map(([id, n]) => { const x = Game.exerciseInfo(id); return x ? `<li>${x.icon} ${esc(x.name)}: <b>${n} ${x.unit}</b></li>` : ''; }).join('');
    modal(`
      <div class="modal-burst">📓</div>
      <h2>${date}</h2>
      <p><b>${result}</b></p>
      ${items.length ? `<ul class="day-items">${items.map(x => `<li><span>${x.i} ${esc(x.t)}${x.q ? ' <small class="muted">(Quick Quest)</small>' : ''}</span>${x.n ? `<em>📝 ${esc(x.n)}</em>` : ''}</li>`).join('')}</ul>` : `<p class="muted">${h ? 'This day was saved before the calendar kept details.' : 'Nothing completed yet.'}</p>`}
      ${(today ? Game.state.day.water : h && h.water) ? `<p>💧 Water: <b>${liters(today ? Game.state.day.water : h.water)}</b></p>` : ''}
      ${repLines ? `<h3 class="sub">Reps</h3><ul class="day-reps">${repLines}</ul>` : ''}
      <div class="modal-actions"><button class="btn btn-primary" data-close>Close</button></div>`);
  }
  function reviewModal(r, fromReport = false) {
    if (!r) { toast('No review yet: play a full week first.'); return; }
    const start = Game.keyToDate(r.week), end = Game.keyToDate(r.week); end.setDate(end.getDate() + 6);
    const range = `${start.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
    const reps = Object.entries(r.reps).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id, n]) => { const x = Game.exerciseInfo(id); return x ? `<li>${x.icon} ${esc(x.name)}: <b>${n} ${x.unit}</b></li>` : ''; }).join('');
    const tips = r.slipped.map(sl => `<li><b>${esc(sl.title)}</b>: missed ${sl.missed} of ${sl.scheduled} days. ${sl.missed / sl.scheduled >= 0.6 ? 'Make it smaller (e.g. 5 minutes instead of 15) or move it to fewer days?' : 'Try doing it at the same time every day, like right after breakfast.'} <button class="link-btn" data-edit-habit="${sl.id}">Edit</button></li>`).join('');
    const fn = (done) => {
      const md = modal(`
        <div class="modal-burst">📊</div>
        <h2>Your week in review</h2>
        <p class="muted">${range}</p>
        <div class="stats review-stats">
          <div class="stat"><b>${r.wins}/${r.days}</b><span>Enemies beaten</span></div>
          <div class="stat"><b>${r.quests}</b><span>Quests done</span></div>
          <div class="stat"><b>${r.workouts}</b><span>Workouts</span></div>
        </div>
        ${r.best && r.best.done ? `<p>⭐ Best day: <b>${Game.keyToDate(r.best.key).toLocaleDateString(undefined, { weekday: 'long' })}</b> with ${r.best.done} quests.</p>` : ''}
        ${reps ? `<h3 class="sub">Top exercises</h3><ul class="day-reps">${reps}</ul>` : ''}
        ${r.strong.length ? `<p>💪 Perfect habits: <b>${r.strong.map(esc).join(', ')}</b>. Keep it up!</p>` : ''}
        ${tips ? `<h3 class="sub">Habits that slipped</h3><ul class="review-tips">${tips}</ul>` : '<p>🌟 No habits slipped this week. Amazing!</p>'}
        <div class="modal-actions"><button class="btn btn-primary" data-close>${fromReport ? "Let's make this week better!" : 'Close'}</button></div>`, { onClose: () => { renderAll(); done && done(); }, sys: 'WEEKLY REPORT' });
      md.root.querySelectorAll('[data-edit-habit]').forEach(b => b.addEventListener('click', () => { md.close(); setTimeout(() => editTaskModal(b.dataset.editHabit), 50); }));
    };
    if (fromReport) enqueueModal(fn); else fn();
  }

  /* ---------- quick quest roller ---------- */
  const QP_KEY = 'questfit.quickPrefs';
  let quickPrefs = { kind: 'any', time: 5 };
  try { quickPrefs = { ...quickPrefs, ...JSON.parse(localStorage.getItem(QP_KEY) || '{}') }; } catch { /* ignore */ }
  const saveQuickPrefs = () => { try { localStorage.setItem(QP_KEY, JSON.stringify(quickPrefs)); } catch { /* ignore */ } };
  const quickTimes = (kind) => Object.entries(QUICK_TIMES).filter(([k]) => kind === 'go' || k !== '30');
  function quickModal() {
    let candidate = null, freeReroll = true;
    const seen = [];
    const chips = (name, opts, cur) => opts.map(([v, l]) => `<button type="button" class="look-opt ${String(cur) === String(v) ? 'on' : ''}" data-q${name}="${v}">${l}</button>`).join('');
    const md = modal(`
      <button type="button" class="modal-x" data-close aria-label="Close">✕</button>
      <div class="modal-burst quick-burst" id="quick-dice">🎲</div>
      <h2>Quick Quest</h2>
      <p class="muted">Bored and got a few minutes? Roll a random challenge. Finish it within the time for a ⚡ +25% speed bonus.</p>
      <div class="look-row"><span>Type</span><div class="opts" id="q-kind">${chips('kind', [['workout', '🏋️ Workout'], ['task', '📜 Task'], ['go', '🚌 On the go'], ['any', '🎲 Surprise me']], quickPrefs.kind)}</div></div>
      <p class="muted tiny go-hint" ${quickPrefs.kind === 'go' ? '' : 'hidden'}>🚌 Quiet things you can do sitting down with just your phone: perfect for the bus, train or passenger seat.</p>
      <div class="look-row"><span>Time I have</span><div class="opts" id="q-time">${chips('time', quickTimes(quickPrefs.kind).map(([k, t]) => [k, `${t.icon} ${t.label}`]), quickPrefs.time)}</div></div>
      <div id="quick-result"></div>
      <div class="modal-actions" id="quick-actions"><button class="btn btn-primary btn-block" id="quick-roll">🎲 Roll!</button></div>`);
    // Listen on this popup only (not the shared modal container), so handlers don't pile up between openings.
    const root = md.root.querySelector('.modal');
    const res = root.querySelector('#quick-result'), acts = root.querySelector('#quick-actions');
    root.addEventListener('click', (e) => {
      const k = e.target.closest('[data-qkind]'), t = e.target.closest('[data-qtime]');
      if (k) {
        quickPrefs.kind = k.dataset.qkind;
        if (quickPrefs.kind !== 'go' && quickPrefs.time === 30) quickPrefs.time = 15;
        root.querySelectorAll('[data-qkind]').forEach(b => b.classList.toggle('on', b === k));
        root.querySelector('.go-hint').hidden = quickPrefs.kind !== 'go';
        root.querySelector('#q-time').innerHTML = chips('time', quickTimes(quickPrefs.kind).map(([kk, tt]) => [kk, `${tt.icon} ${tt.label}`]), quickPrefs.time);
        saveQuickPrefs(); Sound.play('click');
      }
      if (t) { quickPrefs.time = +t.dataset.qtime; root.querySelectorAll('[data-qtime]').forEach(b => b.classList.toggle('on', b === t)); saveQuickPrefs(); Sound.play('click'); }
      if (e.target.closest('#quick-roll')) roll(false);
      if (e.target.closest('#quick-reroll')) {
        if (!freeReroll && !Game.payGold(10)) { Sound.play('error'); toast('You need 10 gold to reroll.'); return; }
        const wasFree = freeReroll; freeReroll = false; roll(true, wasFree);
      }
      if (e.target.closest('#quick-accept') && candidate) {
        const q = Game.acceptQuick(candidate);
        Sound.play('buy');
        md.close();
        renderAll();
        toast(`🎲 Quick Quest accepted: ${q.title}`);
        if (q.monster) setTimeout(() => toast(`👾 A wandering ${q.monster.name} is following you!`, 'crit-toast'), 400);
      }
      if (e.target.closest('#quick-skip')) { candidate = null; freeReroll = true; res.innerHTML = ''; acts.innerHTML = '<button class="btn btn-primary btn-block" id="quick-roll">🎲 Roll!</button>'; }
    });
    function roll(isReroll, wasFree) {
      const dice = root.querySelector('#quick-dice');
      animate(dice, 'rolling');
      Sound.play('swap');
      acts.innerHTML = '';
      // flash a few random titles before revealing, like a slot machine
      let n = 0;
      const pool = QUICK_QUESTS.filter(q => q.time === quickPrefs.time && (quickPrefs.kind === 'go' ? q.go : !q.go && (quickPrefs.kind === 'any' || q.kind === quickPrefs.kind)));
      const iv = setInterval(() => {
        const p = pool[Math.floor(Math.random() * pool.length)];
        res.innerHTML = `<div class="quick-card spinning"><span class="quick-icon">${p.icon}</span><b>${esc(p.t.replace(/\{n\}/g, '?'))}</b></div>`;
        if (++n % 2) Sound.play('tick');
        if (n >= 8) { clearInterval(iv); reveal(isReroll, wasFree); }
      }, 85);
    }
    function reveal(isReroll, wasFree) {
      candidate = Game.rollQuick(quickPrefs, seen);
      seen.push(candidate.t);
      const half = Game.quickFullLeft() === 0;
      Sound.play(candidate.monster ? 'bossHit' : 'coin');
      res.innerHTML = `<div class="quick-card ${candidate.monster ? 'has-monster' : ''}">
        <span class="quick-icon">${candidate.icon}</span>
        <b>${esc(candidate.title)}</b>
        <small>${candidate.go ? '🚌 On the go' : candidate.kind === 'workout' ? '🏋️ Workout' : '📜 Task'} · ${QUICK_TIMES[candidate.time].icon} ${QUICK_TIMES[candidate.time].label}${candidate.timer ? ' · ⏱️ timer available' : ''}</small>
        <div class="quick-rewards"><span>+${half ? Math.round(candidate.xp / 2) : candidate.xp} XP</span><span>+${half ? Math.round(candidate.gold / 2) : candidate.gold} 🪙</span><span>⚡ +25% if done in ${QUICK_TIMES[candidate.time].label}</span></div>
        ${half ? '<p class="muted tiny">You\'ve used today\'s 5 full-reward Quick Quests, so this one gives 50%.</p>' : ''}
        ${candidate.monster ? `<div class="monster-alert"><div class="monster-art">${Art.enemy(candidate.monster.tier)}</div><span><b>👾 A wandering ${esc(candidate.monster.name)} appears!</b><small>Finish this quest to beat it: it drops gold or gear.</small></span></div>` : ''}
      </div>`;
      acts.innerHTML = `<button class="btn btn-ghost" id="quick-skip">✖ Skip</button>
        <button class="btn btn-ghost" id="quick-reroll">🔄 Reroll${freeReroll ? ' (free)' : ' 🪙10'}</button>
        <button class="btn btn-primary" id="quick-accept">✅ Accept</button>`;
      if (isReroll && !wasFree) renderAll();
    }
  }

  /* ---------- workout timer ---------- */
  let wakeLock = null;
  function timerModal(key) {
    const q = [...Game.quests(), ...Game.quickQuests()].find(x => x.key === key);
    if (!q || !q.timer) return;
    const total = q.timer;
    let remaining = total, endAt = 0, running = false, iv = null, lastBeep = -1;
    const md = modal(`
      <h2>⏱️ ${esc(q.title)}</h2>
      <p class="muted">${q.quick ? 'Quick Quest' : esc(q.detail)} · the quest completes automatically when the timer ends.</p>
      <div class="timer-ring" id="timer-ring" style="--p:1"><span id="timer-text">${fmtSecs(total)}</span></div>
      <div class="modal-actions">
        <button class="btn btn-primary" id="timer-toggle">▶ Start</button>
        <button class="btn btn-ghost" id="timer-reset">↺ Reset</button>
        <button class="btn btn-ghost" data-close>Cancel</button>
      </div>`, { onClose: () => { clearInterval(iv); releaseWake(); }, dismissable: false });
    const text = md.root.querySelector('#timer-text'), ring = md.root.querySelector('#timer-ring'), btn = md.root.querySelector('#timer-toggle');
    const draw = () => { text.textContent = fmtSecs(Math.ceil(remaining)); ring.style.setProperty('--p', (remaining / total).toFixed(4)); };
    const tick = () => {
      remaining = Math.max(0, (endAt - Date.now()) / 1000);
      const whole = Math.ceil(remaining);
      if (whole <= 3 && whole > 0 && whole !== lastBeep) { lastBeep = whole; Sound.play('tick'); }
      draw();
      if (remaining <= 0) finish();
    };
    const finish = () => {
      clearInterval(iv); running = false;
      Sound.play('timerDone');
      md.close();
      const events = Game.complete(key, { viaTimer: true });
      renderAll();
      const row = document.querySelector(`[data-key="${CSS.escape(key)}"] .xp-chip`) || $('#hero-art');
      withArenaInView(() => handleEvents(events, row));
      toast('⏱️ Time! Quest complete', 'gold');
    };
    btn.addEventListener('click', () => {
      if (running) { clearInterval(iv); running = false; btn.textContent = '▶ Resume'; releaseWake(); return; }
      endAt = Date.now() + remaining * 1000; running = true; btn.textContent = '⏸ Pause';
      iv = setInterval(tick, 200);
      requestWake();
      Sound.play('click');
    });
    md.root.querySelector('#timer-reset').addEventListener('click', () => { clearInterval(iv); running = false; remaining = total; lastBeep = -1; btn.textContent = '▶ Start'; draw(); });
  }
  async function requestWake() { try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { wakeLock = null; } }
  function releaseWake() { try { wakeLock?.release(); } catch { /* ignore */ } wakeLock = null; }

  /* ---------- sync ---------- */
  async function encodeSync() {
    const json = Game.exportData();
    const bytes = new TextEncoder().encode(json);
    if (window.CompressionStream) {
      const gz = await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
      return 'QF1:' + b64(new Uint8Array(gz));
    }
    return 'QF0:' + b64(bytes);
  }
  async function decodeSync(code) {
    code = code.trim().replace(/\s+/g, '');
    if (code.startsWith('{')) return code;
    const [tag, data] = [code.slice(0, 4), code.slice(4)];
    const bytes = unb64(data);
    if (tag === 'QF1:') {
      const buf = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      return new TextDecoder().decode(buf);
    }
    if (tag === 'QF0:') return new TextDecoder().decode(bytes);
    throw new Error('bad code');
  }
  function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(str) { const s = atob(str); const u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return u8; }

  async function copyCode() {
    const code = await encodeSync();
    let copied = false;
    try { await navigator.clipboard.writeText(code); copied = true; } catch { copied = false; }
    const md = modal(`
      <div class="modal-burst">📋</div>
      <h2>${copied ? 'Sync code copied!' : 'Your sync code'}</h2>
      <p class="muted">${copied ? 'Paste it on your other device: Journey → Backup & sync → Paste code.' : 'Copy this code and paste it on your other device: Journey → Backup & sync → Paste code.'} You can send it to yourself by message or email.</p>
      <textarea class="code-box" readonly rows="5">${esc(code)}</textarea>
      <p class="muted tiny">⚠️ Loading a code replaces the progress on the other device.</p>
      <div class="modal-actions"><button class="btn btn-primary" data-close>Done</button></div>`);
    const ta = md.root.querySelector('textarea');
    ta.addEventListener('focus', () => ta.select());
    if (!copied) { ta.focus(); ta.select(); }
  }
  function pasteCode() {
    const md = modal(`
      <div class="modal-burst">📥</div>
      <h2>Paste a sync code</h2>
      <p class="muted">This will <b>replace</b> the progress on this device with the progress from the code.</p>
      <textarea class="code-box" id="paste-box" rows="5" placeholder="QF1:…"></textarea>
      <div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-primary" id="load-code">Load progress</button></div>`);
    md.root.querySelector('#load-code').addEventListener('click', async () => {
      try {
        const json = await decodeSync(md.root.querySelector('#paste-box').value);
        if (!Game.importData(json)) throw new Error('invalid');
        toast('✅ Progress loaded');
        setTimeout(() => location.reload(), 600);
      } catch { Sound.play('error'); toast('❌ That code didn\'t work. Copy it again and paste the whole thing.'); }
    });
  }
  function exportFile() {
    const blob = new Blob([Game.exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `questfit-backup-${Game.todayKey()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('💾 Backup downloaded');
  }
  function importFile(file) {
    const r = new FileReader();
    r.onload = () => {
      if (!confirm('Load this backup? It replaces the progress on this device.')) return;
      if (Game.importData(String(r.result))) { toast('✅ Backup loaded'); setTimeout(() => location.reload(), 600); }
      else { Sound.play('error'); toast('❌ That file is not a QuestFit backup.'); }
    };
    r.readAsText(file);
  }

  /* ---------- reminders ---------- */
  /* ---------- push reminders: 4 taunts a day from the cloud, even with the app closed ---------- */
  const PUSH_KEY = 'questfit.push';
  const pushOn = () => { try { return !!localStorage.getItem(PUSH_KEY); } catch { return false; } };
  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const userTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; } };
  function pushSupport() {
    if (isIOS() && !isStandalone()) return 'ios-install';
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    return 'ok';
  }
  function pushSectionHTML() {
    const times = Game.state.settings.pushTimes, sup = pushSupport(), logged = !!Cloud.info().email;
    const note = (t) => `<p class="push-note">${t}</p>`;
    let body;
    if (sup === 'ios-install') body = note('<b>On iPhone:</b> open this page in Safari, tap <b>Share</b> → <b>Add to Home Screen</b>, then open QuestFit from your Home Screen and turn reminders on there. Needs iOS 16.4 or newer.');
    else if (sup === 'unsupported') body = note('This browser can\'t receive notifications. Try Chrome on Android, or the Home Screen app on iPhone.');
    else if (sup === 'denied') body = note('Notifications are blocked for QuestFit. Allow them in your phone or browser settings, then come back here.');
    else if (!logged) body = note('Log in to <b>cloud sync</b> below first: the reminders are sent from the cloud, so they arrive even when the app is closed.');
    else body = `<div class="push-row">${pushOn()
      ? '<span class="chip push-on-chip">✓ On for this device</span><button type="button" class="btn btn-small btn-ghost" id="push-test">Send a test</button><button type="button" class="btn btn-small btn-ghost" id="push-off">Turn off</button>'
      : '<button type="button" class="btn btn-small btn-primary" id="push-on">🔔 Turn on reminders</button>'}</div>`;
    return `<div class="field push-field"><span>📲 Enemy reminders <small class="muted">(4 a day, even with the app closed)</small></span>
      ${body}
      <div class="push-times">${times.map((t, i) => `<label><small>${['Morning', 'Midday', 'Afternoon', 'Evening'][i]}</small><input type="time" class="time-input" data-push-time="${i}" value="${esc(t)}"></label>`).join('')}</div>
      <small class="muted">Today's enemy taunts you at these times while your quests aren't done. Quiet on rest days, sick days and once you've won. Times are shared by all your devices.</small>
    </div>`;
  }
  function urlB64ToBytes(b64) {
    const pad = '='.repeat((4 - b64.length % 4) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, c => c.charCodeAt(0));
  }
  async function enablePush() {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { toast('Notifications were not allowed.'); renderJourney(); return; }
      const reg = await navigator.serviceWorker.ready;
      const key = await Cloud.pushKey();
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToBytes(key) });
      await Cloud.pushSave(sub, userTz(), Game.state.settings.pushTimes);
      try { localStorage.setItem(PUSH_KEY, sub.endpoint); } catch { /* ignore */ }
      Sound.play('achievement');
      toast('🔔 Reminders on! Sending a test…');
      renderJourney();
      setTimeout(() => Cloud.pushTest().catch(() => {}), 800);
    } catch (e) {
      toast(`Couldn't turn on reminders: ${e.message || e}`);
    }
  }
  async function disablePush() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) { await Cloud.pushRemove(sub.endpoint).catch(() => {}); await sub.unsubscribe(); }
    } catch { /* ignore */ }
    try { localStorage.removeItem(PUSH_KEY); } catch { /* ignore */ }
    toast('🔕 Reminders off for this device');
    renderJourney();
  }
  let pushTimesTimer = null;
  function savePushTimes() {
    const times = [...document.querySelectorAll('[data-push-time]')].map(i => i.value || '12:00');
    Game.setSetting('pushTimes', times);
    clearTimeout(pushTimesTimer);
    pushTimesTimer = setTimeout(() => { if (Cloud.info().email) Cloud.pushTimes(times, userTz()).catch(() => {}); }, 600);
    toast('⏰ Reminder times saved');
  }

  async function notify(title, body) {
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) reg.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'questfit-reminder' });
      else new Notification(title, { body, icon: 'icons/icon-192.png' });
    } catch { /* ignore */ }
  }
  function checkReminder() {
    const s = Game.state;
    if (!s || pushOn() || !s.settings.reminders || !('Notification' in window) || Notification.permission !== 'granted') return;
    const today = Game.todayKey();
    if (s.settings.lastReminded === today || s.day.rest || s.day.sick || Game.progress().met) return;
    const [h, m] = s.settings.reminderTime.split(':').map(Number);
    const now = new Date();
    if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return;
    Game.setSetting('lastReminded', today);
    const p = Game.progress(), d = s.day;
    const left = Math.max(0, d.req.workouts - p.workouts) + Math.max(0, d.req.tasks - p.tasks);
    notify(`⚔️ The ${d.enemy.name} is still standing!`, `“${tauntText()}” — ${left} quest${left === 1 ? '' : 's'} left to beat it before midnight.`);
  }

  /* ================= help & tour ================= */
  /* ---------- What's new ----------
     A timeline of updates that opens by itself once per update. What was seen is remembered on this device only,
     so showing it never touches the save or the cloud. */
  const NEWS_KEY = 'questfit.newsSeen';
  function markNewsSeen() { try { localStorage.setItem(NEWS_KEY, UPDATES[0].id); } catch { /* ignore */ } }
  function unseenUpdates() {
    let seen = null;
    try { seen = localStorage.getItem(NEWS_KEY); } catch { return []; }   // can't remember it: don't show it every time
    const i = UPDATES.findIndex(u => u.id === seen);
    return i >= 0 ? UPDATES.slice(0, i) : UPDATES.filter(u => u.date === UPDATES[0].date);
  }
  function newsModal(fresh, onClose) {
    const day = (k) => Game.keyToDate(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    const row = (u, i) => `<li class="${fresh.includes(u) ? 'new' : ''}" style="--i:${i}"><span class="news-dot">${u.icon}</span>
      <div><small>${day(u.date)}${fresh.includes(u) ? ' <em>NEW</em>' : ''}</small><b>${esc(u.title)}</b>${u.items.map(t => `<p>${esc(t)}</p>`).join('')}</div></li>`;
    const top = fresh.length ? fresh : UPDATES.slice(0, 3), old = UPDATES.filter(u => !top.includes(u));
    modal(`<h2>What's new</h2>
      <ol class="news">${top.map(row).join('')}</ol>
      ${old.length ? `<details class="news-old"><summary>Earlier updates</summary><ol class="news">${old.map(row).join('')}</ol></details>` : ''}
      <div class="modal-actions"><button class="btn btn-primary" data-close>Got it</button></div>`, { sys: 'UPDATE', cls: 'news-modal', onClose });
  }
  function showNews() {
    if (!unseenUpdates().length) return;
    enqueueModal((done) => { Sound.play('bell'); newsModal(unseenUpdates(), () => { markNewsSeen(); done(); }); });
  }

  const TOUR_KEY = 'questfit.tourDone';
  const TOUR = [
    { sel: '#arena', title: 'Your battle', text: 'This is you and today\'s enemy. Every quest you finish makes your hero attack. Beat the enemy by finishing your daily goal before midnight!' },
    { sel: '#hero-card', title: 'Your hero', text: 'Your level, XP and HP. Quests give XP to level up. If the enemy wins at night, you lose HP.' },
    { sel: '#tab-quests .next-card, #tab-quests .quest-list .quest', title: 'Your quests', text: 'Tap a quest when you\'ve done it. Workouts and tasks both count toward beating the enemy.' },
    { sel: '#quick-btn', title: 'Quick Quests', text: 'Bored with a few minutes to spare? Roll a random mini challenge for bonus XP and gold.' },
    { sel: '#add-toggle', title: 'Your own habits', text: 'Add the things you want to make a habit, every day or on certain weekdays. They track streaks and level up.' },
    { sel: '.tabs', title: 'More to explore', text: 'Gear and pets, the shop, your hero stats and skills, and your journey with calendar, habits and settings.' },
    { sel: '#help-btn', title: 'Need help?', text: 'Tap ❓ any time for help or to see this tour again. Good luck, hero! ⚔️' },
  ];
  function startTour() {
    switchTab('quests');
    let i = 0;
    const layer = document.createElement('div');
    layer.className = 'tour-layer';
    layer.innerHTML = '<div class="tour-spot"></div><div class="tour-tip" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(layer);
    const spot = layer.querySelector('.tour-spot'), tip = layer.querySelector('.tour-tip');
    const end = () => { layer.remove(); try { localStorage.setItem(TOUR_KEY, '1'); } catch { /* ignore */ } };
    const show = () => {
      const step = TOUR[i];
      const target = document.querySelector(step.sel);
      if (!target) { i++; if (i < TOUR.length) show(); else end(); return; }
      target.scrollIntoView({ block: 'center' });
      setTimeout(() => {
        const r = target.getBoundingClientRect(), pad = 6;
        Object.assign(spot.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
        tip.innerHTML = `<small>${i + 1} / ${TOUR.length}</small><b>${step.title}</b><p>${step.text}</p>
          <div class="btn-row"><button class="btn btn-ghost btn-small" data-tour="skip">Skip</button><button class="btn btn-primary btn-small" data-tour="next">${i === TOUR.length - 1 ? 'Done!' : 'Next →'}</button></div>`;
        const below = r.bottom + 190 < window.innerHeight;
        tip.style.top = below ? `${r.bottom + 14}px` : '';
        tip.style.bottom = below ? '' : `${window.innerHeight - r.top + 14}px`;
      }, 80);
    };
    layer.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tour]');
      if (!b) return;
      Sound.play('click');
      if (b.dataset.tour === 'skip') return end();
      i++;
      if (i >= TOUR.length) end(); else show();
    });
    show();
  }
  function helpModal() {
    const sec = (t, b) => `<details class="help-sec"><summary>${t}</summary><p>${b}</p></details>`;
    const md = modal(`
      <div class="modal-burst">❓</div>
      <h2>How QuestFit works</h2>
      <button class="btn btn-primary btn-block" id="tour-again">🧭 Show the tour</button>
      <button class="btn btn-ghost btn-block" id="news-again">🎁 What's new</button>
      <div class="help-list">
        ${sec('⚔️ The daily enemy', 'Finish the required number of workouts and tasks before midnight to beat today\'s enemy. Tasks break its armor, workouts take its HP: with the armor broken, workouts hit twice as hard. You get gear, gold and +1 streak. If you don\'t, it hits you at midnight. At 0 HP you\'re knocked out: you lose XP and a piece of gear.')}
        ${sec('🩹 Losing days', (Game.lossRules().soft ? 'On Beginner a lost day costs less: at most one wound (−10% max HP), the enemy only hits ×1.25 harder, there is no noon attack and a failed Penalty Zone takes less. On Intermediate and Hard: ' : '') + 'Every lost day leaves a wound: −10% max HP (30% at most). Potions and gear can\'t heal it, only 2 wins in a row can. The enemy also gets angrier: it hits ×1.5 after one lost day and ×2 after two or more. One win calms it down. Rest days and sick days are always safe.')}
        ${sec('⏰ The noon attack', (Game.lossRules().soft ? 'Not on Beginner. ' : '') + 'If you haven\'t finished any quest by 12:00, the enemy strikes early for a quarter of its normal damage. One quest of any kind stops it. It can\'t knock you out, and it never happens on rest days, sick days or your first day.')}
        ${sec('⬆️ Levels', 'Quests give XP. Each level needs a bit more XP, and higher levels need more quests per day and bigger workouts. Every 5 levels you get a skill point (Hero tab).')}
        ${sec('🏋️ Training mode', 'Tap Start training to do today\'s workouts one by one, set by set, with a rest timer. A workout counts when its last set is done. You can leave halfway and resume later. Gates have the same button.')}
        ${sec('🗼 Endless Tower', `Hero → Tower. Each floor is a short run against the clock, a little harder than the last and sized to your level. Every ${TOWER.guardianEvery}th floor has a guardian with gear and Essence. Up to ${TOWER.perDay} new floors a day. Failing costs nothing.`)}
        ${sec('⚔️ Guild raid', `Journey → Friends. Make a guild or join one (up to ${RAID.maxMembers} players) and fight one boss together each week. Your damage is how much of your own weekly goal you've done, up to 150%, so every difficulty counts the same. If it falls, everyone who helped gets loot. If it survives, nothing is lost.`)}
        ${sec('🔁 Habits', 'Your own quests are your habits. Set them to every day or certain weekdays. Each has its own streak and success rate, and levels up at 7, 30, 100 and 365 completions. See them in Journey → My habits.')}
        ${sec('💧 Water', 'Tap + for every 100 ml you drink, or Glass for 250 ml. Tap − to fix a mistake. At 2 liters your water quest is ticked off by itself. The counter starts again every day, and you can see older days by tapping a day in the calendar.')}
        ${sec('💪 Getting stronger', 'After you do a workout 10 times at the same amount, the app suggests a little more. You decide whether to raise it.')}
        ${sec('🎲 Quick Quests', 'Random 2–15 minute challenges for spare time. They give bonus XP and gold but don\'t count toward the daily goal. The first 5 per day give full rewards.')}
        ${sec('🐾 Pets', 'Earn eggs by reaching goals (see Gear → Pets). An egg hatches after 10 quests. Bring a pet along and it grows with every quest, giving a bonus up to level 10. Pets evolve at level 5 and 10, have a special move you can use once a day (on the battle card), and talk back to the enemy. Doing quests makes them happy (+25% bonus); treats from the shop help too.')}
        ${sec('🎒 Gear & gold', 'Gear gives bonus XP and special effects. Spend gold in the shop on potions, streak shields, crates and eggs. Reforge gear to re-roll its effects.')}
        ${sec('👑 Weekly boss', 'Every quest during the week damages the weekly boss. Beat it by Sunday midnight for Epic+ gear and lots of gold.')}
        ${sec('📝 Notes', 'Tap 📝 on a finished quest to add a note. You can read your notes later by tapping a day in the calendar.')}
        ${sec('🔄 Sync', 'Use cloud sync (Journey → Cloud sync) to keep your phone and computer in sync, or a sync code / backup file.')}
      </div>
      <div class="modal-actions"><button class="btn btn-ghost" data-close>Close</button></div>`);
    md.root.querySelector('#news-again').addEventListener('click', () => newsModal([]));
    md.root.querySelector('#tour-again').addEventListener('click', () => { md.close(); setTimeout(startTour, 100); });
  }

  /* ================= onboarding ================= */
  function onboarding() {
    let chosen = 'beginner';
    const cards = Object.values(DIFFICULTIES).map(D => {
      const r = Game.requirements(1, D.id);
      return `<button type="button" class="diff-card ${D.id === chosen ? 'selected' : ''}" data-pick="${D.id}">
        <span class="diff-icon">${D.icon}</span>
        <b>${D.label}</b>
        <span>${D.blurb}</span>
        <small>Starts at ${r.workouts} workouts + ${r.tasks} tasks a day · push-ups ×${Game.workoutAmount(WORKOUTS[0], 1, D.id)}</small>
      </button>`;
    }).join('');
    const m = modal(`
      <div class="modal-burst">⚔️</div>
      <h2 class="pixel">QuestFit</h2>
      <p>Turn workouts and daily tasks into an adventure. Finish quests to earn XP and gold, level up your hero, defeat enemies and collect gear.</p>
      <form id="start-form">
        <label class="field"><span>Name your hero</span><input name="name" maxlength="20" placeholder="Hero" autofocus></label>
        <div class="field"><span>Create your look</span>
          <div class="creator">
            <div class="creator-preview" id="creator-preview"></div>
            <div class="creator-controls" id="creator-controls"></div>
          </div></div>
        <div class="field"><span>Choose your difficulty</span><div class="diff-cards">${cards}</div></div>
        <button class="btn btn-primary btn-block" type="submit">Begin adventure</button>
        <p class="muted tiny center">Already playing on another device? ${Cloud.configured() ? '<button type="button" class="link-btn" id="onb-cloud">Log in to cloud sync</button> or ' : ''}<button type="button" class="link-btn" id="onb-sync">use a sync code</button></p>
      </form>`, { dismissable: false });
    m.root.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
      chosen = b.dataset.pick;
      m.root.querySelectorAll('[data-pick]').forEach(x => x.classList.toggle('selected', x === b));
    }));
    // Hero creator: live preview of the anime hero (no gear yet; the wooden sword comes after you start).
    const look = { hair: 0, hairColor: 0, skin: 0, eyes: 'blue', eyeShape: 0, scarf: LOOKS.scarves[0], body: 0, beard: 0, glasses: 0 };
    const drawCreator = () => {
      m.root.querySelector('#creator-preview').innerHTML = Art.hero({ look }, 1, { noGear: true, mood: 'happy' });
      const sw = (attr, list, val, color = c => c) => list.map((c, i) => { const v = typeof val === 'number' ? i : c; return `<button type="button" class="swatch ${v === val ? 'on' : ''}" style="background:${color(c)}" data-cl="${attr}" data-val="${v}" aria-label="${attr} ${i + 1}"></button>`; }).join('');
      m.root.querySelector('#creator-controls').innerHTML = `
        ${lookTabs('creator', [
          ['Body', `<div class="opts">${LOOKS.bodies.map((h, i) => `<button type="button" class="look-opt ${i === look.body ? 'on' : ''}" data-cl="body" data-val="${i}">${h}</button>`).join('')}</div>`],
          ['Hair', lookThumbs(look, 'hair', LOOKS.hairStyles, look.hair, 'head', 'cl')],
          ['Hair color', `<div class="opts">${sw('hairColor', LOOKS.hairColors, look.hairColor)}</div>`],
          ['Eyes', `${lookThumbs(look, 'eyeShape', LOOKS.eyeShapes, look.eyeShape, 'face', 'cl')}<p class="opts-label">Eye color</p><div class="opts">${sw('eyes', LOOKS.eyes, look.eyes, k => LOOKS.eyeColors[k])}</div>`],
          ['Skin', `<div class="opts">${sw('skin', LOOKS.skins, look.skin)}</div>`],
          ['Scarf', `<div class="opts">${sw('scarf', LOOKS.scarves, look.scarf)}</div>`],
          ['Facial hair', lookThumbs(look, 'beard', LOOKS.beards, look.beard, 'face', 'cl')],
          ['Glasses', lookThumbs(look, 'glasses', LOOKS.glasses, look.glasses, 'face', 'cl')],
        ])}`;
    };
    drawCreator();
    m.root.querySelector('#creator-controls').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cl]');
      if (!b) return;
      const k = b.dataset.cl;
      look[k] = ['hair', 'hairColor', 'skin', 'body', 'beard', 'glasses', 'eyeShape'].includes(k) ? +b.dataset.val : b.dataset.val;
      if (k === 'body') { look.hair = +b.dataset.val === 1 ? 2 : 0; if (+b.dataset.val === 1) look.beard = 0; }   // a sensible default hairstyle
      Sound.play('click');
      drawCreator();
    });
    m.root.querySelector('#onb-sync').addEventListener('click', () => pasteCode());
    const oc = m.root.querySelector('#onb-cloud'); if (oc) oc.addEventListener('click', () => cloudLoginModal());
    m.root.querySelector('#start-form').addEventListener('submit', (e) => {
      e.preventDefault();
      Game.start(new FormData(e.target).get('name'), chosen, look);
      m.close();
      markNewsSeen();   // everything is new to a new player
      boot();
      reasonsModal(true, () => { let seen = false; try { seen = !!localStorage.getItem(TOUR_KEY); } catch { /* ignore */ } if (!seen) setTimeout(startTour, 300); });
    });
  }

  /* ================= events ================= */
  function switchTab(tab) {
    const changed = currentTab !== tab;
    currentTab = tab;
    document.querySelectorAll('.tab').forEach(t => { t.classList.toggle('active', t.dataset.tab === tab); t.setAttribute('aria-selected', t.dataset.tab === tab); });
    document.querySelectorAll('.tab-panel').forEach(p => {
      p.hidden = p.id !== `tab-${tab}`;
      if (p.hidden) return;
      if (changed) animate(p, 'sec-in');
      // Menus drawn while this tab was hidden have no size yet: place their highlights now.
      requestAnimationFrame(() => p.querySelectorAll('.sec-bar, .lt-bar').forEach(bar => { const on = bar.querySelector('.sec-btn.on, .lt-btn.on'); glide(bar, on, false); centerIn(bar, on, false); }));
    });
    placeTabGlider(changed);
  }
  /* Main tab bar: the glowing highlight glides to the chosen tab. */
  function placeTabGlider(smooth) {
    const bar = document.querySelector('.tabs');
    if (!bar) return;
    let g = bar.querySelector('.tabs-glider');
    if (!g) { g = document.createElement('span'); g.className = 'tabs-glider'; g.setAttribute('aria-hidden', 'true'); bar.prepend(g); }
    watchMenu(bar);
    const t = bar.querySelector('.tab.active');
    bar.classList.toggle('glided', !!(t && t.offsetWidth));
    if (!t || !t.offsetWidth) return;
    g.style.transition = smooth ? '' : 'none';
    g.style.width = t.offsetWidth + 'px'; g.style.height = t.offsetHeight + 'px';
    g.style.transform = `translate(${t.offsetLeft}px, ${t.offsetTop}px)`;
    if (!smooth) { void g.offsetWidth; g.style.transition = ''; }
  }
  window.addEventListener('resize', () => placeTabGlider(false));
  function renderSoundToggle() {
    const b = $('#sound-toggle');
    b.textContent = Sound.muted ? '🔇' : '🔊';
    b.title = Sound.muted ? 'Sound off — tap to turn on' : 'Sound on — tap to mute';
    b.setAttribute('aria-pressed', String(!Sound.muted));
  }
  function drinkPotion() {
    const healed = Game.usePotion();
    if (!healed) return;
    Sound.play('potion');
    renderAll();
    floatText($('#hero-art'), `+${healed} HP`, 'heal');
    handleEvents(Game.checkAchievements());
  }

  function wire() {
    renderSoundToggle();
    $('#help-btn').addEventListener('click', () => { Sound.play('click'); helpModal(); });
    $('#sound-toggle').addEventListener('click', () => { Sound.setMuted(!Sound.muted); renderSoundToggle(); Sound.play('click'); });
    $('#gold-label').addEventListener('click', () => switchTab('shop'));
    document.querySelector('.tabs').addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) { switchTab(b.dataset.tab); Sound.play('click'); } });

    $('#hero-card').addEventListener('click', (e) => { if (e.target.closest('#potion-btn')) drinkPotion(); });
    $('#battle-card').addEventListener('click', (e) => {
      if (e.target.closest('#reasons-btn')) reasonsModal();
      if (e.target.closest('#sick-link')) { Sound.play('click'); sickModal(); return; }
      if (e.target.closest('#pet-move-btn')) {
        const r = Game.usePetMove();
        if (!r.ok) { Sound.play('error'); toast({ nodamage: 'No damage is coming tonight: nothing to absorb!', noboss: 'The weekly boss is already beaten.', nodrop: 'Today\'s drop is already given.' }[r.reason] || 'Not possible right now.'); return; }
        renderAll(); handleEvents(r.events);
        return;
      }
      if (e.target.closest('#unsick-btn')) {
        const r = Game.clearSick();
        if (r.ok) { Sound.play('levelup'); renderAll(); Arena.update(Game.state); toast('💪 Glad you feel better! Back to a normal day.'); greet(); }
        else toast('You already started recovering. Keep resting today!');
      }
    });
    $('#battle-card').addEventListener('toggle', (e) => { if (e.target.id === 'stakes-wrap') stakesOpen = e.target.open; }, true);

    $('#tab-quests').addEventListener('click', (e) => {
      const c = e.target.closest('[data-complete]');
      if (c) {
        const key = c.dataset.complete;
        const li = c.closest('.quest');
        li.classList.add('completing');
        checkBurst(li.querySelector('.check'));
        const rect = li.querySelector('.xp-chip').getBoundingClientRect(), capY = window.scrollY;
        const ghost = { getBoundingClientRect: () => ({ left: rect.left, width: rect.width, top: rect.top + capY - window.scrollY }) };
        const events = Game.complete(key);
        justDone = key;
        setTimeout(() => li.classList.add('collapsing'), 330);
        setTimeout(() => { renderAll(); justDone = null; withArenaInView(() => handleEvents(events, ghost)); }, 560);
        return;
      }
      if (e.target.closest('#chest-btn')) { Sound.play('click'); boxFlow(); return; }
      if (e.target.closest('#train-start, [data-train-now]')) { startTraining(); return; }
      if (e.target.closest('#gate-train')) { startGateTraining(); return; }
      const sk = e.target.closest('[data-skip-next]');
      if (sk) { skipped.add(sk.dataset.skipNext); Sound.play('click'); renderQuests(); return; }
      const sa = e.target.closest('[data-show-all]');
      if (sa) { skipped.add('all:' + sa.dataset.showAll); Sound.play('click'); renderQuests(); return; }
      const fi = e.target.closest('[data-forfeit-info]');
      if (fi) { forfeitInfo(fi.dataset.forfeitInfo); return; }
      const go = e.target.closest('[data-go]');
      if (go) { Sound.play('click'); const [t, f] = go.dataset.go.split(':'); goSection(t, f); return; }
      const gs = e.target.closest('[data-gate-step]');
      if (gs) { Sound.play('check'); const ev = Game.gateStep(+gs.dataset.gateStep); renderAll(); handleEvents(ev); return; }
      if (e.target.closest('#gate-leave')) { if (confirm('Leave the gate? The key will be lost.')) { const ev = Game.leaveGate(); renderAll(); handleEvents(ev); } return; }
      if (e.target.closest('#quick-btn')) { Sound.play('click'); quickModal(); return; }
      const wb = e.target.closest('[data-water]');
      if (wb) { drinkWater(+wb.dataset.water); return; }
      if (e.target.closest('#water-quest')) { const ev = Game.addWaterQuest(); Sound.play('loot'); renderAll(); toast('💧 Water is now a daily quest'); handleEvents(ev); return; }
      const nb = e.target.closest('[data-note]');
      if (nb) { noteModal(nb.dataset.note); return; }
      const ol = e.target.closest('[data-overload]');
      if (ol) { Game.acceptOverload(ol.dataset.overload, Number(ol.dataset.to)); Sound.play('levelup'); renderAll(); toast(`💪 Raised to ${ol.dataset.to}. Let's go!`); return; }
      const os = e.target.closest('[data-ol-snooze]');
      if (os) { Game.snoozeOverload(os.dataset.olSnooze); renderAll(); toast('Okay! I\'ll ask again in a week.'); return; }
      const uq = e.target.closest('[data-unquick]');
      if (uq) { Game.removeQuick(uq.dataset.unquick); Sound.play('undo'); renderAll(); toast('Quick Quest removed'); return; }
      const tm = e.target.closest('[data-timer]');
      if (tm) { timerModal(tm.dataset.timer); return; }
      const sw = e.target.closest('[data-swap]');
      if (sw) {
        const w = Game.swapWorkout(sw.dataset.swap);
        if (w) { Sound.play('swap'); renderAll(); toast(`🔄 Swapped to ${w.name}`); }
        return;
      }
      const ft = e.target.closest('[data-fit]');
      if (ft) {
        const r = Game.rateFit(ft.dataset.fitKey, +ft.dataset.fit);
        if (r) {
          Sound.play('click'); renderAll();
          toast(r.v === 0 ? `🎯 ${r.name}: we keep it like this` : r.limit ? `🎯 ${r.name} is already as ${r.v > 0 ? 'high' : 'low'} as it goes` : `🎯 ${r.name}: ${r.from} → ${r.to} ${r.unit} from the next one`, '', 3200);
        }
        return;
      }
      const u = e.target.closest('[data-undo]');
      if (u) { Sound.play('undo'); Game.undo(u.dataset.undo); renderAll(); toast('↩️ Quest marked as not done'); return; }
      const ed = e.target.closest('[data-edit]');
      if (ed) { editTaskModal(ed.dataset.edit); return; }
      const d = e.target.closest('[data-del]');
      if (d) {
        const t = Game.state.tasks.find(x => x.id === d.dataset.del);
        if (t && confirm(`Delete "${t.title}"?`)) { Game.removeTask(t.id); renderAll(); }
        return;
      }
      if (e.target.closest('#add-toggle')) { addOpen = !addOpen; renderQuests(); if (addOpen) $('#add-form input').focus(); return; }
      if (e.target.closest('#edit-toggle')) { editingTasks = !editingTasks; renderQuests(); }
    });
    $('#tab-quests').addEventListener('input', (e) => {
      const form = e.target.closest('#add-form');
      if (!form) return;
      if (e.target.name === 'title' && form.kind.value !== 'workout') {
        const d = Game.detectExercise(e.target.value);
        if (d.exId) { form.kind.value = 'workout'; form.querySelector('#add-ex').hidden = false; }
      }
      if (e.target.name === 'title') applyDetection(form, '', e.target.value);
      if (e.target.name === 'amount') e.target.dataset.touched = '1';
    });
    $('#tab-quests').addEventListener('change', (e) => {
      const form = e.target.closest('#add-form');
      if (!form) return;
      if (e.target.name === 'repeat') syncRepeat(form);
      if (e.target.name === 'kind') { form.querySelector('#add-ex').hidden = e.target.value !== 'workout'; if (e.target.value === 'workout') applyDetection(form, '', form.title.value); }
      if (e.target.classList.contains('ex-select')) { e.target.dataset.touched = '1'; syncExerciseFields(form); }
    });
    $('#tab-quests').addEventListener('submit', (e) => {
      if (e.target.id !== 'add-form') return;
      e.preventDefault();
      const f = new FormData(e.target);
      const t = Game.addTask({ title: f.get('title'), effort: f.get('effort'), when: f.get('when'), kind: f.get('kind'), repeat: f.get('repeat'), days: f.getAll('days'), date: f.get('date'), ...readExercise(f) });
      if (t) { toast(t.repeat === 'once' && t.day > Game.todayKey() ? `📅 Planned for ${dayLabel(t.day)}: ${t.title}` : `📜 New quest: ${t.title}`); addOpen = false; const ev = Game.syncWater(); renderAll(); handleEvents(ev); }
    });

    $('#tab-gear').addEventListener('click', (e) => {
      const eq = e.target.closest('[data-equip]');
      if (eq) { Sound.play('loot'); const ev = Game.equip(eq.dataset.equip); renderAll(); toast('🛡️ Equipped!'); handleEvents(ev); return; }
      const ue = e.target.closest('[data-unequip]');
      if (ue) { Sound.play('click'); Game.unequip(ue.dataset.unequip); renderAll(); toast(`${SLOTS[ue.dataset.unequip].label} taken off`); return; }
      if (e.target.closest('#unequip-all')) { if (Game.unequipAll()) { Sound.play('click'); renderAll(); toast('All gear taken off'); } return; }
      const sl = e.target.closest('[data-sell]');
      if (sl) {
        const it = Game.state.inventory.find(i => i.id === sl.dataset.sell);
        if (it && confirm(`Sell ${it.name} for ${Game.sellPrice(it)} gold?`)) { Game.discard(it.id); Sound.play('coin'); renderAll(); toast(`🪙 Sold for ${Game.sellPrice(it)} gold`); }
        return;
      }
      const rf = e.target.closest('[data-reforge]');
      if (rf) {
        const it = Game.state.inventory.find(i => i.id === rf.dataset.reforge);
        if (!it || !confirm(`Reforge ${it.name} for ${Game.reforgePrice(it)} gold? Its effects${it.unique ? ' and unique power' : ''} will be re-rolled.`)) return;
        const res = Game.reforge(it.id);
        if (!res.ok) { Sound.play('error'); toast('Not enough gold to reforge.'); return; }
        Sound.play('chest');
        renderAll();
        lootModal({ burst: '🔨', title: 'Reforged!', intro: 'The blacksmith hammers new power into your gear:', item: res.item, autoEquip: true });
        handleEvents(res.events);
        return;
      }
      const sf = e.target.closest('[data-slot-filter]');
      if (sf) {
        backpackFilter = backpackFilter === sf.dataset.slotFilter ? 'all' : sf.dataset.slotFilter;
        openFold('backpack'); Sound.play('click'); renderGear();
        if (backpackFilter !== 'all') document.getElementById('backpack').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const bf = e.target.closest('[data-bp-filter]');
      if (bf) { backpackFilter = bf.dataset.bpFilter; Sound.play('click'); renderGear(); return; }
      const rn = e.target.closest('[data-rename]');
      if (rn) { renamePetModal(rn.dataset.rename); return; }
      const ab = e.target.closest('[data-acc-buy]');
      if (ab) { const r = Game.buyAccessory(ab.dataset.accBuy); if (r.ok) { Sound.play('buy'); toast('🎀 New accessory!'); } else { Sound.play('error'); toast(r.reason === 'gold' ? 'Not enough gold yet.' : 'Not available yet.'); } renderAll(); return; }
      const aw = e.target.closest('[data-acc-wear]');
      if (aw) { const ap = Game.activePet(); if (ap) { Game.wearAccessory(ap.id, aw.dataset.accWear); Sound.play('click'); renderAll(); } return; }
      const pt = e.target.closest('[data-pet]');
      if (pt) { Game.setPet(pt.dataset.pet || null); Sound.play('click'); renderAll(); toast(pt.dataset.pet ? `🐾 ${Game.petName(pt.dataset.pet)} is coming along!` : 'Your pet is resting at home'); return; }
      if (e.target.closest('#look-bare')) { lookBare = !lookBare; Sound.play('click'); renderGear(); return; }
      const lk = e.target.closest('[data-look]');
      if (lk) { Game.setLook({ [lk.dataset.look]: lk.dataset.val || null }); Sound.play('click'); renderAll(); }
    });

    $('#tab-shop').addEventListener('click', (e) => {
      const ci = e.target.closest('[data-crate-info]');
      if (ci) { Sound.play('click'); crateInfo(ci.dataset.crateInfo); return; }
      const b = e.target.closest('[data-buy]');
      if (b) {
        const res = Game.buy(b.dataset.buy);
        if (!res.ok) { Sound.play('error'); toast(res.reason === 'max' ? 'You already have the maximum.' : res.reason === 'nopet' ? 'Bring a pet along first (Gear → Pets).' : 'Not enough gold yet.'); return; }
        if (res.id === 'treat') { Sound.play('potion'); renderAll(); toast(`🍖 ${Game.petName(res.pet)} loved it! Mood: ${Game.petMood(res.pet).label}`); setTimeout(() => Arena.petSay(Taunts.petLine(res.pet, 'cheer', { name: Game.state.hero.name })), 300); handleEvents(res.events); return; }
        Sound.play('buy');
        renderAll();
        if (res.item) lootModal({ burst: b.dataset.buy === 'epic' ? '💎' : b.dataset.buy === 'anime' ? '🎌' : '📦', title: 'Crate opened!', intro: res.item.set ? `A ${GEAR_SETS[res.item.set].name} set piece:` : 'You got:', item: res.item, autoEquip: res.autoEquip, sound: 'chest' });
        else toast(res.id === 'potion' ? '🧪 Health potion bought' : '🛡️ Streak shield bought');
        handleEvents(res.events);
        return;
      }
      if (e.target.closest('#potion-btn2')) drinkPotion();
    });

    $('#tab-hero').addEventListener('click', (e) => {
      const sk = e.target.closest('[data-skill]');
      if (sk && Game.spendSkill(sk.dataset.skill)) { Sound.play('loot'); renderAll(); toast(`🌳 ${SKILLS[sk.dataset.skill].label} upgraded!`); return; }
      if (e.target.closest('#reset-skills') && confirm('Reset all skill points? You can spend them again.')) { Game.resetSkills(); renderAll(); }
      if (e.target.closest('#tower-climb')) { climbTower(); return; }
      if (e.target.closest('#arise-open')) { ariseModal(); return; }
      if (e.target.closest('#job-choose')) { jobModal(); return; }
      if (e.target.closest('#job-start')) { if (Game.startJobTrial().ok) { sysWindow('[JOB CHANGE QUEST]', `<p>Clear the daily quest <b>${JOB_TRIAL_DAYS} days in a row</b>. Sick days pause the trial. One missed day and it fails.</p>`, { sys: 'QUEST ACCEPTED' }); renderAll(); } return; }
      if (e.target.closest('#exam-start')) { if (Game.startExam().ok) { sysWindow('[REASSESSMENT]', `<p>For the next <b>${EXAM_DAYS} days</b>: clear the daily quest before 18:00 and finish the 📋 exam quest. One failed day ends the exam.</p>`, { sys: 'RANK EXAM' }); renderAll(); } return; }
      const gk = e.target.closest('[data-gate-key]');
      if (gk) { enterGate(gk.dataset.gateKey); return; }
      const vc = e.target.closest('[data-vault-claim]');
      if (vc) {
        const v = Game.state.sys.vault.find(x => x.id === vc.dataset.vaultClaim);
        if (v && confirm(`Claim "${v.name}" for ${v.cost} Essence?`)) {
          const r = Game.claimVault(v.id);
          if (r.ok) { Anime.speedLines(null, 'rgba(122,232,255,.9)'); sysWindow('[REWARD CLAIMED]', `<div class="real-reward big"><b>${esc(r.gift.name)}</b></div><p>You earned this. Go get it.</p>`, { sys: 'GIFT VAULT', sound: 'levelup', actions: '<button class="btn btn-primary" data-close>Claimed! 🎉</button>' }); }
        }
        return;
      }
      const vp = e.target.closest('[data-vault-preset]');
      if (vp) { const f = vp.closest('form'); f.querySelector('[name=cost]').value = vp.dataset.vaultPreset; f.querySelectorAll('[data-vault-preset]').forEach(x => x.classList.toggle('on', x === vp)); Sound.play('click'); return; }
      const vd = e.target.closest('[data-vault-del]');
      if (vd && confirm('Remove this gift from your vault?')) { Game.removeVault(vd.dataset.vaultDel); renderAll(); }
    });
    $('#tab-hero').addEventListener('submit', (e) => {
      if (e.target.id !== 'vault-form') return;
      e.preventDefault();
      const f = new FormData(e.target);
      if (Game.addVault(f.get('name'), f.get('cost'))) { Sound.play('loot'); renderAll(); toast('🎁 Added to your Gift Vault'); }
    });

    $('#tab-journey').addEventListener('click', async (e) => {
      if (e.target.closest('#push-on')) { enablePush(); return; }
      if (e.target.closest('#push-off')) { disablePush(); return; }
      if (e.target.closest('#push-test')) { Cloud.pushTest().then(r => toast(r && r.sent ? '📲 Test sent: check your notifications' : 'No device got it. Try turning reminders off and on.')).catch(() => toast('Test failed')); return; }
      const cal = e.target.closest('[data-cal]');
      if (cal) { calOffset = Math.max(0, calOffset + Number(cal.dataset.cal)); renderJourney(); return; }
      const db = e.target.closest('[data-diff]');
      if (db && db.dataset.diff !== Game.state.hero.difficulty) {
        const D = DIFFICULTIES[db.dataset.diff];
        if (confirm(`Switch to ${D.label}? Today's workouts will be regenerated for the new mode. Your level and gear stay.`)) { Game.setDifficulty(D.id); renderAll(); toast(`${D.icon} ${D.label} mode`); }
        return;
      }
      if (e.target.closest('#reasons-btn2')) { reasonsModal(); return; }
      if (e.target.closest('#add-reps')) { addRepsModal(); return; }
      const dy = e.target.closest('[data-day]');
      if (dy) { dayModal(dy.dataset.day); return; }
      if (e.target.closest('#review-btn')) { reviewModal(Game.weekReview(Game.lastWeekKey())); return; }
      if (e.target.closest('#copy-sql')) { try { await navigator.clipboard.writeText(CLOUD_SQL); toast('📋 SQL copied'); } catch { toast('Select the code and copy it'); } return; }
      if (e.target.closest('#cloud-sync')) { Cloud.sync('manual'); return; }
      if (e.target.closest('#cloud-logout')) { if (confirm('Log out of cloud sync on this device? Your progress stays here.')) { await Cloud.signOut(); renderCloudCard(); toast('Logged out of cloud sync'); } return; }
      if (e.target.closest('#cloud-reset')) { if (confirm('Remove the Supabase project details from this device?')) { Cloud.setConfig('', ''); await Cloud.signOut(); renderCloudCard(); } return; }
      if (e.target.closest('#copy-code')) { copyCode(); return; }
      if (e.target.closest('#paste-code')) { pasteCode(); return; }
      if (e.target.closest('#export-file')) { exportFile(); return; }
      if (e.target.closest('#import-file')) { $('#import-input').click(); return; }
      if (e.target.closest('#install-btn') && installPrompt) {
        installPrompt.prompt();
        try { await installPrompt.userChoice; } catch { /* ignore */ }
        installPrompt = null; renderJourney(); return;
      }
      if (e.target.closest('#reset-btn') && confirm('Start over? This deletes your hero, level and gear. Tip: download a backup first.')) {
        Game.reset(); $('#app').hidden = true; onboarding();
      }
    });
    $('#tab-journey').addEventListener('input', (e) => { if (e.target.id === 'vol') $('#vol-val').textContent = e.target.value + '%'; });
    $('#tab-journey').addEventListener('change', async (e) => {
      if (e.target.id === 'import-input' && e.target.files[0]) importFile(e.target.files[0]);
      if (e.target.id === 'rest-day') { Game.setSetting('restDay', e.target.value === '' ? null : Number(e.target.value)); toast(e.target.value === '' ? 'No rest day' : '😴 Rest day saved — starts from the next one'); }
      if (e.target.id === 'vol') { Sound.setPrefs({ volume: Number(e.target.value) / 100 }); Sound.play('coin'); }
      if (e.target.id === 'snd-sfx') { Sound.setPrefs({ sfx: e.target.checked }); Sound.play('click'); }
      if (e.target.id === 'snd-voice') { Sound.setPrefs({ voice: e.target.checked }); Sound.play('blip'); }
      if (e.target.id === 'vibrate-on') { Anime.setVibrate(e.target.checked); if (e.target.checked) Anime.vibrate(40); }
      if (e.target.id === 'jump-battle') { Game.setSetting('jumpToBattle', e.target.checked); toast(e.target.checked ? '🏟️ Jumping to the battle is on' : 'Jumping to the battle is off'); }
      if (e.target.id === 'taunt-mode') { Game.setSetting('taunts', e.target.value); if (e.target.value === 'off') Arena.hideBubble(); else greet(); toast(e.target.value === 'off' ? '🤐 Taunts off' : e.target.value === 'savage' ? '🔥 Savage taunts on. You asked for it.' : '💬 Taunts on'); }
      if (e.target.matches && e.target.matches('[data-push-time]')) savePushTimes();
      if (e.target.id === 'remind-time') Game.setSetting('reminderTime', e.target.value || '18:00');
      if (e.target.id === 'remind-on') {
        if (e.target.checked) {
          const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
          Game.setSetting('reminders', perm === 'granted');
          if (perm === 'granted') { toast('🔔 Reminder on'); notify('🔔 Reminders are on', `We'll nudge you at ${Game.state.settings.reminderTime} if the enemy is still standing.`); }
          else toast('Notifications were not allowed.');
          renderJourney();
        } else { Game.setSetting('reminders', false); toast('🔕 Reminder off'); }
      }
    });
    $('#tab-journey').addEventListener('submit', async (e) => {
      if (e.target.id === 'cloud-config-form') {
        e.preventDefault();
        const f = new FormData(e.target);
        if (!/^https:\/\/.+/.test(f.get('url')) || String(f.get('anonKey')).trim().length < 20) { Sound.play('error'); toast('Check the Project URL (starts with https://) and the key.'); return; }
        Cloud.setConfig(f.get('url'), f.get('anonKey'));
        await Cloud.init({ onConflict: cloudConflict, onApplied: cloudApplied });
        renderCloudCard(); toast('☁️ Saved! Now log in or create an account.');
        return;
      }
      if (e.target.id === 'cloud-login-form') {
        e.preventDefault();
        const f = new FormData(e.target), act = e.submitter && e.submitter.value;
        try {
          if (act === 'up') { const r = await Cloud.signUp(f.get('email'), f.get('password')); toast(r.confirm ? '📧 Check your email to confirm, then log in here.' : '☁️ Account created. Sync is on!'); }
          else { const r = await Cloud.signIn(f.get('email'), f.get('password')); r.leaked ? toast(LEAKED_NOTE, '', 9000) : toast('☁️ Logged in. Sync is on!'); }
          Sound.play('buy');
        } catch (err) { Sound.play('error'); toast(`❌ ${err.message}`); }
        renderCloudCard();
        return;
      }
      if (e.target.id !== 'rename-form') return;
      e.preventDefault();
      Game.rename(new FormData(e.target).get('name'));
      renderAll(); toast('Name saved');
    });

    document.addEventListener('toggle', (e) => {
      const d = e.target;
      if (d && d.dataset && d.dataset.fold) { folds[d.dataset.fold] = d.open; try { localStorage.setItem(FOLD_KEY, JSON.stringify(folds)); } catch { /* ignore */ } }
    }, true);
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; if (Game.state) renderJourney(); });

    const tick = () => { if (Game.state) { const rep = Game.ensureToday(); if (rep) { renderAll(); showReport(rep); vsIntro(); } const se = Game.systemTick(); if (se.length) { renderAll(); handleEvents(se); } noonCheck(); checkReminder(); } };
    setInterval(tick, 60 * 1000);
    let lastKey = Game.todayKey(), comboWas = false;
    setInterval(() => {
      const el = document.getElementById('day-countdown');
      if (el) el.textContent = countdownText();
      if (Game.state) {
        const cm = document.getElementById('combo-meter');
        const t = comboText();
        if (cm) { cm.textContent = t; cm.hidden = !t; }
        if (comboWas && !t) toast('⚡ Combo ended');
        document.querySelectorAll('[data-speed]').forEach(el => { el.textContent = speedText(+el.dataset.speed); });
        let gateOver = false;
        document.querySelectorAll('[data-until]').forEach(el => { const ms = +el.dataset.until - Date.now(); el.textContent = fmtLeft(ms); el.classList.toggle('hurry', ms < 5 * 60000); if (ms <= 0) gateOver = true; });
        if (gateOver) { const se = Game.systemTick(); if (se.length) { renderAll(); handleEvents(se); } }
        const mode = Game.state.settings.taunts || 'normal';
        const idleMs = (mode === 'savage' ? 5 : 10) * 60 * 1000, now = Date.now();
        if (mode !== 'off' && !document.hidden && !$('#modal-root').children.length && !Arena.isBusy() && !Game.state.day.rest && !Game.state.day.sick && !Game.progress().met
          && now - lastActivity > idleMs && now - lastTauntAt > idleMs) speak(Game.stakes().knockout ? 'cocky' : 'idle');
        comboWas = !!t;
      }
      const key = Game.todayKey();
      if (key !== lastKey) { lastKey = key; tick(); }
    }, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); if (Game.state && Date.now() - lastTauntAt > 30 * 60 * 1000) greet(); } });
  }

  /* The noon attack. If you're logged in, first ask the cloud whether you already did a quest on another device. */
  let noonBusy = false, cloudReady = false;
  async function noonCheck() {
    if (noonBusy || !cloudReady || document.hidden || !Game.noonDue()) return;
    noonBusy = true;
    try {
      if (Cloud.user()) { await Cloud.sync('noon'); if (Cloud.info().status !== 'synced') return; }
      const ev = Game.noonStrike();
      if (ev.length) { renderAll(); handleEvents(ev); }
    } finally { noonBusy = false; }
  }

  function boot() {
    const report = Game.ensureToday();
    $('#app').hidden = false;
    renderAll();
    switchTab(currentTab);
    showReport(report);
    vsIntro();
    handleEvents(Game.checkAchievements());
    handleEvents([...Game.systemTick(), ...Game.checkHidden()]);
    linkWorkoutsModal();
    showNews();
    checkReminder();
    lastActivity = Date.now();
    setTimeout(greet, 900);
    try {
      if (!localStorage.getItem(TOUR_KEY) && Game.state.stats.workouts + Game.state.stats.tasks > 0) {
        localStorage.setItem(TOUR_KEY, '1');
        setTimeout(() => toast('❓ New: tap the ? at the top for help or a tour of the app'), 2500);
      }
    } catch { /* ignore */ }
  }

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  Game.onSave(() => { Cloud.scheduleUpload(); Cloud.scheduleCard(heroCardData); scheduleRaid(); Jarvis.schedule(); });
  // JARVIS link: today's starred JARVIS tasks arrive as quests; finished quests tick off in JARVIS.
  Jarvis.onChange(({ added, removed }) => {
    if (!added && !removed) return;
    renderAll();
    if (added) toast(`🛰️ ${added} new quest${added === 1 ? '' : 's'} from JARVIS`);
  });
  let pushRefreshed = false;
  Cloud.onChange((ci) => {
    if (ci.status === 'synced') Jarvis.schedule(300);
    if (ci.status === 'synced' && !friendsState.at && document.getElementById('friends-card')) loadFriends();
    if (ci.status === 'synced' && !raid.at && Game.state && !$('#app').hidden) loadRaid();
    if (ci.status === 'synced' && pushOn() && !pushRefreshed && Game.state) { pushRefreshed = true; Cloud.pushTimes(Game.state.settings.pushTimes, userTz()).catch(() => {}); }
    const st = document.getElementById('cloud-status');
    if (st) st.innerHTML = cloudStatusText(ci); else if (document.getElementById('cloud-card')) renderCloudCard();
  });
  Icons.watch();
  wire();
  if (Game.load()) boot(); else onboarding();
  Cloud.init({ onConflict: cloudConflict, onApplied: cloudApplied }).then(() => { cloudReady = true; noonCheck(); });
  // Check for changes from the other device when coming back to the app, and every 2 minutes while open.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Cloud.sync('focus'); });
  setInterval(() => { if (!document.hidden) Cloud.sync('poll'); }, 2 * 60 * 1000);
})();
