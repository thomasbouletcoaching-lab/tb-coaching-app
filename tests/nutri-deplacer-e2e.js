const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE_URL || 'http://localhost:8765/';
const SHOTS = process.env.SHOTS_DIR || null;
let fails = 0, passed = 0;
const ok = (c, msg) => { if (c) { passed++; console.log('  ✓', msg); } else { fails++; console.log('  ✗', msg); } };
const iso = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); };
const T = iso(new Date()), ago = (n) => iso(new Date(Date.now() - n * 864e5));
const mkState = (extra = {}) => ({ profile: { name: 'Léa', email: 'lea@exemple.fr', level: 'beginner', goal: 'fat', weight: 64, sex: 'f', age: 29, height: 165, days: 3, startProgram: 'tb-rep3', records: {}, createdAt: ago(5) }, trialStart: ago(5), synced: false, plan: { programId: 'tb-rep3', startedAt: ago(5), week: 1, idx: 0, cycle: 1 }, workouts: [], daily: {}, food: {}, ...extra });
const SB_NONE = `const chain = () => new Proxy(function () {}, { get: (t, k) => k === "then" ? (res) => res({ data: null, error: null }) : chain(), apply: () => chain() });
export function createClient() { return { auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) }, from: () => chain(), rpc: () => chain(), channel: () => chain(), removeChannel() {}, storage: { from: () => chain() } }; }`;

async function page(b, { state = {}, w = 390, h = 844, scheme = 'light' } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block', colorScheme: scheme, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|WebSocket/i.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  await p.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: SB_NONE, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.addInitScript((s) => { if (!localStorage.getItem('cxs.v1')) localStorage.setItem('cxs.v1', s); }, JSON.stringify(mkState(state)));
  await p.goto(BASE + 'index.html#/food', { waitUntil: 'load' }); await p.waitForTimeout(1400);
  return { p, ctx, errs, w };
}
const txt = async (p, sel = '#app') => ((await p.textContent(sel)) || '').replace(/\s+/g, ' ');
const S = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('cxs.v1')));
const tap = async (p, sel) => { await p.click(sel); await p.waitForTimeout(250); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const wrong = ago(-14), target = ago(1);
  const item = (id, label) => ({ id, label, meal: 'Petit-déjeuner', time: '08:00', g: 100, kcal: 200, p: 10, c: 30, f: 5 });
  const { p, errs } = await page(b, { state: { food: { [wrong]: [item(1, 'Flocons'), item(2, 'Lait')] }, daily: { [wrong]: { water: 3 } } } });
  await p.evaluate((w) => { location.hash = '#/food'; }, wrong);
  await p.waitForTimeout(500);
  // aller au jour fautif via la mémoire de l'app : on déplace le jour affiché par la barre de dates
  await p.evaluate(({ wrong }) => { const s = JSON.parse(localStorage.getItem('cxs.v1')); s.food[wrong] = s.food[wrong]; localStorage.setItem('cxs.v1', JSON.stringify(s)); }, { wrong });
  // jour affiché = aujourd'hui : on y met aussi une entrée pour voir le bouton
  await p.evaluate(({ T }) => { const s = JSON.parse(localStorage.getItem('cxs.v1')); s.food[T] = [{ id: 9, label: 'Test', meal: 'Déjeuner', time: '12:00', g: 100, kcal: 100, p: 5, c: 10, f: 2 }]; localStorage.setItem('cxs.v1', JSON.stringify(s)); }, { T });
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1200);
  ok(await p.locator('[data-a="food-move"]').count() === 1, 'bouton « Déplacer ce jour » visible quand le jour a des aliments');
  await tap(p, '[data-a="food-move"]');
  await p.fill('#fm-to', target); await tap(p, '[data-a="food-move-go"]');
  const st = await S(p);
  ok(!st.food[T] && st.food[target]?.length === 1, 'les aliments du jour sont passés à la nouvelle date');
  ok(st.food[wrong]?.length === 2, 'les autres jours ne bougent pas');
  ok(errs.length === 0, 'aucune erreur JavaScript ' + errs.join('|'));
  await b.close(); console.log(`${passed} vérifications réussies, ${fails} échec(s).`); process.exit(fails ? 1 : 0);
})();
