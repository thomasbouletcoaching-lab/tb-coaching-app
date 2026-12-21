// Agenda du coach : créneau habituel d'un client (semaine type), « cette séance uniquement » ou « celle-ci et les suivantes »,
// avec moi / en autonomie, et changement de la séance faite un jour sans toucher au créneau. Puis application chez le client.
// Supabase simulé, données fictives uniquement. Lancement : servir la racine du dépôt sur BASE_URL (par défaut http://localhost:8765/).
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8765/';
let fails = 0, passed = 0;
const ok = (c, msg) => { if (c) { passed++; console.log('  ✓', msg); } else { fails++; console.log('  ✗', msg); } };
const iso = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); };
const T = iso(new Date());
const plus = (d, n) => iso(new Date(new Date(d + 'T12:00:00').getTime() + n * 864e5));
const dow = (d) => (new Date(d + 'T12:00:00').getDay() + 6) % 7;
const LUN = plus(T, -dow(T)), LUN2 = plus(LUN, 7), LUN3 = plus(LUN, 14);
const MER2 = plus(LUN2, 2), JEU2 = plus(LUN2, 3), JEU3 = plus(LUN3, 3), VEN3 = plus(LUN3, 4);
const START = plus(T, -20);

const COACH = '00000000-0000-0000-0000-00000000c0ac', U1 = '00000000-0000-0000-0000-0000000000a1';
const DATA = { profile: { name: 'Karim', email: 'karim@exemple.fr', level: 'regular', goal: 'muscle', weight: 80, sex: 'm', age: 30, height: 178, days: 3, startProgram: 'tb-rep3', records: {}, createdAt: START, sessionMin: 60 },
  plan: { programId: 'tb-rep3', startedAt: START, week: 3, idx: 0, cycle: 1 }, workouts: [], daily: {}, food: {}, lifts: {}, measures: [], checkins: [], moves: {}, slots: {}, echanges: {} };
// Résumé « pas à jour » : les séances lun / mer / ven, sans heure
const agenda = []; for (let d = plus(T, -7); d <= plus(T, 21); d = plus(d, 1)) if ([0, 2, 4].includes(dow(d)) && d >= T) agenda.push({ d, st: 'planned', title: 'Full body A', time: null, dur: null, place: null, moved: false });
const members = [{ id: U1, email: 'karim@exemple.fr', name: 'Karim Exemple', tier: 'surmesure', onboarding: { name: 'Karim' }, stats: {}, created_at: START + 'T10:00:00Z', last_seen: T + 'T10:00:00Z', is_coach: false }];
const sums = [{ user_id: U1, summary: { today: T, agenda }, updated_at: new Date().toISOString(), data: DATA }];

const SB_COACH = `
const DB = ${JSON.stringify({ members, sums, COACH })};
window.__slots = []; window.__saisies = []; window.__notifs = []; window.__del = []; window.__store = {};
function q(table, rpc) {
  const st = { table, rpc, f: {}, one: false, up: null, del: false, inF: null };
  const res = (args) => {
    let d = null;
    if (rpc === 'cxs_inbox' || rpc === 'cxs_regular_get' || rpc === 'cxs_poll_results') d = [];
    else if (rpc === 'cxs_coach_saisie') { window.__saisies.push(st.args.p); d = null; }
    else if (rpc === 'cxs_coach_summary') { DB.sums.find(s => s.user_id === st.args.p_member).summary = st.args.p_summary; d = null; }
    else if (rpc) d = null;
    else if (table === 'cxs_profiles') d = st.f.id === DB.COACH ? { id: DB.COACH, email: 'coach@exemple.fr', name: 'Thomas', tier: 'surmesure', is_coach: true } : DB.members;
    else if (table === 'cxs_member_data') d = st.f.user_id ? (DB.sums.find(s => s.user_id === st.f.user_id) || null) : DB.sums.map(s => ({ user_id: s.user_id, summary: s.summary, updated_at: s.updated_at }));
    else if (table === 'cxs_coach_slots') {
      if (st.up) { window.__slots = window.__slots.filter(r => !(r.user_id === st.up.user_id && r.orig_d === st.up.orig_d)).concat([st.up]); d = null; }
      else if (st.del) { window.__del.push(...(st.inF || [])); window.__slots = window.__slots.filter(r => !(r.user_id === st.f.user_id && (st.inF || []).includes(r.orig_d))); d = null; }
      else d = window.__slots;
    }
    else if (table === 'cxs_notifications' && st.ins) { window.__notifs.push(st.ins); d = null; }
    else if (table === 'cxs_coach_store') { if (st.up) { window.__store[st.up.key] = st.up.value; d = null; } else d = Object.entries(window.__store).map(([key, value]) => ({ key, value })); }
    else d = st.one ? null : [];
    return { data: d, error: null, count: 0 };
  };
  const b = new Proxy(function () {}, { get: (t, k) => {
    if (k === 'then') return (ok, ko) => Promise.resolve(res()).then(ok, ko);
    if (k === 'eq') return (c, v) => { st.f[c] = v; return b; };
    if (k === 'in') return (c, v) => { st.inF = v; return b; };
    if (k === 'upsert') return (row) => { st.up = row; return b; };
    if (k === 'insert') return (row) => { st.ins = row; return b; };
    if (k === 'delete') return () => { st.del = true; return b; };
    if (k === 'maybeSingle' || k === 'single') return () => { st.one = true; return b; };
    return () => b; }, apply: () => b });
  return b;
}
const session = { access_token: 't', user: { id: DB.COACH, email: 'coach@exemple.fr' } };
export function createClient() { return { auth: { getSession: async () => ({ data: { session } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) },
  from: (t) => q(t), rpc: (n, args) => ({ then: (ok, ko) => Promise.resolve(runRpc(n, args)).then(ok, ko) }),
  channel: () => q(), removeChannel() {}, storage: { from: () => ({ createSignedUrls: async () => ({ data: [], error: null }), upload: async () => ({ error: null }) }) } }; }
function runRpc(n, args) {
  if (n === 'cxs_coach_saisie') { window.__saisies.push(args.p); return { data: null, error: null }; }
  if (n === 'cxs_coach_summary') { DB.sums.find(s => s.user_id === args.p_member).summary = args.p_summary; return { data: null, error: null }; }
  if (n === 'cxs_regular_get' || n === 'cxs_inbox' || n === 'cxs_poll_results') return { data: [], error: null };
  return { data: null, error: null };
}`;

async function page(b, { url, state, key, sb }) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  await p.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: sb, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [key, JSON.stringify(state)]);
  await p.goto(BASE + url, { waitUntil: 'load' }); await p.waitForTimeout(1400);
  return { p, errs };
}
const txt = async (p, sel = '#app') => ((await p.textContent(sel)) || '').replace(/\s+/g, ' ');
// Ouvre la séance du client un jour donné, depuis la vue jour de l'agenda
async function allerAu(p, d) { // vue jour, puis jour suivant jusqu'à trouver la séance du client ce jour-là
  await p.click('[data-a="cal-mode"][data-v="jour"]').catch(() => { }); await p.waitForSelector('[data-a="cal-s"]', { timeout: 8000 }).catch(() => { }); await p.waitForTimeout(200);
  for (let i = 0; i < 30 && !(await p.$(`[data-a="cal-s"][data-d="${d}"]`)); i++) { await p.click('[data-a="cal-nav"][data-v="1"]'); await p.waitForTimeout(150); }
}

(async () => {
  const b = await chromium.launch();
  console.log('Coach');
  const COACH_STATE = { profile: { name: 'Thomas', email: 'coach@exemple.fr', createdAt: plus(T, -60) }, synced: true, me: { id: COACH, tier: 'surmesure', isCoach: true } };
  const { p, errs } = await page(b, { url: 'coach.html#/admin-today', state: COACH_STATE, key: 'cxs.coach.v1', sb: SB_COACH });
  await p.waitForTimeout(800);
  ok(await p.$('.calcard') !== null, 'agenda affiché');

  // 1) Mercredi de la semaine prochaine → jeudi 10:00, avec moi, « celle-ci et les suivantes »
  await allerAu(p, MER2);
  ok(!!(await p.$(`[data-a="cal-s"][data-d="${MER2}"]`)), 'séance du mercredi prochain visible');
  await p.click(`[data-a="cal-s"][data-d="${MER2}"]`); await p.waitForTimeout(900);
  let t = await txt(p, 'body');
  ok(/Cette séance uniquement/.test(t) && /Celle-ci et les suivantes/.test(t), 'choix : cette séance ou celle-ci et les suivantes');
  ok(/Séance faite ce jour-là/.test(t) && /Full body B/.test(t), 'choix de la séance du jour proposé');
  if (process.env.SHOTS_DIR) await p.screenshot({ path: process.env.SHOTS_DIR + '/agenda-seance.png' });
  await p.fill('form[data-f="cal-s"] [name=to]', JEU2);
  await p.fill('form[data-f="cal-s"] [name=time]', '10:00');
  await p.check('form[data-f="cal-s"] [name=avec][value="1"]');
  await p.check('form[data-f="cal-s"] [name=portee][value="suite"]');
  await p.click('form[data-f="cal-s"] button.btn-red'); await p.waitForTimeout(2500);
  let sa = await p.evaluate(() => window.__saisies);
  const sc = sa.at(-1)?.schedule?.days || [];
  ok(sc.length === 7 && sc[2].on === false && sc[3].on === true && sc[3].time === '10:00' && sc[3].coach === true, 'semaine type du client : jeudi 10:00 avec moi, mercredi libéré');
  ok(sc[0].on && sc[4].on, 'les autres jours habituels restent');
  const mv = sa.at(-1)?.moves || {};
  const avant = plus(LUN, 3) >= T && plus(LUN, 2) >= T;
  ok(!avant || mv[plus(LUN, 3)] === plus(LUN, 2), 'cette semaine (avant la date choisie) : la séance reste le mercredi');
  t = await txt(p, 'body');
  const blocJeu = await p.$(`[data-a="cal-s"][data-d="${JEU2}"]`), blocMer = await p.$(`[data-a="cal-s"][data-d="${MER2}"]`);
  ok(!!blocJeu && !blocMer, 'agenda coach : la séance est jeudi prochain, plus mercredi');
  ok(blocJeu && /10:00/.test(await blocJeu.textContent()) && /🤝/.test(await blocJeu.textContent()), 'agenda coach : jeudi 10:00, avec moi');
  ok((await p.evaluate(() => window.__notifs)).length === 1, 'le client reçoit un seul message');

  // 2) Dans deux semaines : jeudi → vendredi 18:00 en autonomie, cette séance uniquement
  await allerAu(p, JEU3);
  ok(!!(await p.$(`[data-a="cal-s"][data-d="${JEU3}"]`)), 'la récurrence continue : jeudi de la semaine d\'après');
  await p.click(`[data-a="cal-s"][data-d="${JEU3}"]`); await p.waitForTimeout(900);
  await p.fill('form[data-f="cal-s"] [name=to]', plus(LUN3, 5));
  await p.fill('form[data-f="cal-s"] [name=time]', '18:00');
  await p.check('form[data-f="cal-s"] [name=avec][value="0"]');
  await p.click('form[data-f="cal-s"] button.btn-red'); await p.waitForTimeout(1200);
  const slots = await p.evaluate(() => window.__slots);
  const r = slots.find(x => x.orig_d === JEU3);
  ok(r && r.new_d === plus(LUN3, 5) && r.new_time === '18:00' && r.avec_coach === false, 'cette séance uniquement : déplacée au samedi 18:00, en autonomie');
  sa = await p.evaluate(() => window.__saisies);
  ok(sa.length === 1, 'cette séance uniquement : la semaine type ne change pas');

  // 3) Changer la séance faite lundi prochain, sans toucher au créneau
  const avantRechargement = sa;
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1800);
  await allerAu(p, LUN2);
  await p.click(`[data-a="cal-s"][data-d="${LUN2}"]`); await p.waitForTimeout(1200);
  await p.click(`[data-a="cal-ech"][data-i="2"]`); await p.waitForTimeout(2000);
  sa = await p.evaluate(() => window.__saisies);
  ok(sa.at(-1)?.echanges?.[LUN2] === 2 && !('schedule' in sa.at(-1)), 'séance du jour changée (Full body C), créneau inchangé');
  ok(errs.length === 0, 'coach : aucune erreur JavaScript' + (errs.length ? ' : ' + errs.join(' | ') : ''));
  const PAYLOADS = [...avantRechargement, ...sa];

  // 4) Côté client : les changements arrivent sur son téléphone
  console.log('Client');
  const SB_MEMBRE = `
const ROWS = ${JSON.stringify(PAYLOADS.map((p, i) => ({ id: i + 1, payload: p })))};
const chain = (v) => new Proxy(function () {}, { get: (t, k) => k === "then" ? (res) => res({ data: v, error: null }) : chain(v), apply: () => chain(v) });
const session = { access_token: 't', user: { id: '${U1}', email: 'karim@exemple.fr' } };
export function createClient() { return { auth: { getSession: async () => ({ data: { session } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}) },
  from: (t) => chain(t === 'cxs_coach_entries' ? ROWS : t === 'cxs_profiles' ? null : []), rpc: () => chain(null), channel: () => chain(null), removeChannel() {}, storage: { from: () => chain(null) } }; }`;
  const m = await page(b, { url: '#/home', state: { ...DATA, synced: true, me: { id: U1, tier: 'surmesure' } }, key: 'cxs.v1', sb: SB_MEMBRE });
  await m.p.waitForTimeout(2500);
  const st = await m.p.evaluate(() => JSON.parse(localStorage.getItem('cxs.v1')));
  ok(st.schedule?.days?.[3]?.on && st.schedule.days[3].time === '10:00' && st.schedule.days[3].coach === true && !st.schedule.days[2].on, 'client : semaine type reçue (jeudi 10:00 avec Thomas)');
  ok(st.echanges?.[LUN2] === 2, 'client : séance du lundi changée');
  console.log(`\n${passed} réussis, ${fails} échoués`);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
