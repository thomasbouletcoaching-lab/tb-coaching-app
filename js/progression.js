// Plan de progression écrit par le coach pour un membre (réglages coach : cxs_coach_settings.data.progression).
// Un cycle de phases qui se répète (ex. 4 semaines d'attaque, 1 semaine de respiration), des paliers de calories qui
// baissent avec le poids, un plancher, des protéines et lipides fixes, un objectif de pas, des consignes de cardio,
// des règles d'ajustement chiffrées sur la moyenne de poids de la semaine, et des sections de consignes libres.
// Module pur (aucun accès à l'écran ni au stockage) : testé par `node --test tests/progression.test.mjs`.

export const VERSION = 1;

export const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export const joursEntre = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
export const lundiDe = (iso) => addDays(iso, -((new Date(iso + "T12:00:00").getDay() + 6) % 7));
const num = (v) => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(",", ".").replace(/\s/g, "")); return Number.isFinite(n) ? n : null; };

// Modèle proposé au coach quand il crée un plan (perte de poids en cycles attaque / respiration)
export const MODELE = () => ({
  v: VERSION, on: true, titre: "Perte de poids par cycles", debut: null,
  poidsDepart: null, poidsObjectif: null, dateObjectif: null,
  phases: [
    { nom: "Attaque", semaines: 4, type: "deficit", note: "Déficit marqué : c'est là que tu perds. Suis ton plan à la lettre." },
    { nom: "Respiration", semaines: 1, type: "respiration", note: "Tu manges un peu plus, ton corps souffle et tu vas chercher tes records à la salle. Le repas plaisir du mois tombe cette semaine." },
  ],
  paliers: [
    { min: 120, kcal: [2300, 2800], note: "" },
    { min: 110, kcal: [2200, 2700], note: "" },
    { min: 100, kcal: [2100, 2600], note: "" },
    { min: 0, kcal: [2000, 2500], note: "" },
  ],
  plancher: 1800, prot: null, lip: null, pas: 8000, cardio: "",
  ajust: { min: 0.5, max: 1.5, pas: 150, semainesMin: 2 },
  sections: [],
});

// Le plan est-il utilisable (au moins une phase et un palier) ?
export const actif = (pr) => !!(pr && pr.on !== false && Array.isArray(pr.phases) && pr.phases.some(p => +p.semaines > 0) && Array.isArray(pr.paliers) && pr.paliers.length);
export const longueurCycle = (pr) => (pr.phases || []).reduce((a, p) => a + Math.max(0, Math.round(+p.semaines || 0)), 0);

// Début du plan : la date du coach, sinon le lundi de repli fourni (début du programme, ou première réception)
export const debutDe = (pr, repli) => lundiDe(pr?.debut || repli || "2000-01-03");

// Où en est-on à une date : semaine depuis le début, numéro de cycle, phase et semaine dans la phase
export function position(pr, date, repli) {
  if (!actif(pr)) return null;
  const debut = debutDe(pr, repli), L = longueurCycle(pr);
  const j = joursEntre(debut, date);
  if (j < 0) return { avant: true, debut, joursAvant: -j, semaine: 0, cycle: 0, semCycle: 0, L, phaseIdx: 0, phase: pr.phases[0], semPhase: 0, semainesPhase: +pr.phases[0].semaines, finPhase: addDays(debut, 7 * (+pr.phases[0].semaines) - 1) };
  const semaine = Math.floor(j / 7) + 1, cycle = Math.floor((semaine - 1) / L) + 1, semCycle = ((semaine - 1) % L) + 1;
  let acc = 0, phaseIdx = 0;
  for (let i = 0; i < pr.phases.length; i++) { const n = Math.max(0, Math.round(+pr.phases[i].semaines || 0)); if (semCycle <= acc + n) { phaseIdx = i; break; } acc += n; }
  const ph = pr.phases[phaseIdx], semPhase = semCycle - acc, semainesPhase = Math.round(+ph.semaines);
  const lundi = addDays(debut, 7 * (semaine - 1));
  const finPhase = addDays(lundi, 7 * (semainesPhase - semPhase) + 6);
  const suivante = pr.phases[(phaseIdx + 1) % pr.phases.length];
  return { avant: false, debut, semaine, cycle, semCycle, L, phaseIdx, phase: ph, semPhase, semainesPhase, finPhase, suivante, lundi, jourCycle: (semCycle - 1) * 7 + (j % 7) + 1 };
}

// Palier de calories selon le poids (paliers triés du plus lourd au plus léger ; « min » = à partir de ce poids)
export function palierIdx(pr, poids) {
  const l = (pr.paliers || []).map((p, i) => ({ i, min: num(p.min) ?? 0 })).sort((a, b) => b.min - a.min);
  if (!l.length) return -1;
  if (!(poids > 0)) return l[0].i;
  return (l.find(p => poids >= p.min) || l.at(-1)).i;
}
export const palierDe = (pr, poids) => pr.paliers?.[palierIdx(pr, poids)] || null;
export function libellePalier(pr, i) {
  const tri = (pr.paliers || []).map((p, k) => ({ k, min: num(p.min) ?? 0 })).sort((a, b) => b.min - a.min), pos = tri.findIndex(x => x.k === i);
  if (pos < 0) return "";
  const min = tri[pos].min, sup = pos > 0 ? tri[pos - 1].min : null;
  if (sup == null) return min > 0 ? `${fmt(min)} kg et plus` : "Tous les poids";
  if (min <= 0) return `Moins de ${fmt(sup)} kg`;
  return `De ${fmt(min)} à ${fmt(sup)} kg`;
}
const fmt = (n) => String(Math.round(n * 10) / 10).replace(".", ",");

// Cible du jour : kcal de la phase au palier du poids, + ajustement choisi par le membre, jamais sous le plancher
export function cible(pr, { date, poids, repli, ajustKcal = 0, ajustPas = 0, protDefaut = null, lipDefaut = null } = {}) {
  const pos = position(pr, date, repli); if (!pos) return null;
  const pi = palierIdx(pr, poids), pal = pr.paliers[pi] || {};
  const k = Array.isArray(pal.kcal) ? pal.kcal : [pal.kcal];
  const brut = num(k[pos.phaseIdx]) ?? num(k[0]) ?? null;
  if (brut == null) return null;
  const plancher = num(pr.plancher) || 0;
  const kcal = Math.max(plancher, Math.round((brut + (ajustKcal || 0)) / 10) * 10);
  const prot = num(pr.prot) ?? protDefaut, lip = num(pr.lip) ?? lipDefaut;
  const carbs = prot != null && lip != null ? Math.max(0, Math.round((kcal - prot * 4 - lip * 9) / 4)) : null;
  const pas = num(pr.pas) != null ? Math.round(num(pr.pas) + (ajustPas || 0)) : null;
  return { ...pos, palier: pi, palierNote: pal.note || "", kcalPlan: brut, kcal, auPlancher: plancher > 0 && kcal === plancher && brut + (ajustKcal || 0) < plancher, prot, lip, carbs, pas, cardio: pr.cardio || "" };
}

// Moyennes de poids par semaine (lundi → dimanche) à partir de { "AAAA-MM-JJ": { weight } }, les plus récentes en dernier
export function moyennesSemaines(daily, jusqua, n = 8) {
  const lun = lundiDe(jusqua), out = [];
  for (let k = n - 1; k >= 0; k--) {
    const deb = addDays(lun, -7 * k), vals = [];
    for (let i = 0; i < 7; i++) { const d = addDays(deb, i); if (d > jusqua) break; const w = num(daily?.[d]?.weight); if (w > 0) vals.push(w); }
    out.push({ lundi: deb, n: vals.length, moy: vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : null });
  }
  return out;
}
// Poids de référence pour le palier : moyenne des 7 derniers jours pesés, sinon dernier poids connu
export function poidsReference(daily, date, repli = null) {
  const vals = []; for (let i = 0; i < 7; i++) { const w = num(daily?.[addDays(date, -i)]?.weight); if (w > 0) vals.push(w); }
  if (vals.length) return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10;
  const last = Object.keys(daily || {}).filter(d => d <= date && num(daily[d]?.weight) > 0).sort().at(-1);
  return last ? num(daily[last].weight) : (num(repli) || null);
}

// Verdict du lundi : compare les dernières semaines complètes (au moins 3 pesées chacune) et dit quoi faire.
// id : attente | normal | respiration | lent | rapide | reprise
export function verdict(pr, { daily, date, repli } = {}) {
  if (!actif(pr)) return null;
  const a = { min: 0.5, max: 1.5, pas: 150, semainesMin: 2, ...(pr.ajust || {}) };
  const lun = lundiDe(date), semaines = moyennesSemaines(daily, addDays(lun, -1), 6).filter(s => s.n >= 3);
  const phaseDe = (lundi) => position(pr, lundi, repli);
  if (semaines.length < 2) return { id: "attente", titre: "Pèse-toi chaque matin", texte: "Il faut deux semaines avec au moins 3 pesées chacune pour juger ton rythme. Seule la moyenne de la semaine compte.", pertes: [] };
  const pertes = [];
  for (let i = 1; i < semaines.length; i++) { const p = phaseDe(semaines[i].lundi); pertes.push({ lundi: semaines[i].lundi, perte: Math.round((semaines[i - 1].moy - semaines[i].moy) * 10) / 10, moy: semaines[i].moy, type: p?.phase?.type || "deficit", phase: p?.phase?.nom || "" }); }
  const der = pertes.at(-1), base = { pertes, perte: der.perte, moy: der.moy };
  if (der.type === "respiration") return { ...base, id: "respiration", titre: "Semaine respiration : poids stable, c'est normal", texte: "Un peu plus de glucides retient de l'eau. Tu ne changes rien : le rythme se juge sur les semaines d'attaque." };
  const attaques = pertes.filter(p => p.type !== "respiration");
  const dernieres = attaques.slice(-a.semainesMin);
  const sem = phaseDe(lun)?.semaine || 0;
  if (der.perte < 0 && dernieres.length >= a.semainesMin && dernieres.every(p => p.perte < 0)) return { ...base, id: "reprise", titre: "Le poids remonte depuis 2 semaines", texte: `Reprends les grammes à la balance pendant une semaine : souvent, les portions ont glissé. Si tout est juste, retire ${a.pas} kcal.` };
  if (dernieres.length >= a.semainesMin && dernieres.every(p => p.perte < a.min)) return { ...base, id: "lent", titre: `Moins de ${fmt(a.min)} kg perdu par semaine`, texte: `Deux semaines d'attaque sous ${fmt(a.min)} kg : retire ${a.pas} kcal (½ poing de féculent sur un repas) ou ajoute 2 000 pas par jour. Un seul changement, puis 2 semaines pour voir.`, action: { kcal: -a.pas, pas: 2000 } };
  if (der.perte > a.max && sem > 4) return { ...base, id: "rapide", titre: `Plus de ${fmt(a.max)} kg perdu cette semaine`, texte: `Si tu es fatigué ou que tu as faim tout le temps, ajoute ${a.pas} kcal (½ poing de féculent). Sinon, continue.`, action: { kcal: a.pas } };
  return { ...base, id: "normal", titre: "Tu es dans le rythme", texte: `Entre ${fmt(a.min)} et ${fmt(a.max)} kg par semaine : tu ne changes rien.` };
}

// Projection : date d'arrivée à l'objectif au rythme moyen observé (kg/semaine), ou null
export function projection(pr, { poids, rythme, date }) {
  const obj = num(pr.poidsObjectif); if (!(obj > 0) || !(poids > obj) || !(rythme > 0.05)) return null;
  const sem = (poids - obj) / rythme;
  return { semaines: Math.ceil(sem), date: addDays(date, Math.ceil(sem * 7)) };
}
// Rythme moyen sur les semaines connues (kg perdus par semaine, phases confondues)
export function rythmeMoyen(daily, date, n = 6) {
  const s = moyennesSemaines(daily, date, n).filter(x => x.n >= 2);
  if (s.length < 2) return null;
  const sem = joursEntre(s[0].lundi, s.at(-1).lundi) / 7;
  return sem > 0 ? Math.round((s[0].moy - s.at(-1).moy) / sem * 100) / 100 : null;
}

// ---------- Paliers en texte (éditeur coach) : une ligne par palier « poids mini | kcal phase 1 | kcal phase 2 | consigne » ----------
export function paliersVersTexte(pr) {
  return (pr.paliers || []).map(p => [fmt(num(p.min) ?? 0), ...(Array.isArray(p.kcal) ? p.kcal : [p.kcal]).map(k => k ?? ""), p.note || ""].join(" | ")).join("\n");
}
export function texteVersPaliers(txt, nPhases) {
  const out = [];
  for (const ligne of String(txt || "").split("\n")) {
    const c = ligne.split("|").map(x => x.trim()); if (!c[0]) continue;
    const min = num(c[0]); if (min == null) continue;
    const kcal = []; for (let i = 0; i < nPhases; i++) kcal.push(num(c[1 + i]));
    if (kcal.every(k => k == null)) continue;
    out.push({ min, kcal: kcal.map((k, i) => k ?? kcal.find(x => x != null)), note: c.slice(1 + nPhases).join(" | ") });
  }
  return out.sort((a, b) => b.min - a.min);
}
