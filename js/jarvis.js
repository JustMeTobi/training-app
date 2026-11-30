/* QuestFit ↔ JARVIS link.
 * The JARVIS app (github.com/JustMeTobi/jarvis-mission-control) puts the tasks you star for
 * today into the "quest_inbox" table of the same Supabase project. This module, running
 * after each cloud sync:
 *   - turns new rows (state "pending") into today-only quests       -> state "added"
 *   - removes quests JARVIS cancelled (unstarred, done there)        -> state "removed"
 *   - reports quests you finished here, so JARVIS ticks them off     -> state "done"
 * Does nothing when you are not logged in to cloud sync, or when the table doesn't exist.
 */
'use strict';

const Jarvis = (() => {
  let timer = null, busy = false, listeners = [];
  const LOST_AFTER = 3 * 60 * 1000;   // an "added" quest missing this long after sync was lost (e.g. a conflict choice)

  function schedule(ms = 3000) { clearTimeout(timer); timer = setTimeout(run, ms); }
  function onChange(fn) { listeners.push(fn); }

  async function run() {
    const user = Cloud.user();
    if (busy || !user || !Game.state) return;
    busy = true;
    let added = 0, removed = 0;
    try {
      const c = await Cloud.client();
      const { data: rows, error } = await c.from('quest_inbox').select('*').neq('state', 'removed');
      if (error) return;   // table missing or offline: the link just stays quiet
      const S = Game.state, today = Game.todayKey();
      const isDone = (t) => !!(t && S.day.key === today && S.day.done['t:' + t.id]);
      const questFor = (r) => { const all = S.tasks.filter((t) => t.jarvisId === r.task_id && t.day === today); return all.find((t) => !isDone(t)) || all[0]; };
      const set = (r, fields, onlyIf) => c.from('quest_inbox').update(fields).eq('task_id', r.task_id).eq('state', onlyIf || r.state).select('task_id');

      for (const r of rows || []) {
        const q = questFor(r);
        if (r.state === 'pending') {
          if (r.day !== today) continue;                       // planned for another day: wait
          const { data: claimed } = await set(r, { state: 'added' });
          if (!claimed || !claimed.length) continue;           // another device took it first
          const t = q && !isDone(q) ? q : Game.addTask({ title: String(r.title).slice(0, 80), effort: r.effort, kind: 'task', repeat: 'once', jarvisId: r.task_id });
          if (t) { await c.from('quest_inbox').update({ quest_id: t.id }).eq('task_id', r.task_id); added++; }
        } else if (r.state === 'cancel') {
          if (isDone(q)) { await set(r, { state: 'done' }); continue; }   // you already finished it here
          if (q && Game.removeTask(q.id)) removed++;
          await set(r, { state: 'removed' });
        } else if (r.state === 'added') {
          if (isDone(q)) { await set(r, { state: 'done' }); continue; }
          // The quest vanished from this save after a full sync (e.g. the other device's save was kept in a conflict): add it again.
          if (!q && r.day === today && Date.now() - new Date(r.updated_at).getTime() > LOST_AFTER && Cloud.info().status === 'synced') {
            const t = Game.addTask({ title: String(r.title).slice(0, 80), effort: r.effort, kind: 'task', repeat: 'once', jarvisId: r.task_id });
            if (t) { await c.from('quest_inbox').update({ quest_id: t.id }).eq('task_id', r.task_id); added++; }
          }
        } else if (r.state === 'done') {
          if (q && r.day === today && S.day.key === today && !isDone(q)) await set(r, { state: 'added' });   // you undid it here
        }
      }
    } catch (e) {
      console.warn('JARVIS link', e);
    } finally {
      busy = false;
      if (added || removed) listeners.forEach((fn) => { try { fn({ added, removed }); } catch { /* ignore */ } });
    }
  }

  return { schedule, run, onChange };
})();
