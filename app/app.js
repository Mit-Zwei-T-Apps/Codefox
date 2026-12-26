(function () {
  const OFFICIAL = 'https://github.com/Mit-Zwei-T-Apps/Codefox-Lessons';
  const view = document.getElementById('view');
  const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem('codefox.' + key)) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem('codefox.' + key, JSON.stringify(value)); } catch { alert('Could not save: browser storage is full or blocked.'); } };

  let repos = load('repos', [{ url: OFFICIAL, enabled: true, official: true }]);
  repos.filter(r => r.official).forEach(r => { r.url = OFFICIAL; });
  let cache = load('cache', {});            // url -> { catalog, files, versions }
  let days = load('days', {});              // date -> [lessonKey]
  let review = load('review', {});          // exerciseKey -> { due, step }
  let values = load('values', {});          // course type -> captured values for export
  let account = load('account', null);      // { server, name, token }
  let owner = load('owner', null);          // account the local progress belongs to
  let prefs = load('prefs', { weekly: false });
  const inOrder = () => prefs.inOrder !== false;   // on unless switched off
  let syncNote = '';
  // In the browser the app is served by a Codefox server. The desktop app runs from a file.
  const isWeb = location.protocol.startsWith('http');
  let webInfo = null;                       // answer of /api/info in the browser

  const today = () => new Date().toLocaleDateString('sv-SE');
  const addDays = (date, n) => new Date(Date.parse(date + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const completed = () => new Set(Object.values(days).flat());

  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) k.startsWith('on') ? el.addEventListener(k.slice(2), v) : k in el && k !== 'list' ? el[k] = v : el.setAttribute(k, v);
    el.append(...children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
    return el;
  }
  const locked = () => isWeb && webInfo?.auth !== false && !account;
  const show = (...nodes) => {
    const notice = isWeb && webInfo?.auth === false ? h('p', { className: 'card muted' }, 'Accounts are switched off on this server. Your progress is only saved in this browser and is lost if you clear the website data.') : null;
    view.replaceChildren(...[notice, ...nodes.flat(Infinity)].filter(Boolean));
    document.querySelector('nav').hidden = locked();
    header();
    footer();
    window.scrollTo(0, 0);
  };

  // Lesson text comes from third-party repos, so it is only ever inserted as text.
  function markdown(text) {
    const inline = s => s.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map(p =>
      p.startsWith('`') && p.endsWith('`') ? h('code', {}, p.slice(1, -1)) : p.startsWith('**') && p.endsWith('**') ? h('strong', {}, p.slice(2, -2)) : p);
    return text.split(/(^```\w*\n[\s\S]*?\n```$)/m).flatMap(block => {
      if (block.startsWith('```')) return [h('pre', {}, block.replace(/^```\w*\n|\n```$/g, ''))];
      return block.split(/\n{2,}|\n(?=#)|(?<=^#[^\n]*)\n/m).filter(b => b && b.trim()).map(b =>
        /^#{1,3} /.test(b) ? h('h3', {}, b.replace(/^#+ /, '')) :
        b.startsWith('- ') ? h('ul', {}, b.split('\n').map(l => h('li', {}, inline(l.replace(/^- /, ''))))) : h('p', {}, inline(b)));
    });
  }

  // ---------- courses ----------
  function courses() {
    const list = [];
    for (const repo of repos) {
      if (!repo.enabled) continue;
      const data = cache[repo.url] || (repo.official ? window.BUNDLE : null);
      if (!data) continue;
      for (const c of data.catalog.courses) list.push({ ...c, repo, data, key: `${repo.official ? 'official' : repo.url}|${c.id}` });
    }
    return list;
  }

  async function fetchText(url) {
    const res = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.text();
  }

  // Downloads the catalog and only the lessons whose version changed.
  async function updateRepo(repo) {
    for (const base of Core.repoBases(repo.url)) {
      try {
        const catalog = JSON.parse(await fetchText(base + 'catalog.json'));
        const old = cache[repo.url] || (repo.official ? window.BUNDLE : { files: {}, catalog: { courses: [] } });
        const known = Object.fromEntries(old.catalog.courses.flatMap(c => c.lessons.map(l => [l.file, l.version])));
        const files = {};
        for (const course of catalog.courses) for (const l of course.lessons) {
          if (!/^[\w-]+(\/[\w-]+)*\.md$/.test(l.file)) throw new Error('unsafe file name');
          files[l.file] = known[l.file] === l.version && old.files[l.file] ? old.files[l.file] : await fetchText(base + l.file);
          Core.parseLesson(files[l.file]).exercises.forEach(e => { if (Core.validateExercise(e)) throw new Error('broken lesson ' + l.file); });
        }
        cache[repo.url] = { catalog, files };
        save('cache', cache);
        return true;
      } catch { /* try the next location */ }
    }
    return false;
  }

  function home() {
    const done = completed();
    show(h('h1', {}, 'Courses'), courses().map(c => h('section', { className: 'card' },
      h('h2', {}, `${c.icon || '📘'} ${c.title}`),
      h('p', {}, c.description || ''),
      h('p', { className: 'muted' }, 'From: ' + c.repo.url),
      h('div', { className: 'options' }, c.lessons.map((l, i) => {
        // Open: finished before, or every earlier lesson of this course is finished.
        const finished = done.has(`${c.key}|${l.id}`);
        const locked = inOrder() && !finished && c.lessons.slice(0, i).some(p => !done.has(`${c.key}|${p.id}`));
        return h('button', { onclick: () => lesson(c, l), disabled: locked, title: locked ? 'Finish the earlier lessons first' : '' },
          `${finished ? '✅' : locked ? '🔒' : l.project ? '🛠️' : '▫️'}  ${i + 1}. ${l.title}`);
      })),
      c.export ? h('button', { onclick: () => exportProject(c) }, '⬇ Export my project') : null)),
      courses().length ? null : h('p', {}, 'No courses. Enable a repository in the settings.'));
  }

  function lesson(course, meta) {
    let data;
    try { data = Core.parseLesson(course.data.files[meta.file]); } catch { return show(h('p', { className: 'bad' }, 'This lesson is broken.')); }
    const run = items => {
      let i = 0;
      const next = () => i < items.length ? exercise(course, meta, items[i], i++, next, `${data.title} · ${i}/${items.length}`) : finish(course, meta);
      next();
    };
    show(h('h1', {}, data.title), h('div', { className: 'card' }, markdown(data.body)),
      h('button', { className: 'primary', onclick: () => run(data.exercises) }, 'Practice'));
  }

  function finish(course, meta) {
    const key = `${course.key}|${meta.id}`, date = today();
    days[date] = [...new Set([...(days[date] || []), key])];
    save('days', days);
    sync().then(() => locked() ? start() : header());
    show(h('h1', {}, '🎉 Lesson complete'), h('p', {}, '+10 XP'),
      h('button', { className: 'primary', onclick: home }, 'Back to courses'));
  }

  // ---------- exercises ----------
  function exercise(course, meta, e, index, next, heading) {
    const key = `${course.key}|${meta.id}|${index}`;
    let hint = 0, missed = false, chosen = null, getAnswer, check;
    const feedback = h('div'), body = h('div');
    const fail = message => {
      missed = true;
      review[key] = { due: addDays(today(), 1), step: 0 };
      save('review', review);
      feedback.replaceChildren(h('p', { className: 'bad' }, message || 'Not quite. Try again or take a hint.'));
    };
    const pass = (extra = []) => {
      if (!missed && review[key]) {
        const step = review[key].step + 1;
        if (step > 2) delete review[key]; else review[key] = { due: addDays(today(), [1, 3, 7][step]), step };
        save('review', review);
      }
      checkButton.disabled = true;
      feedback.replaceChildren(h('p', { className: 'ok' }, '✔ Correct!'), e.explain ? h('div', {}, markdown(e.explain)) : '', ...extra,
        h('button', { className: 'primary', onclick: next }, 'Continue'));
    };

    if (e.type === 'quiz') {
      const buttons = e.options.map((text, i) => h('button', { onclick: () => { chosen = i; buttons.forEach((b, j) => b.classList.toggle('picked', i === j)); } }, text));
      body.append(h('div', { className: 'options' }, buttons));
      check = () => chosen === e.answer ? pass() : fail();
    } else if (e.type === 'fill') {
      const inputs = [];
      const parts = e.code.split('___').flatMap((part, i, all) => {
        if (i === all.length - 1) return [part];
        const input = h('input', { className: 'gap', spellcheck: false, 'aria-label': `gap ${i + 1}` });
        inputs.push(input);
        return [part, input];
      });
      body.append(h('pre', {}, parts));
      check = () => inputs.every((input, i) => e.answers[i].includes(input.value.trim())) ? pass() : fail('Check the gaps. Capital letters matter.');
    } else if (e.type === 'order') {
      let lines = [...e.lines].sort(() => Math.random() - .5);
      if (lines.join('\n') === e.lines.join('\n')) lines.reverse();
      const list = h('div');
      const move = (i, d) => { [lines[i], lines[i + d]] = [lines[i + d], lines[i]]; draw(); };
      const draw = () => list.replaceChildren(...lines.map((l, i) => h('div', { className: 'row' },
        h('button', { disabled: i === 0, onclick: () => move(i, -1), 'aria-label': 'move up' }, '↑'),
        h('button', { disabled: i === lines.length - 1, onclick: () => move(i, 1), 'aria-label': 'move down' }, '↓'),
        h('code', {}, l))));
      draw();
      body.append(list);
      check = () => lines.join('\n') === e.lines.join('\n') ? pass() : fail('The order is not right yet.');
    } else {
      const editor = h('textarea', { value: e.starter || '', spellcheck: false, 'aria-label': 'your code' });
      // sandbox="" blocks scripts; the CSP also blocks loading anything from the network.
      const frame = e.preview ? h('iframe', { sandbox: '', title: 'preview' }) : null;
      const draw = () => { if (frame) frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">` + editor.value; };
      editor.addEventListener('input', draw);
      editor.addEventListener('keydown', ev => {
        if (ev.key === 'Tab' && !ev.shiftKey) { ev.preventDefault(); editor.setRangeText('    ', editor.selectionStart, editor.selectionEnd, 'end'); }
      });
      draw();
      body.append(editor, frame || '');
      check = () => {
        const result = Core.checkCode(e, editor.value);
        if (!result.ok) return fail(result.message);
        if (course.export) { values[course.export] = { ...values[course.export], ...result.captures }; save('values', values); }
        const extra = [];
        if (e.output) extra.push(h('p', {}, 'Simulated output:'), h('pre', {}, Core.fillTemplate(e.output, result.captures)));
        if (e.chat) extra.push(h('p', {}, 'Simulated Minecraft chat:'), h('div', { className: 'chat' }, e.chat.map(l => h('div', {}, Core.fillTemplate(l, result.captures)))));
        pass(extra);
      };
    }

    const checkButton = h('button', { className: 'primary', onclick: () => check() }, 'Check');
    const hints = e.hints || [];
    const hintBox = h('div');
    const label = () => hint < hints.length ? 'Hint' : e.solution ? 'Show solution' : 'No more hints';
    const help = h('button', { disabled: !hints.length && !e.solution, onclick: () => {
      if (hint < hints.length) hintBox.append(h('p', { className: 'muted' }, '💡 ' + hints[hint++]));
      else {
        hintBox.append(h('pre', {}, e.solution));
        missed = true;
        review[key] = { due: addDays(today(), 1), step: 0 };
        save('review', review);
        help.disabled = true;
      }
      help.textContent = label();
      if (hint >= hints.length && !e.solution) help.disabled = true;
    } }, label());
    show(h('p', { className: 'muted' }, heading), h('div', { className: 'card' }, h('p', { style: 'white-space:pre-wrap' }, e.question), body,
      h('div', { className: 'row' }, checkButton, help), hintBox, feedback));
  }

  function reviewView() {
    const due = [];
    for (const c of courses()) for (const l of c.lessons) {
      let data;
      try { data = Core.parseLesson(c.data.files[l.file]); } catch { continue; }
      data.exercises.forEach((e, i) => { const r = review[`${c.key}|${l.id}|${i}`]; if (r && r.due <= today()) due.push([c, l, e, i]); });
    }
    let n = 0;
    const next = () => {
      if (n >= due.length) return show(h('h1', {}, 'Review'), h('p', {}, due.length ? 'Done for today!' : 'Nothing to review today. Exercises you miss come back after one day.'));
      const [c, l, e, i] = due[n++];
      exercise(c, l, e, i, next, `Review ${n}/${due.length}`);
    };
    next();
  }

  // Short reminders of all finished lessons.
  function cheatsheet() {
    const done = completed(), entries = [];
    for (const c of courses()) for (const l of c.lessons) {
      if (!done.has(`${c.key}|${l.id}`)) continue;
      try {
        const data = Core.parseLesson(c.data.files[l.file]);
        if (data.cheat) entries.push({ text: `${c.title} ${data.title} ${data.cheat}`.toLowerCase(), node: h('div', { className: 'card' }, h('strong', {}, `${c.title}: ${data.title}`), markdown(data.cheat)) });
      } catch { /* broken lesson */ }
    }
    const search = h('input', { type: 'text', placeholder: 'Search', 'aria-label': 'search cheat sheet', oninput: () => entries.forEach(e => { e.node.hidden = !e.text.includes(search.value.trim().toLowerCase()); }) });
    show(h('h1', {}, 'Cheat sheet'), entries.length ? [h('div', { className: 'row' }, search), entries.map(e => e.node)] : h('p', {}, 'Finish a lesson and its short note appears here.'));
  }

  function accountBox() {
    const current = h('input', { type: 'password', placeholder: 'Current password', autocomplete: 'current-password' });
    const next = h('input', { type: 'password', placeholder: 'New password (8+ characters)', autocomplete: 'new-password' });
    const msg = h('p', { className: 'muted' });
    const run = async (path, body, done) => {
      try { done(await call(account.server, path, body, account.token)); }
      catch (error) { msg.textContent = error.message === 'Failed to fetch' ? 'Server not reachable.' : error.message; }
    };
    return [h('div', { className: 'row' }, current, next),
      h('div', { className: 'row' },
        h('button', { onclick: () => run('/api/password', { password: current.value, newPassword: next.value }, data => {
          account.token = data.token; save('account', account); current.value = next.value = ''; msg.textContent = 'Password changed.';
        }) }, 'Change password'),
        h('button', { onclick: () => {
          if (!confirm('Delete your account and all progress on the server? This cannot be undone.')) return;
          run('/api/delete', { password: current.value }, () => {
            clearProgress(); owner = null; save('owner', owner); account = null; save('account', null);
            isWeb ? start() : settings();
          });
        } }, 'Delete account')),
      msg];
  }

  // Privacy and legal pages are written by whoever runs the server.
  async function page(name, title) {
    try {
      const data = await call(isWeb ? location.origin : account.server, '/api/page?name=' + name);
      show(h('h1', {}, title), h('div', { className: 'card' }, markdown(data.text)), h('button', { onclick: () => locked() ? gate() : home() }, 'Back'));
    } catch { show(h('p', { className: 'bad' }, 'This page is not available.')); }
  }

  function footer() {
    const pages = webInfo?.pages || [];
    document.getElementById('footer').replaceChildren(...[['privacy', 'Privacy'], ['imprint', 'Legal notice']]
      .filter(([name]) => pages.includes(name)).map(([name, title]) => h('button', { onclick: () => page(name, title) }, title)));
  }

  function exportProject(course) {
    const make = Exporter.templates[course.export];
    if (!make) return;
    const blob = new Blob([Exporter.zip(make(values[course.export] || {}))], { type: 'application/zip' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `codefox-${course.export}-project.zip` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- server, streaks ----------
  async function call(server, path, body, token) {
    const res = await fetch(server + path, {
      method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json();
    if (!res.ok) throw Object.assign(new Error(data.error || 'Server error'), { status: res.status });
    return data;
  }

  // Offline lessons keep their date and are uploaded on the next successful sync.
  async function sync() {
    if (!account) return;
    try {
      const data = await call(account.server, '/api/sync', { days }, account.token);
      days = Core.mergeDays(days, data.days);
      save('days', days);
      syncNote = 'Synced';
    } catch (error) {
      if (error.status === 401) { account = null; save('account', null); syncNote = 'Please log in again'; }
      else syncNote = 'Offline: will sync later';
    }
  }

  function header() {
    const xp = completed().size * 10;
    let text = `⭐ ${xp} XP · Level ${1 + Math.floor(xp / 50)}`;
    if (account) {
      if (prefs.weekly) { const w = Core.weekStreak(days, today()); text += ` · 🔥 ${w.count} weeks (${w.thisWeek}/${w.goal})`; }
      else { const s = Core.streak(days, today()); text += ` · 🔥 ${s.count}` + (s.freezes ? ` · 🧊 ${s.freezes}` : ''); }
      if (syncNote.startsWith('Offline')) text += ' · offline';
    }
    document.getElementById('stats').textContent = text;
  }

  function badges() {
    const done = completed(), list = [];
    if (done.size) list.push('🐾 First lesson');
    for (const c of courses()) if (c.lessons.every(l => done.has(`${c.key}|${l.id}`))) list.push(`🏅 ${c.title} complete`);
    if (account && Core.streak(days, today()).count >= 7) list.push('🔥 7-day streak');
    return list;
  }

  function settings() {
    const repoUrl = h('input', { type: 'url', placeholder: 'https://github.com/name/repo' });
    const status = h('p', { className: 'muted' });
    const addRepo = async () => {
      const url = repoUrl.value.trim().replace(/\/+$/, '');
      if (!Core.repoBases(url).length || repos.some(r => r.url === url)) return status.textContent = 'Invalid or duplicate address.';
      status.textContent = 'Downloading…';
      const repo = { url, enabled: true };
      if (!await updateRepo(repo)) return status.textContent = 'No valid catalog.json found there.';
      repos.push(repo); save('repos', repos); settings();
    };
    const repoRows = repos.map(r => h('div', { className: 'row between' },
      h('label', {}, h('input', { type: 'checkbox', checked: r.enabled, onchange: ev => { r.enabled = ev.target.checked; save('repos', repos); } }), ' ' + r.url + (r.official ? ' (official)' : '')),
      r.official ? null : h('button', { onclick: () => { repos = repos.filter(x => x !== r); delete cache[r.url]; save('repos', repos); save('cache', cache); settings(); } }, 'Remove')));

    let serverBox;
    if (account) {
      serverBox = [h('p', {}, `Logged in as ${account.name} on ${account.server}. ${syncNote}`),
        h('div', { className: 'row' }, h('button', { onclick: async () => { await sync(); locked() ? start() : settings(); } }, 'Sync now'),
          h('button', { onclick: logout }, 'Log out')),
        accountBox(),
        h('label', {}, h('input', { type: 'checkbox', checked: prefs.weekly, onchange: ev => { prefs.weekly = ev.target.checked; save('prefs', prefs); header(); } }), ' Weekly mode (3 days per week) instead of a daily streak')];
    } else if (isWeb) {
      serverBox = [h('p', { className: 'muted' }, 'Accounts are switched off on this server.')];
    } else {
      serverBox = loginForm(null, true, settings);
    }

    show(h('h1', {}, 'Settings'),
      h('div', { className: 'card' }, h('h2', {}, 'Lesson repositories'), repoRows, h('div', { className: 'row' }, repoUrl, h('button', { onclick: addRepo }, 'Add')),
        h('p', { className: 'muted' }, 'Only add repositories you trust.'),
        h('button', { onclick: async () => { status.textContent = 'Updating…'; let ok = 0; const on = repos.filter(r => r.enabled); for (const r of on) if (await updateRepo(r)) ok++; status.textContent = `${ok} of ${on.length} updated.`; } }, 'Update lessons'), status),
      h('div', { className: 'card' }, h('h2', {}, 'Learning'),
        h('label', {}, h('input', { type: 'checkbox', checked: inOrder(), onchange: ev => { prefs.inOrder = ev.target.checked; save('prefs', prefs); } }), ' Unlock lessons in order')),
      h('div', { className: 'card' }, h('h2', {}, 'Server'), serverBox),
      h('div', { className: 'card' }, h('h2', {}, 'Badges'), h('p', {}, badges().join(' · ') || 'None yet.')));
  }

  // ---------- accounts ----------
  // fixedServer is set in the browser: there the account always belongs to the server that serves the page.
  function loginForm(fixedServer, registration, done) {
    const server = h('input', { type: 'url', placeholder: 'https://your-server:port' });
    const name = h('input', { type: 'text', placeholder: 'User name', autocomplete: 'username' });
    const password = h('input', { type: 'password', placeholder: 'Password (8+ characters)', autocomplete: 'current-password' });
    const msg = h('p', { className: 'muted' }, fixedServer ? 'Your progress and streak are saved on this server.' : 'Optional. A server saves your progress and enables streaks.');
    const enter = async path => {
      const base = fixedServer || server.value.trim().replace(/\/+$/, '');
      try {
        const info = await call(base, '/api/info');
        if (!info.auth) return msg.textContent = 'Login is switched off on this server, so there are no accounts or streaks.';
        const data = await call(base, path, { name: name.value, password: password.value });
        const id = `${base}|${data.name}`;
        // Progress of another account must not be copied into this one.
        if (owner && owner !== id) clearProgress();
        owner = id; save('owner', owner);
        account = { server: base, name: data.name, token: data.token }; save('account', account);
        await sync(); done();
      } catch (error) { msg.textContent = error.message === 'Failed to fetch' ? 'Server not reachable.' : error.message; }
    };
    password.addEventListener('keydown', ev => { if (ev.key === 'Enter') enter('/api/login'); });
    return [msg, h('div', { className: 'row' }, fixedServer ? null : server, name, password),
      h('div', { className: 'row' }, h('button', { className: 'primary', onclick: () => enter('/api/login') }, 'Log in'),
        registration ? h('button', { onclick: () => enter('/api/register') }, 'Create account') : null)];
  }

  function clearProgress() {
    days = {}; review = {}; values = {};
    save('days', days); save('review', review); save('values', values);
  }

  async function logout() {
    await sync();
    // In a browser (maybe a shared computer) nothing stays behind, but only once it is safely on the server.
    if (isWeb && syncNote === 'Synced') { clearProgress(); owner = null; save('owner', owner); }
    account = null; save('account', null);
    isWeb ? start() : settings();
  }

  function gate() {
    show(h('h1', {}, 'Welcome to Codefox'), h('div', { className: 'card' },
      webInfo ? loginForm(location.origin, webInfo.registration, home)
        : [h('p', {}, 'The server is not reachable.'), h('button', { onclick: start }, 'Try again')]));
  }

  async function start() {
    if (isWeb) {
      try { webInfo = await call(location.origin, '/api/info'); } catch { webInfo = null; }
      // A login for a different server does not count on this website.
      if (account && account.server !== location.origin) { account = null; save('account', null); }
    }
    if (!isWeb && account) { try { webInfo = await call(account.server, '/api/info'); } catch { /* offline */ } }
    await sync();
    locked() ? gate() : home();
  }

  const routes = { home, review: reviewView, cheatsheet, settings };
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => locked() ? gate() : routes[b.dataset.go]()));
  (async () => {
    await start();
    for (const repo of repos) if (repo.enabled) await updateRepo(repo);
    // Show freshly downloaded courses if the learner is still on the course list.
    if (!locked() && view.querySelector('h1')?.textContent === 'Courses') home();
  })();
  window.addEventListener('online', () => sync().then(() => locked() ? gate() : header()));
})();
