// Codefox server: serves the web app and lessons, plus optional accounts and progress sync. No dependencies.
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
  const limited = ip => {
    const now = Date.now(), list = (attempts.get(ip) || []).filter(t => now - t < 60_000);
    list.push(now); attempts.set(ip, list);
    if (attempts.size > 10_000) attempts.clear();
    return list.length > 10;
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
    if (route === '/api/info') return send(res, 200, { name: 'Codefox', auth, registration: auth && registration });
    if (!auth) return send(res, 403, { error: 'Login is switched off on this server.' });
    if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
    let body;
    try { body = await readJson(req); } catch { return send(res, 400, { error: 'Invalid request.' }); }

    if (route === '/api/register' || route === '/api/login') {
      if (limited(req.socket.remoteAddress)) return send(res, 429, { error: 'Too many attempts. Wait a minute.' });
      const name = String(body.name || '').trim().toLowerCase(), password = String(body.password || '');
      if (!/^[a-z0-9_-]{3,24}$/.test(name)) return send(res, 400, { error: 'User name: 3 to 24 letters, digits, _ or -.' });
      if (password.length < 8 || password.length > 200) return send(res, 400, { error: 'Password needs at least 8 characters.' });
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

    if (route === '/api/sync') {
      const token = sha((req.headers.authorization || '').replace(/^Bearer /, ''));
      const user = Object.values(users).find(u => u.tokens?.includes(token));
      if (!user) return send(res, 401, { error: 'Not logged in.' });
      user.days = Core.mergeDays(user.days, cleanDays(body.days));
      if (Object.values(user.days).flat().length > 20_000) return send(res, 413, { error: 'Too much data.' });
      persist();
      return send(res, 200, { days: user.days });
    }
    send(res, 404, { error: 'Unknown route.' });
  }

  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.md': 'text/markdown' };
  return http.createServer((req, res) => {
    const route = req.url.split('?')[0];
    if (req.method === 'OPTIONS') return send(res, 204, '', 'text/plain');
    if (route.startsWith('/api/')) return api(req, res, route).catch(error => { console.error(error); send(res, 500, { error: 'Server error.' }); });
    // Only two folders are public, everything else (such as data/) stays private.
    const match = route.match(/^\/(?:(lessons)\/)?((?:[\w-]+\/)*[\w-]+\.\w+)?$/);
    if (!match) return send(res, 404, 'Not found', 'text/plain');
    const target = path.join(root, match[1] || 'app', match[2] || 'index.html');
    fs.readFile(target, (error, content) => {
      const type = types[path.extname(target)];
      if (error || !type) return send(res, 404, 'Not found', 'text/plain');
      // res.end directly: static JSON files must not be encoded a second time.
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
      res.end(content);
    });
  });
}

module.exports = { createServer };
if (require.main === module) {
  const port = Number(process.env.SERVER_PORT || process.env.PORT || 8080);
  createServer().listen(port, '0.0.0.0', () => console.log(`Codefox server ready on port ${port}`));
}
