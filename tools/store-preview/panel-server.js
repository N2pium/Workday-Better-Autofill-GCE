// Serves the real side panel (popup.html) with a fake chrome.* and fake API,
// so it can be captured in headless Chrome. All data is fictional.
// Query: ?scene=home|apps|profile|settings&theme=light|dark
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = process.argv[2];
const PORT = 8766;

const stub = `(() => {
  const q = new URLSearchParams(location.search);
  const scene = q.get('scene') || 'home';
  const theme = q.get('theme') || 'light';
  const jwt = (o) => 'x.' + btoa(JSON.stringify(o)).replace(/=+$/, '') + '.x';
  const local = new Map(Object.entries({
    cloudChoice: 'signedin', theme,
    cloudAuth: { refreshToken: 'r', email: 'avery@example.com', sub: 'u1' },
    personalInfo: { firstName: 'Avery', lastName: 'Chen', email: 'avery@example.com', phone: '(503) 555-0142', city: 'Portland', state: 'Oregon' },
    workExperience: [{ jobTitle: 'Product Designer', company: 'Lumen Studio' }, { jobTitle: 'UX Designer', company: 'Fernwood' }],
    education: [{ school: 'Portland State University', degree: "Bachelor's", fieldOfStudy: 'Design' }],
    skills: ['Figma', 'Design systems', 'Prototyping', 'User research'],
  }));
  const session = new Map([['cloudSession', { accessToken: 'a', idToken: jwt({ email: 'avery@example.com' }), expiresAt: Date.now() + 3600e3 }]]);
  const area = (m) => ({
    get(keys, cb) { const out = {}; const list = keys === null || keys === undefined ? [...m.keys()] : typeof keys === 'object' && !Array.isArray(keys) ? Object.keys(keys) : [].concat(keys);
      for (const k of list) if (m.has(k)) out[k] = structuredClone(m.get(k)); if (cb) setTimeout(() => cb(out)); return Promise.resolve(out); },
    set(o, cb) { for (const [k, v] of Object.entries(o)) m.set(k, structuredClone(v)); if (cb) setTimeout(cb); return Promise.resolve(); },
    remove(keys, cb) { for (const k of [].concat(keys)) m.delete(k); if (cb) setTimeout(cb); return Promise.resolve(); },
    clear(cb) { m.clear(); if (cb) setTimeout(cb); return Promise.resolve(); },
  });
  const msgL = [];
  const evt = () => ({ addListener() {} });
  window.chrome = {
    runtime: { onMessage: { addListener: (f) => msgL.push(f) }, lastError: null, sendMessage() {}, getManifest: () => ({ version: '2.1.0' }), id: 'preview' },
    storage: { local: area(local), session: area(session), onChanged: { addListener() {} } },
    tabs: { query(_q, cb) { const t = [{ id: 1, active: true, url: 'https://northwind.wd5.myworkdayjobs.com/en-US/careers/job/Portland-OR/Senior-Product-Designer_R-1042/apply' }]; if (cb) setTimeout(() => cb(t)); return Promise.resolve(t); },
      sendMessage(_i, _m, cb) { if (cb) setTimeout(() => cb({ ok: true })); }, onActivated: evt(), onUpdated: evt() },
    permissions: { contains(_o, cb) { if (cb) setTimeout(() => cb(true)); return Promise.resolve(true); }, request: () => Promise.resolve(true), remove: (_o, cb) => cb && cb(true) },
    identity: { getRedirectURL: () => 'https://x.chromiumapp.org/', launchWebAuthFlow: () => Promise.reject(new Error('n/a')) },
  };
  const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const apps = [
    { id: 'a1', company: 'Northwind Labs', role: 'Senior Product Designer', status: 'interview', url: 'https://example.com/1', appliedAt: day(9),
      statusHistory: ['applied', 'screening', 'interview'], statusDates: { applied: day(9), screening: day(6), interview: day(2) } },
    { id: 'a2', company: 'Ridgeline Health', role: 'UX Designer', status: 'offer', url: 'https://example.com/2', appliedAt: day(15),
      statusHistory: ['applied', 'screening', 'interview', 'offer'], statusDates: { applied: day(15), screening: day(13), interview: day(8), offer: day(3) } },
    { id: 'a3', company: 'Halcyon Pay', role: 'Product Designer, Payments', status: 'applied', url: 'https://example.com/3', appliedAt: day(6), statusHistory: ['applied'], statusDates: { applied: day(6) } },
    { id: 'a4', company: 'Corvid AI', role: 'Design Engineer', status: 'rejected', url: 'https://example.com/4', appliedAt: day(19),
      statusHistory: ['applied', 'screening', 'rejected'], statusDates: { applied: day(19), screening: day(14), rejected: day(10) } },
    { id: 'a5', company: 'Tessellate Cloud', role: 'Staff Designer', status: 'screening', url: 'https://example.com/5', appliedAt: day(12),
      statusHistory: ['applied', 'screening'], statusDates: { applied: day(12), screening: day(7) } },
    { id: 'a6', company: 'Lumen Cart', role: 'Senior UX Designer', status: 'applied', url: 'https://example.com/6', appliedAt: day(3), statusHistory: ['applied'], statusDates: { applied: day(3) } },
  ];
  const res = (status, data) => ({ ok: status < 300, status, headers: new Headers({ 'content-type': 'application/json' }),
    text: async () => (data === undefined ? '' : JSON.stringify(data)), json: async () => data });
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const u = new URL(String(input), location.href);
    if (u.origin === location.origin) return realFetch(input, init);
    const body = init.body ? JSON.parse(init.body) : undefined;
    const m = init.method || 'GET';
    if (u.pathname === '/applications' && m === 'GET') return res(200, { items: apps });
    if (u.pathname.startsWith('/applications/') && m === 'PATCH') {
      const a = apps.find((x) => u.pathname.endsWith(x.id)); Object.assign(a, body);
      if (body.status) { a.statusDates = { ...a.statusDates, [body.status]: a.statusDates[body.status] || new Date().toISOString() }; a.statusHistory = [...new Set([...a.statusHistory, body.status])]; }
      return res(200, a);
    }
    if (u.pathname === '/profiles') return res(200, { items: [] });
    if (u.pathname.startsWith('/profiles/')) return m === 'GET' ? res(404, { message: 'none' }) : res(200, { updatedAt: new Date().toISOString(), version: 1 });
    if (u.pathname.startsWith('/ai/match')) return res(200, { score: 82, summary: 'Design systems, Figma and B2B SaaS line up. No healthcare work listed.', matched: [], missing: [] });
    return res(200, { items: [] });
  };
  window.__scene = scene;
  window.__send = (msg) => msgL.forEach((f) => f(msg, { tab: { url: 'https://northwind.wd5.myworkdayjobs.com/x' } }));
})();`;

const after = `(() => {
  const go = () => {
    const scene = window.__scene;
    const tab = document.querySelector('.tab[data-tab="' + (scene === 'home' ? 'home' : scene) + '"]');
    if (tab) tab.click();
    if (scene === 'home') {
      setTimeout(() => window.__send({ action: 'fill_complete', report: {
        counts: { filled: 23, failed: 1, emptyRequired: 2 },
        steps: [{ status: 'failed', section: 'Skills', field: 'Skills', detail: '3 had no matching option' }],
        empty: [{ required: true, label: 'Desired salary' }, { required: true, label: 'Cover letter upload' }] } }), 2500);
    }
    if (scene === 'profile') setTimeout(() => { const f = document.querySelector('#profileForm section'); if (f) { f.scrollIntoView({ block: 'start' }); document.scrollingElement.scrollTop -= 12; } }, 600);
    if (scene === 'apps') setTimeout(() => { const t = document.querySelector('#appsList .app-toggle'); if (t) t.click(); }, 700);
  };
  if (document.readyState === 'complete') setTimeout(go, 300); else addEventListener('load', () => setTimeout(go, 300));
})();`;

http.createServer((req, res) => {
  const u = new URL(req.url, `http://localhost:${PORT}`);
  if (u.pathname === '/__stub.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(stub); }
  if (u.pathname === '/frame') {
    const w = u.searchParams.get('w') || '400', h = u.searchParams.get('h') || '860';
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(`<!doctype html><body style="margin:0;background:#000"><iframe src="/popup.html?${u.searchParams}" style="border:0;display:block" width="${w}" height="${h}"></iframe>`);
  }
  if (u.pathname === '/__after.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(after); }
  let p = u.pathname === '/' ? '/popup.html' : u.pathname;
  const f = path.join(ROOT, p);
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(f);
  const type = f.endsWith('.css') ? 'text/css' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : f.endsWith('.svg') ? 'image/svg+xml' : 'text/html';
  if (p === '/popup.html') {
    body = String(body).replace('<script src="cloud-config.js"></script>', '<script src="/__stub.js"></script><script src="cloud-config.js"></script>')
      .replace('<script src="popup.js"></script>', '<script src="popup.js"></script><script src="/__after.js"></script>');
  }
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}).listen(PORT, () => console.log('ready'));
