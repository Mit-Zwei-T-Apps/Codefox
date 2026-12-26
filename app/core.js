// Pure logic without DOM access, shared by the app and the tests.
(function (root) {
  const EXERCISE_TYPES = ['quiz', 'fill', 'order', 'type'];

  function parseLesson(md) {
    const exercises = [];
    const text = md.replace(/\r\n/g, '\n').replace(/^```(quiz|fill|order|type)\n([\s\S]*?)\n```$/gm, (_, type, body) => {
      exercises.push({ type, ...JSON.parse(body) });
      return '';
    });
    let cheat = '';
    const rest = text.replace(/^```cheat\n([\s\S]*?)\n```$/m, (_, c) => { cheat = c; return ''; });
    const title = (text.match(/^# (.+)$/m) || [])[1] || 'Lesson';
    return { title, cheat, body: rest.replace(/^# .+$/m, '').trim(), exercises };
  }

  function validateExercise(e) {
    if (!EXERCISE_TYPES.includes(e.type) || typeof e.question !== 'string') return 'missing type or question';
    if (e.type === 'quiz' && !(Array.isArray(e.options) && e.options[e.answer] !== undefined)) return 'bad quiz';
    if (e.type === 'fill' && !(typeof e.code === 'string' && e.code.split('___').length - 1 === (e.answers || []).length)) return 'gap count differs from answers';
    if (e.type === 'order' && !(Array.isArray(e.lines) && e.lines.length > 1)) return 'bad order';
    if (e.type === 'type' && !(Array.isArray(e.checks) && typeof e.solution === 'string')) return 'bad type task';
    return null;
  }

  // Explains common mistakes before the lesson-specific checks run.
  function commonMistake(code, lang) {
    if (!code.trim()) return 'Type your code first.';
    if (lang === 'html') return null;
    const python = lang === 'python';
    const bare = python
      ? code.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""').replace(/#.*$/gm, '')
      : code.replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/\/\/.*$/gm, '');
    if ((bare.match(/"/g) || []).length % 2) return 'A double quote " is missing.';
    for (const [open, close] of [['(', ')'], ['{', '}']]) {
      const diff = bare.split(open).length - bare.split(close).length;
      if (diff > 0) return `A closing ${close} is missing.`;
      if (diff < 0) return `There is one ${close} too many.`;
    }
    const lines = bare.split('\n').map(l => l.trim());
    if (python) {
      const i = lines.findIndex(l => /^(if|elif|else|for|while|def)\b/.test(l) && !/:/.test(l));
      return i < 0 ? null : `A colon : is missing in line ${i + 1}.`;
    }
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      const statement = /^(System\.|player\.|sender\.|return\b|(String|int|boolean|double|Player)\s+\w+\s*=)/.test(l);
      const next = lines.slice(i + 1).find(Boolean) || '';
      if (statement && !/[;{(+,=]$/.test(l) && !/^[.+]/.test(next)) return `A semicolon ; is missing in line ${i + 1}.`;
    }
    return null;
  }

  function checkCode(exercise, code) {
    const mistake = commonMistake(code, exercise.lang);
    if (mistake) return { ok: false, message: mistake };
    const source = exercise.lang === 'html' ? code.replace(/<!--[\s\S]*?-->/g, '') :
      exercise.lang === 'python' ? code.replace(/\r/g, '').replace(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|#.*$/gm, (_, s) => s || '') : code.replace(/("(?:[^"\\\n]|\\.)*")|\/\/.*$|\/\*[\s\S]*?\*\//gm, (_, s) => s || '');
    const captures = {};
    for (const check of exercise.checks) {
      const match = source.match(new RegExp(check.pattern));
      if (!match) return { ok: false, message: check.message };
      if (check.capture) captures[check.capture] = match[1] ?? '';
    }
    return { ok: true, captures };
  }

  const fillTemplate = (t, values) => String(t).replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m);

  const day = d => Math.floor(Date.parse(d + 'T00:00:00Z') / 86400000);
  // days: { 'YYYY-MM-DD': [lessonKey] }. One freeze is earned per 7 active days (max 2).
  function streak(days, today) {
    const active = Object.keys(days).filter(d => days[d].length && day(d) <= day(today)).map(day).sort((a, b) => a - b);
    let count = 0, freezes = 0, last = null;
    for (const d of active) {
      const missed = last === null ? 0 : d - last - 1;
      if (missed > freezes) { count = 0; freezes = 0; } else freezes -= missed;
      count++; last = d;
      if (count % 7 === 0) freezes = Math.min(2, freezes + 1);
    }
    if (last !== null && day(today) - last - 1 > freezes) { count = 0; freezes = 0; }
    return { count, freezes };
  }

  // Weekly mode: consecutive weeks (Monday to Sunday) with at least `goal` active days.
  function weekStreak(days, today, goal = 3) {
    const week = n => Math.floor((n + 3) / 7); // 1970-01-01 was a Thursday
    const per = {};
    for (const d of Object.keys(days)) if (days[d].length) per[week(day(d))] = (per[week(day(d))] || 0) + 1;
    const now = week(day(today));
    let count = (per[now] || 0) >= goal ? 1 : 0;
    for (let w = now - 1; (per[w] || 0) >= goal; w--) count++;
    return { count, thisWeek: per[now] || 0, goal };
  }

  function mergeDays(a, b) {
    const out = {};
    for (const source of [a, b]) for (const [d, keys] of Object.entries(source || {})) out[d] = [...new Set([...(out[d] || []), ...keys])];
    return out;
  }

  // Turns "https://github.com/owner/repo" into candidate base URLs for catalog.json.
  function repoBases(url) {
    const clean = url.trim().replace(/\/+$/, '').replace(/\.git$/, '');
    const gh = clean.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)(?:\/tree\/([\w.-]+))?$/);
    if (gh) {
      const base = `https://raw.githubusercontent.com/${gh[1]}/${gh[2]}/${gh[3] || 'HEAD'}/`;
      return [base + 'lessons/', base];
    }
    return /^https?:\/\/\S+$/.test(clean) ? [clean + '/'] : [];
  }

  const api = { parseLesson, validateExercise, commonMistake, checkCode, fillTemplate, streak, weekStreak, mergeDays, repoBases };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(this);
