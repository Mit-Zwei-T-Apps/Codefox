// Codefox server: serves the web app, plus optional accounts and progress sync. No dependencies.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');
const Core = require('../app/core.js');
const scrypt = promisify(crypto.scrypt);
const root = path.join(__dirname, '..');
const on = (value, fallback) => value === undefined || value === '' ? fallback : /^(on|true|1|yes)$/i.test(value);

function createServer(options = {}) {
  const auth = options.auth ?? on(process.env.AUTH, true);
  const registration = options.registration ?? on(process.env.REGISTRATION, true);
  const dataDir = options.dataDir || process.env.DATA_DIR || path.join(root, 'data');
  const file = path.join(dataDir, 'users.json');
  fs.mkdirSync(dataDir, { recursive: true });
  // A damaged file must stop the server instead of being overwritten with an empty one.
  const users = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const persist = () => { fs.writeFileSync(file + '.tmp', JSON.stringify(users), { mode: 0o600 }); fs.renameSync(file + '.tmp', file); };
  const sha = s => crypto.createHash('sha256').update(s).digest('hex');
  const attempts = new Map();

  // Written by the operator into the data folder, so they are never part of the repository.
  const pageFile = name => path.join(dataDir, name + '.md');
  const pages = () => ['privacy', 'imprint'].filter(name => fs.existsSync(pageFile(name)));

  const send = (res, status, body, type = 'application/json') => {
    res.writeHead(status, {
      'Content-Type': type + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    });
    res.end(type === 'application/json' ? JSON.stringify(body) : body);
  };
  const readJson = req => new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 200_000) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks) || '{}') || {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
  const newToken = user => {
    const token = crypto.randomBytes(32).toString('hex');
    user.tokens = [...(user.tokens || []), sha(token)].slice(-10);
    return token;
  };
  const session = req => {
    const token = sha((req.headers.authorization || '').replace(/^Bearer /, ''));
    return Object.entries(users).find(([, u]) => u.tokens?.includes(token)) || [];
  };
  const matches = async (user, password) => {
    const hash = await scrypt(password, user?.salt || 'none', 32);
    return Boolean(user) && crypto.timingSafeEqual(hash, Buffer.from(user.hash, 'hex'));
  };
  // A new password also logs out every device.
  const setPassword = async (user, password) => {
    const salt = crypto.randomBytes(16).toString('hex');
    Object.assign(user, { salt, hash: (await scrypt(password, salt, 32)).toString('hex'), tokens: [] });
  };

  // Commands for the server console (Pterodactyl). Only the operator can type here.
  async function command(line) {
    const [action, raw = ''] = line.trim().split(/\s+/);
    const name = raw.toLowerCase(), key = 'u:' + name;
    if (action === 'users') return Object.keys(users).map(k => k.slice(2)).join(', ') || 'No accounts yet.';
    if (action === 'reset' || action === 'delete') {
      if (!users[key]) return `No account named "${name}".`;
      if (action === 'delete') { delete users[key]; persist(); return `Account "${name}" deleted.`; }
      const password = crypto.randomBytes(9).toString('base64url');
      await setPassword(users[key], password);
      persist();
      return `New password for "${name}": ${password}  (ask them to change it in the settings)`;
    }
    return 'Commands: users, reset <name>, delete <name>';
  }

  // True once `key` was used more than `max` times within a minute.
  const limited = (key, max) => {
    const now = Date.now(), list = (attempts.get(key) || []).filter(t => now - t < 60_000);
    if (list.length <= max) list.push(now);
    attempts.set(key, list);
    if (attempts.size > 10_000) attempts.clear();
    return list.length > max;
  };
  // A reverse proxy on a private address may tell us the real visitor. Direct visitors cannot fake it.
  const clientIp = req => {
    const peer = String(req.socket.remoteAddress).replace(/^::ffff:/, '');
    const local = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd])/.test(peer);
    return (local && req.headers['x-real-ip']) || peer;
  };
  // Accepts only real dates up to tomorrow (time zones) and short lesson keys.
  const cleanDays = days => {
    const max = new Date(Date.now() + 86400000).toISOString().slice(0, 10), out = {};
    for (const [date, keys] of Object.entries(days || {})) {
      if (!/^\d{4}-\d\d-\d\d$/.test(date) || Number.isNaN(Date.parse(date)) || date > max || !Array.isArray(keys)) continue;
      out[date] = keys.filter(k => typeof k === 'string' && k.length <= 300).slice(0, 100);
    }
    return out;
  };

  async function api(req, res, route) {
    if (route === '/api/info') return send(res, 200, { name: 'Codefox', auth, registration: auth && registration, pages: pages() });
    if (route === '/api/page') {
      const name = new URL(req.url, 'http://x').searchParams.get('name');
      if (!pages().includes(name)) return send(res, 404, { error: 'No such page.' });
      return send(res, 200, { text: fs.readFileSync(pageFile(name), 'utf8').slice(0, 100_000).replace(/\r\n/g, '\n') });
    }
    if (!auth) return send(res, 403, { error: 'Login is switched off on this server.' });
    if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
    let body;
    try { body = await readJson(req); } catch { return send(res, 400, { error: 'Invalid request.' }); }

    if (route === '/api/register' || route === '/api/login') {
      const name = String(body.name || '').trim().toLowerCase(), password = String(body.password || '');
      if (!/^[a-z0-9_-]{3,24}$/.test(name)) return send(res, 400, { error: 'User name: 3 to 24 letters, digits, _ or -.' });
      if (password.length < 8 || password.length > 200) return send(res, 400, { error: 'Password needs at least 8 characters.' });
      // Per visitor and name, so people behind the same proxy do not block each other. Plus a ceiling per address.
      const ip = clientIp(req);
      if (limited(ip, 100) || limited(`${ip}|${name}`, 10)) return send(res, 429, { error: 'Too many attempts. Wait a minute.' });
      const key = 'u:' + name;
      if (route === '/api/register') {
        if (!registration) return send(res, 403, { error: 'Registration is closed.' });
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = (await scrypt(password, salt, 32)).toString('hex');
        if (users[key]) return send(res, 409, { error: 'This name is taken.' });
        users[key] = { salt, hash, days: {} };
      } else {
        const user = users[key];
        const hash = await scrypt(password, user?.salt || 'none', 32);
        if (!user || !crypto.timingSafeEqual(hash, Buffer.from(user.hash, 'hex'))) return send(res, 401, { error: 'Wrong name or password.' });
      }
      const token = newToken(users[key]);
      persist();
      return send(res, 200, { name, token });
    }

    if (route === '/api/password' || route === '/api/delete') {
      const [key, user] = session(req);
      if (!user) return send(res, 401, { error: 'Not logged in.' });
      if (limited(`${clientIp(req)}|${key}`, 10)) return send(res, 429, { error: 'Too many attempts. Wait a minute.' });
      if (!await matches(user, String(body.password || ''))) return send(res, 403, { error: 'Wrong current password.' });
      if (route === '/api/delete') { delete users[key]; persist(); return send(res, 200, {}); }
      const password = String(body.newPassword || '');
      if (password.length < 8 || password.length > 200) return send(res, 400, { error: 'Password needs at least 8 characters.' });
      await setPassword(user, password);
      const token = newToken(user);
      persist();
      return send(res, 200, { token });
    }

    if (route === '/api/sync') {
      const [, user] = session(req);
      if (!user) return send(res, 401, { error: 'Not logged in.' });
      user.days = Core.mergeDays(user.days, cleanDays(body.days));
      if (Object.values(user.days).flat().length > 20_000) return send(res, 413, { error: 'Too much data.' });
      persist();
      return send(res, 200, { days: user.days });
    }
    send(res, 404, { error: 'Unknown route.' });
  }

  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown' };
  const server = http.createServer((req, res) => {
    const route = req.url.split('?')[0];
    if (req.method === 'OPTIONS') return send(res, 204, '', 'text/plain');
    if (route.startsWith('/api/')) return api(req, res, route).catch(error => { console.error(error); send(res, 500, { error: 'Server error.' }); });
    // Only the app folder is public, everything else (such as data/) stays private.
    const match = route.match(/^\/((?:[\w-]+\/)*[\w-]+\.\w+)?$/);
    if (!match) return send(res, 404, 'Not found', 'text/plain');
    const target = path.join(root, 'app', match[1] || 'index.html');
    fs.readFile(target, (error, content) => {
      const type = types[path.extname(target)];
      if (error || !type) return send(res, 404, 'Not found', 'text/plain');
      // res.end directly: static JSON files must not be encoded a second time.
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
      res.end(content);
    });
  });
  server.command = command;
  return server;
}

module.exports = { createServer };
if (require.main === module) {
  const port = Number(process.env.SERVER_PORT || process.env.PORT || 8080);
  const server = createServer();
  server.listen(port, '0.0.0.0', () => console.log(`Codefox server ready on port ${port}`));
  require('readline').createInterface({ input: process.stdin })
    .on('line', line => { if (line.trim()) server.command(line).then(console.log, console.error); });
}
