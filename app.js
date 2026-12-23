/* Tagwerk – Oberfläche und Speicherung. Kein Netzwerkzugriff, keine fremden Bibliotheken. */
(() => {
  'use strict';
  const K = window.Kern, $ = s => document.querySelector(s), now = () => Date.now(), today = () => K.dayOf(now());
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent), INSTALLED = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  const P = {
    sun: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 8V4M4.5 10.5 3 9M19.5 10.5 21 9"/>', cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    folder: '<path d="M3 7.5A2.5 2.5 0 0 1 5.500 5h3.300l2 2.500h7.700A2.500 2.500 0 0 1 21 10v7a2.500 2.500 0 0 1-2.500 2.500h-13A2.500 2.500 0 0 1 3 17z"/>', timer: '<circle cx="12" cy="13.500" r="7.500"/><path d="M12 13.500V9.500M9.500 3h5"/>', chart: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', o: '<circle cx="12" cy="12" r="9"/>', ok: '<circle cx="12" cy="12" r="9" fill="currentColor"/><path d="m8 12.300 2.700 2.700L16 9.500" stroke="var(--card)" stroke-width="2.200"/>',
    hi: '<circle cx="12" cy="12" r="9" stroke-width="2.200"/><path d="M12 7.500v5.500M12 16.300v.1" stroke-width="2.200"/>', dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', flag: '<path d="M6 21V4.500h11l-2 4 2 4H6"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
    glass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>', rep: '<path d="M4 11a7 7 0 0 1 12-4l3 3M19 5v5h-5M20 13a7 7 0 0 1-12 4l-3-3M5 19v-5h5"/>', lock: '<rect x="5" y="11" width="14" height="9.500" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', tag: '<path d="M4 4h7l9 9-7 7-9-9zM8 8h.01"/>',
    star: '<path d="m12 4 2.400 5 5.400.7-4 3.800 1 5.500-4.800-2.700L7.200 19l1-5.500-4-3.800 5.400-.7z"/>', starf: '<path fill="currentColor" d="m12 4 2.400 5 5.400.7-4 3.800 1 5.500-4.800-2.700L7.200 19l1-5.500-4-3.800 5.400-.7z"/>', r: '<path d="m9 5 7 7-7 7"/>', l: '<path d="m15 5-7 7 7 7"/>', play: '<path fill="currentColor" d="M8 5.500v13l10.500-6.500z"/>', pause: '<path d="M9 6v12M15 6v12" stroke-width="3"/>',
    skip: '<path fill="currentColor" d="M6 6v12l9-6z"/><path d="M18 6v12"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>', moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', tray: '<path d="M4 13 6.500 5h11L20 13v6H4zM4 13h5l1 2.500h4l1-2.500h5"/>', half: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor"/>',
    flame: '<path d="M12 3c1 4 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2.500 1.500-3.500 2-5.500 1 .5 1.700 1.500 2 2.500 1.500-2 2-5 1.500-8z"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', phone: '<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>', life: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/><path d="m6 6 3.500 3.500M18 6l-3.500 3.500M6 18l3.500-3.500M18 18l-3.500-3.500"/>', share: '<path d="M12 15V4M8 7.500 12 3.500l4 4M6 12v7.500h12V12"/>'
  };
  const I = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

  // ---------- Speicher: IndexedDB, dazu je ein Tagesstand der letzten 7 Tage ----------
  const DB = {
    db: null,
    open() {
      return new Promise((ok, no) => {
        const r = indexedDB.open('tagwerk', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('kv'); };
        r.onsuccess = () => { DB.db = r.result; DB.db.onclose = DB.db.onversionchange = () => { try { DB.db.close(); } catch {} DB.db = null; }; ok(DB.db); };
        r.onerror = () => no(r.error); r.onblocked = () => no(new Error('Datenbank blockiert'));
      });
    },
    async run(mode, fn) { // iOS trennt die Verbindung im Hintergrund gelegentlich; dann einmal neu öffnen
      for (let i = 0; ; i++) try {
        const db = DB.db || await DB.open();
        return await new Promise((ok, no) => { const t = db.transaction('kv', mode), out = fn(t.objectStore('kv')); t.oncomplete = () => ok(out && out.result); t.onabort = t.onerror = () => no(t.error || new Error('Abbruch')); });
      } catch (e) { DB.db = null; if (i) throw e; }
    },
    get: k => DB.run('readonly', s => s.get(k)), keys: () => DB.run('readonly', s => s.getAllKeys())
  };
  let state = K.empty(), chain = Promise.resolve(), saveError = null, ready = false;
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel('tagwerk') : null;
  function save() {
    const snap = state, d = today();
    chain = chain.then(() => DB.run('readwrite', s => {
      s.put(snap, 'state'); s.put(snap, 'tag-' + d);
      const q = s.getAllKeys(); q.onsuccess = () => q.result.filter(k => String(k).startsWith('tag-')).sort().slice(0, -7).forEach(k => s.delete(k));
    })).then(() => { if (saveError) { saveError = null; render(); } chan && chan.postMessage(1); }, e => { saveError = e.message || 'unbekannt'; render(); });
    return chain;
  }
  if (chan) chan.onmessage = async () => { const s = await DB.get('state').catch(() => null); if (s) { state = K.normalize(s); render(); } };

  // ---------- Zustand ändern ----------
  function commit(fn, quiet) {
    const d = structuredClone(state);
    try { fn(d, now()); } catch (e) { toast(e.message); return false; }
    const was = K.locking(state).length > 0, is = K.locking(d).length > 0;
    state = d; save(); if (!quiet) render();
    if (state.settings.shortcuts && was !== is) shortcut(is ? 'Tagwerk Start' : 'Tagwerk Ende', is && state.session && state.session.plan.mode === 'countdown' ? Math.round(state.session.length / 60) : '');
    return true;
  }
  function shortcut(name, text = '') {
    const a = document.createElement('a');
    a.href = `shortcuts://run-shortcut?name=${encodeURIComponent(name)}` + (text !== '' ? `&input=text&text=${encodeURIComponent(text)}` : '');
    a.click();
  }

  // ---------- Kleine Bausteine ----------
  const ui = { tab: 'heute', sub: null, plan: 'woche', day: null, range: 7, q: '', sheets: [], toast: null };
  const T = id => K.find(state.tasks, id), S = () => state.settings;
  const prog = (v, c) => `<div class="prog" role="progressbar" aria-valuenow="${Math.round(v * 100)}" aria-valuemin="0" aria-valuemax="100" aria-label="Fortschritt"><i style="width:${Math.min(100, v * 100)}%${c != null ? `;background:var(--c${c})` : ''}"></i></div>`;
  const short = m => { m = Math.floor(m); return m < 60 ? `${m} Min.` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} Std.`; };
  const stat = (v, l, c = '') => `<div><b class="${c}">${v}</b><span>${l}</span></div>`;
  const empty = (i, t, x) => `<div class="empty">${I(i)}<h3>${t}</h3><p class="small">${x}</p></div>`;
  const head = (t, back) => `<div class="bar">${back ? `<button class="ib" data-act="back" aria-label="Zurück">${I('l')}</button>` : ''}<h1>${t}</h1>${back === 'project' ? `<button class="ib" data-act="editProject" aria-label="Projekt bearbeiten">${I('dots')}</button>` : `<button class="ib" data-act="sheet" data-n="settings" aria-label="Einstellungen">${I('gear')}</button>`}</div>`;
  function row(t, showDay = true) {
    const n = now(), d = today(), m = [], done = t.status === 'done', p = K.find(state.projects, t.project), c = K.find(state.categories, t.category);
    const add = (i, x, cl = '', st = '') => m.push(`<span class="${cl}"${st ? ` style="color:var(--c${st})"` : ''}>${I(i)}${esc(x)}</span>`);
    if (t.status === 'doing') add('half', 'In Bearbeitung', 'acc');
    if (!done) {
      const x = K.deadlineText(t, n); if (x) add('flag', x, K.overdue(t, n) ? 'high' : t.due === d ? 'warn' : '');
      if (t.plan && t.plan < d) add('cal', 'Geplant: ' + K.relative(t.plan, d));
      else if (t.planMin != null) add('clock', (showDay && t.plan !== d ? K.relative(t.plan, d) + ', ' : '') + K.time(t.planMin));
      else if (t.plan && showDay && t.plan !== d) add('cal', K.relative(t.plan, d));
    }
    if (t.estimate) add('glass', K.duration(t.estimate));
    if (p) add('folder', p.name, '', String(p.color)); if (c) add('tag', c.name, '', String(c.color));
    if (t.repeat) add('rep', K.repeatLabel(t.repeat));
    if (t.lock && t.lock.active) add('lock', 'Sperrt Apps', 'acc');
    const sd = t.subtasks.filter(x => x.done).length;
    return `<div class="task ${done ? 'done' : ''}"><button class="chk p${t.prio} ${done ? 'on' : ''}" data-act="toggle" data-id="${esc(t.id)}" aria-label="${esc(t.title)} ${done ? 'wieder öffnen' : 'erledigen'}">${I(done ? 'ok' : t.prio === 2 ? 'hi' : 'o')}</button>
      <button class="tm" data-act="edit" data-id="${esc(t.id)}"><span class="tt">${t.top === d && !done ? '<span class="warn" aria-label="Top 3">★ </span>' : ''}${esc(t.title)}</span>${m.length ? `<span class="meta">${m.join('')}</span>` : ''}${t.subtasks.length ? `<span class="row tiny soft num" style="width:100%">${prog(sd / t.subtasks.length)}${sd}/${t.subtasks.length}</span>` : ''}</button>
      <button class="more" data-act="menu" data-id="${esc(t.id)}" aria-label="Aktionen für ${esc(t.title)}">${I('dots')}</button></div>`;
  }
  const sect = (title, l, showDay) => l.length ? `<h2 class="lbl">${title}</h2><div class="card list">${l.map(t => row(t, showDay)).join('')}</div>` : '';

  // ---------- Heute ----------
  function arc(p, time) {
    const a = Math.PI * (1 + time), x = 110 + 96 * Math.cos(a), y = 110 + 96 * Math.sin(a);
    return `<svg viewBox="0 0 220 122" aria-hidden="true"><path d="M14 110a96 96 0 0 1 192 0" stroke="var(--line)"/>${p > 0 ? `<path d="M14 110a96 96 0 0 1 192 0" stroke="var(--accent)" pathLength="100" stroke-dasharray="${p * 100} 200"/>` : ''}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="var(--sun)" stroke="var(--card)" stroke-width="3.500"/></svg>`;
  }
  const locked = () => K.locking(state).length > 0;
  function vHeute() {
    const n = now(), d = today(), all = K.lists.today(state, n), over = all.filter(t => K.overdue(t, n)), rest = all.filter(t => !K.overdue(t, n)), done = K.lists.done(state).filter(t => K.dayOf(t.doneAt) === d);
    const s = K.summary(state, d), q = S(), min = all.reduce((a, t) => a + (t.estimate ?? q.fallback), 0), span = Math.max(60, q.dayEnd - q.dayStart), tp = Math.min(1, Math.max(0, (K.minuteOf(n) - q.dayStart) / span)), top = all[0], run = state.session;
    const reviewed = state.days[d] && state.days[d].reviewedAt, evening = K.minuteOf(n) >= q.reviewFrom, days = q.lastExport ? K.diff(d, K.dayOf(q.lastExport)) : 999;
    return head(K.longDate(d)) +
      (saveError ? `<div class="note" role="alert"><b>Speichern fehlgeschlagen</b><span>Deine letzte Änderung ist noch nicht gesichert (${esc(saveError)}). Exportiere jetzt eine Sicherung und öffne die App neu.</span><button class="link" data-act="sheet" data-n="backup">Sicherung öffnen</button></div>` : '') +
      (evening && !reviewed ? `<button class="card row" style="flex-direction:row" data-act="sheet" data-n="review">${I('moon')}<span class="grow"><b>Zeit für deinen Tagesabschluss</b><br><span class="small soft">Ansehen, verschieben, morgen festlegen</span></span>${I('r')}</button>` : '') +
      `<div class="card"><div class="arc">${arc(s.progress, tp)}<div class="in"><b>${s.done} von ${s.goal}</b><span class="small soft">${s.reached ? 'Tagesziel erreicht' : 'Tagesziel'}</span></div></div>
      <div class="stats">${stat(all.length, all.length === 1 ? 'Aufgabe offen' : 'Aufgaben offen')}${stat(all.length ? short(min) : '–', 'geschätzt')}${stat(locked() ? 'An' : 'Aus', 'App-Sperre', locked() ? 'acc' : '')}</div></div>` +
      (top ? `<div class="card"><span class="small soft">Jetzt am wichtigsten</span><h2 style="overflow-wrap:anywhere">${esc(top.title)}</h2>${K.deadlineText(top, n) ? `<span class="small ${K.overdue(top, n) ? 'high' : 'soft'}">${K.deadlineText(top, n)}</span>` : ''}
        ${run && run.task === top.id ? `<button class="btn" data-act="tab" data-n="fokus">${I('timer')}Zum laufenden Fokus</button>` : `<button class="btn" data-act="sheet" data-n="focus" data-id="${esc(top.id)}">${I('timer')}Fokus starten</button>`}</div>` : '') +
      sect('Überfällig', over) + (rest.length ? sect('Heute', rest) : all.length ? '' : `<div class="card">${done.length ? empty('check', 'Alles geschafft', 'Für heute ist nichts mehr offen.') : empty('sun', 'Noch nichts geplant', 'Tippe auf +, um etwas für heute festzuhalten.')}</div>`) +
      sect('Heute erledigt', done) + (evening && !reviewed ? '' : `<button class="link" data-act="sheet" data-n="review">${I('moon')}${reviewed ? 'Tagesabschluss ändern' : 'Tag abschließen'}</button>`) +
      (days > 30 && state.tasks.length >= 10 ? `<div class="note"><span>Deine Daten liegen nur auf diesem iPhone. Sichere sie ab und zu.</span><button class="link" data-act="sheet" data-n="backup">${I('share')}Sicherung erstellen</button></div>` : '');
  }

  // ---------- Planung ----------
  const seg = (act, cur, l) => `<div class="seg">${l.map(([k, n]) => `<button data-act="${act}" data-n="${k}" aria-pressed="${String(k) === String(cur)}">${n}</button>`).join('')}</div>`;
  const pager = (t, step) => `<div class="row sp"><button class="ib" data-act="shift" data-n="${-step}" aria-label="Zurück">${I('l')}</button><h2>${t}</h2><button class="ib" data-act="shift" data-n="${step}" aria-label="Weiter">${I('r')}</button></div>`;
  function vPlanung() {
    const d = today(), cur = ui.day || d, n = now(), v = ui.plan;
    let h = head('Planung') + seg('plan', v, [['woche', 'Woche'], ['tag', 'Tag'], ['bald', 'Demnächst']]);
    const away = v === 'woche' ? K.monday(cur) !== K.monday(d) : v === 'tag' && cur !== d;
    if (v === 'woche') {
      const w = K.weekPlan(state, cur), un = K.ranked(K.open(state).filter(t => !t.plan), n), m = K.monday(cur);
      h += pager(`KW ${K.week(m)} · ${K.shortDate(m)} – ${K.shortDate(K.add(m, 6))}`, 7) + (away ? '<button class="link" data-act="goToday" style="align-self:center">Zu dieser Woche</button>' : '');
      if (un.length) h += `<h2 class="lbl">Noch nicht eingeplant</h2><div class="hs">${un.map(t => `<button class="pill" data-act="move" data-id="${esc(t.id)}"><div>${esc(t.title)}</div>${t.due ? `<div class="tiny ${K.overdue(t, n) ? 'high' : 'soft'}">${K.deadlineText(t, n)}</div>` : ''}</button>`).join('')}</div>`;
      h += w.map(p => `<section class="card day ${p.over ? 'over' : ''}"><div class="row sp"><button class="row" data-act="openDay" data-d="${p.day}" style="min-height:44px;align-items:baseline"><h2 class="${p.day === d ? 'acc' : ''}">${K.weekdayName(p.day)}</h2><span class="small soft">${p.day === d ? 'Heute' : K.shortDate(p.day)}</span></button><button class="ib" data-act="new" data-d="${p.day}" aria-label="Neue Aufgabe am ${K.weekdayName(p.day)}">${I('plus')}</button></div>
        <div class="row tiny ${p.over ? 'high' : 'soft'}">${prog(p.load / S().capacity, p.over ? 3 : null)}<span>${p.over ? K.duration(p.load - S().capacity) + ' zu viel' : K.duration(p.free) + ' frei'}</span></div>
        ${p.deadlines.map(t => `<button class="row tiny ${t.status === 'done' ? 'soft' : 'warn'}" data-act="edit" data-id="${esc(t.id)}">${I('flag')}<span>Deadline: ${esc(t.title)}</span></button>`).join('')}${p.tasks.length ? `<div>${p.tasks.map(t => row(t, false)).join('')}</div>` : ''}</section>`).join('');
      return h + '<p class="tiny soft" style="text-align:center">Zum Verschieben auf ⋯ tippen und „Einplanen“ wählen.</p>';
    }
    if (v === 'tag') {
      const p = K.dayPlan(state, cur), fix = p.tasks.filter(t => t.plan === cur && t.planMin != null), free = cur < d ? [] : K.freeSlots(state, cur, n), loose = p.tasks.filter(t => !fix.includes(t));
      const flow = [...fix.map(t => [t.planMin, row(t, false)]), ...free.map(f => [f.start, `<span class="acc small" style="padding:14px 10px;display:block">${K.duration(f.end - f.start)} frei</span>`])].sort((a, b) => a[0] - b[0]);
      return h + pager(K.longDate(cur), 1) + (away ? '<button class="link" data-act="goToday" style="align-self:center">Zu heute</button>' : '') + sect('Deadlines', p.deadlines) +
        `<h2 class="lbl">Ablauf</h2><div class="card list">${flow.length ? flow.map(([m, x]) => `<div class="row" style="align-items:flex-start;gap:2px"><span class="small soft num" style="padding:14px 0 0 10px;width:58px">${K.time(m)}</span><div class="grow">${x}</div></div>`).join('') : '<p class="soft" style="padding:14px">Kein fester Termin</p>'}</div>` + sect('Ohne feste Uhrzeit', loose, false);
    }
    const up = K.lists.upcoming(state, n), g = new Map(); for (const t of up) { const k = K.agenda(t); g.set(k, [...(g.get(k) || []), t]); }
    return h + (up.length ? [...g].map(([k, l]) => sect(K.relative(k, d), l)).join('') : `<div class="card">${empty('cal', 'Nichts in Sicht', 'Aufgaben mit einem späteren Tag oder einer Deadline erscheinen hier.')}</div>`);
  }

  // ---------- Projekte und Listen ----------
  const LISTS = { inbox: ['Inbox', 'tray', 'norm', 'Neue Aufgaben ohne Tag, Deadline und Projekt landen hier.'], today: ['Heute', 'sun', 'warn', 'Für heute ist nichts offen.'], upcoming: ['Demnächst', 'cal', 'norm', 'Keine zukünftigen Aufgaben.'], overdue: ['Überfällig', 'flag', 'high', 'Keine Deadline wurde überschritten.'], done: ['Erledigt', 'check', 'accent', 'Hier sammelt sich, was du geschafft hast.'] };
  function vProjekte() {
    if (ui.sub && ui.sub.list) return head(LISTS[ui.sub.list][0], true) + `<input type="search" id="q" placeholder="Suchen" aria-label="Suchen" value="${esc(ui.q)}" autocomplete="off"><div id="hits" style="display:contents">${hits()}</div>`;
    if (ui.sub) {
      const p = K.find(state.projects, ui.sub.project); if (!p) { ui.sub = null; return vProjekte(); }
      const l = state.tasks.filter(t => t.project === p.id), done = l.filter(t => t.status === 'done'), sec = state.entries.filter(e => e.project === p.id).reduce((a, e) => a + e.seconds, 0);
      return head(esc(p.name), 'project') + `<div class="card">${p.details ? `<p class="soft" style="white-space:pre-wrap">${esc(p.details)}</p>` : ''}<div class="stats" style="grid-template-columns:1fr 1fr">${stat(`${done.length} von ${l.length}`, 'erledigt')}${stat(sec ? short(Math.max(1, sec / 60)) : '–', 'fokussiert')}</div>${prog(l.length ? done.length / l.length : 0, p.color)}</div>` +
        sect('Offen', K.ranked(l.filter(t => t.status !== 'done'), now())) + `<button class="link" data-act="new" data-p="${esc(p.id)}">${I('plus')}Aufgabe hinzufügen</button>` + sect('Erledigt', done.sort((a, b) => b.doneAt - a.doneAt));
    }
    const pr = p => { const l = state.tasks.filter(t => t.project === p.id), k = l.filter(t => t.status === 'done').length; return `<button class="nav" data-act="sub" data-project="${esc(p.id)}"><span style="color:var(--c${p.color})">${I('folder')}</span><span class="grow" style="display:grid;gap:6px"><span class="row sp"><span>${esc(p.name)}</span><span class="tiny soft num">${k}/${l.length}</span></span>${prog(l.length ? k / l.length : 0, p.color)}</span>${I('r')}</button>`; };
    const act = state.projects.filter(p => !p.archived), arch = state.projects.filter(p => p.archived);
    return head('Projekte') + `<div class="card list">${Object.entries(LISTS).map(([k, [t, i, c]]) => { const n = K.lists[k](state, now()).length; return `<button class="nav" data-act="sub" data-list="${k}"><span style="color:var(--${c})">${I(i)}</span><span class="grow">${t}</span><span class="soft num ${k === 'overdue' && n ? 'high' : ''}">${n}</span>${I('r')}</button>`; }).join('')}</div>
      <h2 class="lbl">Projekte</h2><div class="card list">${act.map(pr).join('')}<button class="nav acc" data-act="sheet" data-n="project">${I('plus')}<span class="grow">Neues Projekt</span></button></div>` + (arch.length ? `<h2 class="lbl">Archiv</h2><div class="card list">${arch.map(pr).join('')}</div>` : '') +
      `<div class="card list"><button class="nav" data-act="sheet" data-n="cats">${I('tag')}<span class="grow">Kategorien verwalten</span>${I('r')}</button></div>`;
  }
  function hits() {
    const k = ui.sub.list, q = ui.q.trim().toLowerCase(), l = K.lists[k](state, now()).filter(t => !q || [t.title, t.details, t.notes].some(x => x.toLowerCase().includes(q)));
    if (!l.length) return `<div class="card">${empty(LISTS[k][1], q ? 'Nichts gefunden' : 'Leer', q ? 'Versuche einen anderen Suchbegriff.' : LISTS[k][3])}</div>`;
    if (k !== 'done') return `<div class="card list">${l.map(t => row(t)).join('')}</div>`;
    const g = new Map(); for (const t of l.slice(0, 300)) { const d = K.dayOf(t.doneAt); g.set(d, [...(g.get(d) || []), t]); }
    return [...g].map(([d, x]) => sect(K.relative(d, today()), x)).join('');
  }

  // ---------- Fokus ----------
  function vFokus() {
    const f = state.session, t = f && T(f.task), n = now(), lk = K.locking(state); let h = head('Fokus');
    if (t) {
      const br = K.isBreak(f), C = 2 * Math.PI * 104;
      h += `<div class="card" style="gap:16px"><h2 style="text-align:center;overflow-wrap:anywhere">${esc(t.title)}</h2>
        <div class="ring" id="ring"><svg viewBox="0 0 236 236" aria-hidden="true"><circle cx="118" cy="118" r="104" stroke="var(--line)"/><circle id="rc" cx="118" cy="118" r="104" stroke="var(--${br ? 'sun' : 'accent'})" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg><div class="in"><b id="clock"></b><span class="small soft">${f.paused != null ? 'Angehalten' : K.PHASE[f.phase]}</span></div></div>
        ${f.plan.mode === 'pomodoro' ? `<p class="small soft" style="text-align:center">Runde ${f.round} von ${f.plan.rounds}</p>` : ''}` +
        (f.phase === 'finished' ? `<p class="small soft" style="text-align:center">${t.lock && t.lock.active ? 'Die Zeit ist um. Die Sperre bleibt an, bis die Aufgabe erledigt ist.' : 'Die Zeit ist um. Bist du fertig geworden?'}</p><div class="row" style="justify-content:center"><button class="btn sec sm" data-act="extend" data-n="10">+10 Min.</button><button class="btn sec sm" data-act="extend" data-n="25">+25 Min.</button></div>` :
          `<div class="ctl">${f.phase === 'work' ? `<button data-act="${f.paused != null ? 'resume' : 'pause'}"><i>${I(f.paused != null ? 'play' : 'pause')}</i>${f.paused != null ? 'Fortsetzen' : 'Anhalten'}</button>` : ''}<button data-act="skip"><i>${I('skip')}</i>${br ? 'Pause beenden' : 'Überspringen'}</button><button data-act="stop"><i>${I('stop')}</i>Beenden</button></div>`) +
        `<button class="btn" data-act="toggle" data-id="${esc(t.id)}">${I('check')}Aufgabe erledigt</button>${f.phase === 'finished' ? '<button class="link" data-act="stopNow" style="justify-content:center">Später weitermachen</button>' : ''}</div>`;
    } else {
      const td = K.lists.today(state, n), l = (td.length ? td : K.ranked(K.open(state), n)).slice(0, 5);
      h += `<div class="card"><h2>Woran arbeitest du?</h2>${l.length ? `<div>${l.map(x => `<button class="row" style="width:100%;min-height:54px" data-act="sheet" data-n="focus" data-id="${esc(x.id)}"><span class="grow">${esc(x.title)}${x.estimate ? `<br><span class="tiny soft">${K.duration(x.estimate)}</span>` : ''}</span><span class="acc">${I('play')}</span></button>`).join('')}</div>` : '<p class="soft">Lege zuerst eine Aufgabe an. Dann kannst du dafür einen Timer starten.</p>'}</div>`;
    }
    h += `<div class="card"><h2>App-Sperre</h2>`;
    if (!S().shortcuts) h += `<p class="small soft">Mit Apples Kurzbefehle-App schickt dich dein iPhone zurück, wenn du während einer Aufgabe eine Ablenkung öffnest. Das richtest du einmal ein, etwa 10 Minuten.</p><button class="btn sec" data-act="sheet" data-n="guide">Sperre einrichten</button>`;
    else if (!lk.length) h += '<p class="small soft">Gerade ist nichts gesperrt.</p>';
    else h += `<div class="list card" style="padding:0">${lk.map(t => row(t)).join('')}</div><p class="tiny soft">${lk.length > 1 ? 'Die Sperre endet, sobald alle diese Aufgaben erledigt sind.' : 'Die Sperre endet, sobald die Aufgabe erledigt ist.'}</p><button class="link" data-act="relock">Sperre wirkt nicht? Erneut einschalten</button><button class="btn sec high" data-act="sheet" data-n="emergency" style="color:var(--high)">${I('life')}Notfall-Entsperrung</button>`;
    const wk = K.range(state, today(), 7).reduce((a, x) => a + x.focus, 0);
    return h + `</div><div class="card stats" style="display:grid;grid-template-columns:1fr 1fr">${stat(short(K.summary(state, today()).focus / 60), 'heute fokussiert')}${stat(short(wk / 60), 'in 7 Tagen')}</div>`;
  }

  // ---------- Statistik ----------
  function vStatistik() {
    const d = today(), st = K.streak(state, d), s = K.summary(state, d), r = K.range(state, d, ui.range), tr = K.trend(state, d), wd = K.weekDone(state, d), ms = K.milestones(state, d), tp = K.timePerProject(state), pts = state.events.reduce((a, e) => a + e.points, 0);
    const chart = (name, val, c, f) => { const mx = Math.max(1, ...r.map(val)); return `<div><p class="tiny soft row sp"><span>${name}</span><span>Höchstwert: ${f(Math.max(...r.map(val)))}</span></p><div class="bars" role="img" aria-label="${name}: ${r.map(x => `${K.shortDate(x.day)} ${f(val(x))}`).join(', ')}">${r.map(x => `<div><i class="${val(x) ? '' : 'z'}" style="height:${val(x) / mx * 100}%${val(x) ? `;background:var(--${c})` : ''}"></i></div>`).join('')}</div><div class="axis" aria-hidden="true">${r.map((x, i) => `<span>${ui.range === 7 ? K.weekdayName(x.day).slice(0, 2) : i % 7 === 1 ? K.shortDate(x.day) : ''}</span>`).join('')}</div></div>`; };
    const goal = (n, v, g) => `<div style="display:grid;gap:6px"><div class="row sp"><span>${n}</span><span class="small soft num">${v} von ${g}</span></div>${prog(v / g)}</div>`;
    const dl = tr.now - tr.before, rev = Object.entries(state.days).filter(([, x]) => x.reviewedAt).sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 10), nextM = ['tasks', 'streak', 'hours'].map(k => ms.find(m => m.kind === k && !m.reached)).filter(Boolean), got = ms.filter(m => m.reached), ic = { tasks: 'check', streak: 'flame', hours: 'timer' };
    const msg = st.grace && st.current && K.diff(d, st.grace) < 7 ? `${K.relative(st.grace, d)} hat die Kulanzregel deine Serie gerettet.` : s.reached ? 'Tagesziel erreicht.' : `Noch ${K.count(s.goal - s.done, 'Aufgabe', 'Aufgaben')} bis zum Tagesziel.`;
    return head('Statistik') + `<div class="card"><div class="row" style="align-items:baseline"><span class="acc" style="font:600 46px/1 var(--serif)">${st.current}</span><h2>${st.current === 1 ? 'Tag' : 'Tage'} in Serie</h2></div><p class="small soft">${msg}</p><div class="stats">${stat(st.longest, 'längste Serie')}${stat(pts, 'Punkte')}${stat(state.events.filter(e => e.kind === 'task').length, 'Aufgaben erledigt')}</div>
      ${S().restWeekdays.includes(K.weekday(d)) ? '<p class="small soft">Heute ist dein Ruhetag.</p>' : `<button class="link" data-act="rest">${s.rest ? 'Ruhetag aufheben' : 'Heute als Ruhetag nehmen'}</button>`}</div>
      <div class="card"><h2>Ziele</h2>${goal('Heute', s.done, s.goal)}${goal('Diese Woche', wd, S().weeklyGoal)}</div>
      <div class="card"><h2>Entwicklung</h2>${seg('range', ui.range, [[7, '7 Tage'], [30, '30 Tage']])}<p class="small soft">${K.count(tr.now, 'Aufgabe', 'Aufgaben')} in den letzten 7 Tagen, ${dl ? `${Math.abs(dl)} ${dl > 0 ? 'mehr' : 'weniger'} als in den 7 Tagen davor` : 'genauso viele wie davor'}.</p>${chart('Erledigte Aufgaben', x => x.done, 'accent', v => v)}${chart('Fokuszeit', x => x.focus, 'norm', v => K.duration(Math.floor(v / 60)))}</div>` +
      (tp.length ? `<div class="card"><h2>Zeit je Projekt</h2>${tp.map(p => `<div style="display:grid;gap:6px"><div class="row sp"><span>${esc(p.name)}</span><span class="small soft num">${K.duration(Math.floor(p.seconds / 60))}</span></div>${prog(p.seconds / tp[0].seconds, p.color)}</div>`).join('')}</div>` : '') +
      `<div class="card"><h2>Meilensteine</h2>${nextM.map(m => `<div class="row"><span class="soft">${I(ic[m.kind])}</span><div class="grow" style="display:grid;gap:6px"><div class="row sp"><span>${m.title}</span><span class="tiny soft num">${m.value}/${m.target}</span></div>${prog(m.value / m.target)}</div></div>`).join('')}${got.length ? `<div class="row wrap">${got.map(m => `<span class="tag">${I(ic[m.kind])}${m.title}</span>`).join('')}</div>` : ''}</div>` +
      (rev.length ? `<div class="card"><h2>Letzte Tagesabschlüsse</h2>${rev.map(([k]) => { const x = K.summary(state, k); return `<div class="row"><span class="${x.reached ? 'acc' : 'soft'}">${I(x.reached ? 'ok' : 'o')}</span><span class="grow">${K.relative(k, d)}</span><span class="small soft">${x.done} erledigt · ${K.duration(Math.floor(x.focus / 60))}</span></div>`; }).join('')}</div>` : '');
  }

  // ---------- Zeichnen ----------
  const VIEWS = { heute: ['Heute', 'sun', vHeute], planung: ['Planung', 'cal', vPlanung], projekte: ['Projekte', 'folder', vProjekte], fokus: ['Fokus', 'timer', vFokus], statistik: ['Statistik', 'chart', vStatistik] };
  function render(top) {
    if (!ready) return;
    const th = S().theme; if (th === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = th;
    const y = scrollY; $('#view').innerHTML = VIEWS[ui.tab][2](); scrollTo(0, top ? 0 : y);
    $('#tabs').innerHTML = Object.entries(VIEWS).map(([k, [n, i]]) => `<button data-act="tab" data-n="${k}"${k === ui.tab ? ' aria-current="page"' : ''}>${I(i)}${n}${k === 'fokus' && (state.session || locked()) ? '<span class="dot"></span><span class="sr">aktiv</span>' : ''}</button>`).join('');
    drawFloat(); tick(); if (ui.sheets.length && SHEETS[cur().n].live) drawSheet();
  }
  function drawFloat() { const t = ui.toast; $('#float').innerHTML = `${t ? `<div class="toast"><span>${esc(t.text)}</span>${t.undo ? '<button data-act="undo">Rückgängig</button>' : ''}</div>` : ''}<button class="fab" data-act="new" aria-label="Neue Aufgabe">${I('plus')}</button>`; }
  let tt, nt; function toast(text, undo) {
    if (ui.sheets.length) { const n = $('#note'); n.textContent = text; n.hidden = false; $('#live').textContent = text; clearTimeout(nt); nt = setTimeout(() => { n.hidden = true; }, 3500); return; }
    ui.toast = { text, undo }; $('#live').textContent = text; clearTimeout(tt); tt = setTimeout(() => { ui.toast = null; if (ready) drawFloat(); }, 5000); if (ready) drawFloat(); }
  function tick() {
    const f = state.session, c = $('#clock'); if (!f || !c) return;
    const r = K.remaining(f, now()); c.textContent = K.clock(r); $('#ring').classList.toggle('long', r >= 3600);
    $('#rc').style.strokeDashoffset = 2 * Math.PI * 104 * (1 - (f.length ? 1 - r / f.length : 1));
  }

  // ---------- Blätter ----------
  const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
  const cur = () => ui.sheets[ui.sheets.length - 1];
  function openSheet(n, data = {}) { const s = { n, ...data }; if (SHEETS[n].init) SHEETS[n].init(s); if (!ui.sheets.length) ui.back = document.activeElement; ui.sheets.push(s); drawSheet(true); }
  function closeSheet(all) { const s = all ? null : ui.sheets.pop(); if (all) ui.sheets = []; if (s && s.stop) s.stop(); if (ui.sheets.length) return drawSheet(true); $('#sheet').hidden = true; $('#sheet').innerHTML = ''; $('#app').inert = false; document.body.style.overflow = ''; ui.back && ui.back.isConnected && ui.back.focus({ preventScroll: true }); }
  function drawSheet(fresh) {
    const s = cur(), d = SHEETS[s.n], el = $('#sheet'), old = el.querySelector('.body'), y = old ? old.scrollTop : 0, a = document.activeElement, fk = a && a.dataset && a.dataset.f, wasHidden = el.hidden;
    const [title, right, body] = d.view(s);
    el.className = wasHidden ? 'first' : ''; el.hidden = false; $('#app').inert = true; document.body.style.overflow = 'hidden';
    ui.drawing = true;
    el.innerHTML = `<section class="panel" role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1"><header><button data-act="close">${ui.sheets.length > 1 ? 'Zurück' : d.cancel || 'Schließen'}</button><h2>${title}</h2>${right ? `<button data-act="save">${right}</button>` : '<span></span>'}</header><div class="body">${body}</div></section>`;
    ui.drawing = false; el.querySelectorAll('textarea').forEach(grow);
    if (!fresh) { el.querySelector('.body').scrollTop = y; const x = fk && el.querySelector(`[data-f="${fk}"]`); if (x) x.focus({ preventScroll: true }); }
    else { const x = el.querySelector('[data-focus]') || el.querySelector('.panel'); x.focus({ preventScroll: true }); }
  }
  let ans; const ask = (title, text, yes, red = true) => new Promise(ok => { ans = v => { $('#confirm').hidden = true; $('#sheet').inert = false; ok(v); }; $('#sheet').inert = true; $('#confirm').innerHTML = `<div class="box" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2><p class="soft">${esc(text)}</p><button class="btn ${red ? 'red' : ''}" data-act="yes">${esc(yes)}</button><button class="btn sec" data-act="no">Abbrechen</button></div>`; $('#confirm').hidden = false; $('#confirm [data-act=no]').focus(); });

  // Formularelemente: data-f = Feld im Entwurf, data-s = Einstellung
  const A = (k, set) => set ? `data-s="${k}"` : `data-f="${k}"`;
  const sw = (l, k, v, set, dis) => `<label class="fr"><span>${l}</span><input type="checkbox" class="sw" data-t="bool" ${A(k, set)}${v ? ' checked' : ''}${dis ? ' disabled' : ''}></label>`;
  const sel = (l, k, v, o, set) => `<label class="fr"><span>${l}</span><select ${A(k, set)}>${o.map(([x, n]) => `<option value="${esc(x)}"${String(x) === String(v ?? '') ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  const step = (l, k, v, lo, hi, by, fmt, set) => `<div class="fr"><span>${l}</span><div class="st"><button data-act="step" data-k="${k}" data-v="${-by}" data-lo="${lo}" data-hi="${hi}" ${set ? 'data-set="1"' : ''} aria-label="${l} verringern">${I('minus')}</button><output>${fmt(v)}</output><button data-act="step" data-k="${k}" data-v="${by}" data-lo="${lo}" data-hi="${hi}" ${set ? 'data-set="1"' : ''} aria-label="${l} erhöhen">${I('plus')}</button></div></div>`;
  const tm = (l, k, v, set) => `<label class="fr"><span>${l}</span><input type="time" data-t="time" ${A(k, set)} value="${v == null ? '' : K.time(v)}"></label>`;
  const week = (k, v, set) => `<div class="wd">${K.WD.map((n, i) => `<button data-act="wd" data-k="${k}" data-v="${i + 1}" ${set ? 'data-set="1"' : ''} aria-pressed="${v.includes(i + 1)}" aria-label="${n}">${n.slice(0, 2)}</button>`).join('')}</div>`;
  const colors = v => `<div class="cols">${['Kiefer', 'Blau', 'Violett', 'Ziegel', 'Ocker', 'Petrol', 'Beere', 'Grau'].map((n, i) => `<button data-act="color" data-v="${i}" style="background:var(--c${i})" aria-label="${n}" aria-pressed="${i === v}">${i === v ? I('check') : ''}</button>`).join('')}</div>`;
  const hint = x => `<p class="tiny soft" style="padding:0 6px;margin-top:-6px">${x}</p>`, L = x => `<h3 class="lbl">${x}</h3>`;
  const lockRow = s => S().shortcuts ? sw('Apps sperren, bis die Aufgabe erledigt ist', 'lock', s.d.lock) : `<button class="fr" data-act="sheet" data-n="guide" style="width:100%"><span>Apps sperren</span><span class="acc">Einrichten</span></button>`;

  const SHEETS = {
    new: {
      cancel: 'Abbrechen', init: s => { s.d = { text: '', plan: s.day !== undefined ? s.day : null, due: null, prio: 1, project: s.project || null }; },
      view: s => {
        const d = today(), days = (none, pre = '') => [['', none], ...Array.from({ length: 8 }, (_, i) => K.add(d, i)), K.add(d, 14)].map(x => Array.isArray(x) ? x : [x, pre + (K.diff(x, d) > 6 ? `${K.weekdayName(x).slice(0, 2)}, ${K.shortDate(x)}` : K.relative(x, d))]);
        const c = (k, v, o, on, l) => { if (v && isNaN(v) && k !== 'project' && !o.some(x => x[0] === v)) o.push([v, K.relative(v, d)]); return `<select data-f="${k}" aria-label="${l}" class="${on ? 'on' : ''}">${o.map(([x, n]) => `<option value="${esc(x)}"${String(x) === String(v ?? '') ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`; };
        return ['Neue Aufgabe', '', `<div class="f"><input type="text" data-f="text" data-focus placeholder="Was steht an?" aria-label="Aufgabe" value="${esc(s.d.text)}" enterkeyhint="done" autocomplete="off"></div><p class="small soft" id="pv" style="min-height:20px">${preview(s)}</p>
          <div class="chips">${c('plan', s.d.plan, days('Kein Tag'), s.d.plan, 'Tag')}${c('due', s.d.due, days('Deadline', 'Bis '), s.d.due, 'Deadline')}${c('prio', s.d.prio, [[2, 'Hoch'], [1, 'Normal'], [0, 'Niedrig']], s.d.prio !== 1, 'Priorität')}${state.projects.some(p => !p.archived) ? c('project', s.d.project, [['', 'Projekt'], ...state.projects.filter(p => !p.archived).map(p => [p.id, p.name])], s.d.project, 'Projekt') : ''}</div>
          <button class="btn" data-act="save">Hinzufügen</button><button class="link" data-act="details" style="justify-content:center">Alle Details</button>`];
      },
      save: s => { const t = draftFrom(s); if (!t.title) return toast('Gib der Aufgabe einen Titel.'); if (commit(x => x.tasks.push(t))) { closeSheet(); toast('Aufgabe hinzugefügt'); } }
    },
    task: {
      cancel: 'Abbrechen', init: s => { s.d = structuredClone(s.task); s.d.lockReopen = !!(s.d.lock && s.d.lock.reopen); s.orig = JSON.stringify(s.d); s.add = ''; }, dirty: s => JSON.stringify(s.d) !== s.orig || !!s.d.newSub,
      view: s => {
        const t = s.d, r = t.repeat, sd = t.subtasks.filter(x => x.done).length, sec = state.entries.filter(e => e.task === t.id).reduce((a, e) => a + e.seconds, 0);
        return [s.isNew ? 'Neue Aufgabe' : 'Aufgabe', 'Sichern', `<div class="f"><textarea rows="1" data-f="title" placeholder="Titel" aria-label="Titel" style="font:600 20px/1.3 var(--serif)">${esc(t.title)}</textarea><textarea rows="1" data-f="details" placeholder="Beschreibung" aria-label="Beschreibung">${esc(t.details)}</textarea>${sel('Status', 'status', t.status, Object.entries(K.STATUS))}${sel('Priorität', 'prio', t.prio, [[2, 'Hoch'], [1, 'Normal'], [0, 'Niedrig']])}</div>
        ${L('Planung')}<div class="f">${sw('Einplanen', 'hasPlan', t.plan)}${t.plan ? `<label class="fr"><span>Tag</span><input type="date" data-t="day" data-f="plan" value="${t.plan}"></label>${sw('Feste Uhrzeit', 'hasPlanMin', t.planMin != null)}${t.planMin != null ? tm('Beginn', 'planMin', t.planMin) : ''}` : ''}</div>${hint('Wann möchtest du daran arbeiten?')}
        ${L('Deadline')}<div class="f">${sw('Deadline', 'hasDue', t.due)}${t.due ? `<label class="fr"><span>Fällig am</span><input type="date" data-t="day" data-f="due" value="${t.due}"></label>${sw('Uhrzeit', 'hasDueMin', t.dueMin != null)}${t.dueMin != null ? tm('Fällig um', 'dueMin', t.dueMin) : ''}<button class="link" data-act="ics">${I('cal')}In den iPhone-Kalender übernehmen</button>` : ''}</div>${t.due ? hint(t.dueMin != null ? 'Der Kalender erinnert dich 30 Minuten vorher, auch wenn Tagwerk geschlossen ist.' : 'Der Kalender erinnert dich am Tag der Deadline um 9 Uhr, auch wenn Tagwerk geschlossen ist.') : ''}
        ${L('Dauer und Wiederholung')}<div class="f">${step('Geschätzte Zeit', 'estimate', t.estimate || 0, 0, 600, 15, v => v ? K.duration(v) : 'Keine')}${sec ? `<div class="fr"><span>Bisher gearbeitet</span><span class="soft">${K.duration(Math.max(1, sec / 60))}</span></div>` : ''}
        ${sel('Wiederholen', 'repeatUnit', r ? r.unit : '', [['', 'Nie'], ['day', 'Täglich'], ['week', 'Wöchentlich'], ['month', 'Monatlich']])}${r ? step('Intervall', 'every', r.every, 1, 60, 1, v => v === 1 ? { day: 'jeden Tag', week: 'jede Woche', month: 'jeden Monat' }[r.unit] : `alle ${v} ${{ day: 'Tage', week: 'Wochen', month: 'Monate' }[r.unit]}`) + (r.unit === 'week' ? week('repeatDays', r.days) : '') : ''}</div>${r ? hint(`Der nächste Termin (${K.longDate(K.nextDay({ ...r, monthDay: r.monthDay || +(t.due || t.plan || today()).slice(8) }, t.due || t.plan || today()))}) entsteht, sobald du die Aufgabe erledigst.`) : ''}
        ${L('Unteraufgaben')}<div class="f">${t.subtasks.length ? `<div class="fr small soft num">${prog(sd / t.subtasks.length)}${Math.round(sd / t.subtasks.length * 100)} %</div>` : ''}${t.subtasks.map((x, i) => `<div class="fr"><button class="chk ${x.done ? 'on' : ''}" style="margin-left:-10px" data-act="subToggle" data-i="${i}" aria-label="${esc(x.title)} ${x.done ? 'öffnen' : 'abhaken'}">${I(x.done ? 'ok' : 'o')}</button><input type="text" data-f="sub-${i}" value="${esc(x.title)}" aria-label="Unteraufgabe"><button class="more" style="margin-right:-12px" data-act="subDel" data-i="${i}" aria-label="${esc(x.title)} entfernen">${I('minus')}</button></div>`).join('')}<div class="fr"><input type="text" data-f="newSub" placeholder="Unteraufgabe hinzufügen" aria-label="Unteraufgabe hinzufügen" value="${esc(t.newSub || '')}" enterkeyhint="done"><button class="ib" style="margin-right:-12px" data-act="subAdd" aria-label="Hinzufügen">${I('plus')}</button></div></div>
        ${L('Einordnen')}<div class="f">${sel('Projekt', 'project', t.project, [['', 'Keins'], ...state.projects.filter(p => !p.archived || p.id === t.project).map(p => [p.id, p.name])])}${sel('Kategorie', 'category', t.category, [['', 'Keine'], ...state.categories.map(c => [c.id, c.name])])}</div>
        ${S().shortcuts ? `<div class="f">${sw('Beim Wiederöffnen erneut sperren', 'lockReopen', t.lockReopen)}</div>` : ''}
        ${L('Notizen')}<div class="f"><textarea rows="3" data-f="notes" placeholder="Notizen" aria-label="Notizen">${esc(t.notes)}</textarea></div>
        ${s.isNew ? '' : `<button class="btn sec" data-act="editFocus"${t.status === 'done' ? ' disabled' : ''}>${I('timer')}Fokus starten</button><button class="link red" data-act="del" data-id="${esc(t.id)}" style="justify-content:center">Aufgabe löschen</button><p class="tiny soft" style="text-align:center">Erstellt am ${K.shortDate(K.dayOf(t.createdAt))}${K.dayOf(t.createdAt).slice(0, 4)}, ${K.time(K.minuteOf(t.createdAt))} Uhr</p>`}`];
      },
      save: s => saveTask(s) && closeSheet()
    },
    focus: {
      cancel: 'Abbrechen', init: s => { const t = T(s.id); s.d = { mode: 'countdown', min: Math.max(5, t && t.estimate || 25), rounds: t && t.estimate ? Math.max(1, Math.ceil(t.estimate / S().work)) : 4, lock: S().shortcuts && (S().lockByDefault || !!(t.lock && t.lock.active)) }; },
      view: s => {
        const t = T(s.id), d = s.d, q = S(); if (!t) return ['Fokus', '', '<p>Diese Aufgabe gibt es nicht mehr.</p>'];
        return ['Fokus starten', '', `<h2 style="overflow-wrap:anywhere">${esc(t.title)}</h2>${seg('fmode', d.mode, [['countdown', 'Countdown'], ['pomodoro', 'Pomodoro']])}<div class="f">${d.mode === 'countdown' ? step('Dauer', 'min', d.min, 5, 480, 5, K.duration) : step('Runden', 'rounds', d.rounds, 1, 16, 1, v => K.count(v, 'Runde', 'Runden')) + `<p class="small soft" style="padding:10px 0">${q.work} Min. Arbeit, ${q.shortBreak} Min. Pause, nach ${q.roundsBeforeLong} Runden ${q.longBreak} Min. Pause</p>`}${lockRow(s)}</div>
          <button class="btn" data-act="startFocus">${d.lock ? 'Starten und Apps sperren' : 'Starten'}</button>${d.lock ? '<button class="link" data-act="lockOnly" style="justify-content:center">Nur Apps sperren, ohne Timer</button>' : ''}${d.lock ? hint('Dein iPhone öffnet kurz die Kurzbefehle-App. Oben links kommst du mit einem Tipp zurück zu Tagwerk.') : ''}`];
      }
    },
    menu: {
      view: s => {
        const t = T(s.id); if (!t) return ['', '', '']; const b = (a, i, n, x = '', c = '') => `<button class="nav ${c}" data-act="${a}" data-id="${esc(t.id)}" ${x}>${I(i)}<span class="grow">${n}</span></button>`;
        return ['Aufgabe', '', `<h2 style="overflow-wrap:anywhere">${esc(t.title)}</h2><div class="card list">${t.status === 'done' ? b('mToggle', 'rep', 'Wieder öffnen') : b('mFocus', 'timer', 'Fokus starten') + b('mMove', 'cal', 'Einplanen') + b('mStatus', 'half', t.status === 'doing' ? 'Als offen markieren' : 'Als „in Bearbeitung“ markieren') + (t.lock && t.lock.active ? b('mUnlock', 'lock', 'Sperre dieser Aufgabe entfernen') : '')}${b('mEdit', 'dots', 'Bearbeiten')}${b('del', 'minus', 'Löschen', '', 'high')}</div>${t.status === 'done' ? '' : L('Priorität') + seg('mPrio', t.prio, [[2, 'Hoch'], [1, 'Normal'], [0, 'Niedrig']])}`];
      }
    },
    move: {
      view: s => {
        const t = T(s.id), d = today(); if (!t) return ['', '', ''];
        return ['Einplanen', '', `<h2 style="overflow-wrap:anywhere">${esc(t.title)}</h2>${t.due ? `<p class="small soft">${K.deadlineText(t, now())}. Die Deadline bleibt, wie sie ist.</p>` : ''}<div class="card list">${Array.from({ length: 14 }, (_, i) => K.add(d, i)).map(x => { const p = K.dayPlan(state, x); return `<button class="nav" data-act="moveTo" data-id="${esc(t.id)}" data-d="${x}"><span class="grow">${i14(x, d)}</span><span class="tiny ${p.over ? 'high' : 'soft'}">${p.over ? 'überlastet' : K.duration(p.free) + ' frei'}</span>${t.plan === x ? `<span class="acc">${I('check')}</span>` : '<span></span>'}</button>`; }).join('')}<button class="nav" data-act="moveTo" data-id="${esc(t.id)}" data-d=""><span class="grow">Nicht einplanen</span><span></span></button></div><div class="f"><label class="fr"><span>Anderer Tag</span><input type="date" data-t="day" data-f="moveDay" value="${t.plan || ''}"></label></div><button class="btn sec" data-act="movePick" data-id="${esc(t.id)}">Diesen Tag nehmen</button>`];
      }, init: s => { s.d = { moveDay: (T(s.id) || {}).plan }; }
    },
    project: {
      cancel: 'Abbrechen', init: s => { const p = K.find(state.projects, s.id); s.d = p ? { ...p } : { id: K.uid(), name: '', details: '', color: 0, createdAt: now(), archived: false }; s.isNew = !p; },
      view: s => ['Projekt', 'Sichern', `<div class="f"><input type="text" data-f="name" ${s.isNew ? 'data-focus' : ''} placeholder="Name" aria-label="Name" value="${esc(s.d.name)}"><textarea rows="1" data-f="details" placeholder="Beschreibung" aria-label="Beschreibung">${esc(s.d.details)}</textarea></div>${L('Farbe')}<div class="f">${colors(s.d.color)}</div>${s.isNew ? '' : `<div class="f">${sw('Archiviert', 'archived', s.d.archived)}</div><button class="link red" data-act="delProject" style="justify-content:center">Projekt löschen</button>`}`],
      save: s => { const p = { ...s.d, name: s.d.name.trim() }; if (!p.name) return toast('Gib dem Projekt einen Namen.'); commit(x => { const i = x.projects.findIndex(y => y.id === p.id); if (i < 0) x.projects.push(p); else x.projects[i] = p; }); closeSheet(); }
    },
    cats: {
      live: true, init: s => { s.d = { name: '', color: 1 }; },
      view: s => ['Kategorien', '', `<div class="f"><input type="text" data-f="name" placeholder="Neue Kategorie" aria-label="Neue Kategorie" value="${esc(s.d.name)}">${colors(s.d.color)}</div><button class="btn sec" data-act="addCat">Hinzufügen</button>${state.categories.length ? `<div class="f">${state.categories.map(c => `<div class="fr"><span class="row"><span style="color:var(--c${c.color})">${I('tag')}</span>${esc(c.name)}</span><button class="ib" style="margin-right:-12px" data-act="delCat" data-id="${esc(c.id)}" aria-label="${esc(c.name)} löschen">${I('minus')}</button></div>`).join('')}</div>` : ''}`]
    },
    emergency: {
      cancel: 'Weiter fokussieren', init: s => { s.left = 10; const i = setInterval(() => { s.left--; const b = $('#em'); if (b) { b.disabled = s.left > 0; b.textContent = s.left > 0 ? `Entsperren in ${s.left} s` : 'Jetzt entsperren'; } if (s.left <= 0) clearInterval(i); }, 1000); s.stop = () => clearInterval(i); },
      view: s => ['Notfall-Entsperrung', '', `<p class="soft">Schaltet die Sperre für alle Aufgaben aus. Aufgaben, Punkte und Serie bleiben unverändert.</p><p class="soft">Noch schneller: Kontrollzentrum öffnen und den Fokus „Tagwerk“ ausschalten.</p><button class="btn red" id="em" data-act="emergency"${s.left > 0 ? ' disabled' : ''}>${s.left > 0 ? `Entsperren in ${s.left} s` : 'Jetzt entsperren'}</button>`]
    },
    review: {
      init: s => { const m = K.minuteOf(now()); s.day = m < 240 ? K.add(today(), -1) : today(); const o = K.lists.today(state, now()); s.move = new Set(o.map(t => t.id)); s.top = K.open(state).filter(t => t.top === K.add(s.day, 1)).map(t => t.id); s.d = { due: false }; },
      view: s => {
        const x = K.summary(state, s.day), y = K.summary(state, K.add(s.day, -1)), n = now(), open = K.lists.today(state, n), ov = K.lists.overdue(state, n).length, tr = K.trend(state, s.day), tm = K.add(s.day, 1), ids = new Set(open.map(t => t.id)), df = x.done - y.done;
        const cand = [...K.ranked(K.open(state).filter(t => ids.has(t.id) ? s.move.has(t.id) : t.plan === tm || t.due === tm || s.top.includes(t.id)), n), ...K.lists.inbox(state).filter(t => !s.top.includes(t.id)).slice(0, 5)];
        const line = t => `<span class="grow" style="overflow-wrap:anywhere">${esc(t.title)}${t.due ? `<br><span class="tiny ${K.overdue(t, n) ? 'high' : 'soft'}">${K.deadlineText(t, n)}</span>` : ''}</span>`;
        return ['Tagesabschluss', '', `<div class="card"><h2>${x.reached ? 'Tagesziel erreicht.' : x.done ? 'Ein Stück geschafft.' : 'Morgen ist ein neuer Tag.'}</h2>${prog(x.progress)}<div class="stats">${stat(`${x.done} von ${x.goal}`, 'erledigt')}${stat(short(x.focus / 60), 'konzentriert')}${stat(ov, 'überfällig', ov ? 'high' : '')}</div><p class="small soft">${df ? `${Math.abs(df)} ${df > 0 ? 'mehr' : 'weniger'} als am Vortag.` : 'Genauso viel wie am Vortag.'} In 7 Tagen: ${tr.now} erledigt (davor ${tr.before}).</p></div>
        ${open.length ? L('Noch offen: auf morgen verschieben') + `<div class="f">${open.map(t => `<label class="fr">${line(t)}<input type="checkbox" class="sw" data-mv="${esc(t.id)}"${s.move.has(t.id) ? ' checked' : ''}></label>`).join('')}${open.some(t => s.move.has(t.id) && t.due && t.due <= s.day) ? sw('Abgelaufene Deadlines mit verschieben', 'due', s.d.due) : ''}</div>` : ''}
        ${L(`Deine Top 3 für morgen (${s.top.length}/3)`)}<div class="f">${cand.length ? cand.map(t => { const on = s.top.includes(t.id); return `<button class="fr" style="width:100%" data-act="top" data-id="${esc(t.id)}" aria-pressed="${on}"${!on && s.top.length >= 3 ? ' disabled' : ''}>${line(t)}<span class="${on ? 'warn' : 'soft'}">${I(on ? 'starf' : 'star')}</span></button>`; }).join('') : '<p class="soft" style="padding:14px 0">Für morgen gibt es noch keine Aufgaben.</p>'}</div><button class="btn" data-act="save">Tag abschließen</button>`];
      },
      save: s => { if (commit((x, n) => K.finishDay(x, s.day, { move: [...s.move], moveDue: s.d.due, top: s.top }, n))) { closeSheet(); toast('Tag abgeschlossen'); } }
    },
    settings: {
      live: true, view: () => { const q = S(), n = (s, i, t, v = '') => `<button class="nav" data-act="sheet" data-n="${s}">${I(i)}<span class="grow">${t}</span><span class="small soft">${v}</span>${I('r')}</button>`; return ['Einstellungen', '', `<div class="f">${sel('Darstellung', 'theme', q.theme, [['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']], true)}</div><div class="card list">${n('goals', 'flame', 'Ziele und Planung')}${n('timerset', 'timer', 'Timer')}${n('guide', 'lock', 'App-Sperre', q.shortcuts ? 'Eingerichtet' : 'Einrichten')}</div><div class="card list">${n('backup', 'share', 'Sicherung')}${n('privacy', 'phone', 'Datenschutz')}</div><button class="link red" data-act="reset" style="justify-content:center">App zurücksetzen</button><p class="tiny soft" style="text-align:center">Tagwerk 1.0</p>`]; }
    },
    goals: {
      live: true, view: () => { const q = S(), a = v => K.count(v, 'Aufgabe', 'Aufgaben'); return ['Ziele und Planung', '', `<div class="f">${step('Tagesziel', 'dailyGoal', q.dailyGoal, 1, 30, 1, a, 1)}${step('Wochenziel', 'weeklyGoal', q.weeklyGoal, 1, 150, 1, a, 1)}${sw('Kulanzregel', 'grace', q.grace, 1)}</div>${hint('Ein verpasster Tag innerhalb von sieben Tagen unterbricht deine Serie nicht.')}${L('Feste Ruhetage')}<div class="f">${week('restWeekdays', q.restWeekdays, 1)}</div>${hint('An Ruhetagen pausiert die Serie. Was du trotzdem schaffst, zählt.')}${L('Dein Tag')}<div class="f">${tm('Beginn', 'dayStart', q.dayStart, 1)}${tm('Ende', 'dayEnd', q.dayEnd, 1)}${tm('Tagesabschluss ab', 'reviewFrom', q.reviewFrom, 1)}${step('Machbar pro Tag', 'capacity', q.capacity, 30, 960, 30, K.duration, 1)}${step('Ohne Schätzung', 'fallback', q.fallback, 5, 120, 5, K.duration, 1)}</div>${hint('Tage mit mehr geplanter Zeit markiert der Wochenplaner als überlastet.')}`]; }
    },
    timerset: {
      live: true, view: () => { const q = S(), m = v => v + ' Min.'; return ['Timer', '', `<div class="f">${step('Arbeiten', 'work', q.work, 5, 120, 5, m, 1)}${step('Kurze Pause', 'shortBreak', q.shortBreak, 1, 30, 1, m, 1)}${step('Lange Pause', 'longBreak', q.longBreak, 5, 60, 5, m, 1)}${step('Lange Pause nach', 'roundsBeforeLong', q.roundsBeforeLong, 2, 8, 1, v => v + ' Runden', 1)}</div><div class="f">${sw('Ton bei Phasenwechsel', 'sound', q.sound, 1)}${sw('Display im Fokus anlassen', 'wakeLock', q.wakeLock, 1)}</div>${hint('Ist Tagwerk geschlossen, läuft die Zeit richtig weiter, aber es kommt kein Ton. Einen echten Wecker bekommst du mit dem Zusatzschritt „Timer“ in der Anleitung zur App-Sperre.')}`]; }
    },
    guide: {
      live: true, view: () => { const q = S(); return ['App-Sperre einrichten', '', `<p>So funktioniert es: Tagwerk schaltet den iOS-Fokus „Tagwerk“ ein. Öffnest du dann eine Ablenkung, bringt dich dein iPhone zurück zum Home-Bildschirm. Erst wenn alle sperrenden Aufgaben erledigt sind, geht der Fokus wieder aus.</p>
        <div class="card"><h2>1. Fokus anlegen</h2><ol class="steps"><li>Öffne <b>Einstellungen → Fokus</b> und tippe oben rechts auf <b>+</b>.</li><li>Wähle <b>Eigener</b> und nenne ihn genau <b>Tagwerk</b>.</li><li>Wichtig: Ein Fokus hält auch Anrufe zurück. Tippe auf <b>Personen</b> und erlaube dort Anrufe von allen, damit du erreichbar bleibst.</li></ol></div>
        <div class="card"><h2>2. Kurzbefehl „Tagwerk Start“</h2><ol class="steps"><li>Öffne die App <b>Kurzbefehle</b> und tippe auf <b>+</b>.</li><li>Suche die Aktion <b>Fokus einstellen</b> (heißt je nach iOS auch „Fokus festlegen“).</li><li>Stelle sie auf: <b>Tagwerk · Ein · bis Ausgeschaltet</b>.</li><li>Nenne den Kurzbefehl genau <b>Tagwerk Start</b>.</li></ol></div>
        <div class="card"><h2>3. Kurzbefehl „Tagwerk Ende“</h2><ol class="steps"><li>Lege genauso einen zweiten an, mit <b>Tagwerk · Aus</b>.</li><li>Nenne ihn genau <b>Tagwerk Ende</b>.</li></ol></div>
        <div class="card"><h2>4. Ablenkungen festlegen</h2><ol class="steps"><li>Tippe in Kurzbefehle unten auf <b>Automation</b>, dann auf <b>+</b> und wähle <b>App</b>.</li><li>Wähle alle Apps, die gesperrt werden sollen, zum Beispiel Instagram, TikTok und YouTube.</li><li>Lass nur <b>Wird geöffnet</b> angehakt und wähle <b>Sofort ausführen</b>. Tippe auf <b>Weiter</b> und beginne eine neue leere Automation.</li><li>Füge die Aktion <b>Aktuellen Fokus abrufen</b> hinzu.</li><li>Füge <b>Wenn</b> hinzu: Wenn <b>Aktueller Fokus</b> <b>ist</b> <b>Tagwerk</b>. Lässt sich das nicht einstellen, nimm „hat einen beliebigen Wert“. Dann sperrt jeder Fokus.</li><li>Ziehe <b>Zum Home-Bildschirm</b> zwischen „Wenn“ und „Sonst“.</li></ol></div>
        <div class="card"><h2>5. Ausprobieren</h2><div class="row"><button class="btn sec sm grow" data-act="test" data-n="Tagwerk Start">Sperre ein</button><button class="btn sec sm grow" data-act="test" data-n="Tagwerk Ende">Sperre aus</button></div><p class="small soft">Tippe auf „Sperre ein“, erlaube die Nachfragen und öffne eine der Apps. Du solltest sofort auf dem Home-Bildschirm landen. Danach „Sperre aus“.</p></div>
        <div class="f">${sw('Alles klappt, Sperre in Tagwerk benutzen', 'shortcuts', q.shortcuts, 1)}${q.shortcuts ? sw('Beim Fokus-Start vorausgewählt', 'lockByDefault', q.lockByDefault, 1) : ''}</div>
        <div class="card"><h2>Zusatz: echter Timer-Ton</h2><p class="small soft">Damit es auch bei geschlossener App klingelt, ergänze „Tagwerk Start“ um:</p><ol class="steps small"><li><b>Wenn</b> · Kurzbefehleingabe · hat einen beliebigen Wert</li><li>darin <b>Timer starten</b> mit der Kurzbefehleingabe als Dauer in Minuten</li></ol><p class="small soft">Das gilt für den Countdown, nicht für Pomodoro. Hältst du in Tagwerk an, läuft der iPhone-Timer weiter.</p></div>
        <div class="card"><h2>Zusatz: Erinnerungen</h2><p class="small soft">Unter <b>Automation → + → Tageszeit</b> kannst du dir mit <b>Mitteilung anzeigen</b> zum Beispiel um 20:30 Uhr „Zeit für deinen Tagesabschluss“ schicken lassen und morgens „Was steht heute an?“.</p></div>
        <div class="card"><h2>Gut zu wissen</h2><p class="small soft">Die Sperre ist eine Hürde, kein Schloss. Du kannst den Fokus jederzeit im Kontrollzentrum ausschalten oder die Automation löschen. Für einen Moment siehst du die gesperrte App, bevor du zurückgeschickt wirst. Es gilt immer dieselbe App-Liste, nicht je Aufgabe eine eigene. Wähle Telefon und Kurzbefehle nicht aus.</p></div>`]; }
    },
    backup: {
      init: s => { s.d = { pw: '' }; }, live: true,
      view: s => { const l = S().lastExport; return ['Sicherung', '', `<p class="soft">Deine Daten liegen nur in dieser Web-App. Löschst du sie vom Home-Bildschirm, sind sie weg. ${l ? `Letzte Sicherung: ${K.relative(K.dayOf(l), today())}.` : 'Du hast noch keine Sicherung.'}</p>
        <div class="f"><input type="password" data-f="pw" placeholder="Passwort (optional)" aria-label="Passwort für die Sicherung" value="${esc(s.d.pw)}" autocomplete="new-password"></div>${hint('Mit Passwort wird die Datei verschlüsselt. Ohne das Passwort lässt sie sich nicht öffnen, also merke es dir gut.')}<button class="btn" data-act="export">${I('share')}Sicherung erstellen</button>${s.file ? '<button class="btn sec" data-act="shareFile">Datei sichern oder teilen</button>' : ''}${hint('Wähle „In Dateien sichern“ und dann „Auf meinem iPhone“, damit die Datei das Gerät nicht verlässt.')}
        ${L('Wiederherstellen')}<label class="btn sec">Sicherung öffnen<input type="file" id="imp" class="sr"></label><button class="link" data-act="snaps" style="justify-content:center">Früheren Tagesstand wiederherstellen</button>${s.snaps ? `<div class="f">${s.snaps.length ? s.snaps.map(k => `<button class="fr" style="width:100%" data-act="snap" data-k="${esc(k)}"><span>${K.relative(k.slice(4), today())}</span><span class="acc">Wiederherstellen</span></button>`).join('') : '<p class="soft" style="padding:14px 0">Noch kein früherer Stand vorhanden.</p>'}</div>` : ''}`]; }
    },
    importPw: { init: s => { s.d = { pw: '' }; }, view: () => ['Passwort', 'Öffnen', `<p class="soft">Diese Sicherung ist verschlüsselt.</p><div class="f"><input type="password" data-f="pw" data-focus placeholder="Passwort" aria-label="Passwort" autocomplete="off"></div>`], save: async s => { try { const x = await decrypt(s.enc, s.d.pw); closeSheet(); chooseImport(x); } catch { toast('Falsches Passwort oder beschädigte Datei'); } } },
    importMode: { view: s => ['Importieren', '', `<p class="soft">Die Sicherung enthält ${K.count(s.data.tasks.length, 'Aufgabe', 'Aufgaben')} und ${K.count(s.data.projects.length, 'Projekt', 'Projekte')}.</p><button class="btn" data-act="impMerge">Zusammenführen</button>${hint('Behält deine jetzigen Daten. Bei Überschneidungen gewinnt die neuere Fassung.')}<button class="btn sec" style="color:var(--high)" data-act="impReplace">Alles ersetzen</button>${hint('Löscht zuerst alles, was gerade in der App ist.')}`] },
    privacy: { view: () => ['Datenschutz', '', [['Nur auf deinem iPhone', 'Aufgaben, Zeiten, Punkte und Einstellungen liegen im Speicher dieser Web-App. Es gibt kein Konto, keinen Server, keine Werbung und keine Auswertung.'], ['Keine Verbindung nach außen', 'Eine Sicherheitsregel in der App verbietet dem Browser jede Datenübertragung. Beim ersten Öffnen und bei Updates werden nur die Programmdateien von GitHub geladen. GitHub sieht dabei wie jede Website deine IP-Adresse, aber nie deine Aufgaben.'], ['Schutz', 'iOS verschlüsselt den Speicher mit deinem Gerätecode. Eine zusätzliche Verschlüsselung in der App gibt es nicht. Sicherungen kannst du mit einem Passwort schützen (AES-256).'], ['Backups', 'Anders als eine native App kann Tagwerk nicht verhindern, dass iOS den Speicher in ein iCloud- oder Computer-Backup deines iPhones aufnimmt.'], ['Kurzbefehle', 'An Apples Kurzbefehle-App gehen nur „Start“ oder „Ende“ und die Timer-Minuten, keine Titel.']].map(([a, b]) => `<div class="card"><h2>${a}</h2><p class="soft">${b}</p></div>`).join('')] },
    welcome: {
      cancel: 'Später', view: () => [IOS && !INSTALLED ? 'Erst zum Home-Bildschirm' : 'Willkommen bei Tagwerk', '', `<div class="arc" style="padding:8px 0">${arc(.6, .62)}</div>` + (IOS && !INSTALLED ? `<p>Damit Tagwerk wie eine App läuft und deine Daten dauerhaft bleiben:</p><div class="card"><ol class="steps"><li>Tippe in Safari auf <b>Teilen</b> (eventuell erst auf <b>⋯</b>).</li><li>Wähle <b>Zum Home-Bildschirm</b> und tippe auf <b>Hinzufügen</b>.</li><li>Öffne Tagwerk ab jetzt über das neue Symbol.</li></ol></div><p class="small soft">Aufgaben, die du hier in Safari anlegst, tauchen in der App auf dem Home-Bildschirm nicht auf.</p><button class="link" data-act="welcomed" style="justify-content:center">Trotzdem hier ausprobieren</button>` :
        `<div class="card">${[['sun', 'Dein Tag auf einen Blick', 'Was ansteht, was zählt und wie viel Zeit es braucht.'], ['timer', 'Fokus mit Timer', 'Countdown oder Pomodoro, direkt aus der Aufgabe.'], ['lock', 'Ablenkungen aussperren', 'Einmal mit Apples Kurzbefehlen einrichten. Die Anleitung findest du unter Fokus.'], ['phone', 'Alles bleibt auf deinem iPhone', 'Kein Konto, keine Cloud.']].map(([i, a, b]) => `<div class="row" style="align-items:flex-start"><span class="acc">${I(i)}</span><span><b>${a}</b><br><span class="small soft">${b}</span></span></div>`).join('')}</div><button class="btn" data-act="welcomed">Loslegen</button>`)]
    }
  };
  const i14 = (x, d) => K.diff(x, d) < 2 ? K.relative(x, d) : `${K.weekdayName(x)}, ${K.shortDate(x)}`;
  function draftFrom(s) {
    const e = K.parseEntry(s.d.text, today()), d = s.d;
    return K.newTask({ title: e.title, // Steht nur eine Deadline da, wird nicht ungefragt für heute eingeplant.
      plan: e.plan || (!s.picked && (e.due || d.due) ? null : d.plan), planMin: e.planMin ?? null, due: e.due || d.due, dueMin: e.dueMin ?? null, prio: e.prio ?? d.prio, estimate: e.estimate ?? null, project: d.project });
  }
  function preview(s) {
    const e = K.parseEntry(s.d.text, today()), x = [], d = today();
    if (e.plan) x.push(K.relative(e.plan, d) + (e.planMin != null ? `, ${K.time(e.planMin)} Uhr` : '')); if (e.due) x.push('bis ' + K.relative(e.due, d) + (e.dueMin != null ? `, ${K.time(e.dueMin)} Uhr` : ''));
    if (e.estimate) x.push(K.duration(e.estimate)); if (e.prio != null) x.push('Priorität ' + K.PRIO[e.prio].toLowerCase());
    return x.length ? 'Erkannt: ' + esc(x.join(' · ')) : 'Tipp: „Mathe lernen morgen 18:00 60 min !hoch“';
  }
  function subAdd(s) { const x = (s.d.newSub || '').trim(); s.d.newSub = ''; if (x) s.d.subtasks.push({ id: K.uid(), title: x, done: false }); }
  function saveTask(s) {
    subAdd(s); const d = s.d; d.title = d.title.trim(); if (!d.title) { toast('Gib der Aufgabe einen Titel.'); return false; }
    d.subtasks = d.subtasks.filter(x => x.title.trim());
    if (d.repeat && d.repeat.unit === 'month' && !d.repeat.monthDay) d.repeat.monthDay = +(d.due || d.plan || today()).slice(8);
    const F = ['title', 'details', 'notes', 'due', 'dueMin', 'plan', 'planMin', 'prio', 'category', 'project', 'estimate', 'subtasks', 'repeat'];
    return commit((x, n) => {
      let t = K.find(x.tasks, d.id);
      if (!t) { if (!s.isNew) throw new Error('Diese Aufgabe gibt es nicht mehr.'); t = K.newTask({ id: d.id }); x.tasks.push(t); }
      for (const f of F) t[f] = d[f];
      if (d.lockReopen || t.lock) t.lock = { active: false, was: false, ...t.lock, reopen: d.lockReopen };
      if (!s.isNew) K.touch(t, n);
      if (d.status !== t.status) { if (d.status === 'done') K.complete(x, t.id, n); else { K.reopen(x, t.id, n); t.status = d.status; } }
    });
  }
  function toggle(id) {
    const t = T(id); if (!t) return;
    if (t.status === 'done') return commit((s, n) => K.reopen(s, id, n));
    const lock = !!(t.lock && t.lock.active), st = t.status;
    if (commit((s, n) => K.complete(s, id, n))) toast(`„${t.title}“ erledigt`, () => commit((s, n) => { K.reopen(s, id, n, lock); K.find(s.tasks, id).status = st; }));
  }

  // ---------- Dateien ----------
  const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); }, unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function key(pw, salt, use) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, k, { name: 'AES-GCM', length: 256 }, false, [use]); }
  async function encrypt(text, pw) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); return JSON.stringify({ format: 'tagwerk-verschluesselt', v: 1, salt: b64(salt), iv: b64(iv), data: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pw, salt, 'encrypt'), new TextEncoder().encode(text))) }); }
  async function decrypt(o, pw) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb(o.iv) }, await key(pw, unb(o.salt), 'decrypt'), unb(o.data)))); }
  async function give(file) {
    if (navigator.canShare && navigator.canShare({ files: [file] }) && IOS) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; if (e.name === 'NotAllowedError') throw e; } }
    const a = document.createElement('a'), u = URL.createObjectURL(file); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true;
  }
  async function doShare(s) { try { if (await give(s.file)) { s.file = null; s.d.pw = ''; commit((x, n) => { x.settings.lastExport = n; }); toast('Sicherung übergeben'); } } catch { drawSheet(); } }
  async function openFile(f) {
    try { const o = JSON.parse(await f.text()); if (o.format === 'tagwerk-verschluesselt') openSheet('importPw', { enc: o }); else chooseImport(o); } catch { toast('Diese Datei ist keine Tagwerk-Sicherung.'); }
  }
  function chooseImport(o) { if (!o || o.format !== 'tagwerk-web') return toast('Diese Datei ist keine Tagwerk-Sicherung.'); const data = K.normalize(o.state); data.session = null; for (const t of data.tasks) if (t.lock) t.lock.active = false; openSheet('importMode', { data }); }

  // ---------- Aktionen ----------
  const setS = (k, v) => commit(s => { s.settings[k] = v; if (k === 'dailyGoal') K.ensureDay(s, today()).goal = v; });
  const act = {
    tab: d => { const same = ui.tab === d.n; ui.tab = d.n; ui.sub = null; ui.q = ''; if (!same) ui.day = null; render(true); }, back: () => { ui.sub = null; ui.q = ''; render(true); }, sub: d => { ui.sub = d.list ? { list: d.list } : { project: d.project }; render(true); },
    plan: d => { ui.plan = d.n; render(true); }, shift: d => { ui.day = K.add(ui.day || today(), +d.n); render(); }, goToday: () => { ui.day = null; render(); }, openDay: d => { ui.day = d.d; ui.plan = 'tag'; render(true); }, range: d => { ui.range = +d.n; render(); },
    sheet: d => openSheet(d.n, d.id ? { id: d.id } : {}), close: async () => { const s = cur(), x = SHEETS[s.n]; if (x.dirty && x.dirty(s) && !await ask('Änderungen verwerfen?', 'Was du hier geändert hast, geht verloren.', 'Verwerfen')) return; closeSheet(); }, save: () => SHEETS[cur().n].save(cur()), yes: () => ans(true), no: () => ans(false),
    new: d => { const p = d.p || (ui.tab === 'projekte' && ui.sub && ui.sub.project) || null; openSheet('new', { day: d.d || (ui.tab === 'heute' || ui.tab === 'fokus' ? today() : ui.tab === 'planung' && ui.plan === 'tag' ? ui.day || today() : null), project: p }); },
    details: () => { const t = draftFrom(cur()); closeSheet(); openSheet('task', { task: t, isNew: true }); }, toggle: d => toggle(d.id), edit: d => { const t = T(d.id); if (t) openSheet('task', { task: t }); }, menu: d => openSheet('menu', { id: d.id }), move: d => openSheet('move', { id: d.id }),
    undo: () => { const u = ui.toast && ui.toast.undo; ui.toast = null; if (u) u(); },
    del: async d => { const t = T(d.id); if (t && await ask('Aufgabe löschen?', `„${t.title}“ wird endgültig gelöscht.` + (t.lock && t.lock.active ? ' Ihre Sperre endet damit.' : ''), 'Löschen')) { closeSheet(true); commit((s, n) => K.remove(s, d.id, n)); } },
    mToggle: d => { closeSheet(); toggle(d.id); }, mFocus: d => { closeSheet(); openSheet('focus', { id: d.id }); }, mMove: d => { closeSheet(); openSheet('move', { id: d.id }); }, mEdit: d => { closeSheet(); act.edit(d); },
    mStatus: d => { closeSheet(); commit((s, n) => { const t = K.find(s.tasks, d.id); t.status = t.status === 'doing' ? 'open' : 'doing'; K.touch(t, n); }); }, mUnlock: d => { closeSheet(); commit((s, n) => K.setLock(s, d.id, false, n)); }, mPrio: d => { const id = cur().id; commit((s, n) => { const t = K.find(s.tasks, id); t.prio = +d.n; K.touch(t, n); }); drawSheet(); },
    moveTo: d => { closeSheet(); commit((s, n) => K.planOn(s, d.id, d.d || null, n)); toast(d.d ? `Eingeplant: ${K.relative(d.d, today())}` : 'Nicht mehr eingeplant'); }, movePick: d => { const x = cur().d.moveDay; if (x) act.moveTo({ id: d.id, d: x }); },
    step: d => { const s = d.set ? S() : cur().d, k = d.k, get = k === 'every' ? s.repeat.every : s[k] || 0, by = +d.v, v = Math.min(+d.hi, Math.max(+d.lo, by > 0 ? Math.floor(get / by) * by + by : Math.ceil(get / -by) * -by + by)); if (d.set) return setS(k, v); if (k === 'every') s.repeat.every = v; else s[k] = k === 'estimate' ? v || null : v; drawSheet(); },
    wd: d => { const s = cur(), v = +d.v, l = d.set ? [...S().restWeekdays] : s.d.repeat.days, i = l.indexOf(v); if (i < 0) l.push(v); else l.splice(i, 1); if (d.set) setS('restWeekdays', l); else drawSheet(); }, color: d => { cur().d.color = +d.v; drawSheet(); },
    subToggle: d => { const x = cur().d.subtasks[d.i]; x.done = !x.done; drawSheet(); }, subDel: d => { cur().d.subtasks.splice(d.i, 1); drawSheet(); }, subAdd: () => { subAdd(cur()); drawSheet(); const x = $('[data-f=newSub]'); x && x.focus(); },
    ics: async () => { const t = cur().d; if (!t.title.trim()) return toast('Gib der Aufgabe zuerst einen Titel.'); try { await give(new File([K.ics(t, 30, now())], 'Deadline.ics', { type: 'text/calendar' })); } catch { toast('Teilen wurde nicht erlaubt'); } },
    editFocus: () => { const s = cur(); if (saveTask(s)) { closeSheet(); openSheet('focus', { id: s.d.id }); } }, fmode: d => { cur().d.mode = d.n; drawSheet(); },
    startFocus: () => { const s = cur(), d = s.d; beep(true); closeSheet(true); ui.tab = 'fokus'; commit((x, n) => { K.startSession(x, s.id, d.mode === 'countdown' ? K.countdown(d.min) : K.pomodoro(x.settings, d.rounds), n); if (d.lock) K.setLock(x, s.id, true, n); }); scrollTo(0, 0); wake(); }, lockOnly: () => { const s = cur(); closeSheet(true); ui.tab = 'fokus'; commit((x, n) => K.setLock(x, s.id, true, n)); },
    pause: () => { commit(K.pause); wake(); }, resume: () => { commit(K.resume); wake(); }, skip: () => commit(K.skip), extend: d => { commit((s, n) => K.extend(s, +d.n, n)); wake(); }, stopNow: () => commit(K.stopSession), stop: async () => { if (await ask('Timer beenden?', 'Deine Zeit wird gespeichert.' + (locked() ? ' Die Sperre bleibt an, bis die Aufgabe erledigt ist.' : ''), 'Timer beenden', false)) { commit(K.stopSession); wake(); } },
    relock: () => shortcut('Tagwerk Start'), test: d => shortcut(d.n), emergency: () => { if (cur().left <= 0) { closeSheet(); commit(K.emergency); } }, rest: () => commit(s => { const x = K.ensureDay(s, today()); x.rest = !x.rest; }),
    editProject: () => openSheet('project', { id: ui.sub.project }), delProject: async () => { const id = cur().d.id; if (await ask('Projekt löschen?', 'Die Aufgaben bleiben erhalten, nur ohne Projekt.', 'Projekt löschen')) { closeSheet(true); ui.sub = null; commit((s, n) => { s.projects = s.projects.filter(p => p.id !== id); for (const t of s.tasks) if (t.project === id) { t.project = null; K.touch(t, n); } }); } },
    addCat: () => { const s = cur(), name = s.d.name.trim(); if (!name) return toast('Gib der Kategorie einen Namen.'); s.d.name = ''; commit(x => x.categories.push({ id: K.uid(), name, color: s.d.color })); }, delCat: async d => { if (await ask('Kategorie löschen?', 'Die Aufgaben bleiben erhalten.', 'Löschen')) commit((s, n) => { s.categories = s.categories.filter(c => c.id !== d.id); for (const t of s.tasks) if (t.category === d.id) { t.category = null; K.touch(t, n); } }); },
    top: d => { const s = cur(), i = s.top.indexOf(d.id); if (i < 0) { if (s.top.length < 3) s.top.push(d.id); } else s.top.splice(i, 1); drawSheet(); },
    export: async () => { const s = cur(), text = JSON.stringify({ format: 'tagwerk-web', v: 1, exportedAt: now(), state }); try { s.file = new File([s.d.pw ? await encrypt(text, s.d.pw) : text], `Tagwerk ${today()}.json`, { type: 'application/json' }); await doShare(s); } catch { toast('Die Sicherung konnte nicht erstellt werden.'); } }, shareFile: () => doShare(cur()),
    snaps: async () => { const s = cur(); s.snaps = (await DB.keys()).filter(k => String(k).startsWith('tag-') && k !== 'tag-' + today()).sort().reverse(); drawSheet(); },
    snap: async d => { if (!await ask('Stand wiederherstellen?', 'Alles, was du seitdem geändert hast, wird ersetzt.', 'Wiederherstellen')) return; const x = K.normalize(await DB.get(d.k)); x.session = null; for (const t of x.tasks) if (t.lock) t.lock.active = false; closeSheet(true); commit(s => Object.assign(s, x)); toast('Wiederhergestellt'); },
    impMerge: () => { const x = cur().data; closeSheet(true); commit(s => { Object.assign(s, K.merge(s, x)); }); toast('Zusammengeführt'); }, impReplace: async () => { const x = cur().data; if (!await ask('Alles ersetzen?', 'Deine jetzigen Aufgaben werden gelöscht.', 'Ersetzen')) return; closeSheet(true); commit(s => { x.settings.welcomed = true; Object.assign(s, x); }); toast('Importiert'); },
    reset: async () => { if (!await ask('Wirklich alles löschen?', 'Aufgaben, Projekte, Punkte, Statistik, Einstellungen und frühere Tagesstände werden endgültig gelöscht.', 'Alles löschen')) return; closeSheet(true); ui.tab = 'heute'; ui.sub = null; commit(s => { const k = s.settings.shortcuts; Object.assign(s, K.empty()); s.settings.shortcuts = k; }); await chain; await DB.run('readwrite', s => { const q = s.getAllKeys(); q.onsuccess = () => q.result.filter(k => String(k).startsWith('tag-')).forEach(k => s.delete(k)); }).catch(() => {}); openSheet('welcome'); },
    welcomed: () => { closeSheet(); commit(s => { s.settings.welcomed = true; }); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) act[b.dataset.act](b.dataset); else if (e.target.id === 'sheet') act.close(); });

  // Eingaben. Datum, Zeit und Text zeichnen das Blatt nicht neu, sonst schlösse iOS die Auswahl.
  const value = el => el.type === 'checkbox' ? el.checked : el.dataset.t === 'time' ? K.parseTime(el.value) : el.dataset.t === 'day' ? (K.isDay(el.value) ? el.value : null) : el.value;
  function onField(el, final) {
    const s = cur(), k = el.dataset.f, v = value(el), d = s && s.d; if (!d) return;
    if ((el.dataset.t === 'time' || el.dataset.t === 'day') && v == null) return;
    if (k.startsWith('sub-')) { d.subtasks[+k.slice(4)].title = v; return; }
    const sw = { hasPlan: () => { d.plan = v ? today() : null; if (!v) d.planMin = null; }, hasPlanMin: () => { d.planMin = v ? 960 : null; }, hasDue: () => { d.due = v ? d.plan || today() : null; if (!v) d.dueMin = null; }, hasDueMin: () => { d.dueMin = v ? 1080 : null; }, repeatUnit: () => { d.repeat = v ? { unit: v, every: 1, days: [], monthDay: null } : null; } }[k];
    if (sw) { sw(); drawSheet(); return; }
    if (k === 'plan') s.picked = true;
    d[k] = k === 'prio' ? +v : ['project', 'category'].includes(k) || (s.n === 'new' && ['plan', 'due'].includes(k)) ? v || null : v;
    if (k === 'text') { $('#pv').innerHTML = preview(s); return; }
    if (final && (el.type === 'checkbox' || el.tagName === 'SELECT')) drawSheet();
  }
  document.addEventListener('input', e => { const el = e.target; if (el.tagName === 'TEXTAREA') grow(el); if (el.id === 'q') { ui.q = el.value; $('#hits').innerHTML = hits(); } else if (el.dataset.f && el.type !== 'checkbox' && el.tagName !== 'SELECT') onField(el); });
  document.addEventListener('change', e => {
    if (ui.drawing) return; const el = e.target; if (el.id === 'imp') { if (el.files[0]) openFile(el.files[0]); el.value = ''; return; }
    if (el.dataset.mv) { const s = cur(), id = el.dataset.mv; if (el.checked) s.move.add(id); else { s.move.delete(id); s.top = s.top.filter(x => x !== id); } return drawSheet(); }
    if (el.dataset.s) { const v = value(el); if (v == null) return; if (el.dataset.t === 'time') commit(s => { s.settings[el.dataset.s] = v; }, true); else setS(el.dataset.s, v); return; }
    if (el.dataset.f) onField(el, true);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('#confirm').hidden) ans(false); else if (ui.sheets.length) act.close(); }
    if (e.key !== 'Enter' || e.isComposing) return; const f = e.target.dataset && e.target.dataset.f;
    if (f === 'text' || (f === 'pw' && cur().n === 'importPw')) { e.preventDefault(); act.save(); } else if (f === 'newSub') { e.preventDefault(); act.subAdd(); } else if (f === 'title') e.preventDefault(); else if (f === 'name' && cur().n === 'cats') act.addCat();
  });

  // ---------- Timer, Ton, Display ----------
  let ac; function beep(unlock) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); if (unlock) return;
      [0, .22, .44].forEach((t, i) => { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.frequency.value = [660, 830, 990][i]; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(.3, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + .4); o.start(s); o.stop(s + .42); });
    } catch {}
  }
  let wl; async function wake() {
    const f = state.session, want = S().wakeLock && f && f.phase !== 'finished' && f.paused == null && document.visibilityState === 'visible';
    try { if (want && !wl && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } else if (!want && wl) { await wl.release(); wl = null; } } catch {}
  }
  let minute = Math.floor(now() / 60000);
  setInterval(() => {
    if (!ready || document.visibilityState !== 'visible') return; tick();
    const f = state.session, e = f && K.phaseEnd(f), m = Math.floor(now() / 60000);
    if (e != null && e <= now()) { commit(K.syncSession); if (S().sound) beep(); $('#live').textContent = state.session ? K.PHASE[state.session.phase] : ''; wake(); }
    else if (m !== minute && !ui.sheets.length && !(document.activeElement && document.activeElement.id === 'q')) render();
    minute = m;
  }, 500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ready) { const f = state.session, e = f && K.phaseEnd(f); if (e != null && e <= now()) commit(K.syncSession); else render(); wake(); } });

  // ---------- Start ----------
  (async () => {
    try { const s = await DB.get('state'); if (s) state = K.normalize(s); }
    catch (e) { $('#view').innerHTML = `<div class="card">${empty('lock', 'Deine Daten sind gerade nicht erreichbar', 'Es wurde nichts gelöscht. Schließe Tagwerk ganz und öffne es neu. Im privaten Modus von Safari funktioniert das Speichern nicht.')}<p class="tiny soft">${esc(e && e.message)}</p></div>`; return; }
    ready = true; K.syncSession(state, now());
    const l = K.streak(state, K.add(today(), -1)).longest; if (l > S().longest) state.settings.longest = l;
    if (state.tasks.length || S().welcomed) save();
    render(true); wake(); if (!S().welcomed) openSheet('welcome');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  })();
})();
