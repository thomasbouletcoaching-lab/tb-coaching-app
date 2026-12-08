// Plan de progression, côté téléphone du membre : lit le plan posé par le coach (S().coachSettings.progression),
// le poids de la semaine et les ajustements choisis par le membre (S().progression), et donne la cible du jour.
// Les calculs sont dans progression.js (pur, testé).
import * as P from "./progression.js";
import { S, update, today } from "./store.js";

export const planProg = (st = S()) => { const pr = st.coachSettings?.progression; return P.actif(pr) ? pr : null; };
// Repli quand le coach n'a pas fixé de date : début du programme envoyé, sinon le jour où le plan a été reçu
export const repliDebut = (st = S()) => st.progression?.vu || st.plan?.startedAt || today();
export const ajustements = (st = S()) => st.progression?.ajust || [];
export const ajustTotal = (st = S()) => ajustements(st).reduce((a, x) => ({ kcal: a.kcal + (+x.kcal || 0), pas: a.pas + (+x.pas || 0) }), { kcal: 0, pas: 0 });

// Cible du jour (null sans plan) ; protDefaut / lipDefaut : valeurs du calcul habituel si le coach n'en fixe pas
export function cibleDuJour(date = today(), { protDefaut = null, lipDefaut = null, st = S() } = {}) {
  const pr = planProg(st); if (!pr) return null;
  const poids = P.poidsReference(st.daily, date, st.profile?.weight), aj = ajustTotal(st);
  return P.cible(pr, { date, poids, repli: repliDebut(st), ajustKcal: aj.kcal, ajustPas: aj.pas, protDefaut, lipDefaut });
}
// Objectif de pas : celui du plan s'il y en a un, sinon celui du profil
export function objectifPas(date = today()) { return cibleDuJour(date)?.pas || S().profile?.stepsGoal || 8000; }

// À la réception d'un plan : retient le jour, pour caler le début quand le coach n'a pas fixé de date
export function noterReception() {
  const st = S();
  if (!planProg(st)) return;
  const sig = JSON.stringify([st.coachSettings.progression.debut || null, (st.coachSettings.progression.phases || []).length]);
  if (st.progression?.vu && st.progression?.sig === sig) return;
  update(s => { s.progression = { ...(s.progression || {}), vu: s.progression?.vu || s.plan?.startedAt || today(), sig }; });
}
// Le membre applique (ou retire) un ajustement conseillé par le verdict du lundi
export function appliquer(action, motif) {
  update(s => { const p = s.progression || (s.progression = {}); p.ajust = [...(p.ajust || []), { d: today(), kcal: action.kcal || 0, pas: action.pas || 0, motif: motif || "" }].slice(-12); });
}
export function annulerDernier() { update(s => { if (s.progression?.ajust?.length) s.progression.ajust.pop(); }); }
