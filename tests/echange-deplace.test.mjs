// Échange de séance sur un jour reçu par déplacement (bug : « bas du corps » rebasculait sur « haut du corps »)
import test from "node:test";
import assert from "node:assert/strict";
globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
globalThis.document = { documentElement: { dataset: {} } };
const E = await import("../js/engine.js");
const { update, today } = await import("../js/store.js");
const addD = (k, n) => { const d = new Date(k + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

test("l'échange demandé s'applique au jour où la séance a été déplacée", () => {
  const t = today(), lundi = E.lundiDe(addD(t, 7)), mardi = addD(lundi, 1);
  const mk = (n) => [n, "x", [["Squat barre", "F", "", null, null, { sets: [{ t: "N", lo: 8, hi: 8, kg: null, pct: 70, rpe: 8, tech: [] }], prog: { ...E.DEF_PROG } }]]];
  update(st => {
    st.customPrograms = [{ id: "tp", name: "T", weeks: 8, custom: true, days: [1, 0, 0, 0, 0, 0, 0], s: [mk("Haut"), mk("Bas")] }];
    st.plan = { programId: "tp", week: 1, cycle: 1, idx: 0, startedAt: addD(t, -3), ancre: { week: 1, cycle: 1, lundi: E.lundiDe(t) } };
    st.moves = { [lundi]: mardi }; st.echanges = {}; st.workouts = [];
  });
  assert.equal(E.agenda(mardi, mardi)[mardi].title, "Haut");
  E.echanger(mardi, 1);
  const a = E.agenda(mardi, mardi)[mardi];
  assert.equal(a.title, "Bas"); assert.equal(a.idx, 1);
});
