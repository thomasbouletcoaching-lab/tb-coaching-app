// Tests du plan de progression (cycles, paliers de calories, verdict du lundi) : node --test tests/progression.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../js/progression.js";

const plan = () => ({ ...P.MODELE(), debut: "2026-12-14", plancher: 1900, prot: 180, lip: 70, pas: 8000, ajust: { min: 0.7, max: 1.5, pas: 150, semainesMin: 2 } });

test("position : 4 semaines d'attaque puis 1 de respiration, en boucle depuis le lundi de départ", () => {
  const pr = plan();
  const p1 = P.position(pr, "2026-12-14");
  assert.equal(p1.semaine, 1); assert.equal(p1.cycle, 1); assert.equal(p1.phase.nom, "Attaque"); assert.equal(p1.semPhase, 1); assert.equal(p1.finPhase, "2027-01-10");
  const p5 = P.position(pr, "2027-01-13");
  assert.equal(p5.semaine, 5); assert.equal(p5.phase.nom, "Respiration"); assert.equal(p5.semPhase, 1); assert.equal(p5.suivante.nom, "Attaque");
  const p6 = P.position(pr, "2027-01-18");
  assert.equal(p6.cycle, 2); assert.equal(p6.semCycle, 1); assert.equal(p6.phase.nom, "Attaque");
  const av = P.position(pr, "2026-12-10");
  assert.equal(av.avant, true); assert.equal(av.joursAvant, 4);
});

test("position : sans date du coach, le plan part du lundi de la date de repli", () => {
  const pr = { ...plan(), debut: null };
  assert.equal(P.position(pr, "2026-12-16", "2026-12-16").debut, "2026-12-14");
});

test("paliers : la cible baisse avec le poids et suit la phase", () => {
  const pr = plan();
  assert.equal(P.cible(pr, { date: "2026-12-15", poids: 130 }).kcal, 2300);
  assert.equal(P.cible(pr, { date: "2026-12-15", poids: 119.9 }).kcal, 2200);
  assert.equal(P.cible(pr, { date: "2026-12-15", poids: 104.9 }).kcal, 2100);
  assert.equal(P.cible(pr, { date: "2026-12-15", poids: 95 }).kcal, 2000);
  assert.equal(P.cible(pr, { date: "2027-01-13", poids: 125 }).kcal, 2800);
  assert.equal(P.libellePalier(pr, 0), "120 kg et plus");
  assert.equal(P.libellePalier(pr, 1), "De 110 à 120 kg");
  assert.equal(P.libellePalier(pr, 3), "Moins de 100 kg");
});

test("cible : macros, pas, ajustement du membre et plancher", () => {
  const pr = plan();
  const c = P.cible(pr, { date: "2026-12-15", poids: 130, ajustKcal: -150, ajustPas: 2000 });
  assert.equal(c.kcal, 2150); assert.equal(c.prot, 180); assert.equal(c.lip, 70); assert.equal(c.carbs, Math.round((2150 - 720 - 630) / 4)); assert.equal(c.pas, 10000);
  const bas = P.cible(pr, { date: "2026-12-15", poids: 95, ajustKcal: -300 });
  assert.equal(bas.kcal, 1900); assert.equal(bas.auPlancher, true);
});

test("paliers en texte : aller-retour", () => {
  const pr = plan();
  const txt = P.paliersVersTexte(pr);
  assert.match(txt.split("\n")[0], /^120 \| 2300 \| 2800/);
  const back = P.texteVersPaliers("100 | 2100 | 2600 | ½ poing en moins\n120 | 2300 | 2800\nn'importe quoi\n0 | 2000", 2);
  assert.deepEqual(back.map(p => p.min), [120, 100, 0]);
  assert.deepEqual(back[2].kcal, [2000, 2000]);
  assert.equal(back[1].note, "½ poing en moins");
});

const pesees = (debut, semaines) => { const d = {}; semaines.forEach((moy, k) => { for (let i = 0; i < 7; i++) d[P.addDays(debut, 7 * k + i)] = { weight: moy + (i % 2 ? 0.2 : -0.2) }; }); return d; };

test("verdict : attente, rythme normal, trop lent, respiration", () => {
  const pr = plan();
  assert.equal(P.verdict(pr, { daily: {}, date: "2026-12-28" }).id, "attente");
  assert.equal(P.verdict(pr, { daily: pesees("2026-12-14", [130, 129]), date: "2026-12-28" }).id, "normal");
  const lent = P.verdict(pr, { daily: pesees("2026-12-14", [130, 129.8, 129.6]), date: "2027-01-04" });
  assert.equal(lent.id, "lent"); assert.equal(lent.action.kcal, -150);
  assert.equal(P.verdict(pr, { daily: pesees("2026-12-14", [130, 129, 128, 127, 127.4]), date: "2027-01-18" }).id, "respiration");
  assert.equal(P.verdict(pr, { daily: pesees("2026-12-14", [130, 130.5, 131]), date: "2027-01-04" }).id, "reprise");
});

test("rythme moyen et projection vers l'objectif", () => {
  const daily = pesees("2026-12-14", [130, 129, 128, 127]);
  const r = P.rythmeMoyen(daily, "2027-01-10");
  assert.equal(r, 1);
  const pj = P.projection({ poidsObjectif: 90 }, { poids: 127, rythme: r, date: "2027-01-10" });
  assert.equal(pj.semaines, 37);
  assert.equal(P.projection({ poidsObjectif: 90 }, { poids: 89, rythme: 1, date: "2027-01-10" }), null);
});
