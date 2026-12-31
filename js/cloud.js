/* QuestFit — cloud sync between devices using Supabase (free tier).
 * One row per user in the "saves" table holds the whole save as JSON.
 * Sync rule: whichever side changed since the last sync wins; if both changed, the player chooses.
 */
'use strict';

const Cloud = (() => {
  const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
  // Fingerprint of that exact file: the browser refuses to run it if even one byte was changed.
  const LIB_HASH = 'sha384-0w2KAL2YHP6wKOkUDzkCDGgVvfmHnj02DHeQ6XcHOgTfFsGyonKOpShMH1x6nk9o';
  const CFG_KEY = 'questfit.cloud.cfg';
  const SYNC_KEY = 'questfit.cloud.lastSync';
  let client = null, user = null, status = 'off', lastError = '', pushTimer = null, busy = false;
  let listeners = [];
  let conflictHandler = null;   // async (local, remote) => 'local' | 'cloud'
  let appliedHandler = null;    // () => void, after a cloud save replaced the local one

  const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
  function config() {
    const file = window.QUESTFIT_CLOUD || {};
    let saved = {};
    try { saved = JSON.parse(read(CFG_KEY, '{}')); } catch { saved = {}; }
    // The project built into the app always wins; typed-in details are only used when none is built in.
    if (file.url && file.anonKey) return { url: file.url.trim(), anonKey: file.anonKey.trim(), builtIn: true };
    return { url: (saved.url || '').trim(), anonKey: (saved.anonKey || '').trim(), builtIn: false };
  }
  const configured = () => { const c = config(); return /^https:\/\/.+/.test(c.url) && c.anonKey.length > 20; };
  function setConfig(url, anonKey) { write(CFG_KEY, JSON.stringify({ url: String(url || '').trim(), anonKey: String(anonKey || '').trim() })); client = null; }
  const lastSync = () => Number(read(SYNC_KEY, '0')) || 0;
  const setLastSync = (ms) => write(SYNC_KEY, String(ms));

  function setStatus(s, err = '') { status = s; lastError = err; listeners.forEach(fn => { try { fn(info()); } catch { /* ignore */ } }); }
  function info() { const c = config(); let host = ''; try { host = c.url ? new URL(c.url).host : ''; } catch { host = ''; } return { status, error: lastError, email: user && user.email, configured: configured(), lastSync: lastSync(), host, builtIn: !!c.builtIn }; }
  function onChange(fn) { listeners.push(fn); }

  function loadLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = LIB; s.integrity = LIB_HASH; s.crossOrigin = 'anonymous'; s.async = true;
      s.onload = () => res(); s.onerror = () => rej(new Error('Could not load the sync library (are you offline?)'));
      document.head.appendChild(s);
    });
  }
  async function getClient() {
    if (client) return client;
    if (!configured()) throw new Error('Cloud sync is not set up yet');
    await loadLib();
    const c = config();
    client = window.supabase.createClient(c.url, c.anonKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'questfit.cloud.auth' } });
    return client;
  }

  async function init({ onConflict, onApplied } = {}) {
    conflictHandler = onConflict || conflictHandler;
    appliedHandler = onApplied || appliedHandler;
    if (!configured()) { setStatus('off'); return; }
    try {
      const c = await getClient();
      const { data } = await c.auth.getSession();
      user = data && data.session ? data.session.user : null;
      if (!user) { setStatus('signed-out'); return; }
      await sync('open');
    } catch (e) { setStatus('error', e.message || String(e)); }
  }

  // Is this password on the public list of leaked passwords (Have I Been Pwned)?
  // Only the first 5 characters of its SHA-1 fingerprint are sent, never the password. No answer counts as "not listed".
  async function leaked(password) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 4000);
    try {
      const raw = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(password));
      const hash = [...new Uint8Array(raw)].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
      const r = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, { signal: stop.signal, referrerPolicy: 'no-referrer', credentials: 'omit' });
      if (!r.ok) return false;
      return (await r.text()).split('\n').some(line => { const [end, count] = line.trim().split(':'); return end === hash.slice(5) && Number(count) > 0; });
    } catch { return false; } finally { clearTimeout(timer); }
  }

  async function signIn(email, password) {
    const c = await getClient();
    const { data, error } = await c.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    user = data.user;
    const listed = leaked(password);
    await sync('login');
    return { leaked: await listed };
  }
  async function signUp(email, password) {
    if (await leaked(password)) throw new Error('That password is on a public list of leaked passwords. Please pick another one.');
    const c = await getClient();
    const { data, error } = await c.auth.signUp({ email, password });
    if (error) throw new Error(error.message);
    if (!data.session) return { confirm: true };   // project requires email confirmation
    user = data.user;
    await sync('login');
    return { confirm: false };
  }
  async function signOut() {
    try { if (client) await client.auth.signOut(); } catch { /* ignore */ }
    user = null;
    lastCard = '';
    setLastSync(0);
    setStatus(configured() ? 'signed-out' : 'off');
  }

  async function fetchRemote() {
    const c = await getClient();
    const { data, error } = await c.from('saves').select('data, updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? { save: data.data, at: new Date(data.updated_at).getTime() } : null;
  }
  /* Upload, but only if the cloud still holds the version we expect (expectedAt = null means "no save yet").
     Returns false if the other device got there first, so nothing is ever silently overwritten. */
  async function push(expectedAt) {
    if (!user || !Game.state) return true;
    const c = await getClient();
    const at = (Game.state.meta && Game.state.meta.updatedAt) || Date.now();
    const row = { data: Game.state, updated_at: new Date(at).toISOString() };
    if (expectedAt == null) {
      const { error } = await c.from('saves').insert({ user_id: user.id, ...row });
      if (error) { if (error.code === '23505' || /duplicate/i.test(error.message)) return false; throw new Error(error.message); }
    } else {
      // Match the expected version to the millisecond: the database may store extra microseconds
      // (e.g. after an edit in the Supabase dashboard), so an exact comparison would never match.
      const { data, error } = await c.from('saves').update(row).eq('user_id', user.id)
        .gte('updated_at', new Date(expectedAt).toISOString()).lt('updated_at', new Date(expectedAt + 1).toISOString()).select('updated_at');
      if (error) throw new Error(error.message);
      if (!data || !data.length) return false;
    }
    setLastSync(at);
    return true;
  }
  function apply(remote) {
    if (!Game.replaceState(remote.save)) throw new Error('The cloud save looks broken');
    setLastSync(remote.at);
    if (appliedHandler) appliedHandler();
  }

  /* One comparison round. Returns false if the cloud changed while we were uploading. */
  async function syncOnce(reason) {
    const remote = await fetchRemote();
    const localAt = (Game.state && Game.state.meta && Game.state.meta.updatedAt) || 0;
    const base = lastSync();
    if (!remote) return Game.state ? push(null) : true;
    if (!Game.state) { apply(remote); return true; }
    const remoteChanged = remote.at > base, localChanged = localAt > base;
    if (remoteChanged && localChanged && remote.at !== localAt) {
      const choice = conflictHandler ? await conflictHandler(Game.state, remote.save, reason) : 'cloud';
      if (choice === 'local') return push(remote.at);
      apply(remote);
      return true;
    }
    if (remoteChanged) { apply(remote); return true; }
    if (localChanged) return push(remote.at);
    return true;
  }

  /* Compare this device with the cloud and move the newer save to the other side.
     Only one sync runs at a time, and a failed upload is retried at most 3 times (never in a tight loop). */
  const MAX_TRIES = 3;
  async function sync(reason = 'manual') {
    if (!user || busy) return;
    busy = true;
    setStatus('syncing');
    try {
      for (let attempt = 1; ; attempt++) {
        if (await syncOnce(reason)) { setStatus('synced'); return; }
        if (attempt >= MAX_TRIES) { setStatus('error', 'Could not upload because the cloud kept changing. Tap "Sync now" to try again.'); return; }
        await new Promise(r => setTimeout(r, 700 * attempt));
      }
    } catch (e) {
      setStatus('error', e.message || String(e));
    } finally { busy = false; }
  }

  /* Called after every local save: sync a few seconds later (batches quick changes). */
  function scheduleUpload() {
    if (!user) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => { if (busy) scheduleUpload(); else sync('upload'); }, 2500);
  }

  /* ---------- push reminders (sent by the "send-reminders" function every 15 minutes) ---------- */
  async function pushKey() {
    const c = await getClient();
    const { data, error } = await c.functions.invoke('send-reminders', { body: { action: 'key' } });
    if (error || !data || !data.publicKey) throw new Error('Could not reach the reminder service');
    return data.publicKey;
  }
  async function pushSave(sub, tz, times) {
    const c = await getClient();
    if (!user) throw new Error('Log in to cloud sync first');
    const j = sub.toJSON();
    const { error } = await c.from('push_subs').upsert({ user_id: user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, tz, times, updated_at: new Date().toISOString() }, { onConflict: 'endpoint' });
    if (error) throw new Error(error.message);
  }
  async function pushTimes(times, tz) {
    const c = await getClient();
    if (!user) return;
    await c.from('push_subs').update({ times, tz, updated_at: new Date().toISOString() }).eq('user_id', user.id);
  }
  async function pushRemove(endpoint) {
    const c = await getClient();
    if (user) await c.from('push_subs').delete().eq('endpoint', endpoint);
  }
  async function pushTest() {
    const c = await getClient();
    const { data, error } = await c.functions.invoke('send-reminders', { body: { action: 'test' } });
    if (error) throw new Error('Test failed');
    return data;
  }

  /* ---------- friends ----------
     Each player has a public "hero card" in qf_profiles: only what is safe to show friends (name, level, rank,
     streak, this week's quests, look and gear). The save itself stays private. Friends are added with a friend code
     through the qf_add_friend function, which links both players; the database only shows you your own card and
     your friends' cards. */
  let cardTimer = null, lastCard = '';
  async function publishCard(card) {
    if (!user || !card) return;
    const s = JSON.stringify(card);
    if (s === lastCard) return;
    const c = await getClient();
    const { error } = await c.from('qf_profiles').upsert({ user_id: user.id, card, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) throw new Error(error.message);
    lastCard = s;
  }
  /* After a save: update the card a little later (quests often come in bursts). */
  function scheduleCard(build) {
    if (!user) return;
    clearTimeout(cardTimer);
    cardTimer = setTimeout(() => { try { publishCard(build()).catch(() => {}); } catch { /* ignore */ } }, 8000);
  }
  async function friendsList() {
    if (!user) throw new Error('Log in to cloud sync first');
    const c = await getClient();
    const { data, error } = await c.from('qf_profiles').select('user_id, friend_code, card, updated_at');
    if (error) throw new Error(error.message);
    const rows = data || [];
    return { me: rows.find(r => r.user_id === user.id) || null, friends: rows.filter(r => r.user_id !== user.id) };
  }
  async function addFriend(code) {
    const c = await getClient();
    const { data, error } = await c.rpc('qf_add_friend', { code: String(code || '').trim().toUpperCase() });
    if (error) throw new Error(error.message);
    return data;
  }
  async function removeFriend(friendId) {
    const c = await getClient();
    const { error } = await c.rpc('qf_remove_friend', { friend: friendId });
    if (error) throw new Error(error.message);
  }

  /* ---------- guild raids (supabase/raids.sql): only these functions can touch the raid tables ---------- */
  async function rpc(name, args) {
    if (!user) throw new Error('Log in to cloud sync first');
    const c = await getClient();
    const { data, error } = await c.rpc(name, args);
    if (error) throw new Error(error.message);
    return data;
  }
  const raidState = (week) => rpc('qf_raid_state', { raid_week: week });
  const raidCreate = (name, card) => rpc('qf_raid_create', { guild_name: name, my_card: card });
  const raidJoin = (code, card) => rpc('qf_raid_join', { guild_code: String(code || '').trim().toUpperCase(), my_card: card });
  const raidLeave = () => rpc('qf_raid_leave', {});
  const raidReport = (week, share, card) => rpc('qf_raid_report', { raid_week: week, my_share: share, my_card: card });

  return { raidState, raidCreate, raidJoin, raidLeave, raidReport, publishCard, scheduleCard, friendsList, addFriend, removeFriend, pushKey, pushSave, pushTimes, pushRemove, pushTest, init, signIn, signUp, signOut, sync, scheduleUpload, info, onChange, configured, config, setConfig, client: getClient, user: () => user };
})();
