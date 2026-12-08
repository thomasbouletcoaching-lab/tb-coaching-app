// Test de bout en bout du plan de progression : iPhone 390×844, Supabase simulé, données fictives.
// Lancement : servir la racine du dépôt sur BASE_URL (par défaut http://localhost:8765/), puis `node tests/progression-e2e.js`.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE_URL || 'http://localhost:8765/';
const SHOTS = process.env.SHOTS_DIR || null;
let fails = 0, passed = 0;
const ok = (c, msg) => { if (c) { passed++; console.log('  ✓', msg); } else { fails++; console.log('  ✗', msg); } };
const SB_NONE = `const chain = () => new Proxy(function () {}, { get: (t, k) => k === "then" ? (res) => res({ data: null, error: null }) : chain(), apply: () => chain() });
export function createClient() { return { auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) }, from: () => chain(), rpc: () => chain(), channel: () => chain(), removeChannel() {}, storage: { from: () => chain() } }; }`;
const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const add = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
const T = iso(new Date());
const lundi = add(T, -((new Date(T + 'T12:00:00').getDay() + 6) % 7));
const DEBUT = add(lundi, -14); // 3e semaine du cycle
const PR = { v: 1, on: true, titre: 'Objectif 90 kg', debut: DEBUT, poidsDepart: 130, poidsObjectif: 90, dateObjectif: '2027-08-31',
  phases: [{ nom: 'Attaque', semaines: 4, type: 'deficit', note: 'Déficit marqué.' }, { nom: 'Respiration', semaines: 1, type: 'respiration', note: 'On souffle.' }],
  paliers: [{ min: 120, kcal: [2300, 2800], note: 'Le plan tel quel' }, { min: 110, kcal: [2200, 2700], note: '' }, { min: 0, kcal: [2100, 2600], note: '' }],
  plancher: 1900, prot: 180, lip: 70, pas: 9000, cardio: '15 min de marche inclinée après chaque séance', ajust: { min: 0.7, max: 1.5, pas: 150, semainesMin: 2 },
  sections: [{ titre: 'Le week-end', texte: '- Viande d\'abord\n- Pas de resservice\n\nPlat | kcal\nAttiéké poisson | 860' }] };
// Pesées : deux semaines d'attaque à −0,2 kg → verdict « trop lent »
const daily = {}; [[-21, 126], [-14, 125.8], [-7, 125.6]].forEach(([o, w]) => { for (let i = 0; i < 7; i++) daily[add(lundi, o + i)] = { weight: w }; });
const mkState = (extra = {}) => ({ profile: { name: 'Marcus', email: 'm@exemple.fr', level: 'regular', goal: 'lose', weight: 130, sex: 'm', age: 26, height: 182, days: 3, activity: 'moderate', stepsGoal: 8000, records: {}, createdAt: T }, trialStart: T, synced: false, coachSettings: { progression: PR }, daily, ...extra });

async function page(b, { state, url = '#/home', coach = false }) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  await p.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: SB_NONE, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  // SERVE_FILES=1 : fichiers du dépôt servis directement par le navigateur de test, sans serveur local
  if (process.env.SERVE_FILES) await p.route(BASE + '**', r => { const path = require('path'), f = path.join(__dirname, '..', decodeURIComponent(new URL(r.request().url()).pathname)); const ext = path.extname(f); try { r.fulfill({ body: fs.readFileSync(f), contentType: { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.html': 'text/html', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' }[ext] || 'application/octet-stream' }); } catch { r.fulfill({ status: 404, body: '' }); } });
  const key = coach ? 'cxs.coach.v1' : 'cxs.v1';
  await p.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [key, JSON.stringify(state)]);
  await p.goto(BASE + (coach ? 'coach.html' : 'index.html') + url, { waitUntil: 'load' }); await p.waitForTimeout(1800);
  return { p, ctx, errs };
}
const txt = async (p, sel = '#app') => ((await p.textContent(sel)) || '').replace(/\s+/g, ' ');
const shot = async (p, name, full = false) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full }); } };
const overflow = (p) => p.evaluate(() => [...document.querySelectorAll('#app *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1 && !e.closest('.chips,.hscroll,.modes,svg,pre,.kb'); }).map(e => e.className || e.tagName).slice(0, 5));

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });

  console.log('Accueil du membre');
  const a = await page(b, { state: mkState() });
  let t = await txt(a.p);
  ok(/MON PLAN · CYCLE 1 · SEMAINE 3\/4 ATTAQUE/.test(t), 'carte : cycle, phase et semaine');
  ok(/2 300 kcal/.test(t) && /180 g de protéines/.test(t) && /9 000 pas/.test(t), 'carte : cible du jour (palier 120 kg et plus)');
  ok(/objectif 9 000/.test(t), 'objectif de pas repris du plan');
  await shot(a.p, 'progression-accueil');
  ok(a.errs.length === 0, 'aucune erreur JavaScript ' + a.errs.join(' | '));

  console.log('Page « Mon plan »');
  await a.p.click('[data-r="progression"]'); await a.p.waitForTimeout(600);
  t = await txt(a.p);
  ok(/Attaque · semaine 3\/4/.test(t), 'phase en cours');
  ok(/120 kg et plus/.test(t) && /De 110 à 120 kg/.test(t) && /Moins de 110 kg/.test(t), 'tableau des paliers');
  ok(/Moins de 0,7 kg perdu par semaine/.test(t), 'point du lundi : trop lent');
  ok(/15 min de marche inclinée/.test(t), 'consigne cardio');
  ok(/Le week-end/.test(t) && /Pas de resservice/.test(t) && /Attiéké poisson/.test(t), 'sections de consignes (liste et tableau)');
  ok((await overflow(a.p)).length === 0, 'rien ne déborde ' + (await overflow(a.p)).join(','));
  await shot(a.p, 'progression-page', true);
  await a.p.click('[data-a="prog-aj"][data-k="-150"]'); await a.p.waitForTimeout(500);
  t = await txt(a.p);
  ok(/2 150/.test(t) && /Mes ajustements/.test(t), 'ajustement −150 kcal appliqué');
  const st = await a.p.evaluate(() => JSON.parse(localStorage.getItem('cxs.v1')));
  ok(st.progression?.ajust?.length === 1 && st.progression.ajust[0].kcal === -150, 'ajustement gardé sur le téléphone');
  await a.p.evaluate(() => { location.hash = '#/food'; }); await a.p.waitForTimeout(900);
  ok(/2 150/.test(await txt(a.p)), 'nutrition : la cible du jour suit le plan');
  ok(a.errs.length === 0, 'aucune erreur JavaScript ' + a.errs.join(' | '));
  await a.ctx.close();

  console.log('Plan qui démarre plus tard');
  const f = await page(b, { state: mkState({ coachSettings: { progression: { ...PR, debut: add(lundi, 7) } } }) });
  ok(/Démarre/.test(await txt(f.p)), 'carte « démarre le … »');
  await f.ctx.close();

  console.log('Éditeur du coach');
  const c = await page(b, { coach: true, state: { profile: { name: 'Thomas', email: 't@exemple.fr', weight: 80, height: 180, age: 23, sex: 'm', createdAt: T }, trialStart: T, me: { isCoach: true, tier: 'coach' } }, url: '#/member-progression/abc' });
  t = await txt(c.p);
  ok(/Phases du cycle/.test(t) && /Paliers de calories/.test(t) && /Règles du point du lundi/.test(t), 'éditeur affiché avec le modèle');
  await c.p.click('[data-a="prog-ph-add"]'); await c.p.waitForTimeout(300);
  ok(await c.p.$('[name="ph2_nom"]') != null, 'ajout d\'une phase');
  await c.p.click('[data-a="prog-sec-add"]'); await c.p.waitForTimeout(300);
  ok(await c.p.$('[name="s0_t"]') != null && await c.p.$('[name="ph2_nom"]') != null, 'ajout d\'une section sans perdre la phase ajoutée');
  ok((await overflow(c.p)).length === 0, 'rien ne déborde ' + (await overflow(c.p)).join(','));
  await shot(c.p, 'progression-editeur', true);
  ok(c.errs.length === 0, 'aucune erreur JavaScript ' + c.errs.join(' | '));
  await c.ctx.close();

  await b.close();
  console.log(`\n${passed} vérifications réussies, ${fails} en échec`);
  process.exit(fails ? 1 : 0);
})();
