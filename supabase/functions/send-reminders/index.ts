// QuestFit push reminders.
// - action "key":  returns the public push key the app needs to subscribe a phone.
// - action "test": sends a sample taunt to the calling user's phones right away (needs the user's login token).
// - action "cron": called every 15 minutes by pg_cron; sends each phone's reminders when one of its 4 times is due,
//                  using today's enemy and its taunt, unless the day is already won, a rest day or a sick day.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

// The enemy taunts are loaded from the app itself, so the notifications always use the same lines as the game.
const TAUNTS_URL = "https://justmetobi.github.io/training-app/js/taunts.js";
const FALLBACK = {
  line: (_s: string, ctx: any) => `${ctx.name}, your quests are waiting. Or are you scared?`,
  greetSituation: (h: number) => h < 11 ? "morning" : h < 17 ? "day" : h < 21 ? "evening" : "late",
};
let tauntsP: Promise<any> | null = null, tauntsAt = 0;
function loadTaunts() {
  if (Date.now() - tauntsAt > 3600_000) { tauntsP = null; tauntsAt = Date.now(); }   // refresh the lines every hour
  return tauntsP ||= (async () => {
    try {
      const code = await (await fetch(TAUNTS_URL)).text();
      try { return new Function(code + "\n;return Taunts;")(); }
      catch { return (await import("data:text/javascript," + encodeURIComponent(code + "\nexport { Taunts };"))).Taunts; }
    } catch (e) { console.log("taunts load failed", String(e)); tauntsP = null; return FALLBACK; }
  })();
}
let Taunts: any = FALLBACK;

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

type Cfg = { public_key: string; private_key: string; cron_token: string };
let cfgCache: Cfg | null = null;
async function config(): Promise<Cfg> {
  if (cfgCache) return cfgCache;
  const { data, error } = await sb.from("push_config").select("*").eq("id", 1).single();
  if (error) throw error;
  let cfg = data as Cfg;
  if (!cfg.public_key || !cfg.private_key) {
    // First run: create the signing keys once and keep them on the server.
    const keys = webpush.generateVAPIDKeys();
    await sb.from("push_config").update({ public_key: keys.publicKey, private_key: keys.privateKey }).eq("id", 1);
    cfg = { ...cfg, public_key: keys.publicKey, private_key: keys.privateKey };
  }
  webpush.setVapidDetails("https://justmetobi.github.io/training-app/", cfg.public_key, cfg.private_key);
  cfgCache = cfg;
  return cfg;
}

/* ---------- reading the save ---------- */
const SICK_NEED: Record<string, number> = { mild: 2, bad: 1 };
function dayState(save: any) {
  const d = save?.day;
  if (!d) return null;
  const done = Object.values(d.done || {}) as any[];
  if (d.sick) {
    const r = done.filter(v => v.kind === "recovery").length, need = d.sickNeed || SICK_NEED[d.sick] || 1;
    return { met: r >= need, left: Math.max(0, need - r) };
  }
  let w = 0, t = 0;
  for (const v of done) { if (v.quick) continue; v.kind === "workout" ? w++ : t++; }
  const left = Math.max(0, (d.req?.workouts || 0) - w) + Math.max(0, (d.req?.tasks || 0) - t);
  return { met: left === 0, left };
}
function localNow(tz: string) {
  let parts: Intl.DateTimeFormatPart[];
  try { parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()); }
  catch { return localNow("UTC"); }
  const g = (t: string) => parts.find(p => p.type === t)!.value;
  const hour = Number(g("hour")) % 24;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, hour, mins: hour * 60 + Number(g("minute")) };
}
const toMins = (t: string) => { const [h, m] = String(t || "").split(":").map(Number); return (h || 0) * 60 + (m || 0); };

/* The enemy's taunt as the notification. */
function message(save: any, today: string, hour: number, slot: number) {
  const d = save.day, st = dayState(save)!, m = save.motivation || {}, s = save.settings || {};
  const fresh = d.key === today;
  const mode = s.taunts === "off" ? "normal" : (s.taunts || "normal");
  const ctx = {
    tier: d.enemy?.tier || 0, mode, name: save.hero?.name || "Hero",
    forfeit: m.penalty || null, reward: m.dailyReward || null, why: m.why || null,
    streak: (save.hero?.streak || 0) >= 2 ? save.hero.streak : null, stat: null, statLv: 1,
    left: fresh ? (st.left || null) : null, pet: null,
  };
  // Sometimes the reminder comes from your pet instead (always at midday, otherwise 1 in 4).
  const petId = save.look?.pet, pet = petId && save.pets?.[petId];
  if (fresh && pet?.status === "hatched" && Taunts.petLine && (slot === 1 || Math.random() < 0.25)) {
    const P = Taunts.petInfo(petId, pet), left = st.left;
    return { title: `${P.icon} ${P.name}`, body: `${P.name} ${Taunts.petLine(petId, "remind", ctx)} · ${left} quest${left === 1 ? "" : "s"} left today` };
  }
  const situation = slot === 1 ? "idle" : slot === 3 ? (hour >= 21 ? "late" : "cocky") : Taunts.greetSituation(hour);
  const line = Taunts.line(situation, ctx) || Taunts.line("idle", { ...ctx, mode: "normal" }) || "Your quests are waiting!";
  if (!fresh) return { title: "⚔️ A new enemy awaits!", body: `“${line}” Open QuestFit to start your day.` };
  const left = st.left;
  return { title: `⚔️ ${d.enemy?.name || "Your enemy"}`, body: `“${line}” · ${left} quest${left === 1 ? "" : "s"} left today` };
}

async function send(sub: any, payload: Record<string, unknown>) {
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), { TTL: 3 * 3600, urgency: "normal" });
    return true;
  } catch (e: any) {
    // The phone unsubscribed or the app was removed: forget this address.
    if (e?.statusCode === 404 || e?.statusCode === 410) await sb.from("push_subs").delete().eq("id", sub.id);
    console.log("push failed", e?.statusCode, e?.body || String(e));
    return false;
  }
}

async function loadSaves(userIds: string[]) {
  const map = new Map<string, any>();
  if (!userIds.length) return map;
  const { data } = await sb.from("saves").select("user_id, data").in("user_id", userIds);
  for (const r of data || []) map.set(r.user_id, r.data);
  return map;
}

async function runCron() {
  const { data: subs } = await sb.from("push_subs").select("*");
  const saves = await loadSaves([...new Set((subs || []).map(s => s.user_id))]);
  let sent = 0, skipped = 0;
  for (const sub of subs || []) {
    const now = localNow(sub.tz);
    const times: string[] = Array.isArray(sub.times) ? sub.times.slice(0, 4) : [];
    const last = sub.last_sent?.date === now.date ? sub.last_sent : { date: now.date, slots: [] as number[] };
    const slot = times.findIndex((t, i) => !last.slots.includes(i) && now.mins >= toMins(t) && now.mins < toMins(t) + 40);
    if (slot < 0) continue;
    last.slots = [...last.slots, slot];
    await sb.from("push_subs").update({ last_sent: last }).eq("id", sub.id);
    const save = saves.get(sub.user_id);
    if (!save || !save.day) { skipped++; continue; }
    const fresh = save.day.key === now.date, st = dayState(save)!;
    if (fresh && (save.day.rest || save.day.sick || st.met)) { skipped++; continue; }   // nothing to nag about
    const msg = message(save, now.date, now.hour, slot);
    if (await send(sub, { ...msg, tag: "questfit-reminder", url: "./" })) sent++;
  }
  return { sent, skipped };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const body = await req.json().catch(() => ({}));
    const cfg = await config();
    if (body.action !== "key") Taunts = await loadTaunts();
    if (body.action === "key") return json({ publicKey: cfg.public_key });

    if (body.action === "preview") {
      // Dry run for checking: builds each device's next message without sending or marking anything.
      if (req.headers.get("x-cron-token") !== cfg.cron_token) return json({ error: "forbidden" }, 403);
      const { data: subs } = await sb.from("push_subs").select("user_id, tz");
      const saves = await loadSaves([...new Set((subs || []).map(s => s.user_id))]);
      const out = [];
      for (const sub of subs || []) {
        const save = saves.get(sub.user_id); if (!save?.day) continue;
        const now = localNow(sub.tz), st = dayState(save)!;
        out.push({ fresh: save.day.key === now.date, rest: !!save.day.rest, sick: !!save.day.sick, met: st.met, msg: message(save, now.date, now.hour, Number(body.slot || 0)) });
      }
      return json({ tauntsLoaded: Taunts !== FALLBACK, out });
    }

    if (body.action === "cron") {
      if (req.headers.get("x-cron-token") !== cfg.cron_token) return json({ error: "forbidden" }, 403);
      return json(await runCron());
    }

    if (body.action === "test") {
      const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: u } = await sb.auth.getUser(token);
      if (!u?.user) return json({ error: "not logged in" }, 401);
      const { data: subs } = await sb.from("push_subs").select("*").eq("user_id", u.user.id);
      const save = (await loadSaves([u.user.id])).get(u.user.id);
      let msg = { title: "⚔️ QuestFit", body: "Reminders are on! The enemy will taunt you here." };
      if (save?.day) { const now = localNow(subs?.[0]?.tz || "UTC"); msg = message(save, now.date, now.hour, 0); }
      let sent = 0;
      for (const sub of subs || []) if (await send(sub, { ...msg, tag: "questfit-test", url: "./" })) sent++;
      return json({ sent, devices: (subs || []).length });
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    console.log("error", String(e));
    return json({ error: String(e) }, 500);
  }
});
