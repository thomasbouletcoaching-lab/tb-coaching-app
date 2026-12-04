// Moteur d'entraînement : programmes (Méthode Thomas Boulet + programmes perso), charges calculées,
// surcharge progressive ajustée au réel (RPE), agenda, volume, alertes.
import * as DL from "./douleur.js";
import { S, update, today } from "./store.js";
import * as M from "./meso.js";
import { faisceauxOf, groupOf } from "./volume.js";

let PROG = null, FICHES = null, LIB = null;
export async function loadPrograms() { if (!PROG) PROG = await (await fetch("data/programs.json")).json(); return PROG; }
export async function loadFiches() { if (!FICHES) { try { FICHES = await (await fetch("data/fiches.json")).json(); } catch { FICHES = { ex: {}, fam: {}, svg: {} }; } } return FICHES; }
export async function loadLib() { if (!LIB) { try { LIB = await (await fetch("data/lib.json")).json(); } catch { LIB = { BASE: [] }; } } return LIB; }
// Ajouts du coach (bibliothèque partagée) : programmes, exercices, vidéos
export const extra = { programs: [], exercises: {}, videos: {} };
export const videoOf = (name) => extra.videos[name] || extra.exercises[name]?.video || null;
export const programs = () => [...(PROG?.P || []), ...extra.programs.filter(p => !(PROG?.P || []).some(x => x.id === p.id)), ...(S().customPrograms || [])];
export const program = (id) => programs().find(p => p.id === id) || null;
export const fiches = () => FICHES;
export const lib = () => LIB;

export const DAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
export const DAY_SHORT = ["L", "M", "M", "J", "V", "S", "D"];
export const KIND_LABEL = { F: "Force", S: "Secondaire", P: "Principal", I: "Isolation", C: "Gainage", A: "Accessoire", N: "Street", K: "Activation", M: "Mobilité", G: "Gainage", R: "Rééducation", U: "Unilatéral", J: "Renfort", X: "Perso" };
const REST = { F: 180, N: 150, S: 120, P: 120, A: 90, U: 90, J: 90, I: 75, G: 60, C: 60, R: 60, K: 45, M: 30, X: 120 };

// Types de séries et techniques d'intensification
export const SET_TYPES = { N: "Normale", W: "Échauffement", T: "Top set", B: "Back-off", D: "Dégressive", A: "AMRAP", E: "À l'échec" };
// Techniques pour lesquelles on précise « combien » à la validation de la série : [question, unité]
export const TECH_QTY = { "À l'échec": ["À combien de reps as-tu atteint l'échec ?", "reps"], "Reps forcées": ["Combien de reps forcées ?", "reps forcées"], "Dropset": ["Combien de drops ?", "drops"], "Dropset mécanique": ["Combien de changements de variante ?", "variantes"], "Rest-pause": ["Combien de mini-séries après la pause ?", "mini-séries"], "Myo-reps": ["Combien de mini-séries (myo-reps) ?", "mini-séries"], "Cluster": ["Combien de clusters ?", "clusters"], "Partielles": ["Combien de reps partielles ?", "partielles"], "Négatives": ["Combien de négatives ?", "négatives"], "Reps trichées": ["Combien de reps trichées ?", "trichées"], "Reps et demie": ["Combien de reps et demie ?", "reps ½"], "Excentrique lent": ["Combien de reps en excentrique lent ?", "reps lentes"], "Pause à chaque rep": ["Combien de reps avec pause ?", "reps pausées"], "Isométrie": ["Combien de secondes d'isométrie ?", "s"] };
// Détail à renseigner pour chaque technique : champs [clé, libellé, type(num|text|chips), options] et listes de lignes (drops, mini-séries…)
const POS = ["Bas", "Milieu", "Haut"];
export const TECH_DETAIL = {
  "À l'échec": { fields: [["n", "Reps réalisées à l'échec"]] },
  "Dropset": { list: { label: "Drops", add: "+ Drop", fields: [["kg", "Poids (kg)"], ["reps", "Reps"]], prefill: "drop" } },
  "Dropset mécanique": { list: { label: "Variantes enchaînées (de la plus dure à la plus facile)", add: "+ Variante", fields: [["name", "Variante / exercice", "text"], ["reps", "Reps"]] } },
  "Rest-pause": { fields: [["pause", "Pause entre les mini-séries (s)"]], list: { label: "Mini-séries après la pause", add: "+ Mini-série", fields: [["reps", "Reps"]] } },
  "Myo-reps": { fields: [["act", "Reps de la série d'activation"], ["pause", "Repos entre mini-séries (s)"]], list: { label: "Mini-séries", add: "+ Mini-série", fields: [["reps", "Reps"]] } },
  "Cluster": { fields: [["n", "Nombre de clusters"], ["reps", "Reps par cluster"], ["pause", "Repos entre clusters (s)"]] },
  "Partielles": { fields: [["n", "Reps partielles"], ["zone", "Amplitude travaillée", "chips", POS]] },
  "Reps forcées": { fields: [["n", "Reps forcées"], ["aide", "Aide", "chips", ["Pareur", "Élastique", "Machine"]]] },
  "Négatives": { fields: [["n", "Reps négatives"], ["dur", "Durée de la descente (s)"], ["kg", "Charge (kg), si différente"]] },
  "Excentrique lent": { fields: [["n", "Reps en excentrique lent"], ["dur", "Durée de la descente (s)"]] },
  "Pause à chaque rep": { fields: [["n", "Reps avec pause"], ["dur", "Durée de la pause (s)"], ["pos", "Position de la pause", "chips", POS]] },
  "Isométrie": { fields: [["dur", "Durée de la tenue (s)"], ["pos", "Position dans le mouvement", "chips", [...POS, "Contraction max"]], ["n", "Nombre de tenues"]] },
  "Reps et demie": { fields: [["n", "Reps et demie"], ["pos", "Demi-rep sur", "chips", ["Bas", "Haut"]]] },
  "Reps trichées": { fields: [["n", "Reps trichées"]] },
  "Série 21 (7-7-7)": { fields: [["kg", "Charge (kg)"]] },
  "Enchaînée (superset, pré-fatigue)": { fields: [["avec", "Enchaînée avec", "text"], ["pause", "Repos entre les deux (s)"]] },
  "Occlusion (BFR)": { fields: [["press", "Pression (mmHg ou %)"], ["pause", "Repos (s)"]] },
};
const SHORT = { n: v => `×${v}`, pause: v => `pause ${v} s`, dur: v => `${v} s`, act: v => `activation ${v}`, reps: v => `${v} reps`, kg: v => `${v} kg`, press: v => `pression ${v}` };
// Résumé court d'une technique d'après ce qui a été saisi : « 80×8 → 60×10 », « ×3 · Pareur »…
export function techSummary(t, d) {
  const D = TECH_DETAIL[t]; if (!D || !d) return "";
  const out = [], filled = (v) => v !== "" && v != null;
  if (D.list) { const rows = (d.list || []).filter(r => Object.values(r).some(filled)); if (rows.length) out.push(rows.map(r => D.list.fields.map(([k]) => r[k]).filter(filled).join("×")).join(" → ")); }
  (D.fields || []).forEach(([k, , type]) => { const v = d[k]; if (!filled(v)) return; out.push(type === "chips" || type === "text" ? String(v) : (SHORT[k] || String)(v)); });
  return out.join(" · ");
}
// Quantité principale (pour les anciens affichages)
export const techQty = (t, d) => { const D = TECH_DETAIL[t]; if (!D || !d) return null; if (D.list) { const n = (d.list || []).filter(r => Object.values(r).some(v => v !== "" && v != null)).length; return n || null; } return d.n ?? d.dur ?? null; };
export const TECHS = [
  ["♨️", "Échauffement"], ["📶", "Montée en gamme"], ["💀", "À l'échec"], ["🔻", "Dropset"], ["⏱️", "Rest-pause"], ["🔁", "Myo-reps"],
  ["🧩", "Cluster"], ["🔀", "Dropset mécanique"], ["✂️", "Partielles"], ["🤝", "Reps forcées"], ["⬇️", "Négatives"], ["🐢", "Excentrique lent"],
  ["🛑", "Pause à chaque rep"], ["⏸️", "Isométrie"], ["½", "Reps et demie"], ["7️⃣", "Série 21 (7-7-7)"], ["😈", "Reps trichées"],
  ["🔗", "Enchaînée (superset, pré-fatigue)"], ["🩸", "Occlusion (BFR)"],
];

// ---------- Choix du programme ----------
export function pickProgram(p) {
  if (p.backPain) return "tb-dos4";
  const adv = p.level === "advanced", beg = p.level === "beginner" || p.level === "comeback";
  if (beg) return p.days <= 2 ? "tb-rep2" : "tb-rep3";
  if (p.discipline === "streetlifting") return adv ? "tb-ml4" : "tb-pb4";
  if (p.discipline === "powerbuilding") return adv ? "tb-pb4" : "tb-int4";
  if (p.discipline === "powerlifting") return adv ? "tb-ml4" : "tb-pb4";
  if (p.days <= 2) return "tb-rep2";
  if (p.days === 3) return "tb-int3";
  if (p.days >= 5 && adv) return "tb-adv5";
  return "tb-int4";
}
export function weeksOf(p) { if (p.weeks) return p.weeks; if (p.custom) return 8; const sc = PROG.SC[p.sc]; return sc[Object.keys(sc)[0]].length; }
export function phaseOf(p, w) {
  if (p.phases?.[w - 1]) return p.phases[w - 1] === "Deload" ? "Allègement" : p.phases[w - 1];
  if (p.custom || p.weeks) return isDeload(p, w) ? "Allègement" : "Bloc perso";
  return (p.ph || PROG.PH)[w - 1] || "";
}
export function schemeFor(p, row, week) {
  const kind = row[1];
  if (row[5] && (Array.isArray(row[5].sets) || typeof row[5].sets === "number")) return setsTxt(weekPlan(row[5], week, p).sets) || "–";
  if (p.custom) return "3x8-12 RPE8";
  const sc = PROG.SC[p.sc];
  return (sc[kind] || sc.I || ["3x8-12 RPE8"])[week - 1] || "3x8-12 RPE8";
}

// ---------- Prescription série par série, règles de surcharge, cycle écrit à l'avance ----------
// row[5] = { sets: [{ t, lo, hi, rpe, pct, kg, tech }], rest, prog: { load, step, every, addSet, reps }, weeks: { [semaine]: [séries] }, tempoW: { [semaine]: "3-1-1" }, techW: { [semaine]: [techniques] } }
// load : "auto" (selon le RPE ressenti), "pct" (+step % du 1RM), "kg" (+step kg), "rpe" (+step de RPE), toutes les « every » semaines.
export const DEF_PROG = { load: "auto", step: 2.5, every: 1, addSet: null, reps: null };
export const LOAD_MODES = [["auto", "Automatique (selon ton RPE)"], ["double", "Double progression : reps, puis charge"], ["pct", "+ % du 1RM"], ["kg", "+ kg"], ["rpe", "+ RPE"]];
// Double progression : les reps montent d'une par étape (3×8 → 3×9 → 3×10), puis la charge monte et on revient en bas de la fourchette.
// to = haut de la fourchette ; step = saut de charge (kg, ou % si les séries sont en %) ; every = semaines par étape.
export function doubleStep(lo, to, n) {
  const span = Math.max(0, (to || lo) - lo) + 1;
  return { reps: lo + (n % span), bumps: Math.floor(n / span) };
}
export function migrateRow(x) {
  if (!x) return x;
  if (typeof x.sets === "number") {
    const n = x.sets; x.sets = Array.from({ length: n }, () => ({ t: "N", lo: x.lo || 8, hi: x.hi || x.lo || 12, rpe: x.rpe || 8, pct: x.pct || null, kg: null, tech: [...(x.tech || [])] }));
    delete x.lo; delete x.hi; delete x.rpe; delete x.pct; x.tech = [];
  }
  if (!x.prog) x.prog = { ...DEF_PROG };
  return x;
}
export function isDeload(p, w) { const d = p?.deload; if (p?.phases?.[w - 1]) return p.phases[w - 1] === "Deload"; if (!d) return false; if (d.w?.length) return d.w.includes(w); return d.every ? w % d.every === 0 : false; }
const cpSet = (s) => ({ t: "N", tech: [], ...s, tech: [...(s.tech || [])] });
// ---------- Mésocycles : quels exercices suivent les blocs du programme, et séries voulues par muscle ----------
const KIND_OF = new WeakMap();
function kindOf(p, x) {
  let m = KIND_OF.get(p); if (!m) { m = new Map(); (p.s || []).forEach(se => (se[2] || []).forEach(r => { if (r?.[5]) m.set(r[5], r[1]); })); KIND_OF.set(p, m); }
  return m.get(x);
}
function mesoBlocksFor(x, p) {
  if (Array.isArray(x.meso)) return x.meso.length ? x.meso : null;
  if (x.meso === false || !p?.meso?.length) return null;
  if (x.meso !== true) { const k = kindOf(p, x); if (k !== undefined && !M.inScope(p.mesoScope, k)) return null; }
  return p.meso;
}
let MC = new Map();
function muscleCounts(p, w) {
  const key = w, hit = MC.get(p)?.get(key); if (hit) return hit;
  const rows = [], byKey = new Map();
  (p.s || []).forEach((se, si) => (se[2] || []).forEach((r, ri) => {
    if (!r?.[5]) return; const k = si + "|" + ri;
    const fx = faisceauxOf(r[0], musclesOf, r[6]?.fx).map(f => ({ g: groupOf(f.f)?.id, c: f.c })).filter(f => f.g);
    rows.push({ key: k, n: weekPlan(r[5], w, p, { base: true }).sets.filter(z => z.t !== "W").length, fx }); byKey.set(k, r[5]);
  }));
  const adj = M.muscleAdjust(p.muscleSets, w, rows), out = new Map();
  Object.entries(adj).forEach(([k, n]) => out.set(byKey.get(k), n));
  if (!MC.size) queueMicrotask(() => { MC = new Map(); });
  if (!MC.has(p)) MC.set(p, new Map()); MC.get(p).set(key, out);
  return out;
}
// Superset : une couleur par lettre (A, B, C…), la même partout (séance, aperçu du cycle, éditeur)
export const SS_COL = ["#E5484D", "#2F6FED", "#22A45D", "#E8832A", "#8E4EC6", "#0FA3B1", "#D6409F", "#7C8B6A"];
export const ssCol = (l) => l ? SS_COL[Math.max(0, String(l).toUpperCase().charCodeAt(0) - 65) % SS_COL.length] : null;
export function weekPlan(x, w, p = null, o = {}) {
  x = migrateRow(x);
  const pr = x.prog || DEF_PROG, deload = isDeload(p, w), test = p?.phases?.[w - 1] === "Test";
  let sets;
  if (x.weeks?.[w]) sets = x.weeks[w].map(cpSet);
  else {
    let steps = 0; for (let k = 1; k < w; k++) if (!isDeload(p, k) && p?.phases?.[k - 1] !== "Test") steps++;
    const n = Math.floor(steps / Math.max(1, pr.every || 1));
    sets = (x.sets || []).map(cpSet);
    const work = (s) => s.t !== "W";
    const mb = mesoBlocksFor(x, p), blk = mb ? (deload ? M.lastWorkBlock(mb, w) : M.blockAt(mb, w)) : null;
    if (blk) sets = M.applyBlock(sets, blk, deload ? blk.b : w);
    if (!blk) {
    if (pr.load === "pct") sets.forEach(s => { if (s.pct && work(s)) s.pct = Math.round((s.pct + pr.step * n) * 10) / 10; });
    if (pr.load === "kg") sets.forEach(s => { if (s.kg && work(s)) s.kg = Math.round((s.kg + pr.step * n) * 100) / 100; });
    if (pr.load === "double") sets.forEach(s => { if (!work(s)) return; const { reps, bumps } = doubleStep(s.lo, Math.max(s.lo, pr.to || s.hi || s.lo + 2), n); s.lo = s.hi = reps;
      if (s.pct) s.pct = Math.round((s.pct + (pr.step || 2.5) * bumps) * 10) / 10; else if (s.kg) s.kg = Math.round((s.kg + (pr.step || 2.5) * bumps) * 100) / 100; });
    if (pr.load === "rpe") sets.forEach(s => { if (s.rpe && work(s)) s.rpe = Math.min(10, Math.round((s.rpe + pr.step * n) * 2) / 2); });
    // Vague : décalage de % par semaine qui se répète (ex. 0, +3, +6 puis on repart plus haut)
    if (pr.wave?.length) { const len = pr.wave.length, off = pr.wave[steps % len] + Math.floor(steps / len) * (pr.waveStep || 0); sets.forEach(s => { if (s.pct && work(s)) s.pct = Math.round((s.pct + off) * 10) / 10; }); }
    if (pr.rpeUp) sets.forEach(s => { if (s.rpe && work(s)) s.rpe = Math.min(pr.rpeMax || 9.5, Math.round((s.rpe + pr.rpeUp * n) * 2) / 2); });
    if (pr.techFrom && steps + 1 >= pr.techFrom.w) { const l = sets.filter(work).at(-1); if (l) l.tech = [...new Set([...(l.tech || []), pr.techFrom.t])]; }
    if (pr.reps?.every) { const k = Math.floor(steps / pr.reps.every); sets.forEach(s => { if (!work(s)) return; s.lo = Math.max(pr.reps.min || 1, s.lo + pr.reps.delta * k); s.hi = Math.max(s.lo, (s.hi || s.lo) + pr.reps.delta * k); }); }
    // séries ajoutées : seulement pendant l'accumulation quand le programme a des phases
    let acc = 0; for (let k = 1; k < w; k++) if (!isDeload(p, k) && (!p?.phases?.length || p.phases[k - 1] === "Accumulation")) acc++;
    if (pr.addSet?.every) { const k = Math.floor(acc / pr.addSet.every), cur = sets.filter(work).length, max = pr.addSet.max || 99; for (let i = 0; i < k && cur + i < max; i++) { const l = sets.filter(work).at(-1); if (l) sets.push(cpSet({ ...l, t: l.t === "T" ? "B" : l.t })); } }
    }
    const top = test && sets.find(s => work(s) && s.pct);
    if (top) sets = [...sets.filter(s => !work(s)), { t: "T", lo: 1, hi: 1, rpe: 9.5, pct: null, kg: null, tech: [], note: "Test : monte par paliers jusqu'à un single propre" }];
    if ((deload || test) && !top && !(deload && M.hasCurves(p))) { const keep = Math.max(1, Math.ceil(sets.filter(work).length * .6)); let c = 0; sets = sets.filter(s => !work(s) || c++ < keep).map(s => !work(s) ? s : { ...s, pct: s.pct ? Math.round(s.pct * .88) : s.pct, kg: s.kg ? Math.round(s.kg * .88 * 4) / 4 : s.kg, rpe: s.rpe ? Math.max(5, s.rpe - 2) : s.rpe, tech: [] }); }
  }
  if (!x.weeks?.[w] && p) {
    if (M.hasCurves(p)) { sets = M.scaleVolume(sets, M.curveAt(p.vol, w)); sets = M.scaleIntensity(sets, M.curveAt(p.int, w)); }
    if (!o.base && p.muscleSets) { const k = muscleCounts(p, w).get(x); if (k != null) sets = M.resizeSets(sets, k); }
  }
  const tech = x.techW?.[w]; if (tech?.length) sets.forEach(s => { if (s.t !== "W") s.tech = [...new Set([...(s.tech || []), ...tech])]; });
  let tempo = x.tempoW?.[w] || null, rest = null;
  if (!tempo && pr.tempos?.length && !x.weeks?.[w]) { let st = 0; for (let k = 1; k < w; k++) if (!isDeload(p, k)) st++; tempo = pr.tempos[Math.min(pr.tempos.length - 1, Math.floor(st / Math.max(1, pr.every || 1)))]; }
  if (pr.restDelta && x.rest) { let st = 0; for (let k = 1; k < w; k++) if (!isDeload(p, k)) st++; rest = Math.max(pr.restMin || 45, x.rest - pr.restDelta * Math.floor(st / Math.max(1, pr.every || 1))); }
  return { sets, tempo, rest, deload, test, custom: !!x.weeks?.[w] };
}
export function setsTxt(sets) {
  const g = []; (sets || []).filter(s => s.t !== "W").forEach(s => { const k = `${s.t}|${s.lo}|${s.hi}|${s.pct}|${s.kg}|${s.rpe}`; const l = g.at(-1); if (l && l.k === k) l.n++; else g.push({ k, n: 1, s }); });
  return g.map(({ n, s }) => `${n}x${s.lo}${s.hi && s.hi !== s.lo ? "-" + s.hi : ""}${s.pct ? "@" + s.pct + "%" : ""}${s.kg ? "@" + fmtKg(s.kg) + "kg" : ""}${s.rpe ? " RPE" + s.rpe : ""}${s.t === "A" ? " AMRAP" : s.t === "D" ? " DS" : ""}`).join(" + ");
}
// "1x5@80% + 3x8@70%", "3x8-10 RPE8", "1x5@76.5%@RPE9", "4x6@60kg RPE8", "3x10 DS" -> séries
export function parseSets(str) {
  const out = [];
  String(str || "").split("+").map(x => x.trim()).filter(Boolean).forEach((part, gi, all) => {
    const m = part.match(/^(\d+)\s*x\s*(\d+)(?:\s*-\s*(\d+))?/i); if (!m) return;
    const pct = part.match(/@\s*([\d.,]+)\s*%/), kg = part.match(/@\s*([\d.,]+)\s*kg/i), rpe = part.match(/RPE\s*([\d.,]+)/i);
    const t = /AMRAP/i.test(part) ? "A" : /\bDS\b/.test(part) ? "D" : all.length > 1 ? (gi === 0 ? "T" : "B") : "N";
    for (let i = 0; i < +m[1]; i++) out.push({ t, lo: +m[2], hi: +(m[3] || m[2]), pct: pct ? +pct[1].replace(",", ".") : null, kg: kg ? +kg[1].replace(",", ".") : null, rpe: rpe ? +rpe[1].replace(",", ".") : (pct ? null : 8), tech: [] });
  });
  return out;
}

// "3x8-10 RPE8", "1x3@85% + 4x5@75%", "2x10-12 RPE9 + 1x10-12 RPE10 DS"
export function parseScheme(str) {
  return String(str || "3x8-12 RPE8").split("+").map(s => s.trim()).map(s => {
    const m = s.match(/^(\d+)\s*x\s*(\d+)(?:-(\d+))?(?:\s*@\s*([\d.]+)%)?(?:\s*@?\s*[\d.,]+\s*kg)?(?:\s*@?\s*RPE\s*([\d.]+))?(\s*(?:DS|AMRAP))?/i);
    if (!m) return { sets: 3, lo: 8, hi: 12, rpe: 8 };
    return { sets: +m[1], lo: +m[2], hi: +(m[3] || m[2]), pct: m[4] ? +m[4] : null, rpe: m[5] ? +m[5] : null, ds: !!m[6] };
  });
}

// ---------- Exercices ----------
const BW = /poids de corps|pompes|gainage|planche|plank|dead bug|bird dog|hollow|relev[ée] de jambes(?! .*lest)|hip airplane|stretch|étirement|copenhagen|chaise contre|superman|mobilit|respiration|90\/90|cat camel|McGill|crunch au sol|tractions(?!.*lest)|dips(?!.*lest)|muscle-up|traction australienne/i;
const exInfo = (name) => FICHES?.ex?.[name] || extra.exercises[name] || (S().customExercises || []).find(x => x.n === name) || null;
export function unitOf(name, kind) {
  const x = exInfo(name); if (x?.unit) return x.unit;
  if (kind === "M") return "s";
  if (/gainage|planche|plank|chaise contre|copenhagen|hollow|suspension|isom|L-sit|stretch|étirement|marche active|marche inclinée|vélo|rameur|corde à sauter|équilibre sur|tenu|porté|carry|farmers|spanish squat/i.test(name)) return "s";
  return "reps";
}
export const isBodyweight = (name) => { if (/lest|assist/i.test(name)) return false; const x = exInfo(name); if (x?.eq) return ["Poids de corps", "Anneaux"].includes(x.eq); return BW.test(name); };
// Exercice « assisté » (machine à dips/tractions assistée…) : la charge est l'AIDE, moins d'aide = progrès
export const isAssisted = (name) => /assist/i.test(name || "");
// Exercice lesté (tractions, dips, muscle-up lesté…) : le % du programme porte sur le POIDS TOTAL (poids de corps + lest).
// La charge affichée est le lest seul = total − poids de corps. L'historique reste en lest seul.
export const isLest = (name) => /lest/i.test(name || "") && !isAssisted(name);
export function poidsCorps() { const d = Object.entries(S().daily || {}).filter(([, v]) => v.weight).sort().at(-1); return +(d?.[1].weight) || +S().profile?.weight || 0; }
export const bwAddOf = (name) => isLest(name) ? poidsCorps() : 0;
// Record saisi dans « Mes records » pour un lesté (tractions, dips, muscle-up lesté), sinon null
const LEST_REC = [[/tractions lestées/i, "pullup"], [/dips lestés/i, "dip"], [/muscle-up lesté/i, "muscleup"]];
export function recordLest(name) {
  if (!isLest(name)) return null;
  const key = LEST_REC.find(([re]) => re.test(name))?.[1];
  return key ? (S().profile?.records?.[key] || null) : null;
}
// 1RM de lest de référence : le record saisi s'il existe (il prime sur l'historique), sinon l'estimation
export function refE1rm(name) {
  const r = recordLest(name);
  if (r) return r.e1rm ?? e1rm(r.k, r.r, r.rpe ?? 10);
  return currentE1rm(name);
}
// 1RM de référence pour les % : pour un lesté, lest + poids de corps
export function baseE1rm(name) { const e = refE1rm(name); return e ? e + bwAddOf(name) : e; }
export function stepOf(name) { if (/lest/i.test(name)) return 1.25; if (/kettlebell/i.test(name)) return 4; if (/haltère/i.test(name)) return 2; return 2.5; }
export const roundTo = (kg, step) => Math.max(0, Math.round(kg / step) * step);
export const fmtKg = (kg) => (Math.round((kg || 0) * 100) / 100).toString().replace(".", ",");

// Epley corrigé par les répétitions en réserve (RIR = 10 − RPE)
// (une répétition à RPE 10 = le 1RM lui-même)
const effR = (reps, rpe) => Math.min(reps + Math.max(0, 10 - (rpe || 8)), 15);
export function e1rm(kg, reps, rpe = 8) { if (!kg || !reps) return 0; const r = effR(reps, rpe); return r <= 1 ? kg : kg * (1 + r / 30); }
export const loadFor = (e, reps, rpe = 8) => { const r = effR(reps, rpe); return r <= 1 ? e : e / (1 + r / 30); };
export const pctFor = (reps, rpe = 10) => 100 * loadFor(1, reps, rpe);

// Records de départ (onboarding ou saisis à la main)
const SEEDS = [
  [/développé couché haltères/i, "dbbench", 1], [/développé incliné haltères/i, "dbbench", .88], [/développé (épaules|militaire) haltères/i, "dbohp", 1],
  [/tractions lestées/i, "pullup", 1], [/dips lestés/i, "dip", 1], [/muscle-up lesté/i, "muscleup", 1],
  [/^tirage vertical (poulie|prise neutre|supination)/i, "pulldown", 1], [/tirage vertical unilatéral/i, "pulldown", .5],
  [/^squat barre(?!.*(pause|tempo))/i, "squat", 1], [/squat barre.*pause/i, "squat", .85], [/squat barre.*tempo/i, "squat", .75],
  [/^front squat/i, "squat", .8], [/hack squat|leg press|presse à cuisses/i, "squat", 1.6],
  [/^développé couché barre(?!.*(pause|serrée|incliné))/i, "bench", 1], [/développé couché barre.*pause/i, "bench", .93], [/développé couché.*serrée/i, "bench", .88],
  [/développé incliné barre/i, "bench", .82], [/développé incliné haltères/i, "bench", .32], [/développé couché haltères/i, "bench", .36],
  [/^soulevé de terre(?!.*(roumain|jambes))/i, "deadlift", 1], [/soulevé de terre roumain barre/i, "deadlift", .62], [/soulevé de terre roumain haltères/i, "deadlift", .26],
  [/développé militaire barre/i, "ohp", 1], [/développé (épaules|militaire) haltères/i, "ohp", .36],
  [/rowing barre/i, "row", 1], [/rowing haltère/i, "row", .42],
  [/tractions lestées/i, "pullup", 1], [/dips lestés/i, "dip", 1],
];
export const MAIN_LIFTS = [["squat", "Squat barre"], ["bench", "Développé couché barre"], ["deadlift", "Soulevé de terre"], ["ohp", "Développé militaire barre (OHP)"], ["row", "Rowing barre"], ["pullup", "Tractions lestées (pronation)"], ["dip", "Dips lestés"], ["dbbench", "Développé couché haltères"], ["dbohp", "Développé militaire haltères"], ["muscleup", "Muscle-up lesté"], ["pulldown", "Tirage vertical poulie"]];
export function seedE1rm(name) {
  const rec = S().profile?.records || {};
  for (const [re, key, f] of SEEDS) if (re.test(name) && rec[key]?.e1rm) return rec[key].e1rm * f;
  return 0;
}
export function currentE1rm(name) {
  const h = S().lifts[name];
  if (!h?.length) return seedE1rm(name);
  if (h.at(-1).manual) return h.at(-1).e1rm;
  const last = h.at(-1).e1rm, best3 = Math.max(...h.slice(-3).map(x => x.e1rm));
  return last * .6 + best3 * .4;
}
export function setRecord(key, kg, reps, rpe = 10) {
  update(st => { st.profile.records = st.profile.records || {}; st.profile.records[key] = { k: kg, r: reps, rpe, e1rm: Math.round(e1rm(kg, reps, rpe) * 10) / 10, d: today() }; });
  const name = MAIN_LIFTS.find(m => m[0] === key)?.[1];
  if (name) update(st => { (st.lifts[name] = st.lifts[name] || []).push({ d: today(), e1rm: Math.round(e1rm(kg, reps, rpe) * 10) / 10, manual: true }); });
}

// ---------- Plan et séance du jour ----------
export function nextSession(at = null) {
  const pl = S().plan; if (!pl) return null;
  const p = program(pl.programId); if (!p) return null;
  const idx = at ?? idxDuJour(pl), s = p.s[idx % p.s.length];
  return { p, week: pl.week, idx, title: s[0], day: s[1], exercises: s[2], phase: phaseOf(p, pl.week), weeks: weeksOf(p), cycle: pl.cycle || 1 };
}
// Rattrapage : la séance suivante pas encore faite de la même semaine (pour fusionner deux séances le même jour)
export function mergeCandidate() {
  const pl = S().plan; if (!pl) return null; const p = program(pl.programId); if (!p) return null;
  const done = doneIn(pl.programId, pl.cycle || 1, pl.week);
  const i = p.s.findIndex((_, k) => k !== pl.idx % p.s.length && !done.has(k) && k > pl.idx % p.s.length);
  return i < 0 ? null : { idx: i, title: p.s[i][0] };
}
// Deux séances en une : mouvements en double regroupés ; version « adaptée » = environ un tiers de séries en moins
export function buildMerged(adapt = true) {
  const a = buildSession(), m = mergeCandidate(); if (!a || !m) return a;
  const b = buildSession(m.idx);
  const ex = [...a.exercises];
  b.exercises.forEach(e => { const same = ex.find(x => x.name === e.name); if (same) { if (!adapt) same.sets.push(...e.sets.filter(s => s.type !== "W")); } else ex.push(e); });
  if (adapt) {
    // version adaptée : au plus 9 exercices (on retire d'abord les isolations de la séance rattrapée), environ un tiers de séries en moins
    const minor = (e) => ["I", "A", "X", "C", "G"].includes(e.kind);
    for (let i = ex.length - 1; ex.length > 9 && i >= a.exercises.length; i--) if (minor(ex[i])) ex.splice(i, 1);
    for (let i = ex.length - 1; ex.length > 9 && i >= 0; i--) if (minor(ex[i])) ex.splice(i, 1);
    ex.forEach(e => { const work = e.sets.filter(s => s.type !== "W"), keep = Math.max(2, Math.ceil(work.length * 2 / 3)); let n = 0; e.sets = e.sets.filter(s => s.type === "W" || ++n <= keep); });
  }
  return { ...a, idx2: m.idx, title: `${a.title} + ${b.title}`, merged: adapt ? "adaptée" : "complète", exercises: ex };
}
export function daysSinceLast() { const w = S().workouts; if (!w.length) return null; return Math.floor((Date.now() - new Date(w.at(-1).end).getTime()) / 864e5); }

// Historique utilisé pour « la dernière fois » : celui du client quand le coach ouvre sa séance
let HIST = null;
export const setHist = (w) => { HIST = w || null; };
export const hist = () => HIST || S().workouts;
export function lastExercise(name) {
  const w = hist();
  for (let i = w.length - 1; i >= 0; i--) { const ex = w[i].exercises.find(x => x.name === name); if (ex && ex.sets.some(s => s.done)) return { ex, date: w[i].end, week: w[i].week, title: w[i].title }; }
  return null;
}
// Stagnation : le meilleur 1RM estimé des 3 dernières semaines ne dépasse pas celui d'avant
export function stalls(minDays = 21) {
  const out = [], now = Date.now(), dismissed = S().stallSnooze || {};
  Object.entries(S().lifts || {}).forEach(([name, h]) => {
    const real = h.filter(x => !x.manual); if (real.length < 4) return;
    const last = new Date(real.at(-1).d).getTime(); if (now - last > 30 * 864e5) return;
    const cut = now - minDays * 864e5;
    const before = real.filter(x => new Date(x.d).getTime() < cut), recent = real.filter(x => new Date(x.d).getTime() >= cut);
    if (!before.length || recent.length < 2) return;
    const b = Math.max(...before.map(x => x.e1rm)), r = Math.max(...recent.map(x => x.e1rm));
    if (r <= b * 1.005 && !(dismissed[name] && dismissed[name] > now)) {
      const since = real.slice().reverse().find(x => x.e1rm >= b)?.d || before.at(-1).d;
      out.push({ name, best: b, recent: r, weeks: Math.max(3, Math.round((now - new Date(since).getTime()) / (7 * 864e5))) });
    }
  });
  return out.sort((a, b) => b.weeks - a.weeks);
}
export function snoozeStall(name, days = 21) { update(st => { st.stallSnooze = st.stallSnooze || {}; st.stallSnooze[name] = Date.now() + days * 864e5; }); }
export function lastPerformance(name) {
  const l = lastExercise(name); if (!l) return null;
  const s = l.ex.sets.filter(x => x.done && x.type !== "W");
  if (isAssisted(name)) return s.length ? s.reduce((a, b) => ((b.kg || 0) < (a.kg || 0) || ((b.kg || 0) === (a.kg || 0) && b.reps > a.reps) ? b : a)) : null; // le moins d'aide, puis le plus de reps
  return s.length ? s.reduce((a, b) => (e1rm(b.kg, b.reps, b.rpe) > e1rm(a.kg, a.reps, a.rpe) ? b : a)) : null;
}
// Suggestion pour un exercice assisté : on ENLÈVE de l'aide quand c'est facile
export function assistSuggestion(name, targetRpe = 8, hi = 10, step = 2.5) {
  const l = lastExercise(name); if (!l) return null;
  const work = l.ex.sets.filter(s => s.done && s.type !== "W" && s.kg != null);
  if (!work.length) return null;
  const avgRpe = work.reduce((a, s) => a + (s.rpe ?? s.trpe ?? 8), 0) / work.length, least = work.reduce((a, b) => ((b.kg || 0) < (a.kg || 0) ? b : a));
  const allTop = work.every(s => s.reps >= hi);
  let kg = least.kg, txt;
  if (l.ex.sets.some(s => s.pain)) txt = "Douleur signalée la dernière fois : garde la même aide ou change d'exercice.";
  else if (avgRpe >= targetRpe + 1) txt = `Plus dur que prévu (RPE ${fmtKg(avgRpe)} pour ${fmtKg(targetRpe)}) : garde ${fmtKg(kg)} kg d'aide, ou ajoute-en un peu.`;
  else if (avgRpe <= targetRpe - 1 || allTop) { kg = Math.max(0, roundTo(least.kg - step, step)); txt = `Facile : retire de l'aide, passe à ${fmtKg(kg)} kg d'aide (moins d'aide = plus de force).`; }
  else txt = `Dans la cible : garde ${fmtKg(kg)} kg d'aide et vise ${least.reps + 1} reps.`;
  return { txt, kg, last: `${fmtKg(least.kg)} kg d'aide × ${least.reps} à RPE ${fmtKg(least.rpe ?? least.trpe ?? 8)}`, date: l.date };
}
// Suggestion pour la prochaine fois : compare le ressenti réel au ressenti prévu
export function suggestion(name, targetRpe = 8, lo = 8, hi = 10, step = 2.5) {
  const l = lastExercise(name); if (!l) return null;
  const work = l.ex.sets.filter(s => s.done && s.type !== "W" && s.kg);
  if (!work.length) return null;
  const avgRpe = work.reduce((a, s) => a + (s.rpe ?? s.trpe ?? 8), 0) / work.length;
  const best = work.reduce((a, b) => (b.kg > a.kg ? b : a));
  const allTop = work.every(s => s.reps >= hi);
  const pain = l.ex.sets.some(s => s.pain);
  let txt, kg = best.kg;
  if (pain) { txt = "Douleur signalée la dernière fois : garde la même charge ou change d'exercice."; }
  else if (avgRpe >= targetRpe + 1) { txt = `Plus dur que prévu (RPE ${fmtKg(avgRpe)} pour ${fmtKg(targetRpe)}) : on garde ${fmtKg(kg)} kg et on vise des reps plus propres.`; }
  else if (avgRpe <= targetRpe - 1.5 || allTop) { const g = goalFor(name), gs = g && goalStatus(g); const goalJump = gs && gs.need > 0 ? Math.ceil(gs.need * best.kg / Math.max(1, gs.cur) / step) : 0; kg = roundTo(best.kg + Math.max(1, Math.round(pace().jump * (avgRpe <= targetRpe - 2 ? 2 : 1)), Math.min(goalJump, 3)) * step, step); txt = `Plus facile que prévu (RPE ${fmtKg(avgRpe)}) : monte à ${fmtKg(kg)} kg.${goalJump > 1 ? " Ton objectif demande ce rythme." : ""}`; }
  else { txt = `Dans la cible (RPE ${fmtKg(avgRpe)}) : vise ${best.reps + 1} reps à ${fmtKg(kg)} kg ou la charge proposée.`; }
  return { txt, kg, last: `${fmtKg(best.kg)} kg × ${best.reps} à RPE ${fmtKg(best.rpe ?? best.trpe ?? 8)}`, date: l.date };
}

export function buildSession(at = null) {
  const ns = nextSession(at); if (!ns) return null;
  const { p, week } = ns;
  const gap = daysSinceLast();
  const comeback = gap !== null && gap >= 14;
  const exercises = ns.exercises.map((row, i) => {
    const orig = row[0], name = S().swaps[orig] || orig, kind = row[1];
    const scheme = schemeFor(p, row, week);
    const groups = parseScheme(scheme);
    const plan = row[5] && (Array.isArray(row[5].sets) || typeof row[5].sets === "number") ? weekPlan(row[5], week, p) : null;
    const unit = unitOf(name, kind), bw = isBodyweight(name) || unit === "s";
    const e = bw || isAssisted(name) ? 0 : baseE1rm(name), step = stepOf(name);
    const addKg = e ? bwAddOf(name) : 0; // poids de corps à soustraire d'un total pour un lesté
    const prev = lastPerformance(name);
    const plannedTech = (row[5]?.tech) || [];
    const sets = [];
    if (plan) plan.sets.forEach(sp => {
      let kg = null;
      if (!bw || sp.kg) {
        if (sp.kg) kg = sp.kg;
        else if (e) kg = (sp.pct ? e * sp.pct / 100 : loadFor(e, sp.lo, sp.rpe || 8)) * (sp.t === "W" ? 1 : pace().f);
        else if (prev) kg = sp.t === "W" ? prev.kg * .6 : prev.kg;
        if (kg && comeback) kg *= .9;
        if (kg && sp.t === "D") kg *= sp.kg ? 1 : .8;
        if (kg && addKg && !sp.kg) kg = Math.max(0, kg - addKg);
        if (kg) kg = roundTo(kg, step);
      }
      sets.push({ g: sp.t === "W" ? -1 : 0, type: sp.t || "N", kg, pkg: kg, reps: sp.lo, lo: sp.lo, hi: sp.hi || sp.lo, rpe: null, trpe: sp.rpe || (sp.t === "W" ? 5 : 8), pct: sp.pct || (e && kg ? Math.round((kg + addKg) / e * 100) : null), tech: [...(sp.tech || [])], note: sp.note || "", done: false });
    });
    else groups.forEach((g, gi) => {
      for (let k = 0; k < g.sets; k++) {
        let kg = null;
        if (!bw) {
          if (e) kg = (g.pct ? e * g.pct / 100 : loadFor(e, g.lo, g.rpe || 8)) * pace().f;
          else if (prev) kg = prev.kg;
          if (kg && comeback) kg *= .9;
          if (kg && g.ds && k === g.sets - 1) kg *= .8;
          if (kg && addKg && e) kg = Math.max(0, kg - addKg);
          if (kg) kg = roundTo(kg, step);
        }
        const type = g.ds && k === g.sets - 1 ? "D" : groups.length > 1 ? (gi === 0 ? "T" : "B") : "N";
        sets.push({ g: gi, type, kg, pkg: kg, reps: g.lo, lo: g.lo, hi: g.hi, rpe: null, trpe: g.rpe || 8, pct: g.pct || (e && kg ? Math.round((kg + addKg) / e * 100) : null), tech: g.ds && k === g.sets - 1 ? ["Dropset"] : [...plannedTech], note: "", done: false });
      }
    });
    // Échauffement proposé sur les mouvements de force
    if (!bw && !sets.some(s => s.type === "W") && (kind === "F" || (kind === "P" && i === 0)) && sets[0]?.kg) {
      const top = sets[0].kg;
      [[.5, 8], [.7, 4], [.85, 2]].reverse().forEach(([f, r]) => sets.unshift({ g: -1, type: "W", kg: roundTo(top * f, step), reps: r, lo: r, hi: r, trpe: 5, rpe: null, pct: null, tech: [], note: "", done: false }));
    }
    const sug = bw ? null : isAssisted(name) ? assistSuggestion(name, groups.at(-1).rpe || 8, groups.at(-1).hi, step) : suggestion(name, groups.at(-1).rpe || 8, groups.at(-1).lo, groups.at(-1).hi, step);
    if (isAssisted(name) && sug?.kg != null && prev) sets.forEach(x => { if (x.type !== "W" && x.kg === prev.kg) x.kg = sug.kg; });
    return { orig, name, kind, note: row[2] || "", ss: row[3] || null, tempo: plan?.tempo || row[4] || null, scheme, unit, bw, step, rest: S().restFor?.[name] || plan?.rest || (row[5]?.rest) || REST[kind] || 90, sets, e1: e, bwAdd: addKg, sug, myNote: "", off: !!plan && !plan.sets.length };
  }).filter(e => !e.off);
  return { id: Date.now(), programId: p.id, week, idx: ns.idx % p.s.length, cycle: ns.cycle, title: ns.title, phase: ns.phase, start: new Date().toISOString(), comeback, exercises };
}
export function freeSession(title = "Séance libre") {
  return { id: Date.now(), programId: null, free: true, week: S().plan?.week || 1, idx: null, title, phase: "Libre", start: new Date().toISOString(), comeback: false, exercises: [] };
}
export function blankExercise(name) {
  const unit = unitOf(name, "X"), bw = isBodyweight(name) || unit === "s", e = bw || isAssisted(name) ? 0 : baseE1rm(name), step = stepOf(name);
  const addKg = e ? bwAddOf(name) : 0;
  const prev = lastPerformance(name);
  const kg = bw ? null : isAssisted(name) ? (assistSuggestion(name, 8, 12, step)?.kg ?? prev?.kg ?? null) : prev?.kg ?? (e ? roundTo(Math.max(0, loadFor(e, 8, 8) - addKg), step) : null);
  const sets = [0, 1, 2].map(() => ({ g: 0, type: "N", kg, reps: prev?.reps || 8, lo: 8, hi: 12, trpe: 8, rpe: null, pct: e && kg ? Math.round((kg + addKg) / e * 100) : null, tech: [], note: "", done: false }));
  return { orig: name, name, kind: "X", note: "", scheme: "3x8-12 RPE8", unit, bw, step, rest: 120, sets, e1: e, bwAdd: addKg, sug: bw ? null : isAssisted(name) ? assistSuggestion(name, 8, 12, step) : suggestion(name, 8, 8, 12, step), myNote: "" };
}

// Séance express (10, 20, 30 ou 45 min) : on garde les mouvements principaux, dans l'ordre du programme,
// en retirant d'abord les exercices d'isolation et les dernières séries, avec des repos raccourcis.
const PRIO = { F: 0, N: 0, P: 1, S: 2, U: 3, J: 3, A: 4, X: 4, I: 5, C: 6, G: 6, K: 7, M: 8, R: 8 };
export function expressSession(s, min) {
  const cap = min <= 10 ? 75 : min <= 20 ? 90 : min <= 30 ? 120 : 150;
  const warm = min <= 10 ? 1 : min <= 20 ? 3 : 5;
  let budget = (min - warm) * 60;
  const work = 40; // secondes par série de travail
  const ex = s.exercises.map((x, i) => ({ x, i, p: PRIO[x.kind] ?? 4 })).sort((a, b) => a.p - b.p || a.i - b.i);
  const keep = new Map();
  const minSets = min <= 10 ? 2 : 2;
  // 1er passage : chaque exercice prioritaire reçoit ses séries minimales tant que le temps le permet
  for (const e of ex) {
    const rest = Math.min(cap, e.x.rest || 90), sets = e.x.sets.filter(st => st.type !== "W");
    const need = Math.min(minSets, sets.length) * (work + rest);
    if (need > budget) continue;
    keep.set(e.i, Math.min(minSets, sets.length)); budget -= need;
    if (min <= 10 && keep.size >= 2) break;
  }
  // 2e passage : séries supplémentaires, mouvements principaux d'abord
  for (const e of ex) {
    if (!keep.has(e.i)) continue;
    const rest = Math.min(cap, e.x.rest || 90), total = e.x.sets.filter(st => st.type !== "W").length;
    while (keep.get(e.i) < total && budget >= work + rest) { keep.set(e.i, keep.get(e.i) + 1); budget -= work + rest; }
  }
  const out = s.exercises.map((x, i) => {
    if (!keep.has(i)) return null;
    let n = keep.get(i);
    const warmups = min <= 20 ? [] : x.sets.filter(st => st.type === "W").slice(0, 1);
    const sets = [...warmups, ...x.sets.filter(st => st.type !== "W").slice(0, n)];
    return { ...x, sets, rest: Math.min(cap, x.rest || 90) };
  }).filter(Boolean);
  if (!out.length && s.exercises.length) { const x = s.exercises[0]; out.push({ ...x, sets: x.sets.filter(st => st.type !== "W").slice(0, 2), rest: Math.min(cap, x.rest || 90) }); }
  const dropped = s.exercises.length - out.length;
  return { ...s, exercises: out, express: min, title: s.title, expressNote: (dropped ? `${dropped} exercice${dropped > 1 ? "s" : ""} retiré${dropped > 1 ? "s" : ""}, repos` : "Repos") + ` ${Math.floor(cap / 60)} min${cap % 60 ? " " + (cap % 60) : ""} max` };
}

// Fin de séance : e1RM, records, volume, avance le plan (sauf séance libre)
// Temps actif d'une séance en cours : les pauses (coaching à donner, imprévu) ne comptent pas (décision C72)
export const pauseMs = (cur, now = Date.now()) => (cur?.pauseMs || 0) + (cur?.pausedAt ? Math.max(0, now - new Date(cur.pausedAt).getTime()) : 0);
export const actifMs = (cur, now = Date.now()) => Math.max(0, now - new Date(cur.start).getTime() - pauseMs(cur, now));
export function finishSession(cur) {
  if (cur.reopen) return replaceReopened(cur);
  const d = cur.backdate || today(), records = [];
  let volume = 0, sets = 0;
  update(st => {
    cur.exercises.forEach(ex => {
      const done = ex.sets.filter(s => s.done && s.type !== "W");
      sets += done.length;
      done.forEach(s => { if (s.kg && ex.unit === "reps" && !isAssisted(ex.name)) volume += s.kg * s.reps; });
      if (ex.bw || isAssisted(ex.name)) return;
      const best = Math.max(0, ...done.filter(s => s.kg && s.reps && s.type !== "D").map(s => e1rm(s.kg, s.reps, s.rpe ?? s.trpe)));
      if (!best) return;
      const cur0 = currentE1rm(ex.name);
      const felt = done.some(s => s.rpe != null);
      const val = (!felt && cur0 && best < cur0) ? cur0 : best;
      const h = st.lifts[ex.name] || (st.lifts[ex.name] = []);
      const ref = Math.max(h.length ? Math.max(...h.map(x => x.e1rm)) : 0, seedE1rm(ex.name));
      if (ref && best > ref * 1.005) records.push({ name: ex.name, before: ref, after: best });
      h.push({ d, e1rm: Math.round(val * 10) / 10 });
      if (h.length > 200) h.splice(0, h.length - 200);
    });
    if (cur.backdate) {
      // Séance faite mais oubliée : elle est rangée le jour où elle a eu lieu (heure prévue ou 18 h), avec la durée visée
      const t0 = new Date(`${cur.backdate}T${cur.backTime || "18:00"}:00`), min = cur.durMin || cur.target || 60;
      cur.start = t0.toISOString(); cur.end = new Date(t0.getTime() + min * 6e4).toISOString();
      delete cur.backdate; delete cur.backTime; delete cur.durMin; cur.late = true;
    } else if (cur.durMin) { cur.end = new Date().toISOString(); cur.start = new Date(Date.now() - cur.durMin * 6e4).toISOString(); delete cur.durMin; }
    else if (pauseMs(cur) > 0) { const p = pauseMs(cur); cur.end = new Date(new Date(cur.start).getTime() + actifMs(cur)).toISOString(); cur.pauseMin = Math.round(p / 6e4); }
    else cur.end = new Date().toISOString();
    delete cur.pausedAt; delete cur.pauseMs;
    cur.volume = Math.round(volume); cur.setsDone = sets; cur.records = records;
    st.workouts.push(cur);
    if (cur.late) st.workouts.sort((a, b) => a.end.localeCompare(b.end));
    st.current = null;
    if (!cur.free && st.plan) {
      const p = program(st.plan.programId);
      // prochaine séance : la première pas encore faite de la semaine, sinon semaine suivante
      const done = doneIn(st.plan.programId, st.plan.cycle || 1, st.plan.week);
      const left = p.s.map((_, i) => i).filter(i => !done.has(i));
      if (left.length) st.plan.idx = left[0];
      else {
        st.plan.idx = 0; st.plan.week++;
        const blk = st.season?.blocks?.[st.season.cur || 0], blockEnd = blk && blk.programId === st.plan.programId ? blk.weeks : null;
        if (blockEnd && (st.plan.week > blockEnd || (st.plan.week > weeksOf(p) && blockEnd <= weeksOf(p)))) { if (!seasonAdvance(st)) { st.plan.week = 1; st.plan.cycle = (st.plan.cycle || 1) + 1; } cur.blockDone = true; }
        else if (st.plan.week > weeksOf(p)) { st.plan.week = 1; st.plan.cycle = (st.plan.cycle || 1) + 1; }
        if (st.plan.ancre && (st.plan.ancre.cycle || 1) !== (st.plan.cycle || 1)) st.plan.ancre = { lundi: lundiDe(addDaysIso(today(), 7)), week: st.plan.week, cycle: st.plan.cycle || 1 };
      }
    }
  });
  return cur;
}

// Séance rouverte depuis l'historique (même écran qu'en séance) : elle remplace l'ancienne version, sans faire avancer le programme
function replaceReopened(cur) {
  const id = cur.reopen, ses = JSON.parse(JSON.stringify(cur)); delete ses.reopen; delete ses.mirror;
  if (ses.durMin) { ses.start = new Date(new Date(ses.end).getTime() - ses.durMin * 6e4).toISOString(); delete ses.durMin; }
  const d = iso(new Date(ses.end));
  update(st => {
    const i = st.workouts.findIndex(x => x.id === id);
    if (i >= 0) st.workouts[i] = recomputeWorkout(ses); else st.workouts.push(recomputeWorkout(ses));
    st.workouts.sort((a, b) => a.end.localeCompare(b.end));
    // 1RM estimé du jour recalculé avec les séries corrigées
    ses.exercises.forEach(ex => {
      if (ex.bw || isAssisted(ex.name)) return;
      const best = Math.max(0, ...ex.sets.filter(s => s.done && s.type !== "W" && s.type !== "D" && s.kg && s.reps).map(s => e1rm(s.kg, s.reps, s.rpe ?? s.trpe)));
      const h = st.lifts[ex.name]; if (!h && !best) return;
      const l = (st.lifts[ex.name] = (h || []).filter(x => x.d !== d)); if (best) { l.push({ d, e1rm: Math.round(best * 10) / 10 }); l.sort((a, b) => a.d.localeCompare(b.d)); }
    });
    st.current = null;
  });
  return ses;
}

// Corriger une séance faite : séries, charges, date ; ou la supprimer
export function recomputeWorkout(w) {
  let volume = 0, sets = 0;
  w.exercises.forEach(ex => { const done = ex.sets.filter(s => s.done && s.type !== "W"); sets += done.length; done.forEach(s => { if (s.kg && ex.unit === "reps" && !isAssisted(ex.name)) volume += s.kg * s.reps; }); });
  w.volume = Math.round(volume); w.setsDone = sets; return w;
}
export function saveWorkout(w) { update(st => { const i = st.workouts.findIndex(x => x.id === w.id); if (i >= 0) st.workouts[i] = recomputeWorkout(w); st.workouts.sort((a, b) => a.end.localeCompare(b.end)); }); }
export function deleteWorkout(id) {
  update(st => {
    const w = st.workouts.find(x => x.id === id); if (!w) return;
    st.workouts = st.workouts.filter(x => x.id !== id);
    const d = iso(new Date(w.end));
    if (!st.workouts.some(x => iso(new Date(x.end)) === d)) w.exercises.forEach(ex => { const h = st.lifts[ex.name]; if (h) st.lifts[ex.name] = h.filter(x => x.d !== d || x.manual); });
    // la séance redevient à faire si elle était dans la semaine en cours
    if (!w.free && st.plan && w.programId === st.plan.programId && (w.cycle || 1) === (st.plan.cycle || 1) && w.week === st.plan.week) st.plan.idx = Math.min(st.plan.idx, w.idx);
  });
}

// Séances faites dans une semaine donnée du cycle (indices des séances du programme)
export function doneIn(programId, cycle, week) {
  return new Set(S().workouts.filter(w => !w.free && w.programId === programId && (w.cycle || 1) === cycle && w.week === week && w.idx != null).flatMap(w => w.idx2 != null ? [w.idx, w.idx2] : [w.idx]));
}
// Le cycle suit le calendrier : une séance loupée ne bloque pas dans une semaine passée.
// Repère (plan.ancre) : un lundi et la semaine du cycle qui lui correspond. Si le calendrier est en avance sur la
// semaine en cours, on passe à la bonne semaine (première séance pas encore faite). Après plus de 14 jours sans séance
// (reprise), on ne saute rien : le repère repart d'aujourd'hui.
const addDaysIso = (k, n) => { const d = new Date(k + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };
export const lundiDe = (k) => { const d = new Date(k + "T12:00:00"); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
export function semaineCalendrier(pl, t = today()) {
  const a = pl?.ancre || (pl?.startedAt && (pl.cycle || 1) === 1 ? { lundi: lundiDe(pl.startedAt), week: 1, cycle: 1 } : null);
  if (!a || (a.cycle || 1) !== (pl.cycle || 1)) return null;
  return a.week + Math.floor(Math.round((new Date(lundiDe(t) + "T12:00:00") - new Date(a.lundi + "T12:00:00")) / 864e5) / 7);
}
export function rattraperCalendrier(t = today()) {
  const pl = S().plan; if (!pl || S().current) return false;
  const p = program(pl.programId); if (!p) return false;
  const inactif = daysSinceLast() == null || daysSinceLast() > 14;
  const att = semaineCalendrier(pl, t);
  if (att == null || inactif || (pl.ancre && (pl.ancre.cycle || 1) !== (pl.cycle || 1))) {
    if (!pl.ancre || inactif || (pl.ancre.cycle || 1) !== (pl.cycle || 1)) update(st => { st.plan.ancre = { lundi: lundiDe(t), week: st.plan.week, cycle: st.plan.cycle || 1 }; });
    return false;
  }
  const cible = Math.min(weeksOf(p), att);
  if (cible <= pl.week) { if (!pl.ancre) update(st => { st.plan.ancre = { lundi: lundiDe(t), week: st.plan.week, cycle: st.plan.cycle || 1 }; }); return false; }
  update(st => {
    st.plan.week = cible;
    const done = doneIn(st.plan.programId, st.plan.cycle || 1, cible); const i = p.s.findIndex((_, k) => !done.has(k)); st.plan.idx = i < 0 ? 0 : i;
    st.plan.ancre = { lundi: lundiDe(t), week: cible, cycle: st.plan.cycle || 1 };
  });
  return true;
}
// Se placer dans le cycle : semaine et séance choisies
export function placeIn(week, idx = null) {
  update(st => { const p = program(st.plan.programId); st.plan.week = Math.max(1, Math.min(weeksOf(p), week)); st.plan.ancre = { lundi: lundiDe(today()), week: st.plan.week, cycle: st.plan.cycle || 1 };
    if (idx == null) { const done = doneIn(st.plan.programId, st.plan.cycle || 1, st.plan.week); idx = p.s.findIndex((_, i) => !done.has(i)); if (idx < 0) idx = 0; }
    st.plan.idx = idx; });
}

// ---------- Réglage de la surcharge progressive ----------
// Rythme global : facteur sur les charges calculées et sur le saut proposé quand c'est facile
export const PROG_PACE = { prudent: { f: .95, jump: .5, n: "Prudent" }, normal: { f: 1, jump: 1, n: "Normal" }, ambitieux: { f: 1.03, jump: 1.5, n: "Ambitieux" } };
export const pace = () => PROG_PACE[S().settings?.pace] || PROG_PACE.normal;
// Ajuster le 1RM estimé d'un exercice (toutes les charges futures suivent)
export function nudgeE1rm(name, deltaKg) {
  const cur = currentE1rm(name); if (!cur) return 0;
  const v = Math.max(1, Math.round((cur + deltaKg) * 10) / 10);
  update(st => { (st.lifts[name] = st.lifts[name] || []).push({ d: today(), e1rm: v, manual: true }); });
  return v;
}

// ---------- Semaine, agenda ----------
// Semaine type : S().schedule = { days: [{ on, time, dur, place } × 7] } ; sinon les jours du programme
export const schedule = () => S().schedule?.days?.length === 7 ? S().schedule : null;
export function weekLayout(p) {
  const out = []; let k = 0, days = schedule() ? schedule().days.map(d => d.on) : (p.days || []);
  days.forEach((on, i) => { if (on && k < p.s.length) { out.push({ dow: i, s: p.s[k], k }); k++; } });
  return out;
}
// Heure, durée et lieu d'une séance : réglage du jour, sinon la semaine type
export function slotOf(dateStr) {
  const d = schedule()?.days?.[dowOf(dateStr)] || {}, o = S().slots?.[dateStr] || {};
  return { time: o.time ?? d.time ?? null, dur: o.dur ?? d.dur ?? S().profile?.sessionMin ?? null, place: o.place ?? d.place ?? null, coach: !!o.coach };
}
export function setSlot(dateStr, fields) { update(st => { st.slots = st.slots || {}; st.slots[dateStr] = { ...(st.slots[dateStr] || {}), ...fields }; }); }
const iso = (d) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); };
export const dowOf = (dateStr) => (new Date(dateStr + "T12:00:00").getDay() + 6) % 7;
// Statut de chaque jour entre deux dates : fait, loupé, prévu (avec la séance prévue), déplacé
export function agenda(from, to) {
  const out = {}, pl = S().plan, p = pl && program(pl.programId);
  const moves = Object.fromEntries(Object.entries(S().moves || {}).filter(([a, b]) => a !== b)), skips = S().skips || {}; // un « déplacement » vers le même jour n'en est pas un
  const doneBy = {}; S().workouts.forEach(w => { const k = iso(new Date(w.end)); (doneBy[k] = doneBy[k] || []).push(w); });
  const lay = p ? weekLayout(p) : [];
  const t = today(), start = pl?.startedAt || t;
  const movedTo = {}; Object.entries(moves).forEach(([a, b]) => { movedTo[b] = a; });
  // séances futures : chaque semaine garde l'ordre du programme sur ses jours (A, B, C…), sans rattraper la semaine d'avant ;
  // une séance faite un autre jour ou un échange demandé intervertit les séances de la semaine
  const d0 = new Date(from + "T12:00:00"), d1 = new Date(to + "T12:00:00");
  const futureStart = doneBy[t] ? iso(new Date(Date.now() + 864e5)) : t;
  const futureMap = {}, orig = {}, idxOf = {};
  if (p) {
    const end = [to, ...Object.keys(moves)].sort().at(-1), sem = {};
    for (let d = new Date(futureStart + "T12:00:00"); iso(d) <= end; d.setDate(d.getDate() + 1)) {
      const k = iso(d), l = lundiDe(k), m = sem[l] = sem[l] || seancesSemaine(l, p, lay);
      if (m[k] != null && !skips[k]) { orig[k] = p.s[m[k] % p.s.length][0]; idxOf[k] = m[k]; }
    }
    Object.entries(orig).forEach(([k, t0]) => { if (!moves[k]) futureMap[k] = t0; });
    Object.entries(moves).forEach(([a, b]) => { if (b < futureStart || a === b) return;
      const t0 = orig[a] || (a < futureStart ? p.s[seancesSemaine(lundiDe(a), p, lay)[a] ?? 0]?.[0] : null); if (!t0) return;
      futureMap[b] = futureMap[b] && futureMap[b] !== t0 ? `${futureMap[b]} + ${t0}` : t0; if (idxOf[a] != null && !orig[b]) idxOf[b] = idxOf[a]; });
  }
  for (let d = new Date(d0); d <= d1; d.setDate(d.getDate() + 1)) {
    const k = iso(d), dow = dowOf(k);
    const plannedDay = p && lay.some(l => l.dow === dow);
    if (doneBy[k]) out[k] = { st: "done", title: doneBy[k].map(w => w.title).join(" + "), w: doneBy[k] };
    else if (k >= futureStart && futureMap[k]) out[k] = { st: "planned", title: futureMap[k], moved: !!movedTo[k], idx: idxOf[k] };
    else if (k < t && k >= start && ((plannedDay && !moves[k] && !skips[k]) || movedTo[k])) { const i = p ? seancesSemaine(lundiDe(k), p, lay)[k] : null; out[k] = { st: "missed", title: p?.s[(i ?? lay.find(l => l.dow === dow)?.k ?? 0) % p.s.length]?.[0] || "Séance" }; }
    else if (skips[k] && plannedDay) out[k] = { st: "rest", title: "Repos choisi" };
    if (moves[k]) out[k] = { ...(out[k] || {}), st: out[k]?.st === "done" ? "done" : "away", to: moves[k] };
    if (out[k] && out[k].st !== "done") Object.assign(out[k], slotOf(k));
  }
  return out;
}
// Séances de la semaine (lundi donné) : { date: indice de la séance } sur les jours d'entraînement.
// Base : l'ordre du programme sur les jours de la semaine type. Puis :
// 1) une séance faite un autre jour que le sien prend la place de celle de ce jour-là (échange naturel) ;
// 2) les échanges demandés (S().echanges[date] = indice) intervertissent deux jours de la semaine ;
// 3) une séance déjà faite cette semaine n'est pas reproposée : le jour reçoit une séance pas encore faite (sinon rien).
export function seancesSemaine(lundi, p = null, lay = null) {
  const pl = S().plan; p = p || (pl && program(pl.programId)); if (!p) return {}; lay = lay || weekLayout(p);
  const m = {}; lay.forEach(l => { m[addDaysIso(lundi, l.dow)] = l.k; });
  const fin = addDaysIso(lundi, 6), faites = [];
  (S().workouts || []).forEach(w => { if (w.free || w.idx == null || w.programId !== pl?.programId) return; const k = iso(new Date(w.end)); if (k < lundi || k > fin) return; faites.push([k, w.idx % p.s.length]); if (w.idx2 != null) faites.push([null, w.idx2 % p.s.length]); });
  const t = today();
  // l'autre jour n'est échangé que s'il est encore à venir : un jour passé (fait ou loupé) ne bouge plus
  const swap = (k, i) => { if (m[k] == null || m[k] === i) return; const autre = Object.keys(m).find(x => x !== k && m[x] === i && x >= t && !faites.some(f => f[0] === x)); if (autre) m[autre] = m[k]; m[k] = i; };
  faites.forEach(([k, i]) => { if (k && m[k] != null) swap(k, i); });
  Object.entries(S().echanges || {}).forEach(([k, i]) => { if (k >= lundi && k <= fin && k >= t) swap(k, +i); });
  const fait = new Set(faites.map(x => x[1]));
  Object.keys(m).sort().forEach(k => { if (k < t || faites.some(f => f[0] === k)) return; if (fait.has(m[k])) { const libre = p.s.map((_, i) => i).find(i => !fait.has(i) && !Object.entries(m).some(([x, j]) => x >= t && x !== k && j === i)); if (libre == null) delete m[k]; else m[k] = libre; } });
  return m;
}
// Intervertir : ce jour-là, faire telle séance (celle qui était prévue prend sa place dans la semaine)
export function echanger(k, i) { update(st => { const lim = addDaysIso(today(), -21); st.echanges = Object.fromEntries(Object.entries(st.echanges || {}).filter(([d]) => d >= lim && d !== k)); st.echanges[k] = i; }); }
// Séance à lancer : celle prévue aujourd'hui, sinon la prochaine prévue
function idxDuJour(pl) {
  try { const t = today(), ag = agenda(t, addDaysIso(t, 7)); const k = Object.keys(ag).sort().find(x => ag[x]?.st === "planned" && ag[x].idx != null); if (k) return ag[k].idx; } catch { }
  return pl.idx;
}
export function moveSession(from, to, time = null) {
  update(st => {
    st.moves = st.moves || {};
    Object.keys(st.moves).forEach(k => { if (st.moves[k] === from) { st.moves[k] = to; if (k === to) delete st.moves[k]; from = null; } }); // re-déplacer une séance déjà déplacée
    if (from) { if (from === to) delete st.moves[from]; else st.moves[from] = to; }
    if (time) { st.slots = st.slots || {}; st.slots[to] = { ...(st.slots[to] || {}), time }; }
  });
}
export function toggleSkip(day) { update(st => { st.skips = st.skips || {}; if (st.skips[day]) delete st.skips[day]; else st.skips[day] = true; }); }

export function workoutsThisWeek() {
  const now = new Date(), mon = new Date(now); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  return S().workouts.filter(w => new Date(w.end) >= mon);
}
export function activeWeeks(n = 8) {
  const out = []; const now = new Date(); now.setHours(0, 0, 0, 0);
  const mon = new Date(now); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  for (let i = n - 1; i >= 0; i--) {
    const a = new Date(mon); a.setDate(a.getDate() - 7 * i); const b = new Date(a); b.setDate(b.getDate() + 7);
    const ws = S().workouts.filter(w => { const t = new Date(w.end); return t >= a && t < b; });
    out.push({ start: a, count: ws.length, volume: ws.reduce((x, w) => x + (w.volume || 0), 0), sets: ws.reduce((x, w) => x + (w.setsDone || 0), 0) });
  }
  return out;
}
export function streakWeeks() {
  const w = activeWeeks(52); let n = 0;
  for (let i = w.length - 1; i >= 0; i--) { if (w[i].count > 0) n++; else if (i === w.length - 1) continue; else break; }
  return n;
}

// ---------- Volume et muscles ----------
export const MUSCLES = ["Pecs", "Dos-largeur", "Dos-épaisseur", "Épaules-avant", "Épaules-latéral", "Épaules-arrière", "Trapèzes", "Biceps", "Triceps", "Avant-bras", "Abdos", "Lombaires", "Quadriceps", "Ischios", "Fessiers", "Adducteurs", "Mollets", "Cou", "Mobilité", "Cardio"];
export const EQUIP = ["Barre", "Haltères", "Machine", "Poulie", "Poids de corps", "Lest", "Kettlebell", "Élastique", "Smith", "Anneaux", "Landmine", "Trap bar", "Autre"];
export const equipOf = (name) => exInfo(name)?.eq || "Autre";
export function musclesOf(name) {
  const x = exInfo(name); if (x?.mus?.length) return x.mus;
  const r = LIB?.BASE?.find(x => x[0] === name);
  if (r) return [r[1], r[2], r[3]].filter(Boolean);
  const F = FICHES?.ex?.[name]; return F ? [(FICHES.fam[F.fam]?.nom || F.fam).split("(")[0].trim()] : ["Autre"];
}
// Séries effectives par muscle (principal = 1, secondaires = 0,5) et tonnage, sur une période
export function volumeStats(fromDate, toDate = today()) {
  const byMuscle = {}, byExercise = {}, sessions = [];
  S().workouts.forEach(w => {
    const k = iso(new Date(w.end)); if (k < fromDate || k > toDate) return;
    let ton = 0, n = 0;
    w.exercises.forEach(ex => {
      const done = ex.sets.filter(s => s.done && s.type !== "W"); if (!done.length) return;
      const t = done.reduce((a, s) => a + (ex.unit === "reps" && s.kg && !isAssisted(ex.name) ? s.kg * s.reps : 0), 0);
      ton += t; n += done.length;
      const e = byExercise[ex.name] = byExercise[ex.name] || { sets: 0, ton: 0 }; e.sets += done.length; e.ton += t;
      musclesOf(ex.name).forEach((m, i) => { const v = byMuscle[m] = byMuscle[m] || { sets: 0, ton: 0 }; v.sets += done.length * (i === 0 ? 1 : .5); v.ton += i === 0 ? t : 0; });
    });
    sessions.push({ d: k, title: w.title, ton: Math.round(ton), sets: n });
  });
  return { byMuscle, byExercise, sessions };
}
export function monthlyVolume(n = 6) {
  const out = [], now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const a = new Date(now.getFullYear(), now.getMonth() - i, 1), b = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const ws = S().workouts.filter(w => { const t = new Date(w.end); return t >= a && t < b; });
    out.push({ label: a.toLocaleDateString("fr-FR", { month: "short" }), volume: ws.reduce((x, w) => x + (w.volume || 0), 0), count: ws.length });
  }
  return out;
}

// ---------- Alertes de blessure ----------
const PAIN_WORDS = /douleur|mal |mal$|gêne|gene|bless|tendin|pincement|craqu|lombaire|sciatique/i;
export function injuryAlerts(days = 21) {
  const since = Date.now() - days * 864e5, out = [];
  S().workouts.forEach(w => {
    if (new Date(w.end) < since) return;
    w.exercises.forEach(ex => {
      const pain = ex.sets.filter(s => s.pain || PAIN_WORDS.test(s.note || ""));
      if (pain.length || PAIN_WORDS.test(ex.myNote || "")) out.push({ name: ex.name, date: w.end, note: ex.myNote || pain.map(s => s.note).filter(Boolean).join(" · ") || "Douleur signalée" });
    });
  });
  const byName = {}; out.forEach(a => { (byName[a.name] = byName[a.name] || []).push(a); });
  // Alertes traitées (questionnaire) : rangées sauf nouvelle douleur notée après, ou verdict sérieux
  const tri = S().painTriage || {};
  return Object.entries(byName).map(([name, list]) => { list.sort((a, b) => a.date.localeCompare(b.date)); return { name, count: list.length, last: list.at(-1), triage: tri[name] || null }; })
    .filter(a => DL.aAfficher(a.last.date, a.triage));
}

// ---------- Objectif : nombre de cycles ----------
export function cyclesToGoal(current, target, level = "regular") {
  if (!current || !target || target <= current) return { cycles: 0, months: 0, rate: 0 };
  const rate = { beginner: .1, comeback: .1, regular: .05, advanced: .025 }[level] ?? .05; // gain par cycle de 12 semaines
  const cycles = Math.ceil(Math.log(target / current) / Math.log(1 + rate));
  return { cycles, months: cycles * 3, rate };
}

// ---------- Vue du cycle ----------
export function cycleOverview(p) {
  const weeks = weeksOf(p), kinds = [...new Set(p.s.flatMap(s => s[2].map(r => r[1])))];
  const rows = [], v2 = p.s.some(s => s[2].some(r => r[5]?.sets));
  for (let w = 1; w <= weeks; w++) rows.push({ w, phase: phaseOf(p, w), schemes: Object.fromEntries(kinds.map(k => { const r = p.s.flatMap(s => s[2]).find(r => r[1] === k); return [k, v2 && r ? schemeFor(p, r, w) : p.custom ? "selon le plan" : schemeFor(p, [null, k], w)]; })) });
  return { weeks, kinds, rows };
}

// ---------- Exercices : remplacements, fiches ----------
export function alternatives(name) {
  const F = FICHES, fam = F?.ex?.[name]?.fam, m0 = musclesOf(name)[0];
  const same = fam ? Object.keys(F.ex).filter(n => n !== name && F.ex[n].fam === fam) : [];
  const near = allExercises().filter(n => n !== name && !same.includes(n) && musclesOf(n)[0] === m0);
  return [...same, ...near];
}
export function ficheOf(name) {
  const F = FICHES; const ex = F?.ex?.[name] || extra.exercises[name] || (S().customExercises || []).find(x => x.n === name); if (!ex) return null;
  const fam = F?.fam?.[ex.fam] || {};
  return { name, ...ex, fam, svg: F?.svg?.[fam.schema] || F?.svg?.[ex.fam] || null, video: videoOf(name) };
}
export function allExercises() { return [...new Set([...Object.keys(FICHES?.ex || {}), ...Object.keys(extra.exercises), ...(S().customExercises || []).map(x => x.n)])].sort((a, b) => a.localeCompare(b, "fr")); }
export const isCustomExercise = (name) => !FICHES?.ex?.[name] && !extra.exercises[name] && (S().customExercises || []).some(x => x.n === name);

// ---------- Saison : macrocycle d'un an en blocs ----------
// S().season = { start: "YYYY-MM-DD", cur: 0, blocks: [{ id, programId, weeks, focus }] }
export const FOCUS = { force: ["Force", "#B4491A"], hyper: ["Hypertrophie", "#C98A2B"], power: ["Puissance", "#8F3510"], deload: ["Allègement", "#7C8B6A"], test: ["Test / compétition", "#5B2A86"], reprise: ["Reprise", "#2F6F8F"], perso: ["Bloc perso", "#6E5A4E"] };
const addD = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return today(d); };
export function seasonBlocks() {
  const se = S().season; if (!se?.blocks?.length) return [];
  let d = se.start;
  return se.blocks.map((b, i) => { const p = program(b.programId), from = d, to = addD(d, b.weeks * 7 - 1); d = addD(d, b.weeks * 7); return { ...b, i, p, from, to, cur: i === (se.cur || 0) }; });
}
// Fin de bloc : on passe au programme du bloc suivant
export function seasonAdvance(st) {
  const se = st.season; if (!se?.blocks?.length) return false;
  const i = se.cur || 0, nb = se.blocks[i + 1]; if (!nb) return false;
  se.cur = i + 1; st.plan = { programId: nb.programId, startedAt: today(), week: 1, idx: 0, cycle: 1 }; return true;
}

// ---------- Objectifs de performance ----------
// S().goals = [{ id, name, kg, reps, date, start, created }]
export function goalTarget(g) { return e1rm(g.kg, g.reps || 1, 10); }
export function liftRate(name, weeks = 8) {
  const h = (S().lifts[name] || []).filter(x => new Date(x.d) >= new Date(Date.now() - weeks * 7 * 864e5));
  if (h.length < 3) return null;
  const xs = h.map(x => new Date(x.d).getTime() / (7 * 864e5)), ys = h.map(x => x.e1rm), n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  const num = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0), den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return den ? num / den : null; // kg de 1RM estimé par semaine
}
export function goalStatus(g) {
  const cur = currentE1rm(g.name) || g.start || 0, tgt = goalTarget(g), start = g.start || cur;
  const weeksLeft = Math.max(.5, (new Date(g.date + "T12:00:00") - Date.now()) / (7 * 864e5));
  const need = (tgt - cur) / weeksLeft, rate = liftRate(g.name);
  const total = Math.max(1, (new Date(g.date + "T12:00:00") - new Date(g.created + "T12:00:00")) / (7 * 864e5));
  const elapsed = Math.max(0, (Date.now() - new Date(g.created + "T12:00:00")) / (7 * 864e5));
  const traj = start + (tgt - start) * Math.min(1, elapsed / total);
  const pct = tgt > start ? Math.max(0, Math.min(1, (cur - start) / (tgt - start))) : 1;
  const eta = rate && rate > 0 && tgt > cur ? Math.ceil((tgt - cur) / rate) : null;
  return { cur, tgt, start, need, rate, traj, pct, eta, weeksLeft, done: cur >= tgt, ahead: cur >= traj };
}
// L'objectif dicte le saut de charge : le saut proposé couvre au moins le rythme nécessaire
export function goalFor(name) { return (S().goals || []).find(g => g.name === name && g.date >= today()) || null; }
