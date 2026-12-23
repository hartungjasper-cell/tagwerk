/* Tagwerk – Geschäftslogik. Reine Funktionen ohne Oberfläche, Speicher oder Netzwerk.
   Tage sind Texte wie "2026-12-23": lassen sich direkt vergleichen und kennen keine Zeitzone. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Kern = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- Tage und Format ----------
  const DAY = 86400000, WD = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const p2 = n => String(n).padStart(2, '0');
  const num = d => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / DAY);
  const fromNum = n => new Date(n * DAY).toISOString().slice(0, 10);
  const add = (d, n) => fromNum(num(d) + n);
  const diff = (a, b) => num(a) - num(b);
  const weekday = d => ((num(d) + 3) % 7 + 7) % 7 + 1; // 1 = Montag
  const monday = d => add(d, 1 - weekday(d));
  const isDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(num(d)) && fromNum(num(d)) === d;
  const makeDay = (y, m, d) => `${String(y).padStart(4, '0')}-${p2(m)}-${p2(d)}`;
  const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const dayOf = ms => { const t = new Date(ms); return makeDay(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
  const minuteOf = ms => { const t = new Date(ms); return t.getHours() * 60 + t.getMinutes(); };
  const at = (d, min = 0) => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), Math.floor(min / 60), min % 60).getTime();
  const week = d => { // ISO-Kalenderwoche
    const thu = add(monday(d), 3);
    return Math.floor(diff(thu, thu.slice(0, 4) + '-01-01') / 7) + 1;
  };

  const time = m => `${p2(Math.floor(m / 60) % 24)}:${p2(m % 60)}`;
  const parseTime = s => { const m = /^(\d\d?):(\d\d)$/.exec(s || ''); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
  const duration = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return !h ? `${r} Min.` : r ? `${h} Std. ${r} Min.` : `${h} Std.`; };
  const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${p2(m)}:${p2(s % 60)}` : `${p2(m)}:${p2(s % 60)}`; };
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const weekdayName = d => WD[weekday(d) - 1];
  const shortDate = d => `${+d.slice(8, 10)}.${+d.slice(5, 7)}.`;
  const longDate = d => `${weekdayName(d)}, ${+d.slice(8, 10)}. ${MON[+d.slice(5, 7) - 1]}`;
  function relative(d, today) {
    const n = diff(d, today);
    if (n === -1) return 'Gestern'; if (n === 0) return 'Heute'; if (n === 1) return 'Morgen';
    if (n > 1 && n < 7) return weekdayName(d);
    return `${weekdayName(d).slice(0, 2)}, ${shortDate(d)}${d.slice(0, 4) === today.slice(0, 4) ? '' : d.slice(0, 4)}`;
  }

  // ---------- Datenmodell ----------
  const PRIO = ['Niedrig', 'Normal', 'Hoch'], STATUS = { open: 'Offen', doing: 'In Bearbeitung', done: 'Erledigt' };
  const uid = () => (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)));
  const defaults = () => ({
    theme: 'auto', dailyGoal: 3, weeklyGoal: 15, restWeekdays: [], grace: true, longest: 0,
    dayStart: 480, dayEnd: 1200, capacity: 300, fallback: 30,
    work: 25, shortBreak: 5, longBreak: 15, roundsBeforeLong: 4,
    sound: true, wakeLock: true, shortcuts: false, lockByDefault: true,
    reviewFrom: 1140, welcomed: false, lastExport: null, emergencies: []
  });
  const empty = () => ({ v: 1, tasks: [], projects: [], categories: [], events: [], entries: [], days: {}, settings: defaults(), session: null });
  const newTask = (o = {}, now = Date.now()) => ({
    id: uid(), title: '', details: '', notes: '', createdAt: now, updatedAt: now,
    due: null, dueMin: null, plan: null, planMin: null, prio: 1, category: null, project: null,
    estimate: null, subtasks: [], status: 'open', doneAt: null, repeat: null, spawned: null,
    lock: null, top: null, ...o
  });

  /* Prüft und bereinigt alles, was aus dem Speicher oder einer Datei kommt.
     Unbekanntes wird verworfen, Fehlendes ergänzt. */
  function normalize(raw) {
    const s = empty();
    if (!raw || typeof raw !== 'object') return s;
    const str = (v, max = 20000) => typeof v === 'string' ? v.slice(0, max) : '';
    const int = (v, lo, hi, or = null) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or;
    const id = v => typeof v === 'string' && /^[\w-]{1,80}$/.test(v) ? v : null;
    const day = v => isDay(v) ? v : null, list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
    const ms = (v, or) => int(v, 0, 8e14, or), now = Date.now();
    s.tasks = list(raw.tasks).filter(t => id(t.id)).map(t => {
      const n = newTask({ id: t.id, title: str(t.title, 500).trim() || 'Aufgabe', details: str(t.details), notes: str(t.notes) });
      n.createdAt = ms(t.createdAt, now); n.updatedAt = ms(t.updatedAt, n.createdAt);
      n.due = day(t.due); n.dueMin = n.due ? int(t.dueMin, 0, 1439) : null;
      n.plan = day(t.plan); n.planMin = n.plan ? int(t.planMin, 0, 1439) : null;
      n.prio = int(t.prio, 0, 2, 1); n.category = id(t.category); n.project = id(t.project);
      n.estimate = int(t.estimate, 1, 6000); n.spawned = id(t.spawned); n.top = day(t.top);
      n.status = STATUS[t.status] ? t.status : 'open'; n.doneAt = n.status === 'done' ? ms(t.doneAt, n.updatedAt) : null;
      n.subtasks = list(t.subtasks).map(x => ({ id: id(x.id) || uid(), title: str(x.title, 500), done: !!x.done }));
      const r = t.repeat;
      if (r && ['day', 'week', 'month'].includes(r.unit)) n.repeat = { unit: r.unit, every: int(r.every, 1, 365, 1), days: (Array.isArray(r.days) ? r.days : []).filter(d => d >= 1 && d <= 7 && Number.isInteger(d)), monthDay: int(r.monthDay, 1, 31) };
      if (t.lock && typeof t.lock === 'object') n.lock = { active: !!t.lock.active && n.status !== 'done', reopen: !!t.lock.reopen, was: !!t.lock.was };
      return n;
    });
    const named = (l, extra) => list(l).filter(x => id(x.id)).map(x => ({ id: x.id, name: str(x.name, 200) || 'Ohne Namen', color: int(x.color, 0, 7, 0), ...extra(x) }));
    s.projects = named(raw.projects, x => ({ details: str(x.details), createdAt: ms(x.createdAt, now), archived: !!x.archived }));
    s.categories = named(raw.categories, () => ({}));
    s.events = list(raw.events).filter(e => id(e.id) && day(e.day)).map(e => ({ id: e.id, kind: e.kind === 'project' ? 'project' : 'task', day: e.day, at: ms(e.at, 0), points: int(e.points, 0, 1000, 0) }));
    s.entries = list(raw.entries).filter(e => id(e.id) && day(e.day)).map(e => ({ id: e.id, task: id(e.task), project: id(e.project), day: e.day, start: ms(e.start, 0), seconds: int(e.seconds, 0, 864000, 0) }));
    for (const [d, r] of Object.entries(raw.days || {})) if (day(d) && r && typeof r === 'object') s.days[d] = { goal: int(r.goal, 1, 99, 3), rest: !!r.rest, reviewedAt: ms(r.reviewedAt, null) };
    const q = raw.settings || {}, D = defaults();
    for (const k in D) {
      if (typeof D[k] === 'boolean') { if (typeof q[k] === 'boolean') s.settings[k] = q[k]; }
      else if (typeof D[k] === 'number' && Number.isFinite(q[k])) s.settings[k] = Math.max(['longest', 'dayStart', 'dayEnd', 'reviewFrom'].includes(k) ? 0 : 1, Math.round(q[k]));
    }
    if (['auto', 'light', 'dark'].includes(q.theme)) s.settings.theme = q.theme;
    s.settings.restWeekdays = (Array.isArray(q.restWeekdays) ? q.restWeekdays : []).filter(d => Number.isInteger(d) && d >= 1 && d <= 7);
    s.settings.lastExport = ms(q.lastExport, null);
    s.settings.emergencies = (Array.isArray(q.emergencies) ? q.emergencies : []).filter(Number.isFinite);
    const f = raw.session;
    if (f && id(f.id) && s.tasks.some(t => t.id === f.task && t.status !== 'done') && ['work', 'short', 'long', 'finished'].includes(f.phase) && f.plan) {
      const P = f.plan;
      s.session = {
        id: f.id, task: f.task, phase: f.phase, round: int(f.round, 1, 999, 1), start: ms(f.start, now), length: int(f.length, 0, 864000, 0),
        paused: ms(f.paused, null), serial: int(f.serial, 0, 1e6, 0),
        plan: { mode: P.mode === 'pomodoro' ? 'pomodoro' : 'countdown', work: int(P.work, 60, 864000, 1500), short: int(P.short, 0, 86400, 300), long: int(P.long, 0, 86400, 900), before: int(P.before, 1, 99, 4), rounds: int(P.rounds, 1, 99, 1) }
      };
    }
    return s;
  }

  const find = (l, id) => l.find(x => x.id === id) || null;
  function need(s, id) { const t = find(s.tasks, id); if (!t) throw new Error('Diese Aufgabe gibt es nicht mehr.'); return t; }
  const touch = (t, now) => { t.updatedAt = Math.max(now, t.updatedAt + 1); };

  // ---------- Deadlines und Listen ----------
  const deadline = t => !t.due ? null : t.dueMin != null ? at(t.due, t.dueMin) : at(add(t.due, 1));
  const overdue = (t, now) => t.status !== 'done' && t.due != null && deadline(t) <= now;
  const agenda = t => t.plan || t.due;
  function deadlineText(t, now) {
    if (!t.due) return null;
    const today = dayOf(now), min = Math.ceil((deadline(t) - now) / 60000);
    if (min <= 0) { const d = diff(today, t.due); return d <= 0 ? 'Deadline überschritten' : `Seit ${count(d, 'Tag', 'Tagen')} überfällig`; }
    if (t.dueMin != null) {
      if (min < 60) return `Noch ${count(min, 'Minute', 'Minuten')} bis zur Deadline`;
      return t.due === today ? `Fällig heute, ${time(t.dueMin)} Uhr` : `Fällig: ${relative(t.due, today)}, ${time(t.dueMin)} Uhr`;
    }
    return t.due === today ? 'Fällig heute' : `Fällig: ${relative(t.due, today)}`;
  }
  function ranked(l, now) {
    const today = dayOf(now);
    const key = t => [t.top === today ? 0 : 1, overdue(t, now) ? 0 : 1, -t.prio, deadline(t) ?? 9e15, t.planMin ?? 1440, t.createdAt];
    return l.map(t => [key(t), t]).sort((a, b) => { for (let i = 0; i < 6; i++) if (a[0][i] !== b[0][i]) return a[0][i] - b[0][i]; return 0; }).map(x => x[1]);
  }
  const open = s => s.tasks.filter(t => t.status !== 'done');
  const lists = {
    inbox: s => open(s).filter(t => !t.plan && !t.due && !t.project).sort((a, b) => b.createdAt - a.createdAt),
    today: (s, now) => { const d = dayOf(now); return ranked(open(s).filter(t => (t.plan && t.plan <= d) || (t.due && t.due <= d)), now); },
    upcoming: (s, now) => { const d = dayOf(now); return open(s).filter(t => agenda(t) && !((t.plan && t.plan <= d) || (t.due && t.due <= d))).sort((a, b) => agenda(a) < agenda(b) ? -1 : agenda(a) > agenda(b) ? 1 : (a.planMin ?? 1440) - (b.planMin ?? 1440)); },
    overdue: (s, now) => open(s).filter(t => overdue(t, now)).sort((a, b) => deadline(a) - deadline(b)),
    done: s => s.tasks.filter(t => t.status === 'done').sort((a, b) => b.doneAt - a.doneAt)
  };

  // ---------- Wiederholung ----------
  function nextDay(r, d) {
    const n = Math.max(1, r.every);
    if (r.unit === 'day') return add(d, n);
    if (r.unit === 'week') {
      if (!r.days.length) return add(d, 7 * n);
      const later = r.days.filter(x => x > weekday(d));
      return later.length ? add(d, Math.min(...later) - weekday(d)) : add(monday(d), 7 * n + Math.min(...r.days) - 1);
    }
    const i = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + n, y = Math.floor(i / 12), m = i % 12 + 1;
    return makeDay(y, m, Math.min(r.monthDay || +d.slice(8, 10), daysIn(y, m)));
  }
  function nextOccurrence(r, anchor, today) { let d = nextDay(r, anchor); while (d < today) d = nextDay(r, d); return d; }
  function repeatLabel(r) {
    if (!r) return 'Nie';
    if (r.unit === 'day') return r.every === 1 ? 'Täglich' : `Alle ${r.every} Tage`;
    if (r.unit === 'month') return r.every === 1 ? 'Monatlich' : `Alle ${r.every} Monate`;
    const b = r.every === 1 ? 'Wöchentlich' : `Alle ${r.every} Wochen`;
    return r.days.length ? `${b}: ${[...r.days].sort().map(d => WD[d - 1].slice(0, 2)).join(', ')}` : b;
  }

  // ---------- Punkte ----------
  const points = t => [5, 10, 20][t.prio] + Math.min(8, Math.floor((t.estimate || 0) / 15));
  const ensureDay = (s, d) => s.days[d] || (s.days[d] = { goal: s.settings.dailyGoal, rest: false, reviewedAt: null });

  // ---------- Aufgaben ändern ----------
  function complete(s, id, now) {
    const t = need(s, id);
    if (t.status === 'done') return t;
    if (s.session && s.session.task === id) stopSession(s, now);
    t.status = 'done'; t.doneAt = now; touch(t, now);
    if (t.lock) { t.lock.was = t.lock.active; t.lock.active = false; }
    const today = dayOf(now);
    if (t.repeat) {
      const anchor = t.due || t.plan || today, shift = diff(nextOccurrence(t.repeat, anchor, today), anchor);
      const n = newTask({
        ...structuredClone(t), id: uid(), createdAt: now, updatedAt: now, status: 'open', doneAt: null, spawned: null, top: null,
        due: t.due && add(t.due, shift), plan: t.plan ? add(t.plan, shift) : t.due ? null : add(anchor, shift),
        subtasks: t.subtasks.map(x => ({ id: uid(), title: x.title, done: false })), lock: t.lock && { ...t.lock, active: false, was: false }
      }, now);
      s.tasks.push(n); t.spawned = n.id;
    }
    ensureDay(s, today);
    s.events = s.events.filter(e => e.id !== 'task-' + id);
    s.events.push({ id: 'task-' + id, kind: 'task', day: today, at: now, points: points(t) });
    if (t.project) {
      const all = s.tasks.filter(x => x.project === t.project), done = all.filter(x => x.status === 'done').length;
      if (all.length >= 4) for (const [pc, pt] of [[25, 10], [50, 20], [75, 30], [100, 50]]) {
        const eid = `project-${t.project}-${pc}`;
        if (done * 100 >= all.length * pc && !find(s.events, eid)) s.events.push({ id: eid, kind: 'project', day: today, at: now, points: pt });
      }
    }
    return t;
  }
  function reopen(s, id, now, relock) {
    const t = need(s, id);
    if (t.status !== 'done') return t;
    t.status = 'open'; t.doneAt = null; touch(t, now);
    if (t.lock) t.lock.active = relock !== undefined ? relock : t.lock.reopen && t.lock.was;
    const n = t.spawned && find(s.tasks, t.spawned);
    if (n && n.status !== 'done' && n.updatedAt === n.createdAt) s.tasks = s.tasks.filter(x => x.id !== n.id);
    t.spawned = null;
    s.events = s.events.filter(e => e.id !== 'task-' + id);
    return t;
  }
  function remove(s, id, now) {
    if (s.session && s.session.task === id) stopSession(s, now);
    s.tasks = s.tasks.filter(t => t.id !== id);
  }
  function planOn(s, id, day, now, moveDue = false) {
    const t = need(s, id);
    t.plan = day; if (!day) t.planMin = null;
    if (moveDue && day && t.due && t.due < day) t.due = day;
    touch(t, now);
  }

  // ---------- Sperre ----------
  /* Die eigentliche Sperre übernehmen iOS-Fokus und Kurzbefehle. Hier steht nur, OB gesperrt sein soll:
     solange mindestens eine offene Aufgabe sperrt. */
  const locking = s => s.tasks.filter(t => t.status !== 'done' && t.lock && t.lock.active);
  function setLock(s, id, on, now) {
    const t = need(s, id);
    if (on && t.status === 'done') return;
    t.lock = { reopen: false, was: false, ...t.lock, active: on };
    if (on && t.status === 'open') t.status = 'doing';
    touch(t, now);
  }
  function emergency(s, now) { for (const t of s.tasks) if (t.lock) t.lock.active = false; s.settings.emergencies.push(now); }

  // ---------- Fokus-Timer: wird aus Zeitpunkten berechnet, läuft also auch bei geschlossener App ----------
  const PHASE = { work: 'Konzentriert arbeiten', short: 'Kurze Pause', long: 'Lange Pause', finished: 'Zeit abgelaufen' };
  const phaseEnd = f => f.phase === 'finished' || f.paused != null ? null : f.start + f.length * 1000;
  const remaining = (f, now) => f.phase === 'finished' ? 0 : Math.max(0, Math.min(f.length, Math.ceil(f.length - ((f.paused ?? now) - f.start) / 1000)));
  const isBreak = f => f.phase === 'short' || f.phase === 'long';
  function enterNext(f, when) {
    f.start = when;
    const P = f.plan;
    if (f.phase === 'work') {
      const long = P.mode === 'pomodoro' && f.round % P.before === 0;
      if (P.mode === 'countdown' || (f.round >= P.rounds && !long)) { f.phase = 'finished'; f.length = 0; }
      else { f.phase = long ? 'long' : 'short'; f.length = long ? P.long : P.short; }
    } else if (f.phase !== 'finished') {
      if (f.round >= P.rounds) { f.phase = 'finished'; f.length = 0; }
      else { f.round++; f.phase = 'work'; f.length = P.work; }
    }
  }
  function record(s, f, seconds) {
    if (seconds <= 0) return;
    f.serial++;
    const t = find(s.tasks, f.task), id = `${f.id}-${f.serial}`;
    if (!find(s.entries, id)) s.entries.push({ id, task: f.task, project: t && t.project, day: dayOf(f.start), start: f.start, seconds });
  }
  function startSession(s, id, plan, now) {
    const t = need(s, id);
    if (s.session) stopSession(s, now);
    s.session = { id: uid(), task: id, plan, phase: 'work', round: 1, start: now, length: plan.work, paused: null, serial: 0 };
    t.status = 'doing'; touch(t, now);
  }
  function syncSession(s, now) {
    const f = s.session; let changed = false;
    if (!f) return false;
    for (let e = phaseEnd(f); e != null && e <= now; e = phaseEnd(f)) { if (f.phase === 'work') record(s, f, f.length); enterNext(f, e); changed = true; }
    return changed;
  }
  function pause(s, now) { syncSession(s, now); const f = s.session; if (f && f.phase === 'work' && f.paused == null) f.paused = now; }
  function resume(s, now) { const f = s.session; if (f && f.paused != null) { f.start += now - f.paused; f.paused = null; } }
  function skip(s, now) {
    syncSession(s, now); const f = s.session;
    if (!f || f.phase === 'finished') return;
    if (f.phase === 'work') record(s, f, f.length - remaining(f, now));
    f.paused = null; enterNext(f, now);
  }
  function extend(s, min, now) { syncSession(s, now); const f = s.session; if (f && f.phase === 'finished') Object.assign(f, { phase: 'work', length: min * 60, start: now }); }
  function stopSession(s, now) {
    syncSession(s, now); const f = s.session;
    if (f && f.phase === 'work') record(s, f, f.length - remaining(f, now));
    s.session = null;
  }
  const countdown = min => ({ mode: 'countdown', work: min * 60, short: 0, long: 0, before: 1, rounds: 1 });
  const pomodoro = (q, rounds) => ({ mode: 'pomodoro', work: q.work * 60, short: q.shortBreak * 60, long: q.longBreak * 60, before: q.roundsBeforeLong, rounds });

  // ---------- Planung ----------
  function dayPlan(s, d) {
    const q = s.settings;
    const tasks = s.tasks.filter(t => t.status === 'done' && !agenda(t) ? dayOf(t.doneAt) === d : agenda(t) === d);
    const min = t => t.planMin ?? (t.plan ? null : t.dueMin) ?? 1440;
    tasks.sort((a, b) => min(a) - min(b) || (a.status === 'done') - (b.status === 'done') || b.prio - a.prio || a.title.localeCompare(b.title, 'de'));
    const load = tasks.filter(t => t.status !== 'done').reduce((n, t) => n + (t.estimate ?? q.fallback), 0);
    return { day: d, tasks, deadlines: s.tasks.filter(t => t.due === d && t.plan && t.plan !== d), load, over: load > q.capacity, free: Math.max(0, q.capacity - load) };
  }
  const weekPlan = (s, d) => Array.from({ length: 7 }, (_, i) => dayPlan(s, add(monday(d), i)));
  function freeSlots(s, d, now) {
    const q = s.settings; let cur = q.dayStart; const out = [];
    if (now != null && dayOf(now) === d) cur = Math.max(cur, minuteOf(now));
    const blocks = open(s).filter(t => t.plan === d && t.planMin != null).map(t => [t.planMin, t.planMin + (t.estimate ?? q.fallback)]).sort((a, b) => a[0] - b[0]);
    for (const [a, b] of [...blocks, [q.dayEnd, q.dayEnd]]) { const e = Math.min(a, q.dayEnd); if (e - cur >= 30) out.push({ start: cur, end: e }); cur = Math.max(cur, b); }
    return out;
  }

  // ---------- Statistik ----------
  const isRest = (s, d) => !!(s.days[d] && s.days[d].rest) || s.settings.restWeekdays.includes(weekday(d));
  function summary(s, d) {
    const ev = s.events.filter(e => e.day === d), done = ev.filter(e => e.kind === 'task').length, goal = s.days[d] ? s.days[d].goal : s.settings.dailyGoal;
    return { day: d, done, goal, reached: done >= goal, progress: Math.min(1, done / goal), points: ev.reduce((n, e) => n + e.points, 0), focus: s.entries.filter(e => e.day === d).reduce((n, e) => n + e.seconds, 0), rest: isRest(s, d) };
  }
  const range = (s, until, n) => Array.from({ length: n }, (_, i) => summary(s, add(until, i - n + 1)));
  const doneBetween = (s, a, b) => s.events.filter(e => e.kind === 'task' && e.day >= a && e.day <= b).length;
  const trend = (s, d) => ({ now: doneBetween(s, add(d, -6), d), before: doneBetween(s, add(d, -13), add(d, -7)) });
  const weekDone = (s, d) => doneBetween(s, monday(d), add(monday(d), 6));
  /* Ruhetage pausieren die Serie. Mit Kulanz darf in sieben Tagen ein Tag ausfallen. Heute kann die Serie nur verlängern. */
  function streak(s, today) {
    const c = {}; let first = null;
    for (const e of s.events) if (e.kind === 'task') { c[e.day] = (c[e.day] || 0) + 1; if (!first || e.day < first) first = e.day; }
    let current = 0, longest = s.settings.longest, grace = null;
    if (first) for (let d = first; d <= today; d = add(d, 1)) {
      if ((c[d] || 0) >= (s.days[d] ? s.days[d].goal : s.settings.dailyGoal)) { current++; longest = Math.max(longest, current); }
      else if (d < today && !isRest(s, d)) { if (s.settings.grace && current > 0 && (!grace || diff(d, grace) >= 7)) grace = d; else current = 0; }
    }
    return { current, longest, grace };
  }
  function timePerProject(s) {
    const m = new Map();
    for (const e of s.entries) { const p = find(s.projects, e.project), k = p ? p.id : ''; const r = m.get(k) || { name: p ? p.name : 'Ohne Projekt', color: p ? p.color : 7, seconds: 0 }; r.seconds += e.seconds; m.set(k, r); }
    return [...m.values()].sort((a, b) => b.seconds - a.seconds);
  }
  function milestones(s, today) {
    const n = s.events.filter(e => e.kind === 'task').length, h = Math.floor(s.entries.reduce((a, e) => a + e.seconds, 0) / 3600), l = streak(s, today).longest;
    const mk = (kind, value, targets, name) => targets.map(t => ({ kind, value, target: t, title: name(t), reached: value >= t }));
    return [...mk('tasks', n, [1, 10, 50, 100, 250, 500, 1000], t => t === 1 ? 'Erste Aufgabe erledigt' : `${t} Aufgaben erledigt`),
      ...mk('streak', l, [3, 7, 14, 30, 100], t => `${t} Tage in Serie`), ...mk('hours', h, [1, 10, 50, 100], t => t === 1 ? 'Erste Fokusstunde' : `${t} Fokusstunden`)];
  }
  function finishDay(s, d, { move, moveDue, top }, now) {
    const tm = add(d, 1), ok = id => { const t = find(s.tasks, id); return t && t.status !== 'done'; };
    for (const id of move) if (ok(id)) planOn(s, id, tm, now, moveDue);
    for (const t of s.tasks) if (t.top === tm) t.top = null;
    for (const id of top.slice(0, 3)) if (ok(id)) { const t = find(s.tasks, id); t.top = tm; if (t.plan !== tm) { t.plan = tm; t.planMin = null; } touch(t, now); }
    ensureDay(s, d).reviewedAt = now;
  }

  // ---------- Schnelleingabe: ausgewertet wird nur das Ende des Textes ----------
  function parseEntry(text, today) {
    const w = text.trim().split(/\s+/).filter(Boolean), r = {}; let day = null, min = null;
    const pDay = x => {
      if (x === 'heute') return today; if (x === 'morgen') return add(today, 1); if (x === 'übermorgen') return add(today, 2);
      const i = WD.findIndex(n => n.toLowerCase() === x);
      if (i >= 0) return add(today, ((i + 1 - weekday(today) + 7) % 7) || 7);
      const m = /^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})?$/.exec(x); if (!m) return null;
      let y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : +today.slice(0, 4);
      let d = makeDay(y, +m[2], +m[1]); if (!isDay(d)) return null;
      if (!m[3] && d < today) d = makeDay(y + 1, +m[2], +m[1]);
      return isDay(d) ? d : null;
    };
    const pDur = x => { const m = /^(\d+(?:,\d+)?)(min\.?|minuten|m|h|std\.?|stunden?)$/.exec(x); if (!m) return null; const v = parseFloat(m[1].replace(',', '.')) * (/^m/.test(m[2]) ? 1 : 60); return v >= 1 && v <= 1440 ? Math.floor(v) : null; };
    const assign = isDue => { if (day == null && min == null) return; if (isDue) { r.due = day ?? today; r.dueMin = min; } else { r.plan = day ?? today; r.planMin = min; } day = min = null; };
    while (w.length > 1) {
      const a = w[w.length - 1].toLowerCase(), b = w.length > 2 ? w[w.length - 2].toLowerCase() : ''; let v;
      if (a === 'bis' && (day != null || min != null)) { w.pop(); if (day == null && w.length > 1 && (v = pDay(w[w.length - 1].toLowerCase()))) { day = v; w.pop(); } assign(true); }
      else if ((a === 'um' || a === 'am') && (day != null || min != null)) w.pop();
      else if (r.prio == null && { '!': 1, '!!': 1, '!hoch': 1, '!normal': 1, '!niedrig': 1 }[a]) { r.prio = a === '!normal' ? 1 : a === '!niedrig' ? 0 : 2; w.pop(); }
      else if (min == null && a === 'uhr' && (v = /^\d\d?$/.test(b) && +b < 24 ? +b * 60 : parseTime(b)) != null) { min = v; w.splice(-2); }
      else if (min == null && (v = parseTime(a)) != null) { min = v; w.pop(); }
      else if (day == null && (v = pDay(a))) { day = v; w.pop(); }
      else if (r.estimate == null && (v = pDur(a))) { r.estimate = v; w.pop(); }
      else if (r.estimate == null && w.length > 2 && (v = pDur(b + a))) { r.estimate = v; w.splice(-2); }
      else break;
    }
    assign(false); r.title = w.join(' ');
    return r;
  }

  // ---------- Kalendereintrag für eine Deadline ----------
  function ics(t, minutesBefore, now) {
    const z = ms => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ''), e = x => x.replace(/\\/g, '\\\\').replace(/[;,]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');
    const all = t.dueMin == null, D = d => d.replace(/-/g, '');
    const fold = l => { // höchstens 75 Bytes je Zeile
      const enc = new TextEncoder(); let out = '', n = 0;
      for (const c of l) { const b = enc.encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; }
      return out;
    };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tagwerk//DE', 'BEGIN:VEVENT', `UID:${t.id}@tagwerk`, `DTSTAMP:${z(now)}`,
      all ? `DTSTART;VALUE=DATE:${D(t.due)}` : `DTSTART:${z(at(t.due, t.dueMin))}`, all ? `DTEND;VALUE=DATE:${D(add(t.due, 1))}` : `DTEND:${z(at(t.due, t.dueMin) + 900000)}`,
      `SUMMARY:${e('Deadline: ' + t.title)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e(t.title)}`,
      // Ganztägige Termine beginnen um Mitternacht; erinnert wird um 9 Uhr am selben Tag.
      `TRIGGER:${all ? 'PT9H' : `-PT${minutesBefore}M`}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }

  function merge(cur, imp) {
    const s = structuredClone(cur), put = (l, x) => { const i = l.findIndex(y => y.id === x.id); if (i < 0) l.push(x); else l[i] = x; };
    for (const t of imp.tasks) { const o = find(s.tasks, t.id); if (!o || t.updatedAt > o.updatedAt) { if (t.lock) t.lock.active = !!(o && o.lock && o.lock.active && t.status !== 'done'); put(s.tasks, t); } }
    for (const k of ['projects', 'categories', 'events', 'entries']) for (const x of imp[k]) put(s[k], x);
    s.days = { ...imp.days, ...s.days };
    if (s.session && !open(s).some(t => t.id === s.session.task)) s.session = null;
    return s;
  }

  return { WD, PRIO, STATUS, PHASE, add, diff, weekday, monday, isDay, dayOf, minuteOf, at, week, time, parseTime, duration, clock, count, weekdayName, shortDate, longDate, relative,
    uid, defaults, empty, newTask, normalize, find, touch, deadline, overdue, agenda, deadlineText, ranked, open, lists, nextDay, nextOccurrence, repeatLabel, points, ensureDay,
    complete, reopen, remove, planOn, locking, setLock, emergency, phaseEnd, remaining, isBreak, startSession, syncSession, pause, resume, skip, extend, stopSession, countdown, pomodoro,
    dayPlan, weekPlan, freeSlots, isRest, summary, range, trend, weekDone, streak, timePerProject, milestones, finishDay, parseEntry, ics, merge };
});
