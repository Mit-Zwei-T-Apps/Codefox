const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Core = require('../app/core.js');
const { createServer } = require('../server/server.js');

async function start(options) {
  const server = createServer({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'cf-')), ...options });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = async (route, body, token) => {
    const res = await fetch(base + route, { method: 'POST', body: JSON.stringify(body), headers: token ? { Authorization: 'Bearer ' + token } : {} });
    return { status: res.status, ...await res.json() };
  };
  return { server, base, post };
}

test('accounts and sync', async t => {
  const { server, base, post } = await start({ auth: true });
  t.after(() => server.close());
  const account = await post('/api/register', { name: 'Fox', password: 'secret123' });
  assert.equal(account.status, 200);
  assert.equal((await post('/api/register', { name: 'fox', password: 'secret123' })).status, 409);
  assert.equal((await post('/api/login', { name: 'fox', password: 'wrongpass' })).status, 401);
  await post('/api/sync', { days: { '2026-01-01': ['a'], '2999-01-01': ['future'] } }, account.token);
  const second = await post('/api/sync', { days: { '2026-01-02': ['b'] } }, account.token);
  assert.deepEqual(second.days, { '2026-01-01': ['a'], '2026-01-02': ['b'] });
  assert.equal((await post('/api/sync', { days: {} }, 'nope')).status, 401);
  assert.equal((await fetch(base + '/data/users.json')).status, 404);
  assert.equal((await fetch(base + '/../server/server.js')).status, 404);
  assert.equal((await fetch(base + '/')).status, 200);
});

test('login limit is per name, not for everyone behind one proxy', async t => {
  const { server, post } = await start({ auth: true });
  t.after(() => server.close());
  for (let i = 0; i < 10; i++) assert.equal((await post('/api/login', { name: 'alice', password: 'wrongpass' })).status, 401);
  assert.equal((await post('/api/login', { name: 'alice', password: 'wrongpass' })).status, 429);
  assert.equal((await post('/api/register', { name: 'bob', password: 'secret123' })).status, 200);
});

test('password change, console reset, delete and own pages', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-'));
  const { server, base, post } = await start({ auth: true, dataDir });
  t.after(() => server.close());
  const { token } = await post('/api/register', { name: 'kit', password: 'secret123' });
  assert.equal((await post('/api/password', { password: 'wrongpass', newPassword: 'another123' }, token)).status, 403);
  const changed = await post('/api/password', { password: 'secret123', newPassword: 'another123' }, token);
  assert.equal(changed.status, 200);
  assert.equal((await post('/api/sync', { days: {} }, token)).status, 401);
  const temp = (await server.command('reset Kit')).match(/: (\S+) /)[1];
  const login = await post('/api/login', { name: 'kit', password: temp });
  assert.equal(login.status, 200);
  assert.equal((await post('/api/delete', { password: temp }, login.token)).status, 200);
  assert.equal(await server.command('users'), 'No accounts yet.');
  assert.deepEqual((await (await fetch(base + '/api/info')).json()).pages, []);
  assert.equal((await fetch(base + '/api/page?name=users')).status, 404);
  fs.writeFileSync(path.join(dataDir, 'privacy.md'), '# Privacy');
  assert.deepEqual((await (await fetch(base + '/api/info')).json()).pages, ['privacy']);
  assert.equal((await (await fetch(base + '/api/page?name=privacy')).json()).text, '# Privacy');
});

test('python mistakes are explained', () => {
  assert.match(Core.commonMistake('if x > 1\n    print("a")', 'python'), /colon/);
  assert.equal(Core.commonMistake("print(7 // 2)  # ok", 'python'), null);
});

test('login can be switched off', async t => {
  const { server, post } = await start({ auth: false });
  t.after(() => server.close());
  assert.equal((await post('/api/register', { name: 'fox', password: 'secret123' })).status, 403);
});

test('streak, freeze and week mode', () => {
  const days = list => Object.fromEntries(list.map(n => [`2026-03-${String(n).padStart(2, '0')}`, ['x']]));
  assert.equal(Core.streak(days([1, 2, 3]), '2026-03-04').count, 3);
  assert.equal(Core.streak(days([1, 2, 3]), '2026-03-05').count, 0);
  assert.equal(Core.streak(days([1, 2, 3, 4, 5, 6, 7, 9]), '2026-03-09').count, 8);
  assert.equal(Core.weekStreak(days([2, 3, 4, 9, 10, 11]), '2026-03-12').count, 2);
});

test('common mistakes are explained', () => {
  assert.match(Core.commonMistake('System.out.println("a")'), /semicolon/);
  assert.match(Core.commonMistake('System.out.println("a";'), /closing \)/);
  assert.equal(Core.commonMistake('player.sendMessage("Hi " +\n player.getName());'), null);
  assert.equal(Core.commonMistake('String a = "x"\n    + "y";'), null);
});
