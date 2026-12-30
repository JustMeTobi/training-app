/* QuestFit training mode: a full-screen "dungeon" that runs your workouts one by one, set by set.
   A quest is only completed (through the normal game rules) when its last set is done.
   Used for today's workouts and for gates. Sets already done are kept in the save, so you can leave and come back. */
const Training = (() => {
  const REST = 30, MORE = 15;
  let layer = null, run = null, timer = null;

  /* Split an amount into sets that add up to exactly that amount. */
  function splitSets(amount, unit) {
    const whole = Number.isInteger(amount) && amount > 0;
    let n = 1;
    if (whole && String(unit).startsWith('reps')) n = Math.min(5, Math.ceil(amount / 15));
    else if (whole && unit === 'sec') n = Math.min(4, Math.ceil(amount / 60));
    if (!whole || n <= 1) return [amount];
    const base = Math.floor(amount / n), extra = amount % n;
    return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0));
  }
  const seconds = (amount, unit) => unit === 'sec' ? amount : unit === 'min' ? Math.round(amount * 60) : 0;
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  /* opts: { title, items(): [{ key, title, icon, amount, unit, rate }] still to do, finish(item): events,
             getDone(key), setDone(key, n), deadline, foe, doneText, hooks: { esc, onClose(events), wake, sleep } } */
  function open(opts) {
    if (layer) return;
    if (!opts.items().length) return;
    run = { ...opts, events: [], later: [], started: Date.now(), sets: 0, xp: 0, rest: null, count: null, rate: null, over: false };
    run.total = opts.items().reduce((n, it) => n + splitSets(it.amount, it.unit).length, 0);
    layer = document.createElement('div');
    layer.className = 'train-layer';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', opts.title);
    const s = Game.state;
    layer.innerHTML = `<div class="train">
      <div class="train-top"><button class="train-x" data-train="leave" aria-label="Leave training">✕</button><b>${run.hooks.esc(opts.title)}</b><span class="train-clock" id="train-clock"></span></div>
      <div class="train-stage"><div class="train-hero">${Art.hero(s, Game.levelInfo(s.hero.totalXP).level)}</div><div class="train-foe">${Art.enemy(opts.foe ?? s.day.enemy.tier, { stage: true })}</div></div>
      <div class="train-bar"><div class="fill"></div></div>
      <div class="train-body"></div></div>`;
    layer.addEventListener('click', click);
    document.body.appendChild(layer);
    document.body.classList.add('training');
    run.hooks.wake();
    timer = setInterval(tick, 250);
    draw();
  }
  /* The exercise in front of you: the first one still open that you haven't put off. */
  function current() {
    const list = run.items();
    const rank = (x) => run.later.indexOf(x.key);
    return list.slice().sort((a, b) => rank(a) - rank(b))[0];
  }
  /* The enemy's HP: the share of sets still to do (sets done before you left count too). */
  function progress() {
    const left = run.items().reduce((n, it) => { const len = splitSets(it.amount, it.unit).length; return n + len - Math.min(run.getDone(it.key), len - 1); }, 0);
    return run.total ? Math.min(1, left / run.total) : 0;
  }
  function draw() {
    const E = run.hooks.esc, body = layer.querySelector('.train-body');
    layer.querySelector('.train-bar .fill').style.width = `${(progress() * 100).toFixed(1)}%`;
    const it = current();
    if (!it) return finishScreen(body);
    const sets = splitSets(it.amount, it.unit), at = Math.min(run.getDone(it.key), sets.length - 1);
    const dots = sets.map((_, i) => `<i class="${i < at ? 'on' : i === at ? 'now' : ''}"></i>`).join('');
    const what = `${sets[at]} ${E(it.unit)}`;
    if (run.rest) {
      const r = run.rate;
      body.innerHTML = `<p class="train-label">REST</p><p class="train-big" id="train-count"></p>
        ${r ? `<div class="train-rate"><p>How was ${E(r.name)}?</p><div class="fit-row">${[[1, 'Too easy'], [0, 'Just right'], [-1, 'Too hard']].map(([v, l]) => `<button class="fit-btn ${Game.fitAnswer(r.key) === v ? 'on' : ''}" data-train="rate" data-v="${v}">${l}</button>`).join('')}</div></div>` : ''}
        <p class="train-next">Next: <b>${it.icon} ${E(it.title)}</b> · set ${at + 1} of ${sets.length} · ${what}</p>
        <div class="train-row"><button class="btn btn-ghost" data-train="more">+${MORE} s</button><button class="btn btn-primary" data-train="skip-rest">Skip rest</button></div>`;
    } else {
      const secs = seconds(sets[at], it.unit), c = run.count;
      body.innerHTML = `<p class="train-label">SET ${at + 1} OF ${sets.length}</p><div class="train-dots">${dots}</div>
        <p class="train-name">${it.icon} ${E(it.title)}</p>
        <p class="train-big" id="train-count">${secs ? clock(c ? c.left : secs) : sets[at]}</p>
        <p class="train-unit">${secs ? what : E(it.unit)}</p>
        ${secs
          ? `<button class="btn btn-primary btn-block train-main" data-train="${c && c.running ? 'pause' : 'start'}">${c && c.running ? '⏸ Pause' : c ? '▶ Resume' : '▶ Start'}</button><button class="link-btn" data-train="done">I already did it</button>`
          : '<button class="btn btn-primary btn-block train-main" data-train="done">✓ Set done</button>'}
        ${run.items().length > 1 ? '<button class="btn btn-ghost btn-small" data-train="later">Do this one later ›</button>' : ''}`;
    }
    tick();
  }
  function setDone() {
    const it = current();
    if (!it || run.over) return;
    if (run.deadline && Date.now() > run.deadline) return close();
    const sets = splitSets(it.amount, it.unit), n = run.getDone(it.key) + 1;
    run.sets++;
    run.count = null;
    run.rate = null;
    Sound.play('check');
    Anime.vibrate(25);
    Art.playHero(layer.querySelector('.train-hero'), 'attack', 90);
    setTimeout(() => layer && Art.playFoe(layer.querySelector('.train-foe'), 'hit', 130), 250);
    if (n >= sets.length) {
      run.setDone(it.key, 0);
      const events = run.finish(it);
      run.events.push(...events);
      run.xp += events.filter(e => ['xp', 'bonus', 'gateClear', 'towerClear'].includes(e.type)).reduce((a, e) => a + (e.amount ?? e.xp ?? 0), 0);
      run.later = run.later.filter(k => k !== it.key);
      if (it.rate && Game.canRate(it.key)) run.rate = { key: it.key, name: it.title };
    } else run.setDone(it.key, n);
    if (current()) run.rest = Date.now() + REST * 1000;
    draw();
  }
  function tick() {
    if (!layer) return;
    // A new day has started while you were training: today's list is gone.
    if (Game.state.day.key !== Game.todayKey() || (!run.over && run.deadline && Date.now() > run.deadline)) return close();
    if (!run.over) layer.querySelector('#train-clock').textContent = run.deadline ? clock(Math.max(0, (run.deadline - Date.now()) / 1000)) : clock((Date.now() - run.started) / 1000);
    const el = layer.querySelector('#train-count');
    if (run.rest) {
      const left = Math.ceil((run.rest - Date.now()) / 1000);
      if (left <= 0) { run.rest = null; Sound.play('timerDone'); Anime.vibrate([60, 40, 60]); draw(); }
      else if (el) el.textContent = clock(left);
    } else if (run.count && run.count.running) {
      run.count.left = Math.max(0, Math.ceil((run.count.end - Date.now()) / 1000));
      if (el) el.textContent = clock(run.count.left);
      if (run.count.left <= 0) { Sound.play('timerDone'); Anime.vibrate([60, 40, 60]); setDone(); }
    }
  }
  function finishScreen(body) {
    if (!run.over) { run.over = true; run.time = clock((Date.now() - run.started) / 1000); Sound.play('victory'); setTimeout(() => layer && Art.playFoe(layer.querySelector('.train-foe'), 'defeat', 230, 'ko'), 500); }
    const r = run.rate;
    body.innerHTML = `<p class="train-label">${run.doneText || 'TRAINING COMPLETE'}</p><p class="train-big">⚔️</p>
      <div class="train-stats"><span><b>${run.time}</b>time</span><span><b>${run.sets}</b>sets</span><span><b>+${run.xp}</b>XP</span></div>
      ${r ? `<div class="train-rate"><p>How was ${run.hooks.esc(r.name)}?</p><div class="fit-row">${[[1, 'Too easy'], [0, 'Just right'], [-1, 'Too hard']].map(([v, l]) => `<button class="fit-btn ${Game.fitAnswer(r.key) === v ? 'on' : ''}" data-train="rate" data-v="${v}">${l}</button>`).join('')}</div></div>` : ''}
      <button class="btn btn-primary btn-block train-main" data-train="leave">Claim rewards</button>`;
  }
  function click(e) {
    const b = e.target.closest('[data-train]');
    if (!b) return;
    const a = b.dataset.train;
    if (a === 'leave') return close();
    if (a === 'done') return setDone();
    if (a === 'more') run.rest += MORE * 1000;
    if (a === 'skip-rest') run.rest = null;
    if (a === 'rate') { Game.rateFit(run.rate.key, +b.dataset.v); Sound.play('click'); }
    if (a === 'later') { const it = current(); run.later = run.later.filter(k => k !== it.key).concat(it.key); run.count = null; }
    if (a === 'start') {
      const it = current(), sets = splitSets(it.amount, it.unit);
      const left = run.count ? run.count.left : seconds(sets[Math.min(run.getDone(it.key), sets.length - 1)], it.unit);
      run.count = { running: true, left, end: Date.now() + left * 1000 };
      Sound.play('click');
    }
    if (a === 'pause') run.count.running = false;
    draw();
  }
  /* Rewards and pop-ups are handed to the app when you leave, so nothing interrupts a set. */
  function close() {
    if (!layer) return;
    clearInterval(timer);
    layer.remove();
    layer = null;
    document.body.classList.remove('training');
    run.hooks.sleep();
    const events = run.events, onClose = run.hooks.onClose;
    run = null;
    onClose(events);
  }
  return { open, splitSets, isOpen: () => !!layer };
})();
