// Local preview of dashboard/ with made-up data. Never deployed.
const http = require('http');
const fs = require('fs');
const path = require('path');
const DIR = process.argv[2];
const PORT = 8765;
const multi = process.argv[3] === 'multi';

const jwt = (o) => `x.${Buffer.from(JSON.stringify(o)).toString('base64url')}.x`;
const seed = `sessionStorage.setItem('ba.tokens', JSON.stringify({access:'a', id:'${jwt({ email: 'avery@example.com' })}', refresh:'r', expiresAt: Date.now()+36e5}));
const t = new URLSearchParams(location.search).get('theme'); if (t) localStorage.setItem('ba.theme', t);`;

const weeks = [2, 3, 1, 4, 3, 5, 2, 4, 6, 3, 5, 4];
const weekly = weeks.map((count, i) => {
  const d = new Date(Date.UTC(2026, 8, 7 + i * 7));
  return { weekStart: d.toISOString().slice(0, 10), count };
});
const paths = (a) => [
  { reached: 'applied', outcome: 'active', count: a[0] }, { reached: 'applied', outcome: 'rejected', count: a[1] },
  { reached: 'screening', outcome: 'rejected', count: a[2] }, { reached: 'screening', outcome: 'active', count: a[3] },
  { reached: 'interview', outcome: 'active', count: a[4] }, { reached: 'interview', outcome: 'rejected', count: a[5] },
  { reached: 'offer', outcome: 'active', count: a[6] },
];
const one = [{ name: 'Unspecified', total: 42, paths: paths([20, 4, 5, 4, 5, 2, 2]) }];
const many = [
  { name: 'Cloud & SaaS', total: 14, paths: paths([6, 1, 2, 1, 2, 1, 1]) },
  { name: 'Fintech', total: 10, paths: paths([5, 1, 1, 1, 1, 0, 1]) },
  { name: 'Healthcare', total: 9, paths: paths([4, 1, 1, 1, 1, 1, 0]) },
  { name: 'Other', total: 9, paths: paths([5, 1, 1, 1, 1, 0, 0]) },
];
const funnel = multi ? { industry: many, company: many, role: many } : { industry: one, company: one, role: one };
const insights = {
  total: 42, byStatus: { applied: 20, screening: 4, interview: 5, offer: 2, rejected: 11, ghosted: 0, withdrawn: 0 },
  weekly, responseRate: 0.43, funnel, generatedAt: new Date().toISOString(),
};
const apps = [
  ['Northwind Labs', 'Senior Product Designer', 'Enterprise software', 'interview', 'Panel on Dec 2, portfolio review'],
  ['Ridgeline Health', 'UX Designer', 'Healthcare', 'offer', 'Offer letter due Dec 4'],
  ['Halcyon Pay', 'Product Designer, Payments', 'Fintech', 'applied', 'Referred by a friend'],
  ['Corvid AI', 'Design Engineer', 'AI & data', 'rejected', 'Wanted more front-end work'],
  ['Lumen Cart', 'Senior UX Designer', '', 'applied', ''],
  ['Tessellate Cloud', 'Staff Designer', 'Cloud & SaaS', 'screening', 'Take-home sent back Nov 20'],
].map(([company, role, industry, status, notes], i) => ({
  id: `a${i}`, company, role, industry, status, notes, url: 'https://example.com/job', appliedAt: new Date(Date.UTC(2026, 10, 24 - i * 3)).toISOString(),
}));
const profile = { updatedAt: new Date().toISOString(), data: { personalInfo: { firstName: 'Avery', lastName: 'Chen' }, workExperience: [1, 2, 3], education: [1, 2], skills: [1, 2, 3, 4, 5] } };

http.createServer((req, res) => {
  const u = new URL(req.url, `http://localhost:${PORT}`);
  const json = (o) => { res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }); res.end(JSON.stringify(o)); };
  if (req.method === 'OPTIONS') return json({});
  if (u.pathname === '/config.json') return json({ apiUrl: `http://localhost:${PORT}/api`, authDomain: 'https://auth.example.com', clientId: 'c', scopes: [] });
  if (u.pathname === '/api/insights') return json(insights);
  if (u.pathname === '/api/applications') return json({ items: apps });
  if (u.pathname === '/api/profiles/default') return json(profile);
  if (u.pathname === '/seed.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(seed); }
  if (u.pathname === '/') {
    const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8').replace('<script src="/app.js" defer>', '<script src="/seed.js"></script><script src="/app.js" defer>');
    res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(html);
  }
  const f = path.join(DIR, u.pathname);
  if (fs.existsSync(f)) { res.writeHead(200, { 'Content-Type': f.endsWith('.css') ? 'text/css' : 'text/javascript' }); return res.end(fs.readFileSync(f)); }
  res.writeHead(404); res.end();
}).listen(PORT, () => console.log('ready'));
