// Plan de progression : côté membre, la page « Mon plan » (phase du cycle, cible du jour, verdict du lundi, consignes)
// et la carte de l'accueil ; côté coach, l'éditeur du plan d'un membre (route member-progression/<id>).
// Le plan voyage dans les réglages du coach (cxs_coach_settings.data.progression) : aucune table en plus.
import * as P from "../progression.js";
import { planProg, cibleDuJour, repliDebut, ajustements, appliquer, annulerDernier, noterReception } from "../progression-etat.js";
import { S, today } from "../store.js";
import { $app, esc, toast, routes, actions, forms, header, R, go, isCoach, cloud, fr, fmtDate, rerender, I, tabbar } from "../core.js";

const jour = (d, o = { day: "numeric", month: "long" }) => fmtDate(d, o);
const kg = (n) => n == null ? "–" : fr(n, 1);

// Texte libre du coach : paragraphes, listes « - », titres « ### », tableaux « a | b | c » (1re ligne = en-tête), **gras**
export function texteRiche(t) {
  const inl = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  return String(t || "").replace(/\r/g, "").split(/\n\s*\n/).map(bl => {
    const L = bl.split("\n").map(x => x.trimEnd()).filter(x => x.trim());
    if (!L.length) return "";
    if (L.length === 1 && /^#{1,3} /.test(L[0])) return `<b class="small mt12" style="display:block">${inl(L[0].replace(/^#+ /, ""))}</b>`;
    if (L.every(x => /^\s*[-•] /.test(x))) return `<ul class="small" style="margin:6px 0;padding-left:18px">${L.map(x => `<li>${inl(x.replace(/^\s*[-•] /, ""))}</li>`).join("")}</ul>`;
    if (L.length > 1 && L.every(x => x.includes("|"))) {
      const rows = L.filter(x => !/^\s*\|?\s*-{3,}/.test(x)).map(x => x.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map(c => c.trim()));
      return `<div class="kb" style="overflow-x:auto"><table><thead><tr>${rows[0].map(c => `<th class="xs">${inl(c)}</th>`).join("")}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td class="xs">${inl(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    }
    return `<p class="small" style="margin:6px 0;white-space:pre-line">${L.map(inl).join("\n")}</p>`;
  }).join("");
}

// Barre du cycle : un segment par semaine, coloré selon la phase, la semaine en cours marquée
function barreCycle(pr, pos) {
  const segs = []; pr.phases.forEach((ph, i) => { for (let k = 0; k < Math.round(+ph.semaines || 0); k++) segs.push({ i, ph }); });
  return `<div class="pg-cycle mt12">${segs.map((s, k) => `<span class="${s.ph.type === "respiration" ? "re" : ""} ${k + 1 < pos.semCycle ? "fait" : k + 1 === pos.semCycle ? "now" : ""}" title="${esc(s.ph.nom)}"></span>`).join("")}</div>
    <div class="row between xs mt4" style="opacity:.9">${pr.phases.map(ph => `<span>${esc(ph.nom)} · ${ph.semaines} sem.</span>`).join("")}</div>`;
}

// ---------- Accueil du membre ----------
export function progressionCard(t = today()) {
  if (isCoach()) return "";
  const pr = planProg(); if (!pr) return "";
  noterReception();
  const c = cibleDuJour(t); if (!c) return "";
  if (c.avant) return `<button class="card tap mt12" data-a="go" data-r="progression" style="width:100%;text-align:left"><div class="lbl">📈 Mon plan de progression</div><b class="h3">Démarre ${c.joursAvant === 1 ? "demain" : "le " + jour(c.debut, { weekday: "long", day: "numeric", month: "long" })}</b><div class="xs muted mt4">Touche pour lire ton plan et les consignes de Thomas.</div></button>`;
  const v = P.verdict(pr, { daily: S().daily, date: t, repli: repliDebut() }), lundi = new Date(t + "T12:00:00").getDay() === 1;
  const alerte = v && ["lent", "rapide", "reprise"].includes(v.id) && !(S().progression?.ajust || []).some(a => a.d >= P.lundiDe(t));
  return `<button class="card grad tap mt12" data-a="go" data-r="progression" style="width:100%;text-align:left">
    <div class="xs" style="opacity:.85">📈 MON PLAN · CYCLE ${c.cycle} · SEMAINE ${c.semPhase}/${c.semainesPhase} ${esc(c.phase.nom.toUpperCase())}</div>
    <div class="row between mt4" style="align-items:flex-end"><b class="h3">${esc(c.phase.nom)}</b><span class="xs" style="opacity:.9">jusqu'au ${jour(c.finPhase, { day: "numeric", month: "short" })}</span></div>
    <div class="xs mt4" style="opacity:.95"><b>${fr(c.kcal)} kcal</b>${c.prot ? ` · ${fr(c.prot)} g de protéines` : ""}${c.pas ? ` · ${fr(c.pas)} pas` : ""}</div>
    ${c.phase.note ? `<div class="xs mt4" style="opacity:.9">${esc(c.phase.note)}</div>` : ""}
    ${alerte || (lundi && v?.id === "normal") ? `<div class="xs mt8" style="background:rgba(255,255,255,.18);border-radius:8px;padding:6px 8px">${alerte ? "⚠️" : "✅"} ${esc(v.titre)}${alerte ? " · touche pour ajuster" : ""}</div>` : ""}</button>`;
}

// ---------- Page « Mon plan » ----------
routes.progression = () => {
  const pr = planProg(), t = today();
  if (!pr) { $app.innerHTML = header("Mon plan de progression", "", { back: "home" }) + `<main class="page"><p class="empty">Thomas n'a pas encore posé de plan de progression pour toi.</p></main>${tabbar("home")}`; return; }
  noterReception();
  const c = cibleDuJour(t), daily = S().daily || {}, repli = repliDebut();
  if (!c) { $app.innerHTML = header("Mon plan de progression", "", { back: "home" }) + `<main class="page"><p class="empty">Ton plan est en cours de préparation.</p></main>${tabbar("home")}`; return; }
  const poids = P.poidsReference(daily, t, S().profile?.weight), dep = +pr.poidsDepart || null, obj = +pr.poidsObjectif || null;
  const rythme = P.rythmeMoyen(daily, t), pj = obj ? P.projection(pr, { poids, rythme, date: t }) : null;
  const v = c && !c.avant ? P.verdict(pr, { daily, date: t, repli }) : null, aj = ajustements();
  const head = c.avant
    ? `<div class="card grad"><div class="xs" style="opacity:.85">📈 ${esc((pr.titre || "Mon plan").toUpperCase())}</div><b class="h2 mt4" style="display:block">Démarre le ${jour(c.debut, { weekday: "long", day: "numeric", month: "long" })}</b><div class="xs mt4" style="opacity:.9">D'ici là, lis les consignes plus bas et prépare tes courses.</div></div>`
    : `<div class="card grad"><div class="xs" style="opacity:.85">📈 ${esc((pr.titre || "Mon plan").toUpperCase())} · CYCLE ${c.cycle}</div>
      <b class="h2 mt4" style="display:block">${esc(c.phase.nom)} · semaine ${c.semPhase}/${c.semainesPhase}</b>
      <div class="xs mt4" style="opacity:.9">Jusqu'au ${jour(c.finPhase, { weekday: "long", day: "numeric", month: "long" })}, puis ${esc(c.suivante?.nom || "")}</div>
      ${barreCycle(pr, c)}
      ${c.phase.note ? `<p class="small mt12" style="margin-bottom:0">${esc(c.phase.note)}</p>` : ""}</div>`;
  const auj = c.avant ? "" : `<h2 class="sec">🎯 Aujourd'hui</h2><div class="card"><div class="stat3"><div><b>${fr(c.kcal)}</b><span>kcal</span></div><div><b>${c.prot != null ? fr(c.prot) + " g" : "–"}</b><span>protéines</span></div><div><b>${c.pas ? fr(c.pas) : "–"}</b><span>pas</span></div></div>
    <p class="xs muted mt8" style="margin-bottom:0">Palier ${esc(P.libellePalier(pr, c.palier).toLowerCase())} (moyenne de ton poids sur 7 jours : ${kg(poids)} kg)${c.lip != null ? ` · ${fr(c.lip)} g de lipides · ${fr(c.carbs)} g de glucides` : ""}.${c.auPlancher ? ` Tu es au plancher de ${fr(pr.plancher)} kcal : on ne descend pas plus bas.` : ""}${c.palierNote ? `<br>${esc(c.palierNote)}` : ""}</p>
    ${c.cardio ? `<p class="small mt8" style="margin-bottom:0">🏃 ${esc(c.cardio)}</p>` : ""}</div>`;
  const objectif = dep || obj ? `<h2 class="sec">⚖️ Mon objectif</h2><div class="card"><div class="stat3"><div><b>${kg(dep)}</b><span>départ</span></div><div><b>${kg(poids)}</b><span>aujourd'hui</span></div><div><b>${kg(obj)}</b><span>objectif${pr.dateObjectif ? " · " + jour(pr.dateObjectif, { month: "short", year: "numeric" }) : ""}</span></div></div>
    ${dep && obj && poids ? `<div class="gauge mt12"><i style="width:${Math.max(0, Math.min(100, Math.round((dep - poids) / (dep - obj) * 100)))}%"></i></div><p class="xs muted mt4" style="margin-bottom:0">${poids <= obj ? "🎉 Objectif atteint !" : `${kg(Math.max(0, dep - poids))} kg perdus · encore ${kg(poids - obj)} kg`}${rythme > 0 ? ` · rythme moyen ${kg(rythme)} kg/semaine` : ""}${pj ? ` · arrivée estimée ${jour(pj.date, { month: "long", year: "numeric" })}` : ""}</p>` : ""}</div>` : "";
  const ver = v ? `<h2 class="sec">📅 Le point du lundi</h2><div class="card ${["lent", "rapide", "reprise"].includes(v.id) ? "hl" : ""}"><b class="small">${v.id === "normal" ? "✅" : v.id === "attente" || v.id === "respiration" ? "ℹ️" : "⚠️"} ${esc(v.titre)}</b><p class="small mt4" style="margin-bottom:0">${esc(v.texte)}</p>
    ${v.pertes?.length ? `<div class="kb mt8"><table><thead><tr><th class="xs">Semaine du</th><th class="xs">Moyenne</th><th class="xs">Écart</th></tr></thead><tbody>${v.pertes.slice(-4).reverse().map(p => `<tr><td class="xs">${jour(p.lundi, { day: "numeric", month: "short" })} · ${esc(p.phase)}</td><td class="xs">${kg(p.moy)} kg</td><td class="xs">${p.perte > 0 ? "−" + kg(p.perte) : "+" + kg(-p.perte)} kg</td></tr>`).join("")}</tbody></table></div>` : ""}
    ${v.action ? `<div class="row mt8" style="gap:8px">${v.action.kcal ? `<button class="btn btn-red btn-sm grow" data-a="prog-aj" data-k="${v.action.kcal}" data-m="${esc(v.titre)}">${v.action.kcal > 0 ? "+" : "−"}${Math.abs(v.action.kcal)} kcal</button>` : ""}${v.action.pas ? `<button class="btn btn-line btn-sm grow" data-a="prog-aj" data-pas="${v.action.pas}" data-m="${esc(v.titre)}">+${fr(v.action.pas)} pas / jour</button>` : ""}</div>` : ""}
    <p class="xs muted mt8" style="margin-bottom:0">Pèse-toi chaque matin, au réveil, après les toilettes. Seule la moyenne de la semaine compte.</p></div>` : "";
  const ajs = aj.length ? `<div class="card mt8"><b class="small">Mes ajustements</b>${aj.map(a => `<div class="li"><span class="grow xs">${jour(a.d, { day: "numeric", month: "short" })} · ${a.kcal ? `${a.kcal > 0 ? "+" : "−"}${Math.abs(a.kcal)} kcal` : ""}${a.kcal && a.pas ? " · " : ""}${a.pas ? `+${fr(a.pas)} pas` : ""}</span></div>`).join("")}<button class="link xs mt4" data-a="prog-aj-undo">Annuler le dernier</button></div>` : "";
  const cycle = `<h2 class="sec">🔁 Le cycle</h2><div class="list">${pr.phases.map((ph, i) => `<div class="li" style="align-items:flex-start"><span class="grow small"><b>${esc(ph.nom)}</b> <span class="xs muted">· ${ph.semaines} semaine${ph.semaines > 1 ? "s" : ""}</span>${ph.note ? `<br><span class="xs muted">${esc(ph.note)}</span>` : ""}</span>${!c.avant && i === c.phaseIdx ? `<span class="tag r">en cours</span>` : ""}</div>`).join("")}</div>
    <div class="kb mt8" style="overflow-x:auto"><table><thead><tr><th class="xs">Ton poids</th>${pr.phases.map(ph => `<th class="xs">${esc(ph.nom)}</th>`).join("")}<th class="xs">Comment</th></tr></thead><tbody>${pr.paliers.map((p, i) => `<tr ${!c.avant && i === c.palier ? `style="background:var(--tint)"` : ""}><td class="xs"><b>${esc(P.libellePalier(pr, i))}</b></td>${pr.phases.map((_, k) => `<td class="xs">${p.kcal?.[k] != null ? fr(p.kcal[k]) : "–"}</td>`).join("")}<td class="xs">${esc(p.note || "")}</td></tr>`).join("")}</tbody></table></div>
    <p class="xs muted mt4">kcal par jour. ${pr.plancher ? `Jamais en dessous de ${fr(pr.plancher)} kcal.` : ""}${pr.prot ? ` Protéines : ${fr(pr.prot)} g par jour.` : ""}</p>`;
  const secs = (pr.sections || []).filter(s => s.titre || s.texte).map((s, i) => `<details class="card mt8 plis" ${i === 0 ? "open" : ""}><summary><b class="small">${esc(s.titre || "Consignes")}</b></summary><div class="mt8">${texteRiche(s.texte)}</div></details>`).join("");
  $app.innerHTML = header("Mon plan de progression", "Écrit par Thomas", { back: "home" }) + `<main class="page" style="padding-bottom:110px">${head}${auj}${objectif}${ver}${ajs}${cycle}${secs ? `<h2 class="sec">📘 Les consignes de Thomas</h2>${secs}` : ""}</main>${tabbar("home")}`;
};
actions["prog-aj"] = (b, d) => {
  const kcal = +d.k || 0, pas = +d.pas || 0;
  if (!confirm(kcal ? `Appliquer ${kcal > 0 ? "+" : "−"}${Math.abs(kcal)} kcal par jour à partir d'aujourd'hui ?` : `Ajouter ${fr(pas)} pas à ton objectif quotidien ?`)) return;
  appliquer({ kcal, pas }, d.m); toast("Ajustement appliqué : ta cible du jour est à jour"); rerender();
};
actions["prog-aj-undo"] = () => { annulerDernier(); toast("Dernier ajustement annulé"); rerender(); };

// ---------- Côté coach : éditeur du plan d'un membre ----------
let ED = null; // { id, nom, settings, pr }
const ligne = (l, inner) => `<label class="field" style="min-width:0"><span>${l}</span>${inner}</label>`;
const inp = (n, v, ex = "") => `<input name="${n}" value="${esc(v ?? "")}" ${ex}>`;

export function resumeCoach(pr, D = {}) {
  if (!P.actif(pr)) return `<p class="xs muted mt4">Phases (attaque, respiration…), calories qui baissent avec son poids, pas, cardio et consignes : il voit sa phase et sa cible du jour sur son accueil.</p>`;
  const repli = D.progression?.vu || D.plan?.startedAt || today();
  const poids = P.poidsReference(D.daily || {}, today(), D.profile?.weight || pr.poidsDepart);
  const aj = (D.progression?.ajust || []).reduce((a, x) => ({ kcal: a.kcal + (+x.kcal || 0), pas: a.pas + (+x.pas || 0) }), { kcal: 0, pas: 0 });
  const c = P.cible(pr, { date: today(), poids, repli, ajustKcal: aj.kcal, ajustPas: aj.pas });
  const v = c && !c.avant ? P.verdict(pr, { daily: D.daily || {}, date: today(), repli }) : null;
  return `<div class="card grad mt4"><div class="xs" style="opacity:.85">● ${pr.on === false ? "EN PAUSE" : "VISIBLE PAR L'ATHLÈTE"}</div><b class="h3 mt4" style="display:block">${esc(pr.titre || "Plan de progression")}</b>
    <div class="xs mt4" style="opacity:.9">${c?.avant ? `Démarre le ${jour(c.debut)}` : c ? `Cycle ${c.cycle} · ${esc(c.phase.nom)} ${c.semPhase}/${c.semainesPhase} · ${fr(c.kcal)} kcal aujourd'hui${c.pas ? ` · ${fr(c.pas)} pas` : ""}` : ""}${aj.kcal || aj.pas ? ` · ajusté par lui : ${aj.kcal ? `${aj.kcal > 0 ? "+" : ""}${aj.kcal} kcal` : ""}${aj.pas ? ` +${aj.pas} pas` : ""}` : ""}</div>
    ${v && v.id !== "attente" ? `<div class="xs mt4" style="opacity:.9">${esc(v.titre)}</div>` : ""}</div>`;
}

routes["member-progression"] = async () => {
  if (!isCoach()) return go("home");
  const id = R.param, m = (window.__members || []).find(x => x.id === id);
  $app.innerHTML = header("Plan de progression", esc(m?.name || ""), { back: "member/" + id }) + `<main class="page"><p class="empty">Chargement…</p></main>`;
  let st = {}; try { st = (await (await cloud()).coachSettingsGet(id))?.data || {}; } catch (e) { toast("Lecture impossible : " + e.message); }
  if (!ED || ED.id !== id) ED = { id, nom: m?.name || "", settings: st, pr: JSON.parse(JSON.stringify(P.actif(st.progression) || st.progression ? st.progression : P.MODELE())) };
  else ED.settings = st;
  dessinerEditeur();
};
function dessinerEditeur() {
  const pr = ED.pr, nP = pr.phases.length;
  $app.innerHTML = header("Plan de progression", esc(ED.nom), { back: "member/" + ED.id }) + `<main class="page" style="padding-bottom:120px"><form data-f="prog-save" class="stack">
    <div class="card stack"><label class="li" style="padding:4px 0"><span class="grow"><b>Plan visible par l'athlète</b></span><input type="checkbox" name="on" ${pr.on !== false ? "checked" : ""} style="width:22px;height:22px;accent-color:var(--red)"></label>
      ${ligne("Titre", inp("titre", pr.titre, 'maxlength="80"'))}
      <div class="grid2">${ligne("Début (un lundi)", inp("debut", pr.debut, 'type="date" style="min-width:0;width:100%"'))}${ligne("Date objectif", inp("dateObjectif", pr.dateObjectif, 'type="date" style="min-width:0;width:100%"'))}</div>
      <p class="xs muted" style="margin:0">Début vide = le lundi où son programme a démarré.</p>
      <div class="grid2">${ligne("Poids de départ (kg)", inp("poidsDepart", pr.poidsDepart, 'inputmode="decimal"'))}${ligne("Poids objectif (kg)", inp("poidsObjectif", pr.poidsObjectif, 'inputmode="decimal"'))}</div></div>
    <h2 class="sec">🔁 Phases du cycle <small>répétées en boucle</small></h2>
    ${pr.phases.map((ph, i) => `<div class="card stack"><div class="row between"><b class="small">Phase ${i + 1}</b>${nP > 1 ? `<button type="button" class="icon-btn sm" data-a="prog-ph-del" data-i="${i}" aria-label="Supprimer la phase">${I.close}</button>` : ""}</div>
      <div class="grid2">${ligne("Nom", inp(`ph${i}_nom`, ph.nom, 'maxlength="30" required'))}${ligne("Semaines", inp(`ph${i}_sem`, ph.semaines, 'inputmode="numeric" required'))}</div>
      ${ligne("Type", `<select name="ph${i}_type">${[["deficit", "Déficit (on juge le rythme)"], ["respiration", "Respiration / maintien (pas de jugement)"], ["surplus", "Surplus"]].map(([v, l]) => `<option value="${v}" ${ph.type === v ? "selected" : ""}>${l}</option>`).join("")}</select>`)}
      ${ligne("Ce qu'il voit pendant cette phase", `<textarea name="ph${i}_note" rows="2" maxlength="400">${esc(ph.note || "")}</textarea>`)}</div>`).join("")}
    <button type="button" class="btn btn-line btn-sm" data-a="prog-ph-add">+ Ajouter une phase</button>
    <h2 class="sec">⚖️ Paliers de calories <small>selon son poids</small></h2>
    <div class="card stack">${ligne(`Une ligne par palier : poids mini | ${pr.phases.map(p => "kcal " + esc(p.nom)).join(" | ")} | consigne (facultatif)`, `<textarea name="paliers" rows="5" style="font-family:ui-monospace,monospace;font-size:13px">${esc(P.paliersVersTexte(pr))}</textarea>`)}
      <p class="xs muted" style="margin:0">Ex. « 120 | 2300 | 2800 » = à partir de 120 kg (moyenne de ses 7 derniers jours). La dernière ligne « 0 | … » couvre tous les poids en dessous.</p>
      <div class="grid3">${ligne("Plancher kcal", inp("plancher", pr.plancher, 'inputmode="numeric"'))}${ligne("Protéines g/j", inp("prot", pr.prot, 'inputmode="numeric" placeholder="auto"'))}${ligne("Lipides g/j", inp("lip", pr.lip, 'inputmode="numeric" placeholder="auto"'))}</div></div>
    <h2 class="sec">👣 Activité</h2>
    <div class="card stack">${ligne("Pas par jour", inp("pas", pr.pas, 'inputmode="numeric"'))}${ligne("Consigne cardio (sur sa page et sa cible du jour)", `<textarea name="cardio" rows="2" maxlength="400">${esc(pr.cardio || "")}</textarea>`)}</div>
    <h2 class="sec">📅 Règles du point du lundi</h2>
    <div class="card stack"><div class="grid2">${ligne("Perte mini kg/sem.", inp("ajMin", pr.ajust?.min ?? 0.5, 'inputmode="decimal"'))}${ligne("Perte maxi kg/sem.", inp("ajMax", pr.ajust?.max ?? 1.5, 'inputmode="decimal"'))}</div>
      <div class="grid2">${ligne("Ajustement proposé (kcal)", inp("ajPas", pr.ajust?.pas ?? 150, 'inputmode="numeric"'))}${ligne("Semaines avant d'ajuster", inp("ajSem", pr.ajust?.semainesMin ?? 2, 'inputmode="numeric"'))}</div>
      <p class="xs muted" style="margin:0">Sous la perte mini pendant ces semaines d'attaque, l'app lui propose de retirer l'ajustement ou d'ajouter 2 000 pas ; au-dessus de la perte maxi après le premier mois, d'en ajouter. Il applique d'un geste, tu le vois sur sa fiche.</p></div>
    <h2 class="sec">📘 Consignes <small>sections libres</small></h2>
    <p class="xs muted">Texte libre : listes avec « - », titres avec « ### », tableaux avec « colonne | colonne » (1re ligne = en-tête), **gras**.</p>
    ${(pr.sections || []).map((s, i) => `<div class="card stack"><div class="row between"><b class="small">Section ${i + 1}</b><span class="row" style="gap:4px">${i > 0 ? `<button type="button" class="icon-btn sm" data-a="prog-sec-up" data-i="${i}" aria-label="Monter">↑</button>` : ""}<button type="button" class="icon-btn sm" data-a="prog-sec-del" data-i="${i}" aria-label="Supprimer la section">${I.close}</button></span></div>
      ${ligne("Titre", inp(`s${i}_t`, s.titre, 'maxlength="80"'))}${ligne("Texte", `<textarea name="s${i}_x" rows="8">${esc(s.texte || "")}</textarea>`)}</div>`).join("")}
    <button type="button" class="btn btn-line btn-sm" data-a="prog-sec-add">+ Ajouter une section</button>
    <button class="btn btn-red mt16">Enregistrer et publier</button>
    ${P.actif(ED.settings.progression) ? `<button type="button" class="btn btn-ghost" data-a="prog-del">Retirer le plan</button>` : ""}
  </form></main>`;
}
// Relit le formulaire dans ED.pr (avant d'ajouter / retirer une phase ou une section, pour ne rien perdre)
function lireForm() {
  const f = document.querySelector('form[data-f="prog-save"]'); if (!f) return;
  const v = Object.fromEntries(new FormData(f)); v.on = f.elements.on.checked ? "on" : ""; ED.pr = depuisForm(v);
}
const n = (x) => { const k = parseFloat(String(x ?? "").replace(",", ".")); return Number.isFinite(k) ? k : null; };
function depuisForm(v) {
  const pr = ED.pr, phases = pr.phases.map((ph, i) => ({ nom: (v[`ph${i}_nom`] ?? ph.nom).trim() || `Phase ${i + 1}`, semaines: Math.max(1, Math.round(n(v[`ph${i}_sem`]) ?? ph.semaines)), type: v[`ph${i}_type`] || ph.type || "deficit", note: (v[`ph${i}_note`] ?? ph.note ?? "").trim() }));
  const paliers = v.paliers != null ? P.texteVersPaliers(v.paliers, phases.length) : pr.paliers;
  return { ...pr, v: P.VERSION, on: v.on === "on", titre: (v.titre || "").trim(), debut: v.debut || null, dateObjectif: v.dateObjectif || null, poidsDepart: n(v.poidsDepart), poidsObjectif: n(v.poidsObjectif),
    phases, paliers: paliers.length ? paliers : pr.paliers, plancher: n(v.plancher), prot: n(v.prot), lip: n(v.lip), pas: n(v.pas), cardio: (v.cardio || "").trim(),
    ajust: { min: n(v.ajMin) ?? 0.5, max: n(v.ajMax) ?? 1.5, pas: n(v.ajPas) ?? 150, semainesMin: Math.max(1, Math.round(n(v.ajSem) ?? 2)) },
    sections: (pr.sections || []).map((s, i) => ({ titre: (v[`s${i}_t`] ?? s.titre ?? "").trim(), texte: v[`s${i}_x`] ?? s.texte ?? "" })) };
}
actions["prog-ph-add"] = () => { lireForm(); ED.pr.phases.push({ nom: "Nouvelle phase", semaines: 1, type: "deficit", note: "" }); ED.pr.paliers.forEach(p => p.kcal = [...(p.kcal || []), (p.kcal || []).at(-1) ?? null]); dessinerEditeur(); };
actions["prog-ph-del"] = (b, d) => { lireForm(); const i = +d.i; ED.pr.phases.splice(i, 1); ED.pr.paliers.forEach(p => p.kcal?.splice(i, 1)); dessinerEditeur(); };
actions["prog-sec-add"] = () => { lireForm(); (ED.pr.sections = ED.pr.sections || []).push({ titre: "", texte: "" }); dessinerEditeur(); };
actions["prog-sec-del"] = (b, d) => { lireForm(); if (!confirm("Supprimer cette section ?")) return; ED.pr.sections.splice(+d.i, 1); dessinerEditeur(); };
actions["prog-sec-up"] = (b, d) => { lireForm(); const i = +d.i, s = ED.pr.sections; [s[i - 1], s[i]] = [s[i], s[i - 1]]; dessinerEditeur(); };
forms["prog-save"] = async (v, f) => {
  v.on = f.elements.on.checked ? "on" : "";
  const pr = depuisForm(v);
  if (!P.actif({ ...pr, on: true })) return toast("Il faut au moins une phase et un palier de calories");
  const next = { ...ED.settings, progression: pr };
  try { await (await cloud()).coachSettingsSet(ED.id, next); ED.settings = next; ED.pr = pr; window.__mbrSettings = { id: ED.id, data: next }; }
  catch (e) { return toast("Enregistrement impossible : " + e.message); }
  toast(pr.on ? "Plan publié : il le voit sur son accueil" : "Plan enregistré (en pause)");
  if (pr.on) { try { (await cloud()).notify("📈 Ton plan de progression est prêt", pr.titre || "Thomas a mis à jour ton plan", ED.id); } catch { } }
  go("member", ED.id);
};
actions["prog-del"] = async () => {
  if (!confirm("Retirer ce plan de progression ? Il ne le verra plus.")) return;
  const id = ED.id, next = { ...ED.settings, progression: null };
  try { await (await cloud()).coachSettingsSet(id, next); window.__mbrSettings = { id, data: next }; ED = null; toast("Plan retiré"); go("member", id); } catch (e) { toast(e.message); }
};
