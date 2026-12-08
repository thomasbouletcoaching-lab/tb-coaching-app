import * as SU from "../surcharge.js";
import * as FX from "../faisceaux.js";
// Entraînement : programme et cycle, banque, programme perso, carnet de séance, stats, records, simulateur, fiches.
import { scheduleRest, unlockAudio, beep } from "../push.js";
import * as SC from "../science.js";
import * as RV from "../revue.js";
import { semaineCardio } from "./cardio.js";
import { recapExercice, serieTxt } from "../recap.js";
import { tagMoteur, indiceDuMoteur, feuilleIndice } from "./indice-ui.js";
import { feuStartBlock, apresFeu } from "./fatigue.js";
import * as ST from "./stats.js";
import * as XO from "../exercices.js";
import { S, update, save, today } from "../store.js";
import { tbLogo, medalHtml, celebrate, recLabel, gradeOf, weightLike } from "../fx.js";
import * as E from "../engine.js";
import { CONFIG } from "../config.js";
import { canMsg, $app, esc, num, fr, buzz, toast, routes, R, actions, changes, forms, go, I, header, tabbar, chips, seg, sheet, ring, closeSheet, lockVeil, lineChart, barChart, hbars, wordOn, premium, rank, programOpen, weekOpen, fmtDate, addDays, rerender, onLeave, isCoach, cloud, modeBar } from "../core.js";
import { kbSection } from "./more.js";
import { pushStats } from "../sync.js";
import * as RM from "../roadmap.js";
import { seasonBody } from "./season.js";
import { activiteCard } from "./activite.js";
import * as AN from "../anneaux-seances.js";
import { alerteLigne } from "./douleur.js";
import { blocPartageSeance, autoPublier } from "./social.js";

const kgTxt = (v) => v == null || v === "" ? "" : E.fmtKg(v);
const adv = () => S().settings.adv ?? (S().profile?.level === "advanced");
let tab = "programme";
const TABS = [["programme", "🎯 Programme"], ["saison", "🗓️ Saison et objectifs"], ["outils", "🧮 Records et outils"], ["exos", "📖 Exercices"], ["banque", "🗂️ Banque"], ["stats", "📈 Statistiques"], ["historique", "🕘 Historique"]];
const MAIN = [["mine", "Mes entraînements"], ["banque", "Banque"], ["stats", "Statistiques"]];
const mainOf = (t) => t === "banque" ? "banque" : t === "stats" ? "stats" : "mine";

// =====================================================================
// PAGE ENTRAÎNEMENT
// =====================================================================
routes.train = async () => {
  bdSolo = null;
  if (draft?.forMember) draft = null;
  await Promise.all([E.loadPrograms(), E.loadFiches(), E.loadLib(), XO.loadExercices()]);
  if (E.rattraperCalendrier()) viewWeek = null;
  if (R.param === "mesprogrammes") { tab = "banque"; bankView = "mine"; history.replaceState(null, "", "#/train/banque"); R.param = "banque"; }
  else if (R.param && TABS.some(t => t[0] === R.param)) tab = R.param;
  if (tab === "historique") { carnetSub = "historique"; tMode = "carnet"; return go("carnet"); }
  const ns = E.nextSession();
  let body = "";
  if (tab === "programme") body = programBody(ns);
  else if (tab === "stats") body = statsBody();
  else if (tab === "outils") body = toolsBody();
  else if (tab === "exos") body = exosBody();
  else if (tab === "banque") body = bankBody();
  else if (tab === "saison") body = seasonBody();
  else body = historyBody();
  $app.innerHTML = header("Entraînement", ns ? esc(ns.p.name.split("·")[0].trim()) : "", { back: "carnet" }) + `<main class="page"><div class="mt12">${seg(MAIN, mainOf(tab), "train-main")}</div>${mainOf(tab) === "mine" ? `<div class="mt8">${chips([...TABS.slice(0, 4), ["learn", "📚 Apprendre"]], tab, "train-tab")}</div>` : ""}${body}</main>${tabbar("train")}`;
  if (tab === "exos") bindExoSearch();
  if (tab === "banque") bindBankSearch();
};
actions["train-main"] = (b, d) => actions["train-tab"](b, { v: d.v === "mine" ? "programme" : d.v });
// ---------- Carnet : séances à remplir, séances faites, progrès ----------
let tMode = "carnet";
// Barre du haut de l'onglet Entraînement : Musculation | Cardio | Récupération | Connaissances
export const TRAIN_MODES = [["carnet", "Musculation"], ["cardio", "Cardio"], ["recup", "Récupération"], ["savoir", "Connaissances"]];
let carnetSub = "seances";
routes.carnet = async () => {
  await Promise.all([E.loadPrograms(), E.loadFiches(), E.loadLib()]);
  if (["carnet", "cardio", "savoir", "explorer"].includes(R.param)) tMode = R.param === "explorer" ? "carnet" : R.param;
  if (R.param === "explorer") carnetSub = "programmes";
  if (["seances", "programmes", "historique", "graphiques"].includes(R.param2)) carnetSub = R.param2;
  const ns = E.nextSession();
  let body;
  if (tMode === "cardio") body = cardioBody();
  else if (tMode === "savoir") body = `<div class="mt12">${seg([["exos", "Exercices"], ["doc", "Documentation"], ["science", "Science"]], savoirSub, "savoir-sub")}</div>` + (savoirSub === "doc" ? await kbSection("train") : savoirSub === "science" ? scienceBody() : `<h2 class="sec">📖 Exercices</h2>${exosBody()}`);
  else {
    const sub = `<div class="mt12">${seg([["seances", "Séances"], ["programmes", "Programmes"], ["historique", "Historique"], ["graphiques", "Stats"]], carnetSub, "carnet-sub")}</div>` + (carnetSub === "historique" ? `<button class="btn btn-line btn-sm mt8" data-a="go" data-r="videos">🎥 Analyses vidéo (trajectoire, vitesse, angles)</button>` : "");
    const inner = carnetSub === "programmes" ? programmesBody() : carnetSub === "historique" ? historyBody() : carnetSub === "graphiques" ? statsBody() : programBody(ns);
    body = sub + inner;
  }
  $app.innerHTML = header("Entraînement", ns ? `Semaine ${ns.week}/${ns.weeks} · ${esc(ns.phase)}` : "") + `<main class="page">${modeBar(TRAIN_MODES, tMode, "train-mode")}${body}</main>${tabbar("carnet")}`;
  if (tMode === "carnet" && carnetSub === "programmes") bindBankSearch();
  if (tMode === "savoir") bindExoSearch();
};
actions["carnet-sub"] = (b, d) => { carnetSub = d.v; history.replaceState(null, "", "#/carnet/carnet/" + d.v); rerender(false); window.scrollTo(0, 0); };
actions["train-mode"] = (b, d) => { if (d.v === "recup") return go("recup"); tMode = d.v; R.param = null; R.param2 = null; history.replaceState(null, "", "#/carnet" + (d.v === "carnet" ? "" : "/" + d.v)); if (R.route !== "carnet") return go("carnet", d.v === "carnet" ? undefined : d.v); rerender(false); window.scrollTo(0, 0); };
// Programmes : mes cycles, créer, mes programmes, la banque, les programmes déjà suivis
function programmesBody() {
  return `<div class="tiles mt12">
      <button class="tile" data-a="go" data-r="train" data-p="saison"><span class="tile-ic">🗓️</span><span><b>Mes cycles</b><br><span class="xs muted">Blocs sur plusieurs semaines, objectifs</span></span></button>
      <button class="tile" data-a="go" data-r="builder"><span class="tile-ic">✍️</span><span><b>Créer</b><br><span class="xs muted">Séances, programmes, cycles${premium() ? "" : " · 1 en gratuit"}</span></span></button>
    </div>${bankBody()}`;
}
// Cardio : activités du jour, de la semaine, et des deux dernières semaines
function cardioBody() {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today(), -i)).filter(k => (S().daily?.[k]?.cardio || []).length);
  return semaineCardio() + `<button class="btn btn-line btn-sm mt8" data-a="cd-libre">🤸 Lancer une activité libre (n'importe quel sport)</button>` + activiteCard() + `<h2 class="sec">🗓️ Les deux dernières semaines</h2>` + (days.length ? `<div class="list">${days.map(k => { const l = S().daily[k].cardio; return `<div class="li"><span class="grow"><b class="small" style="text-transform:capitalize">${fmtDate(k, { weekday: "long", day: "numeric", month: "short" })}</b><br><span class="xs muted">${l.map(c => `${esc(c.n)} · ${c.min} min`).join(" · ")}</span></span></div>`; }).join("")}</div>` : `<p class="empty small">Tes activités (course, vélo, marche, sport) apparaîtront ici.</p>`)
    + `<p class="xs muted mt12">Chaque activité compte dans ta dépense du jour (Nutrition › Dépense).</p>`;
}
actions["express-go"] = async (b, d) => {
  const min = +d.v, ns = E.nextSession();
  if (S().current) return go("workout");
  if (ns && !weekOpen(ns.week)) return go("offers");
  const s0 = E.buildSession(); if (!s0) return toast("Choisis d'abord un programme.");
  const s = E.expressSession(s0, min); s.target = min; s.start = new Date().toISOString();
  update(st => { st.current = s; st.settings.sessionMin = min; }); toast(`⚡ ${min} min : ${s.expressNote}`); go("workout");
};
actions["train-tab"] = (b, d) => { if (d.v === "learn") return go("kb"); tab = d.v; R.param = d.v; history.replaceState(null, "", "#/train/" + d.v); rerender(false); window.scrollTo(0, 0); };

let viewWeek = null;
function programBody(ns) {
  if (!ns) return `<p class="empty">Choisis un programme dans la banque.</p>`;
  const { p } = ns, cur = S().current, cyc = ns.cycle;
  if (viewWeek == null || viewWeek > ns.weeks) viewWeek = ns.week;
  const vw = viewWeek, blocked = !weekOpen(vw), done = E.doneIn(p.id, cyc, vw);
  const alerts = E.injuryAlerts(), pc = S().settings.pace || "normal";
  const weekDone = (w) => E.doneIn(p.id, cyc, w).size;
  const chipsW = Array.from({ length: ns.weeks }, (_, i) => i + 1).map(w => { const n = weekDone(w), all = n >= p.s.length;
    return `<button class="chip ${w === vw ? "on" : ""}" data-a="cy-week" data-v="${w}" style="${w === ns.week && w !== vw ? "box-shadow:0 0 0 2px var(--red) inset" : ""}">S${w}${all ? " ✓" : n ? ` ${n}/${p.s.length}` : ""}</button>`; }).join("");
  const ib = `style="flex:none;width:32px;height:32px;border-radius:10px;background:rgba(255,255,255,.2);color:#fff;font-size:15px;display:grid;place-items:center"`;
  return `<div class="card grad mt12" style="padding:12px 14px"><div class="row" style="gap:8px;align-items:center"><div class="grow" style="min-width:0"><div class="xs" style="opacity:.85">Cycle ${cyc} · semaine ${ns.week}/${ns.weeks} · ${esc(ns.phase)}</div><b style="display:block;font-size:17px;line-height:1.25;white-space:normal;overflow-wrap:anywhere">${esc(p.name)}</b></div><button ${ib} data-a="bd-copy" data-id="${esc(p.id)}" aria-label="Modifier le programme">✏️</button><button ${ib} data-a="soc-prog" data-id="${esc(p.id)}" aria-label="Partager le programme">📤</button></div>
      <div class="gauge mt8" style="height:4px;background:rgba(255,255,255,.25)"><i style="width:${Math.round((ns.week - 1 + weekDone(ns.week) / p.s.length) / ns.weeks * 100)}%;background:#fff"></i></div></div>
    ${weekRingsTraining()}
    ${phaseFrise(p, ns.weeks, ns.week)}
    <div class="chips mt12">${chipsW}</div>
    <div class="card mt8"><div class="row between"><div><b class="h3">Semaine ${vw}</b> <span class="tag ${vw === ns.week ? "r" : ""}">${vw === ns.week ? "en cours" : vw < ns.week ? "passée" : "à venir"}</span><div class="xs muted mt4">${esc(E.phaseOf(p, vw))} · ${done.size}/${p.s.length} séances faites</div></div>
</div>
      ${p.s.map((se, i) => { const isNext = vw === ns.week && i === ns.idx % p.s.length, isDone = done.has(i);
        return `<div class="mt12" style="border-top:1px solid var(--line);padding-top:12px${isNext ? ";box-shadow:inset 3px 0 0 var(--red);padding-left:10px" : ""}">
          <div class="row between" style="gap:8px"><b class="grow">${isDone ? "✅ " : isNext ? "👉 " : ""}${esc(se[0])}</b><span class="xs muted">${esc(se[1] || "")}</span><button class="icon-btn" style="flex:none;width:28px;height:28px;font-size:13px" data-a="se-edit" data-id="${esc(p.id)}" data-i="${i}" aria-label="Modifier la séance ${esc(se[0])}" title="Modifier cette séance">✏️</button><button class="icon-btn" style="flex:none;width:28px;height:28px;font-size:13px" data-a="soc-routine" data-id="${esc(p.id)}" data-w="${vw}" data-i="${i}" aria-label="Partager la séance ${esc(se[0])}" title="Partager cette séance">📤</button></div>${tagMoteur(p, se, vw)}
          ${se[2].map(e => `<div class="row between xs${e[3] ? " ssrow" : ""}" style="padding:3px 0;gap:8px${e[3] ? `;--ss:${E.ssCol(e[3])}` : ""}"><span class="grow muted">${e[3] ? `<i class="ssdot"></i>` : ""}${esc(S().swaps[e[0]] || e[0])}${e[3] ? ` <b class="ssl">${esc(e[3])}</b>` : ""}</span><span style="white-space:nowrap">${esc(E.schemeFor(p, e, vw).replace(/x/i, "×"))}</span></div>`).join("")}
          ${blocked ? "" : isDone ? `<button class="link xs mt4" data-a="cy-do" data-w="${vw}" data-i="${i}">Refaire cette séance</button>` : `<button class="btn ${isNext ? "btn-red" : "btn-line"} btn-sm mt8" data-a="cy-do" data-w="${vw}" data-i="${i}">${cur ? "Reprendre ma séance en cours" : isNext ? "Commencer cette séance" : "Faire cette séance"}</button>`}</div>`; }).join("")}
      ${blocked ? `<button class="btn btn-red mt12" data-a="go" data-r="offers">🔓 Débloquer la semaine ${vw}</button>` : ""}</div>
    ${alerts.length ? `<div class="card mt12" style="box-shadow:0 0 0 2px var(--warn) inset"><div class="lbl">⚠️ Alertes blessure</div>${alerts.map(alerteLigne).join("")}<p class="xs muted mt8">Réduis la charge, change d'exercice (🔄 dans la séance) ou parles-en à Thomas. Si la douleur persiste, consulte un professionnel de santé.</p></div>` : ""}
    <div class="card mt12"><div class="row between"><b class="small">⚡ Séance express</b><span class="xs muted">mouvements principaux gardés</span></div><div class="chips wrap mt8">${[10, 20, 30, 45].map(m => `<button class="chip" data-a="express-go" data-v="${m}">${m} min</button>`).join("")}</div></div>
    <button class="btn btn-line btn-sm mt8" data-a="vol-mine" data-w="${vw}" style="width:100%">📊 Volume de la semaine par muscle</button>
    <button class="btn btn-line btn-sm mt8" data-a="free-session" style="width:100%">Séance libre (hors programme)</button>

    <h2 class="sec">📈 Ma surcharge progressive</h2>
    <div class="card"><div class="lbl">Rythme de progression</div>${chips(Object.entries(E.PROG_PACE).map(([k, v]) => [k, v.n]), pc, "pace-set")}
      <p class="xs muted mt8" style="margin-bottom:0">${{ prudent: "Charges calculées 5 % plus légères, et petits sauts quand c'est facile. Idéal en reprise ou avec une gêne.", normal: "Charges calculées sur ton 1RM estimé, un saut de charge quand tu es sous le RPE prévu.", ambitieux: "Charges 3 % plus lourdes et sauts plus grands. Pour les périodes où tout va bien (sommeil, nutrition)." }[pc]}</p>
      <p class="xs muted mt8" style="margin-bottom:0">Pendant la séance, le bouton <b>📈 Progression</b> de chaque exercice permet d'ajuster la charge, les reps ou ton 1RM estimé.</p></div>
    ${p.rules?.length ? `<h2 class="sec">📏 Les règles</h2><div class="card"><ul style="margin:0;padding-left:18px" class="small">${p.rules.map(r => `<li style="margin-bottom:8px">${esc(r)}</li>`).join("")}</ul></div>` : ""}
    ${p.desc ? `<p class="small muted mt12">${esc(p.desc)}</p>` : ""}
    ${(S().customPrograms || []).some(x => x.id === "tb-main") ? "" : `<button class="btn btn-ghost btn-sm mt8" style="width:100%" data-a="prog-restore">🔄 Restaurer mon programme TB my Coach</button>`}
    <button class="link small mt12" data-a="go" data-r="train" data-p="outils">🧮 Records, 1RM et outils →</button>`;
}
// Semaine d'entraînement en anneaux : vert = séance complète, orange = partielle, rouge = loupée, pointillé = prévue
const SE_COL = { complete: "#22A45D", partielle: "#F29A2E", loupee: "#E5484D" };
function weekRingsTraining() {
  const t = today(), mon = addDays(t, -((new Date(t + "T12:00:00").getDay() + 6) % 7)), days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const ag = E.agenda(mon, days[6]), L = ["L", "M", "M", "J", "V", "S", "D"];
  const st = days.map(k => ({ k, ...AN.statutSeance(ag[k]) }));
  const faites = st.filter(x => x.st === "complete" || x.st === "partielle").length, prevues = st.filter(x => x.st !== "repos").length;
  return `<div class="card mt12" style="padding:10px 8px"><div class="row between" style="padding:0 6px"><b class="small">Ma semaine</b><span class="xs muted">${faites}/${prevues} séance${prevues > 1 ? "s" : ""}</span></div>
    <div class="wkring mt4" style="grid-template-columns:repeat(7,minmax(0,1fr))">${st.map((x, i) => `<button class="wd ${x.k === t ? "sel" : ""}" data-a="ag-day" data-v="${x.k}" aria-label="${fmtDate(x.k)} : ${{ complete: "séance complète", partielle: "séance partielle", loupee: "séance loupée", prevue: "séance prévue", repos: "repos" }[x.st]}"><small>${L[i]}</small>
      <svg viewBox="0 0 36 36">${x.st === "prevue" ? `<circle cx="18" cy="18" r="15.75" fill="none" stroke="var(--soft)" stroke-width="2" stroke-dasharray="3 3"/>` : x.st === "repos" ? `<circle cx="18" cy="18" r="3" fill="var(--line)"/>` : ring(x.st === "partielle" ? Math.max(.25, x.pct) : 1, 36, 4.5, SE_COL[x.st])}</svg><span class="xs">${Number(x.k.slice(8))}</span></button>`).join("")}</div>
    <p class="xs muted center" style="margin:4px 0 0"><span style="color:${SE_COL.complete}">●</span> complète · <span style="color:${SE_COL.partielle}">●</span> partielle · <span style="color:${SE_COL.loupee}">●</span> loupée · ◌ prévue</p></div>`;
}
// Modifier une séance du programme : l'éditeur s'ouvre sur cette séance (copie personnelle si c'est un programme de la banque)
let bdFocus = null;
let bdSolo = null; // { i, id } : on ne modifie qu'une séance, sans dérouler tout le programme
actions["se-edit"] = (b, d) => {
  bdSolo = { i: +d.i, id: d.id }; const p = E.program(d.id);
  if (p?.custom && (S().customPrograms || []).some(x => x.id === p.id)) { draft = null; return go("builder", p.id); }
  draft = null; location.hash = "#/builder/copie/" + encodeURIComponent(d.id);
};
actions["cy-week"] = (b, d) => { viewWeek = +d.v; rerender(); };
actions["cy-place"] = (b, d) => { if (S().current) return toast("Termine d'abord ta séance en cours."); E.placeIn(+d.v); viewWeek = +d.v; toast(`Tu es maintenant en semaine ${d.v}`); rerender(); };
actions["cy-do"] = async (b, d) => {
  if (S().current) { sessionStorage.removeItem("cxs.min"); return go("workout"); }
  E.placeIn(+d.w, +d.i); viewWeek = +d.w; await actions.start();
};
actions["pace-set"] = (b, d) => { update(st => st.settings.pace = d.v); toast(`Rythme ${E.PROG_PACE[d.v].n.toLowerCase()} : appliqué dès ta prochaine séance`); rerender(); };

// Banque : plus de 100 programmes, filtrés par type, niveau, public, durée et jours
const BF = { cat: "", lvl: "", pub: "", dur: 0, days: 0, q: "" };
const BCATS = ["Bodybuilding", "Powerbuilding", "Powerlifting", "Street lifting", "Street workout", "CrossFit & fonctionnel", "Maison", "Femmes", "Grossesse & post-partum", "Parents", "Santé", "Perte de poids", "Vacances & voyage"];
const BCAT_E = { "Bodybuilding": "💪", "Powerbuilding": "🏋️", "Powerlifting": "🥇", "Street lifting": "⛓️", "Street workout": "🤸", "CrossFit & fonctionnel": "🔥", "Maison": "🏠", "Femmes": "🍑", "Grossesse & post-partum": "🤰", "Parents": "👨‍👩‍👧", "Santé": "🩺", "Perte de poids": "📉", "Vacances & voyage": "🏖️" };
function bankList() {
  const q = (BF.q || "").toLowerCase();
  return E.programs().filter(p => !p.custom && !p.lib)
    .filter(p => !BF.cat || p.cat === BF.cat).filter(p => !BF.lvl || p.lvl === BF.lvl || p.lvl === "Tous niveaux")
    .filter(p => !BF.pub || (p.pub || ["Tous"]).includes(BF.pub)).filter(p => !BF.dur || (p.dur || 60) === BF.dur)
    .filter(p => !BF.days || p.days.filter(Boolean).length === BF.days).filter(p => !q || (p.name + " " + (p.prof || "") + " " + (p.cat || "")).toLowerCase().includes(q));
}
// Programmes que l'utilisateur a créés lui-même (pas celui du coach, ni ceux envoyés à un membre)
const myOwnPrograms = () => (S().customPrograms || []).filter(p => p.id !== "tb-main" && !p.forMember);
let bankView = null;
actions["bank-view"] = (b, d) => { bankView = d.v; rerender(); window.scrollTo(0, 0); };
function bankBody() {
  const view = bankView || (myOwnPrograms().length ? "mine" : "bank");
  const top = `<div class="mt12">${seg([["mine", "Mes programmes"], ["bank", "La banque"], ["done", "Historique"]], view, "bank-view")}</div>`;
  if (view === "mine") return top + myProgramsBody();
  if (view === "done") return top + doneProgramsBody();
  return top + bankOnlyBody();
}
function myProgramsBody() {
  const mine = myOwnPrograms();
  return `<p class="small muted mt12">Les programmes que tu crées toi-même : tu les consultes, tu les modifies, tu les démarres quand tu veux.</p>
    <button class="card tap mt12" data-a="go" data-r="${S().programme?.answers ? "monplan" : "monprogramme"}" style="display:flex;align-items:center;gap:12px"><span style="font-size:28px">🧩</span><span class="grow"><b>Programme sur mesure</b><br><span class="small muted">${S().programme?.answers ? "Voir ma proposition, construite sur les 8 catégories de mouvements" : "10 questions : on te construit un programme sur les 8 catégories de mouvements"}</span></span><span class="muted">›</span></button>
    <button class="card tap mt8" data-a="go" data-r="atelier" style="display:flex;align-items:center;gap:12px"><span style="font-size:28px">✏️</span><span class="grow"><b>Créer mon programme</b><br><span class="small muted">Pars du squelette des 8 catégories, place tes séries, choisis tes exercices${premium() ? "" : " · 1 programme en gratuit"}</span></span>${I.chev}</button>
    ${mine.length ? mine.map(pg => progCard(pg, true)).join("") : `<div class="card mt12"><h3 class="h3">Ton premier programme</h3><p class="small muted mt4">Crée tes séances (exercices, séries, progression) puis assemble-les en programme. Tu peux aussi partir d'un programme de la banque : « Personnaliser » en fait une copie que tu modifies à ta façon.</p><button class="btn btn-line btn-sm mt8" data-a="bank-view" data-v="bank">Voir la banque</button></div>`}`;
}
function bankOnlyBody() {
  const l = bankList(), all = E.programs().filter(p => !p.custom && !p.lib);
  const sel = (k, opts, lab) => `<label class="field"><span>${lab}</span><select data-c="bf" data-k="${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(BF[k]) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
  return `<p class="small muted mt12">${all.length} programmes de ${esc(CONFIG.coachName)}. Changer de programme repart en semaine 1 ; tes charges sont conservées.</p>
    ${E.extra.programs.length ? `<h2 class="sec">Nouveaux programmes de Thomas</h2>${E.extra.programs.map(pg => progCard(pg)).join("")}` : ""}
    <h2 class="sec">🗂️ La banque</h2>
    <div class="catgrid">${BCATS.map(c => `<button class="chip ${BF.cat === c ? "on" : ""}" data-a="bf-cat" data-v="${esc(c)}">${BCAT_E[c]} ${esc(c)} <span class="muted xs">${all.filter(p => p.cat === c).length}</span></button>`).join("")}</div>
    <div class="search mt12">${I.search}<input id="bfq" placeholder="Chercher : dos, TRX, muscle-up…" value="${esc(BF.q)}" autocomplete="off"></div>
    <div class="grid2 mt8">${sel("lvl", [["", "Tous"], ["Débutant", "Débutant"], ["Intermédiaire", "Intermédiaire"], ["Avancé", "Avancé"]], "Niveau")}${sel("pub", [["", "Tout le monde"], ["Femme", "Femmes"], ["Papa", "Papas"], ["Maman", "Mamans"], ["Femme enceinte", "Femmes enceintes"], ["Post-partum", "Post-partum"], ["Senior", "Seniors"]], "Pour qui")}
      ${sel("dur", [[0, "Toutes"], [20, "20 min"], [30, "30 min"], [45, "45 min"], [60, "1 h"], [75, "1 h 15"]], "Durée d'une séance")}${sel("days", [[0, "Tous"], [2, "2 jours"], [3, "3 jours"], [4, "4 jours"], [5, "5 jours"], [6, "6 jours"]], "Jours par semaine")}</div>
    <div class="row between mt12"><b class="small">${l.length} programme${l.length > 1 ? "s" : ""}</b>${BF.cat || BF.lvl || BF.pub || BF.dur || BF.days || BF.q ? `<button class="link xs" data-a="bf-reset">Tout effacer</button>` : ""}</div>
    <div id="bfl">${l.slice(0, bankN).map(pg => progCard(pg)).join("") || `<p class="empty small">Aucun programme avec ces filtres.</p>`}</div>
    ${l.length > bankN ? `<button class="btn btn-line btn-sm mt12" data-a="bf-more" style="width:100%">Voir ${Math.min(20, l.length - bankN)} de plus</button>` : ""}`;
}
let bankN = 20;
actions["bf-cat"] = (b, d) => { BF.cat = BF.cat === d.v ? "" : d.v; bankN = 20; rerender(); };
actions["bf-reset"] = () => { Object.assign(BF, { cat: "", lvl: "", pub: "", dur: 0, days: 0, q: "" }); bankN = 20; rerender(); };
actions["bf-more"] = () => { bankN += 20; rerender(); };
changes.bf = (el) => { const k = el.dataset.k; BF[k] = ["dur", "days"].includes(k) ? +el.value : el.value; bankN = 20; rerender(); };
function bindBankSearch() { const i = document.getElementById("bfq"); let t; i?.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { BF.q = i.value; const l = bankList(); document.getElementById("bfl").innerHTML = l.slice(0, 40).map(pg => progCard(pg)).join("") || `<p class="empty small">Aucun programme.</p>`; }, 200); }); }
function progCard(pg, mine = false) {
  const open = programOpen(pg.id), cur = pg.id === S().plan?.programId;
  return `<div class="card ${cur ? "hl" : ""} mt8"><div class="row between"><span>${cur ? '<span class="tag r">En cours</span>' : ""}<span class="tag">${esc(pg.lvl || "Perso")}</span><span class="tag">${pg.days.filter(Boolean).length} j</span>${pg.dur ? `<span class="tag">⏱️ ${pg.dur} min</span>` : ""}${pg.cat ? `<span class="tag">${BCAT_E[pg.cat] || ""} ${esc(pg.cat)}</span>` : ""}</span>${open ? "" : `<span class="lock">🔒 Premium</span>`}</div>
    <h3 class="h3 mt8">${esc(pg.name)}</h3>${pg.prof ? `<p class="small muted mt4">${esc(pg.prof)}</p>` : ""}${pg.equip?.length ? `<p class="xs muted" style="margin:2px 0 0">Matériel : ${esc(pg.equip.join(", "))}</p>` : ""}<button class="link xs mt4" data-a="pg-see" data-id="${pg.id}">Voir les séances</button>
    <div class="row mt8" style="gap:8px">${cur ? "" : open ? `<button class="btn btn-line btn-sm" data-a="set-program" data-id="${pg.id}">${mine ? "Démarrer" : "Choisir"}</button>` : `<button class="btn btn-line btn-sm" data-a="go" data-r="offers">Débloquer</button>`}${mine ? `<button class="btn btn-ghost btn-sm" data-a="go" data-r="builder" data-p="${pg.id}">Modifier</button>` : `<button class="btn btn-ghost btn-sm" data-a="bd-copy" data-id="${pg.id}">Personnaliser</button>`}</div></div>`;
}
actions["pg-see"] = (b, d) => { const p = E.program(d.id); if (!p) return;
  sheet(`<h2 class="h2">${esc(p.name)}</h2>${p.desc ? `<p class="small muted mt4">${esc(p.desc)}</p>` : ""}${p.s.map(se => `<div class="card mt12"><div class="row between"><b>${esc(se[0])}</b><span class="xs muted">${esc(se[1] || "")}</span></div>${se[2].map(e => `<div class="row between xs" style="padding:3px 0;gap:8px"><span class="grow muted">${esc(e[0])}</span><span style="white-space:nowrap">${esc(E.schemeFor(p, e, 1).replace(/x/i, "×"))}</span></div>`).join("")}</div>`).join("")}
    ${p.rules?.length ? `<h3 class="sec">Règles</h3><ul class="small" style="padding-left:18px">${p.rules.map(r => `<li style="margin-bottom:6px">${esc(r)}</li>`).join("")}</ul>` : ""}
    ${programOpen(p.id) ? (p.id === S().plan?.programId ? "" : `<button class="btn btn-red mt12" data-a="set-program" data-id="${p.id}">Choisir ce programme</button>`) : `<button class="btn btn-red mt12" data-a="go" data-r="offers">🔓 Débloquer</button>`}`); };
actions["bd-copy"] = (b, d) => { bdSolo = null; const p = E.program(d.id); if (p?.custom && (S().customPrograms || []).some(x => x.id === p.id)) return go("builder", p.id); draft = null; location.hash = "#/builder/copie/" + encodeURIComponent(d.id); };
actions["set-program"] = (b, d) => {
  if (S().current) return toast("Termine d'abord ta séance en cours.");
  if (!programOpen(d.id)) return go("offers");
  update(st => { const rp = (st.customPrograms || []).find(x => x.id === d.id && x.road?.params); if (rp) st.customPrograms = st.customPrograms.map(x => x.id === d.id ? RM.recaler(rp, today()) : x); st.plan = { programId: d.id, startedAt: today(), week: 1, idx: 0, cycle: 1 }; });
  tab = "programme"; closeSheet(); toast("Programme changé"); pushStats(); routes.train();
};

// ---------- Historique des programmes faits : un « passage » = un programme suivi d'affilée ----------
function programRuns() {
  const ws = S().workouts.filter(w => !w.free && w.programId && w.end).slice().sort((x, y) => new Date(x.end) - new Date(y.end));
  const runs = [];
  ws.forEach(w => {
    // Même programme et même cycle = même passage, sauf retour à la semaine 1 après avoir avancé (programme recommencé)
    const r = runs.at(-1), restart = r && (w.week || 1) === 1 && Math.max(...r.ws.map(x => x.week || 1)) >= 2;
    if (r && r.programId === w.programId && r.cycle === (w.cycle || 1) && !restart) { r.ws.push(w); r.last = w.end; }
    else runs.push({ programId: w.programId, cycle: w.cycle || 1, ws: [w], first: w.start || w.end, last: w.end });
  });
  const pl = S().plan, curRun = runs.length && pl && runs.at(-1).programId === pl.programId && runs.at(-1).cycle === (pl.cycle || 1) ? runs.length - 1 : -1;
  return runs.map((r, i) => {
    const p = E.program(r.programId), weeks = p ? E.weeksOf(p) : null, wk = Math.max(...r.ws.map(w => w.week || 1));
    return { ...r, i, p, name: p?.name || "Programme supprimé", weeks, wk, current: i === curRun, done: weeks != null && wk >= weeks,
      sets: r.ws.reduce((a, w) => a + (w.setsDone || 0), 0), vol: r.ws.reduce((a, w) => a + (w.volume || 0), 0), recs: r.ws.reduce((a, w) => a + (w.records?.length || 0), 0) };
  }).reverse();
}
const runDates = (r) => `${fmtDate(r.first, { day: "numeric", month: "short", year: "numeric" })} → ${fmtDate(r.last, { day: "numeric", month: "short", year: "numeric" })}`;
function doneProgramsBody() {
  const runs = programRuns();
  if (!runs.length) return `<p class="empty mt12">Tes programmes terminés apparaîtront ici, avec tes séances et tes performances.</p>`;
  return `<p class="small muted mt12">Chaque programme que tu as suivi, avec ce que tu as accompli. Touche-en un pour revoir les séances et tes charges.</p>
    <div class="list mt8">${runs.map(r => `<button class="li" data-a="run-see" data-i="${r.i}"><span class="em">${r.current ? "▶️" : r.done ? "✅" : "⏸️"}</span><span class="grow"><b>${esc(r.name)}</b><br><span class="xs muted">${r.current ? "En cours · " : ""}${runDates(r)}</span><br><span class="xs muted">${r.ws.length} séance${r.ws.length > 1 ? "s" : ""} · ${fr((r.vol / 1000), 1)} t · semaine ${r.wk}${r.weeks ? "/" + r.weeks : ""}${r.recs ? ` · ${r.recs} record${r.recs > 1 ? "s" : ""}` : ""}</span></span>${I.chev}</button>`).join("")}</div>`;
}
actions["run-see"] = (b, d) => {
  const r = programRuns().find(x => x.i === +d.i); if (!r) return;
  // performances par exercice : meilleure série (e1RM) et évolution entre la première et la dernière séance où il apparaît
  const ex = {};
  r.ws.forEach(w => (w.exercises || []).forEach(e => {
    const sets = (e.sets || []).filter(x => x.done && x.type !== "W" && x.kg && x.reps && e.unit === "reps");
    if (!sets.length) return;
    const top = sets.reduce((m, x) => e1rmOf(x) > e1rmOf(m) ? x : m), o = ex[e.name] = ex[e.name] || { first: null, best: null };
    const v = { kg: top.kg, reps: top.reps, e: e1rmOf(top) };
    if (!o.first) o.first = v; o.last = v; if (!o.best || v.e > o.best.e) o.best = v;
  }));
  const rows = Object.entries(ex).sort((a, b) => b[1].best.e - a[1].best.e);
  const recs = r.ws.flatMap(w => (w.records || []).map(x => ({ n: x.name, v: Math.round(x.after) }))).reduce((m, x) => (m[x.n] = Math.max(m[x.n] || 0, x.v), m), {});
  sheet(`<h2 class="h2">${esc(r.name)}</h2><p class="small muted mt4">${runDates(r)}${r.current ? " · en cours" : ""}</p>
    <div class="card mt12"><div class="stat3"><div><b>${r.ws.length}</b><span>séance${r.ws.length > 1 ? "s" : ""}</span></div><div><b>${fr(r.vol / 1000, 1)} t</b><span>volume total</span></div><div><b>${fr(r.sets)}</b><span>séries</span></div></div></div>
    ${rows.length ? `<h3 class="sec">Tes performances</h3><div class="card">${rows.slice(0, 15).map(([n, o]) => { const diff = Math.round(o.last.e - o.first.e); return `<div class="row between small" style="padding:6px 0;border-bottom:1px solid var(--line);gap:8px"><span class="grow">${esc(n)}<br><span class="xs muted">${diff && o.first !== o.last ? `${kgTxt(o.first.kg)} kg × ${o.first.reps} → ${kgTxt(o.last.kg)} kg × ${o.last.reps}` : "une seule séance"}</span></span><span style="white-space:nowrap;text-align:right"><b>${kgTxt(o.best.kg)} kg × ${o.best.reps}</b>${o.first !== o.last ? `<br><span class="xs ${diff >= 0 ? "" : "muted"}" style="color:${diff > 0 ? "var(--ok, #2f8f4e)" : "inherit"}">${diff > 0 ? "+" : ""}${diff} kg estimés</span>` : ""}</span></div>`; }).join("")}</div><p class="xs muted mt8">Meilleure série de chaque exercice. L'évolution compare la première et la dernière séance, en 1RM estimé.</p>` : ""}
    ${Object.keys(recs).length ? `<h3 class="sec">Records battus</h3><div class="card">${Object.entries(recs).map(([n, v]) => `<div class="row between small"><span>🏆 ${esc(n)}</span><b>${v} kg</b></div>`).join("")}</div>` : ""}
    <h3 class="sec">Séances</h3><div class="list">${r.ws.slice().reverse().map(w => `<button class="li" data-a="ag-day" data-v="${today(new Date(w.end))}"><span class="grow"><b>${esc(w.title)}</b><br><span class="xs muted">${fmtDate(w.end, { weekday: "short", day: "numeric", month: "short" })} · semaine ${w.week || 1} · ${w.setsDone || 0} séries · ${fr((w.volume || 0) / 1000, 1)} t</span></span></button>`).join("")}</div>`);
};
const e1rmOf = (x) => E.e1rm(x.kg, x.reps, x.rpe ?? x.trpe);

function historyBody() {
  const ws = S().workouts.slice().reverse();
  return ws.length ? `<div class="list mt12">${ws.slice(0, 60).map(w => `<div class="li" style="padding:0;gap:0"><button class="li grow" style="border-bottom:0" data-a="ag-day" data-v="${today(new Date(w.end))}"><span class="em">${w.free ? "🤸" : "🏋️"}</span><span class="grow"><b>${esc(w.title)}</b>${S().reviews?.[String(w.id)] ? ` <span class="tag" style="background:#E6EEFF;color:#2F6FED">${esc(S().reviews[String(w.id)].data.reaction || "✅")} vue par Thomas${S().reviews[String(w.id)].seen_at ? "" : " · nouveau"}</span>` : ""}<br><span class="xs muted">${new Date(w.end).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} · ${w.setsDone} séries · ${(w.volume / 1000).toFixed(1).replace(".", ",")} t</span></span><span class="small muted">${Math.round((new Date(w.end) - new Date(w.start)) / 6e4)} min</span></button><button class="icon-btn" style="flex:none;margin-right:10px;width:38px;height:38px;font-size:17px" data-a="soc-hist" data-k="${esc("w:" + (w.start || w.end || w.id))}" aria-label="Partager la séance ${esc(w.title)}" title="Partager cette séance">📤</button></div>`).join("")}</div><p class="xs muted mt8">Touche une séance pour la corriger ou la supprimer, 📤 pour la partager.</p>` : `<p class="empty">Tes séances terminées apparaîtront ici.</p>`;
}

// ---------- Statistiques ----------
let period = "month", liftSel = null, volView = "muscle";
function statsBody() {
  const from = ST.debutPeriode(period);
  const v = E.volumeStats(from);
  const wk = E.activeWeeks(8);
  const free = `<div class="card mt12"><div class="lbl">🔥 Régularité · ${E.streakWeeks()} semaine${E.streakWeeks() > 1 ? "s" : ""} d'affilée</div><div class="mt8">${barChart(wk.map(w => ({ v: w.count, l: `${w.start.getDate()}/${w.start.getMonth() + 1}` })))}</div><p class="xs muted" style="margin:0">Séances par semaine, 8 dernières semaines.</p></div>`;
  const lifts = Object.entries(S().lifts).filter(([, h]) => h.length).sort((a, b) => b[1].length - a[1].length);
  if (!liftSel || !S().lifts[liftSel]) liftSel = lifts[0]?.[0];
  const h = liftSel ? S().lifts[liftSel] : [];
  const mv = E.monthlyVolume(6);
  let volHtml;
  if (volView === "muscle") volHtml = ST.jaugesHtml(from, today());
  else if (volView === "exo") { const it = Object.entries(v.byExercise).map(([l, x]) => ({ l, v: x.ton })).sort((a, b) => b.v - a.v).slice(0, 12); volHtml = it.length ? hbars(it, (x) => fr(x / 1000, 1) + " t") : `<p class="empty small">Pas encore de séance sur la période.</p>`; }
  else if (volView === "seance") volHtml = v.sessions.length ? hbars(v.sessions.slice(-12).map(s => ({ l: `${s.d.slice(8)}/${s.d.slice(5, 7)} ${s.title}`, v: s.ton })), (x) => fr(x / 1000, 1) + " t") : `<p class="empty small">Pas encore de séance sur la période.</p>`;
  else if (volView === "semaine") volHtml = barChart(wk.map(w => ({ v: w.volume / 1000, l: `${w.start.getDate()}/${w.start.getMonth() + 1}` })), { fmt: (x) => fr(x, 1) }) + `<p class="xs muted">Tonnage par semaine (tonnes).</p>`;
  else volHtml = barChart(mv.map(m => ({ v: m.volume / 1000, l: m.label })), { fmt: (x) => fr(x, 1) }) + `<p class="xs muted">Tonnage par mois (tonnes).</p>`;
  const recs = lifts.map(([n, hh]) => [n, Math.max(...hh.map(x => x.e1rm))]).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const locked = !premium();
  return free + `<div class="${locked ? "locked" : ""}" style="position:relative">
    <h2 class="sec">💪 Volume</h2>
    ${chips([["week", "7 jours"], ["month", "4 semaines"], ["quarter", "12 semaines"]], period, "st-period")}
    <div class="card mt8">${chips([["muscle", "Par muscle"], ["exo", "Par exercice"], ["seance", "Par séance"], ["semaine", "Par semaine"], ["mois", "Par mois"]], volView, "st-vol")}<div class="mt12">${volHtml}</div></div>
    ${ST.suiteHtml(from, today())}
    <h2 class="sec">📈 Force estimée (e1RM)</h2>
    ${lifts.length ? `<div class="card">${chips(lifts.slice(0, 12).map(([n]) => [n, esc(n)]), liftSel, "st-lift")}
      <div class="row between mt12"><b class="num" style="font-size:28px">${fr(h.at(-1)?.e1rm, 1)} kg</b><span class="small muted">meilleur ${fr(Math.max(...h.map(x => x.e1rm)), 1)} kg</span></div>
      <div class="mt8">${lineChart(h.map(x => ({ y: x.e1rm, l: x.d.slice(8, 10) + "/" + x.d.slice(5, 7) })), { yfmt: (x) => fr(x) })}</div><p class="xs muted" style="margin:0">1RM estimé à partir de tes séries (charge, reps et RPE).</p></div>` : `<p class="empty small">Tes courbes apparaissent après tes premières séances.</p>`}
    ${recs.length ? `<h2 class="sec">🏆 Records</h2><div class="list">${recs.map(([n, x]) => `<div class="li"><span class="grow small">${esc(n)}</span><span class="num">${fr(x)} kg</span></div>`).join("")}</div>` : ""}
    ${locked ? lockVeil("Bâtisseur", "Volume par muscle, par exercice, par séance, par semaine et par mois, courbes de force et records.") : ""}</div>`;
}
actions["st-period"] = (b, d) => { period = d.v; rerender(); };
actions["st-vol"] = (b, d) => { volView = d.v; rerender(); };
actions["st-lift"] = (b, d) => { liftSel = d.v; rerender(); };

// ---------- Records et outils ----------
let simu = { kg: 100, reps: 5, rpe: 9 }, goal = { lift: "squat", target: null };
function toolsBody() {
  const recs = S().profile?.records || {};
  const e = E.e1rm(simu.kg, simu.reps, simu.rpe);
  const gl = E.MAIN_LIFTS.find(m => m[0] === goal.lift);
  const curE = gl ? Math.round(E.currentE1rm(gl[1]) || recs[goal.lift]?.e1rm || 0) : 0;
  const cg = goal.target ? E.cyclesToGoal(curE, goal.target, S().profile?.level) : null;
  return `<h2 class="sec">🏆 Mes records <small>servent à calculer tes charges</small></h2>
    <div class="list">${E.MAIN_LIFTS.map(([k, n]) => { const r = recs[k], cur = Math.round(E.currentE1rm(n)); return `<button class="li" data-a="rec-edit" data-k="${k}"><span class="grow"><b class="small">${esc(n)}</b><br><span class="xs muted">${r ? `saisi : ${E.fmtKg(r.k)} kg × ${r.r}${r.rpe && r.rpe < 10 ? ` à RPE ${r.rpe}` : ""}` : "non renseigné"}</span></span><span class="num">${cur ? cur + " kg" : "–"}</span>${I.chev}</button>`; }).join("")}</div>
    <p class="xs muted mt8">Le chiffre à droite est ton 1RM estimé actuel : il part de ton record saisi, puis se recalcule à chaque séance du carnet.</p>
    <h2 class="sec">🧮 Simulateur de 1RM</h2>
    <div class="card"><div class="grid3"><label class="field"><span>Charge (kg)</span><input inputmode="decimal" value="${E.fmtKg(simu.kg)}" data-c="simu" data-k="kg"></label><label class="field"><span>Reps</span><input inputmode="numeric" value="${simu.reps}" data-c="simu" data-k="reps"></label><label class="field"><span>RPE</span><input inputmode="decimal" value="${String(simu.rpe).replace(".", ",")}" data-c="simu" data-k="rpe"></label></div>
      <div class="center mt12"><div class="lbl">1RM estimé</div><b class="num" style="font-size:42px">${fr(e, 1)} kg</b></div>
      <div class="hscroll" style="overflow-x:auto"><table class="mt12" style="width:100%;min-width:430px;font-size:13px;border-collapse:collapse"><tr class="muted"><th style="text-align:left">Reps</th>${[10, 9.5, 9, 8.5, 8, 7, 6].map(p => `<th>RPE ${String(p).replace(".", ",")}</th>`).join("")}<th>% 1RM</th></tr>
      ${Array.from({ length: 15 }, (_, i) => i + 1).map(r => `<tr style="border-top:1px solid var(--line)"><td style="padding:6px 0"><b>${r}</b></td>${[10, 9.5, 9, 8.5, 8, 7, 6].map(p => `<td class="center">${E.fmtKg(E.roundTo(E.loadFor(e, r, p), 2.5))} kg</td>`).join("")}<td class="center muted">${Math.round(E.pctFor(r, 10))} %</td></tr>`).join("")}</table></div>
      <p class="xs muted mt8">Formule d'Epley corrigée par les répétitions en réserve (RPE). Fiable entre 1 et 10 reps.</p></div>
    <h2 class="sec">🎯 Mes objectifs de performance</h2>
    <div class="card"><p class="small" style="margin-top:0">Fixe une charge à atteindre avant une date (ex. 60 kg aux tractions lestées) : l'app calcule le rythme à tenir et guide tes sauts de charge.</p><button class="btn btn-line btn-sm" data-a="train-tab" data-v="saison">Voir mes objectifs</button></div>`;
}
changes.simu = (el) => { const v = num(el.value); if (v > 0) { simu[el.dataset.k] = v; rerender(); } };
changes.goal = (el) => { if (el.dataset.k === "lift") goal.lift = el.value; else goal.target = num(el.value) || null; rerender(); };
actions["rec-edit"] = (b, d) => {
  const n = E.MAIN_LIFTS.find(m => m[0] === d.k)[1], r = S().profile.records?.[d.k];
  sheet(`<h2 class="h2">${esc(n)}</h2><p class="small muted mt4">Une série récente et honnête : la charge, le nombre de reps, et le RPE si tu n'étais pas à l'échec.</p>
    <form data-f="rec" data-k="${d.k}" class="mt12"><div class="grid3"><label class="field"><span>Charge (kg)</span><input name="kg" inputmode="decimal" value="${r ? E.fmtKg(r.k) : ""}" required></label><label class="field"><span>Reps</span><input name="reps" inputmode="numeric" value="${r?.r ?? 1}" required></label><label class="field"><span>RPE</span><input name="rpe" inputmode="decimal" value="${r?.rpe ?? 10}"></label></div>
    <button class="btn btn-red mt12">Enregistrer</button></form>`);
};
forms.rec = (v, f) => {
  const kg = num(v.kg), reps = Math.round(num(v.reps)), rpe = num(v.rpe) || 10;
  if (!(kg > 0 && reps >= 1 && reps <= 20)) return toast("Valeurs invalides");
  E.setRecord(f.dataset.k, kg, reps, rpe); closeSheet(); toast("Record enregistré, charges recalculées"); pushStats(); rerender();
};
routes.simu = async () => { await E.loadPrograms(); $app.innerHTML = header("Records et outils", "", { back: S().current ? "workout" : "train" }) + `<main class="page">${toolsBody()}</main>`; };

// ---------- Exercices et fiches techniques ----------
let exoQ = "", exoMus = "", exoEq = "";
function exosBody() {
  return `<div class="search mt12">${I.search}<input id="exq" placeholder="Nom ou muscle parmi ${E.allExercises().length} exercices" value="${esc(exoQ)}" autocomplete="off"></div>
    <div class="mt8">${chips([["", "Tous les muscles"], ...E.MUSCLES.map(m => [m, m])], exoMus, "exo-mus")}</div>
    <div class="mt4">${chips([["", "Tout le matériel"], ...E.EQUIP.map(m => [m, m])], exoEq, "exo-eq")}</div><div id="exlist" class="mt12">${exoList()}</div>`;
}
function exoList() {
  const names = filterExercises(exoQ, exoMus, exoEq);
  return `<p class="xs muted">${names.length} exercice${names.length > 1 ? "s" : ""}</p>` + (names.length ? `<div class="list">${names.slice(0, 200).map(n => `<button class="li" ${E.isCustomExercise(n) ? `data-a="fiche-sheet" data-n="${esc(n)}"` : `data-a="go" data-r="fiche" data-p="${esc(n)}"`}><span class="grow"><span class="small"><b>${esc(n)}</b></span><br><span class="xs muted">${esc(E.musclesOf(n).join(" · "))} · ${esc(E.equipOf(n))}</span></span>${I.chev}</button>`).join("")}</div>` : `<p class="empty small">Aucun exercice trouvé.</p>`);
}
function bindExoSearch() {
  const i = document.getElementById("exq"); if (!i) return;
  i.addEventListener("input", () => { exoQ = i.value; document.getElementById("exlist").innerHTML = exoList(); });
}
actions["exo-mus"] = (b, d) => { exoMus = d.v; rerender(); };
actions["exo-eq"] = (b, d) => { exoEq = d.v; rerender(); };

const FIELD = [["exec", "▶️ Exécution"], ["resp", "🌬️ Respiration"], ["erreurs", "⚠️ Erreurs fréquentes"], ["muscles", "💪 Muscles"], ["artic", "🦴 Articulations"], ["plan", "📐 Plan"], ["type", "🏷️ Type"], ["moment", "⚙️ Biomécanique : moments"], ["courbe", "📈 Courbe de résistance"], ["levier", "📏 Leviers et morphologie"], ["conseils", "💡 Conseils de coach"], ["progresser", "🚀 Progresser"], ["prog", "🪜 Progressions"], ["access", "♿ Adaptations"]];
const FREE_FIELDS = ["exec", "resp", "erreurs", "muscles"];
const block = (v) => Array.isArray(v) ? `<ul class="small" style="padding-left:18px;margin:6px 0">${v.map(x => `<li>${esc(typeof x === "string" ? x : Object.values(x).join(" : "))}</li>`).join("")}</ul>` : typeof v === "object" && v ? `<ul class="small" style="padding-left:18px;margin:6px 0">${Object.entries(v).map(([k, x]) => `<li><b>${esc(k)}</b> : ${esc(Array.isArray(x) ? x.join(", ") : x)}</li>`).join("")}</ul>` : `<p class="small" style="margin:6px 0">${esc(v)}</p>`;
routes.fiche = async () => {
  await Promise.all([E.loadFiches(), E.loadLib()]);
  const f = E.ficheOf(R.param);
  const back = "__hist";
  if (!f) { $app.innerHTML = header("Fiche", "", { back }) + `<main class="page"><p class="empty">Fiche introuvable.</p></main>`; return; }
  const fam = f.fam || {}, alts = E.alternatives(f.name).slice(0, 10), deep = premium();
  const recordE = Math.round(E.currentE1rm(f.name));
  $app.innerHTML = header("Fiche technique", "", { back }) + `<main class="page">
    <h1 class="h1 mt8" style="color:var(--red)">${esc(f.name)}</h1><p class="small muted">${esc(E.musclesOf(f.name).join(" · "))}${fam.nom ? ` · ${esc(fam.nom)}` : ""}</p>
    ${f.video ? `<a class="btn btn-red btn-sm mt12" href="${esc(f.video)}" target="_blank" rel="noopener" style="width:100%">▶️ Voir la vidéo de Thomas</a>` : ""}
    ${recordE ? `<div class="card mt12"><div class="lbl">📈 Ton 1RM estimé</div><b class="num" style="font-size:26px">${recordE} kg</b></div>` : ""}
    <div class="card mt12">${f.setup ? `<div class="lbl">🛠️ Installation</div><p class="small mt4">${esc(f.setup)}</p>` : ""}${f.cues?.length ? `<div class="lbl mt12">🎯 Points clés</div>${block(f.cues)}` : ""}${f.note ? `<p class="small muted mt8" style="margin-bottom:0">${esc(f.note)}</p>` : ""}</div>
    ${FIELD.filter(([k]) => fam[k] && (deep || FREE_FIELDS.includes(k))).map(([k, l]) => `<div class="card mt12"><div class="lbl">${l}</div>${block(fam[k])}</div>`).join("")}
    ${deep ? "" : (() => { const lk = FIELD.filter(([k]) => fam[k] && !FREE_FIELDS.includes(k)); return lk.length ? `<div class="card mt12 locked" style="position:relative;min-height:220px"><div class="lbl">🔬 Biomécanique complète</div><p class="small muted mt4">${lk.map(([, l]) => l).join(" · ")}</p>${lockVeil("Bâtisseur", "Moments, courbe de résistance, leviers, conseils de coach et progressions.")}</div>` : ""; })()}
    ${alts.length ? `<h2 class="sec">🔄 Variantes du même mouvement</h2><div class="list">${alts.map(n => `<button class="li" data-a="go" data-r="fiche" data-p="${esc(n)}"><span class="grow">${esc(n)}</span>${I.chev}</button>`).join("")}</div>` : ""}
  </main>`;
};

// =====================================================================
// CARNET DE SÉANCE
// =====================================================================
let restT = null, restEnd = 0, restTotal = 0, clockT = null;
actions.start = async () => {
  const cur = S().current, ns = E.nextSession();
  if (ns && !weekOpen(ns.week) && !cur) return go("offers");
  sessionStorage.removeItem("cxs.min");
  if (cur) return go("workout");
  await Promise.all([E.loadPrograms(), E.loadFiches(), E.loadLib()]);
  const s0 = E.buildSession(); if (!s0) return toast("Choisis d'abord un programme.");
  durationSheet((min, mode, idx) => { let s = idx != null ? E.buildSession(idx) : mode === "adapt" ? E.buildMerged(true) : mode === "full" ? E.buildMerged(false) : s0; if (mode === "express") s = E.expressSession(s, min); s = apresFeu(s); s.target = min; s.start = new Date().toISOString(); update(st => st.current = s); if (s.expressNote) toast(`⚡ Séance express ${min} min : ${s.expressNote}${s.allegeNote ? " · " + s.allegeNote : ""}`); else if (s.allegeNote) toast(s.allegeNote); go("workout"); }, s0.title, E.mergeCandidate(), { feu: true });
};
// Choisir n'importe quelle séance du programme au lancement (faite, loupée, déplacée ou à venir) : le calendrier n'est pas touché,
// la séance faite prend sa place dans la semaine au moment de l'enregistrer
function autreSeanceBlock() {
  const pl = S().plan, p = pl && E.program(pl.programId); if (!p || p.s.length < 2) return "";
  const cur = E.nextSession()?.idx, done = E.doneIn(pl.programId, pl.cycle || 1, pl.week);
  return `<div class="card soft mt8" id="autre-seance"><b class="small">🔄 Quelle séance veux-tu faire ?</b><div class="chips wrap mt8">${p.s.map((x, i) => `<button class="chip ${i === cur % p.s.length ? "on" : ""}" data-a="start-autre" data-v="${i}">${done.has(i) ? "✓ " : ""}${esc(x[0])}</button>`).join("")}</div></div>`;
}
actions["start-autre"] = (b, d) => {
  const w = document.getElementById("sheet"), p = E.program(S().plan?.programId); if (!w || !p) return;
  w._idx = +d.v; w._mode = "";
  w.querySelectorAll('[data-a="start-autre"]').forEach(x => x.classList.toggle("on", x === b));
  const h = w.querySelector("h2.h2"); if (h) h.textContent = p.s[+d.v][0];
  const m = w.querySelector("#merge-card"); if (m) m.style.display = "none";
};
// Durée visée de la séance : compte à rebours pendant toute la séance
export function durationSheet(onGo, title = "Ta séance", merge = null, opts = {}) {
  const last = S().settings.sessionMin ?? (S().profile?.sessionMin || 45);
  sheet(`<h2 class="h2">${esc(title)}</h2>${opts.feu ? feuStartBlock() : ""}${opts.feu ? autreSeanceBlock() : ""}${merge ? `<div class="card soft mt8" id="merge-card"><b class="small">🔗 Une séance à rattraper ?</b><p class="xs muted" style="margin:4px 0 8px">Tu peux faire aujourd'hui « ${esc(title)} » et « ${esc(merge.title)} » en une seule séance. Ce n'est pas obligatoire : souvent, mieux vaut simplement reprendre le fil.</p>
      <div class="chips wrap"><button class="chip on" data-a="mg-pick" data-v="">Seulement celle-ci</button><button class="chip" data-a="mg-pick" data-v="adapt">Fusionner, version adaptée</button><button class="chip" data-a="mg-pick" data-v="full">Fusionner tout</button></div>
      <p class="xs muted" style="margin:6px 0 0">Adaptée : exercices en double regroupés, environ un tiers de séries en moins. Tu peux ensuite retirer ou changer des exercices.</p></div>` : ""}<div class="card soft mt12"><b class="small">⚡ Séance express</b><p class="xs muted" style="margin:4px 0 8px">Peu de temps ? Les mouvements principaux sont gardés, l'isolation et les dernières séries sautent, les repos raccourcissent.</p>
      <div class="chips wrap">${[10, 20, 30, 45].map(m => `<button class="chip" data-a="dur-express" data-v="${m}">${m} min</button>`).join("")}</div></div>
    <p class="small muted mt12">Ou la séance complète : combien de temps as-tu ? Le compte à rebours te dit si tu es dans les temps.</p>
    <div class="chips wrap mt12">${[30, 40, 45, 50, 60, 75, 90].map(m => `<button class="chip ${m === last ? "on" : ""}" data-a="dur-pick" data-v="${m}">${m} min</button>`).join("")}<button class="chip ${last === 0 ? "on" : ""}" data-a="dur-pick" data-v="0">Sans chrono</button></div>
    <label class="field mt12"><span>Ou une durée précise (minutes)</span><input id="dur-x" inputmode="numeric" placeholder="ex. 35"></label>
    <button class="btn btn-red mt16" data-a="dur-go">C'est parti</button>`, (w) => { w._go = onGo; w._min = last; });
}
actions["dur-express"] = (b, d) => { const w = document.getElementById("sheet"), go2 = w._go; update(st => st.settings.sessionMin = +d.v); closeSheet(); go2(+d.v, "express", w._idx); };
actions["dur-pick"] = (b, d) => { const w = document.getElementById("sheet"); w._min = +d.v; w.querySelectorAll('[data-a="dur-pick"]').forEach(x => x.classList.toggle("on", x === b)); w.querySelector("#dur-x").value = ""; };
actions["dur-go"] = () => { const w = document.getElementById("sheet"), x = num(w.querySelector("#dur-x").value); const min = x > 0 && x < 300 ? Math.round(x) : w._min; update(st => st.settings.sessionMin = min); const go2 = w._go, mode = w._mode || ""; closeSheet(); go2(min, mode, w._idx); };
actions["mg-pick"] = (b, d) => { const w = document.getElementById("sheet"); w._mode = d.v; w.querySelectorAll('[data-a="mg-pick"]').forEach(x => x.classList.toggle("on", x === b)); if (d.v) w._min = Math.max(w._min || 0, d.v === "full" ? 90 : 75); w.querySelectorAll('[data-a="dur-pick"]').forEach(x => x.classList.toggle("on", +x.dataset.v === w._min)); };
// ---------- Corriger ou supprimer une séance faite ----------
let wEdit = null;
// Détail complet d'une séance faite : séries, RPE, techniques, notes, records, grade
// Récap : prévu et écart avec la dernière fois, série par série
function recapBloc(w, e) {
  const r = recapExercice(w, e, S().workouts); if (!r.series.length || (!r.prevu && !r.avant.length)) return "";
  const col = (x) => x > 0 ? "var(--good)" : x < 0 ? "var(--red)" : "var(--muted)";
  return `<div class="xs mt8" style="padding-top:6px;border-top:1px dashed var(--line)">${r.prevu ? `<span class="muted">Prévu : ${esc(r.prevu.replace(/x/g, "×"))}</span><br>` : ""}${r.avant.length ? `<span class="muted">Dernière fois : ${r.avant.map(serieTxt).join(" · ")}</span><br>${r.series.map((x, i) => `Série ${i + 1} <b style="color:${col(x.ecart.sens)}">${esc(x.ecart.txt)}</b>`).join(" · ")}` : ""}</div>`;
}
actions["w-detail"] = (b, d) => {
  const w = S().workouts.find(x => x.id === +d.id); if (!w) return;
  const mins = Math.round((new Date(w.end) - new Date(w.start)) / 6e4), g = gradeOf(w.volume || 0), like = weightLike(w.volume || 0);
  const rpe = (v) => v != null ? ` @${String(v).replace(".", ",")}` : "";
  const rv = S().reviews?.[String(w.id)]?.data, rvE = (e) => rv?.ex?.[w.exercises.indexOf(e)];
  if (rv && !S().reviews[String(w.id)].seen_at) { update(st => { st.reviews[String(w.id)].seen_at = new Date().toISOString(); }); cloud().then(c => c?.reviewSeen?.([w.id])).catch(() => { }); }
  const exs = w.exercises.filter(e => e.sets.some(s => s.done)).map(e => {
    const as = E.isAssisted(e.name), n = { i: 0 };
    return `<div class="card soft mt8" style="padding:12px"><b>${esc(e.name)}</b>${e.name !== e.orig && e.orig ? ` <span class="xs muted">(remplace ${esc(e.orig)})</span>` : ""}
      ${(e.recsHit || []).length ? `<div class="xs mt4">🏆 ${e.recsHit.map(r => `${recLabel(r.k)[1]} : ${esc(r.txt)}`).join(" · ")}</div>` : ""}
      ${e.sets.filter(s => s.done).map(s => {
        const lab = s.type === "W" ? "Échauf." : "Série " + (++n.i), tech = (s.tech || []).map(t => `${(E.TECHS.find(x => x[1] === t) || ["⚡"])[0]} ${t}${E.techSummary(t, s.td?.[t]) ? " (" + E.techSummary(t, s.td[t]) + ")" : ""}`);
        return `<div class="row between small" style="padding:5px 0;border-top:1px solid var(--line);align-items:flex-start;gap:8px"><span class="muted" style="min-width:64px">${lab}${s.type && s.type !== "N" && s.type !== "W" ? `<br><span class="xs">${E.SET_TYPES[s.type]}</span>` : ""}</span>
          <span class="grow" style="text-align:right"><b>${s.kg ? (as ? "aide " : "") + E.fmtKg(s.kg) + " kg × " : ""}${s.reps ?? "–"}${e.unit === "s" ? " s" : ""}</b>${rpe(s.rpe)}${s.pain ? " ⚠️" : ""}${tech.length ? `<br><span class="xs muted">${tech.map(esc).join(" · ")}</span>` : ""}${s.note ? `<br><span class="xs muted">📝 ${esc(s.note)}</span>` : ""}</span></div>`; }).join("")}
      ${e.myNote ? `<div class="xs muted mt4">📝 ${esc(e.myNote)}</div>` : ""}${recapBloc(w, e)}${rvE(e) ? `<div class="rv-box mt8 xs">${rvE(e).c ? `<b>✍️ Thomas :</b> ${esc(rvE(e).c)}` : "<b>✍️ Thomas</b>"}${Object.entries(rvE(e).sets || {}).map(([j, t]) => `<br>· Série ${+j + 1} : ${esc(t)}`).join("")}</div>` : ""}</div>`; }).join("");
  sheet(`<h2 class="h2">${esc(w.title)}</h2><p class="xs muted">${fmtDate(today(new Date(w.end)), { weekday: "long", day: "numeric", month: "long" })} · ${new Date(w.start).toTimeString().slice(0, 5)}</p>
    <div class="stat3 mt8"><div><b>${mins}</b><span>min</span></div><div><b>${w.setsDone ?? 0}</b><span>séries</span></div><div><b>${((w.volume || 0) / 1000).toFixed(1).replace(".", ",")}</b><span>tonnes</span></div></div>
    <div class="card soft mt8" style="padding:12px;text-align:center"><b>${g.icon} Grade ${g.name}</b><div class="xs muted mt4">${(w.volume || 0) >= 100 ? `Tu as soulevé l'équivalent ${like.txt.replace(/^une? /, m => m.startsWith("une") ? "d'une " : "d'un ").replace(/^(\d)/, "de $1")} ${like.icon}` : ""}</div></div>
    ${rv ? revueHaut(rv) : ""}
    ${exs}
    <button class="btn btn-red mt12" data-a="w-reopen" data-id="${w.id}">✏️ Rouvrir et modifier la séance</button>
    <div class="row mt8" style="gap:8px"><button class="btn btn-line btn-sm grow" data-a="w-edit" data-id="${w.id}">🕒 Heure, durée, corrections</button><button class="btn btn-ghost btn-sm grow" data-a="w-del" data-id="${w.id}" style="color:var(--red)">🗑️ Supprimer</button></div>
    <button class="btn btn-line mt8" data-a="set-close">Fermer</button>`);
};
actions["w-edit"] = (b, d) => { const w = S().workouts.find(x => x.id === +d.id); if (!w) return; wEdit = JSON.parse(JSON.stringify(w)); wEditSheet(); };
function wEditSheet() {
  const w = wEdit, dt = new Date(w.start), loc = new Date(dt.getTime() - dt.getTimezoneOffset() * 6e4).toISOString();
  sheet(`<h2 class="h2">✏️ Corriger la séance</h2><input class="inp mt8" style="text-align:left;font-weight:700" value="${esc(w.title)}" data-c="we-title" aria-label="Nom de la séance">
    <div class="grid2 mt8"><label class="field"><span>Date</span><input type="date" value="${loc.slice(0, 10)}" data-c="we-date" max="${today()}"></label><label class="field"><span>Commencée à</span><input type="time" value="${loc.slice(11, 16)}" data-c="we-time"></label></div>
    <label class="field mt8"><span>⏱️ Durée de la séance (minutes)</span><input inputmode="numeric" value="${durOf(w)}" data-c="we-dur"></label>
    <p class="xs muted mt4">Fin : ${new Date(w.end).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}. Dans la communauté, la séance apparaît à l'heure où tu l'as faite.</p>
    ${w.exercises.map((ex, ei) => `<div class="card mt12"><div class="row between"><b class="small">${esc(ex.name)}</b><button class="icon-btn sm" data-a="we-exdel" data-e="${ei}" aria-label="Retirer l'exercice">${I.close}</button></div>
      ${ex.sets.map((st, si) => st.type === "W" && !st.done ? "" : `<div class="row mt8" style="gap:5px"><button class="rk" data-a="we-done" data-e="${ei}" data-s="${si}" style="width:28px;height:28px;border-radius:50%;border:1.5px solid var(--line);background:${st.done ? "var(--gradbtn)" : "var(--paper)"};color:#fff;flex:none" aria-label="Série faite">${st.done ? "✓" : ""}</button><span class="xs muted" style="width:18px;text-align:center">${st.type === "W" ? "É" : ex.sets.slice(0, si + 1).filter(x => x.type !== "W").length}</span>${ex.bw ? "" : `<input class="inp" style="width:74px" inputmode="decimal" value="${st.kg ?? ""}" data-c="we-kg" data-e="${ei}" data-s="${si}" aria-label="Charge"><span class="xs muted">kg</span>`}<input class="inp" style="width:60px" inputmode="numeric" value="${st.reps ?? ""}" data-c="we-reps" data-e="${ei}" data-s="${si}" aria-label="Répétitions"><span class="xs muted">${ex.unit === "s" ? "s" : "rép."}</span><button class="icon-btn sm" data-a="we-sdel" data-e="${ei}" data-s="${si}" aria-label="Retirer la série" style="margin-left:auto">${I.close}</button></div>`).join("")}
      <button class="link xs mt8" data-a="we-sadd" data-e="${ei}">+ Ajouter une série</button></div>`).join("")}
    <button class="btn btn-red mt16" data-a="we-save">Enregistrer les corrections</button><button class="btn btn-ghost mt8" data-a="w-del" data-id="${w.id}" style="color:var(--red)">🗑️ Supprimer la séance</button>`, null, { keep: true });
}
const weSet = (el) => wEdit.exercises[+el.dataset.e].sets[+el.dataset.s];
changes["we-title"] = (el) => { wEdit.title = el.value.trim() || wEdit.title; };
changes["we-kg"] = (el) => { const v = num(el.value); weSet(el).kg = v > 0 ? v : null; };
changes["we-reps"] = (el) => { const v = num(el.value); weSet(el).reps = v > 0 ? Math.round(v) : null; };
// Début = date + heure saisies ; fin = début + durée (le chrono oublié ou la séance notée après coup se corrigent ici)
const weMove = () => { if (!wEdit) return; const d = document.querySelector('[data-c="we-date"]')?.value, t = document.querySelector('[data-c="we-time"]')?.value || "12:00"; if (!d) return; const m = num(document.querySelector('[data-c="we-dur"]')?.value || "") || Math.round((new Date(wEdit.end) - new Date(wEdit.start)) / 6e4); const st = new Date(`${d}T${t}:00`); if (isNaN(st)) return; wEdit.start = st.toISOString(); wEdit.end = new Date(st.getTime() + Math.max(1, Math.min(400, Math.round(m))) * 6e4).toISOString(); };
changes["we-date"] = weMove; changes["we-time"] = weMove;
changes["we-dur"] = () => weMove();
actions["we-done"] = (b, d) => { const s = wEdit.exercises[+d.e].sets[+d.s]; s.done = !s.done; wEditSheet(); };
actions["we-sdel"] = (b, d) => { wEdit.exercises[+d.e].sets.splice(+d.s, 1); wEditSheet(); };
actions["we-sadd"] = (b, d) => { const ex = wEdit.exercises[+d.e], l = ex.sets.filter(s => s.type !== "W").at(-1) || { kg: null, reps: 8 }; ex.sets.push({ ...l, type: "N", done: true, tech: [], note: "" }); wEditSheet(); };
actions["we-exdel"] = (b, d) => { if (!confirm("Retirer cet exercice de la séance ?")) return; wEdit.exercises.splice(+d.e, 1); wEditSheet(); };
actions["we-save"] = () => { weMove(); const w = wEdit; E.saveWorkout(w); wEdit = null; closeSheet(); pushStats(); toast("Séance corrigée"); rerender(); autoPublier(S().workouts.find(x => x.id === w.id)).catch(() => { }); };
actions["w-del"] = (b, d) => { if (!confirm("Supprimer cette séance ? Ses séries seront effacées de ton historique.")) return; E.deleteWorkout(+d.id); wEdit = null; closeSheet(); pushStats(); toast("Séance supprimée"); rerender(); };
actions["dur-change"] = () => durationSheet((min) => { update(st => st.current.target = min); rerender(); }, "Changer la durée");
// Abandon : on s'est trompé de séance → rien n'est enregistré
actions.abandon = () => {
  const cur = S().current; if (!cur) return;
  if (cur.reopen) { if (!confirm("Annuler les modifications ? La séance enregistrée reste telle quelle.")) return; actions["rest-skip"]?.(); actions["chrono-close"](); clearInterval(clockT); update(st => { st.current = null; }); return go("carnet"); }
  const done = cur.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
  if (!confirm(done ? `Abandonner « ${cur.title} » ? ${done > 1 ? `Les ${done} séries déjà validées ne seront pas enregistrées.` : "La série déjà validée ne sera pas enregistrée."}` : `Abandonner « ${cur.title} » ?`)) return;
  try { actions["rest-skip"]?.(); } catch { }
  clearInterval(clockT); sessionStorage.removeItem("cxs.min");
  update(st => { st.current = null; });
  toast("Séance abandonnée"); go("home");
};
actions.resume = () => { sessionStorage.removeItem("cxs.min"); go("workout"); };
actions.minimize = () => { sessionStorage.setItem("cxs.min", "1"); go("home"); };

routes.workout = async () => {
  const cur = S().current; if (!cur) return go("train");
  await Promise.all([E.loadPrograms(), E.loadFiches(), E.loadLib()]);
  sessionStorage.removeItem("cxs.min");
  // Les séries d'échauffement masquées (« pas d'échauffement » sur l'exercice) ne comptent pas
  const vis = (e) => e.sets.filter(s => !(e.noWu && s.type === "W" && !s.done));
  const doneSets = cur.exercises.reduce((a, e) => a + vis(e).filter(s => s.done).length, 0), all = cur.exercises.reduce((a, e) => a + vis(e).length, 0);
  $app.innerHTML = `<header class="top"><div class="row1"><button class="icon-btn" data-a="minimize" aria-label="Réduire">${I.back}</button><h1 style="font-size:20px">${esc(cur.title)}</h1>${cur.reopen || cur.backdate ? "" : `<button class="icon-btn" data-a="wk-pause" aria-label="${cur.pausedAt ? "Reprendre la séance" : "Mettre la séance en pause"}" title="${cur.pausedAt ? "Reprendre" : "Pause"}" style="font-size:18px">${cur.pausedAt ? "▶️" : "⏸️"}</button>`}<button class="icon-btn" data-a="abandon" aria-label="Abandonner la séance" title="Abandonner la séance" style="font-size:18px">🗑️</button><button class="btn btn-red btn-sm" data-a="finish" style="width:auto">${cur.reopen ? "Enregistrer" : "Terminer"}</button></div>
      <div class="sub">${cur.reopen || cur.backdate ? `<button class="link" data-a="dur-edit" style="color:inherit">⏱️ ${durOf(cur)} min ✏️</button>` : cur.target ? `<button class="link" data-a="dur-change" style="color:inherit">⏳ <span id="clock">0:00</span></button>` : `⏱️ <span id="clock">0:00</span>`} · ${doneSets}/${all} séries${cur.free || cur.reopen ? "" : ` · semaine ${cur.week} · ${esc(cur.phase)}`}</div>
      ${cur.target && !cur.reopen && !cur.backdate ? `<div class="tbar"><i id="tbar"></i></div><div class="xs" id="tpace" style="margin-top:4px"></div>` : ""}</header>
    <main class="page" style="padding-bottom:200px">
    ${cur.pausedAt ? `<div class="card mt8" style="box-shadow:0 0 0 2px var(--warn) inset"><b>⏸️ Séance en pause depuis ${new Date(cur.pausedAt).toTimeString().slice(0, 5)}</b><p class="small muted" style="margin:4px 0 8px">Le temps de pause ne compte pas dans la durée. Tu peux quitter l'écran, ta séance reste là.</p><button class="btn btn-red btn-sm" data-a="wk-pause" style="width:100%">▶️ Reprendre la séance</button></div>` : ""}
    ${cur.reopen ? `<div class="card soft mt8"><b class="small">✏️ Séance rouverte</b><p class="xs muted" style="margin:4px 0 0">${fmtDate(today(new Date(cur.end)), { weekday: "long", day: "numeric", month: "long" })} · corrige une série, ajoute une note ou une sensation, puis « Enregistrer ».</p></div>` : ""}
    ${cur.backdate ? `<div class="card soft mt8"><b class="small">📅 Séance faite le ${fmtDate(cur.backdate, { weekday: "long", day: "numeric", month: "long" })}</b><p class="xs muted" style="margin:4px 0 0">Note ce que tu as fait (valide les séries), puis « Terminer » : elle sera rangée ce jour-là et ta série reste intacte.</p></div>` : ""}
    ${cur.comeback ? `<p class="small red">Reprise après une pause : charges allégées de 10 % aujourd'hui.</p>` : ""}
    <div class="row between small muted"><span>${adv() ? "Mode avancé : % et RPE visibles" : "RPE visible · % masqués"}</span><button class="link" data-a="adv-toggle">${adv() ? "Simplifier" : "Afficher les %"}</button></div>
    ${cur.exercises.length > 1 ? `<button class="btn btn-line btn-sm mt8" data-a="ex-order" style="width:100%">↕️ Réorganiser les exercices</button>` : ""}
    ${S().settings?.setHintSeen ? "" : `<div class="card soft mt8 row" style="gap:10px;align-items:center"><span style="font-size:22px">👆</span><span class="xs grow">Touche le <b>numéro d'une série</b> (case en pointillés) pour ajouter une note, une sensation, une douleur, une technique ou changer son type.</span><button class="icon-btn sm" data-a="set-hint-ok" aria-label="J'ai compris">✕</button></div>`}
    ${cur.exercises.length ? `<div class="row mt8" style="gap:8px"><button class="btn btn-line btn-sm grow" data-a="fx-live">💪 Volume par muscle</button><button class="btn btn-line btn-sm grow" data-a="fx-presse">⚡ Pressé ?</button></div>` : ""}
    ${cur.exercises.map((ex, xi) => exerciseBlock(ex, xi)).join("")}
    ${cur.exercises.length ? "" : `<p class="empty">Ajoute ton premier exercice.</p>`}
    <button class="btn btn-line mt16" data-a="add-ex">${I.plus.replace("<svg", '<svg width="20"')} Ajouter un exercice</button>
    <button class="btn btn-red mt12" data-a="finish">${cur.reopen ? "Enregistrer les modifications" : "Terminer la séance"}</button></main>`;
  tickClock(); clearInterval(clockT); clockT = setInterval(tickClock, 1000);
  if (restEnd > Date.now()) showRest();
};
const mmss = (s) => `${s < 0 ? "−" : ""}${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, "0")}`;
function tickClock() {
  const c = document.getElementById("clock"), cur = S().current; if (!c || !cur) return clearInterval(clockT);
  const s = Math.floor(E.actifMs(cur) / 1000);
  if (cur.pausedAt) { c.textContent = `${mmss(s)} · en pause`; return; }
  if (!cur.target) { c.textContent = mmss(s); return; }
  const left = cur.target * 60 - s; c.textContent = left >= 0 ? `${mmss(left)} restantes` : `${mmss(left)} de dépassement`;
  const bar = document.getElementById("tbar"); if (bar) { bar.style.width = `${Math.min(100, s / (cur.target * 60) * 100)}%`; bar.style.background = left < 0 ? "var(--warn)" : ""; }
  const sets = cur.exercises.flatMap(e => e.sets.filter(x => x.type !== "W")), done = sets.filter(x => x.done).length;
  const p = document.getElementById("tpace"); if (p && sets.length) { const should = Math.round(sets.length * s / (cur.target * 60)), diff = done - should; const perSet = cur.target * 60 / sets.length; p.textContent = diff >= 1 ? `En avance de ${Math.round(diff * perSet / 60)} min` : diff <= -1 ? `En retard de ${Math.round(-diff * perSet / 60)} min · raccourcis tes repos` : "Dans les temps"; p.style.color = diff <= -2 ? "var(--warn)" : ""; }
}
function targetTxt(ex) {
  return E.parseScheme(ex.scheme).map(g => `${g.sets}×${g.lo}${g.hi !== g.lo ? "-" + g.hi : ""}${g.pct && adv() ? ` à ${g.pct} %` : ""}${g.rpe ? ` RPE ${String(g.rpe).replace(".", ",")}` : ""}${g.ds ? " + dégressive" : ""}`).join(" puis ");
}
function exerciseBlock(ex, xi) {
  const unit = ex.unit === "s" ? "Sec" : "Reps";
  let n = 0;
  const L = E.lastExercise(ex.name), prevW = L ? L.ex.sets.filter(s => s.done && s.type !== "W") : [], prevWu = L ? L.ex.sets.filter(s => s.done && s.type === "W") : [];
  const asst = E.isAssisted(ex.name), prevTxt = (s) => s ? `${s.kg ? (asst ? "aide " : "") + kgTxt(s.kg) + " kg × " : ""}${s.reps ?? "–"}${ex.unit === "s" ? " s" : ""}${s.rpe != null ? ` @${String(s.rpe).replace(".", ",")}` : ""}${s.type && s.type !== "N" && s.type !== "W" ? ` · ${E.SET_TYPES[s.type]}` : ""}${(s.tech || []).length ? ` · ${s.tech.join(", ")}` : ""}${s.note ? ` · « ${s.note} »` : ""}` : "";
  let wi = 0, wu = 0;
  const stall = E.stalls().find(x => x.name === ex.name);
  const sugBox = ex.sug ? (premium() ? `<div class="sug">💡 <b>Suggestion</b> · ${esc(ex.sug.txt)}<br><span class="xs muted">Dernière fois : ${esc(ex.sug.last)}</span></div>` : `<div class="sug">💡 Dernière fois : <b>${esc(ex.sug.last)}</b> <button class="lock" data-a="go" data-r="offers" style="margin-left:4px">🔒 Suggestion Premium</button></div>`) : "";
  // Exercice terminé ou replié à la main : une ligne de résumé, on rouvre d'un geste
  const fin = ex.sets.filter(z => z.type !== "W"), nFait = fin.filter(z => z.done).length;
  if (ex.closed) { const best = fin.filter(z => z.done).reduce((a, z) => (z.kg || 0) * (z.reps || 0) > (a?.kg || 0) * (a?.reps || 0) ? z : a, null);
    return `<article class="card ex exmini${ex.ss ? " ssx" : ""}"${ex.ss ? ` style="--ss:${E.ssCol(ex.ss)}"` : ""} data-a="ex-fold" data-x="${xi}"><span class="em">${nFait === fin.length && fin.length ? "✅" : "▸"}</span><span class="grow"><b>${esc(ex.name)}</b><br><span class="xs muted">${nFait}/${fin.length} séries${best ? ` · meilleure ${best.kg ? fr(best.kg, 1) + " kg × " : ""}${best.reps ?? "–"}${best.rpe ? " @" + String(best.rpe).replace(".", ",") : ""}` : ""}</span></span><span class="xs muted">Ouvrir ▾</span></article>`; }
  const ssList = ex.ss ? S().current.exercises.map((e, i) => [e, i]).filter(([e]) => e.ss === ex.ss) : [], ssPos = ssList.findIndex(([, i]) => i === xi) + 1, ssSt = ex.ss ? ` style="--ss:${E.ssCol(ex.ss)}"` : "";
  return `<article class="card ex${ex.ss ? " ssx" : ""}"${ssSt}><button class="exfold" data-a="ex-fold" data-x="${xi}" aria-label="Replier l'exercice">▴ Replier</button><div class="head"><div class="grow">
      <div>${ex.ss ? `<span class="tag sstag">🔗 Superset ${esc(ex.ss)}${ssList.length > 1 ? ` · ${ssPos}/${ssList.length}` : ""}</span>` : ""}<span class="tag">${E.KIND_LABEL[ex.kind] || ex.kind}</span>${ex.tempo ? `<span class="tag">Tempo ${esc(ex.tempo)}</span>` : ""}<span class="tag">⏱️ ${Math.floor(ex.rest / 60)}:${String(ex.rest % 60).padStart(2, "0")}</span></div>
      <h3 class="mt8">${esc(ex.name)} <button class="link xs" data-a="ex-hist" data-x="${xi}" style="font-weight:600">📈 Historique</button></h3><div class="xs muted mt4">🎯 ${targetTxt(ex)}${ex.name !== ex.orig ? ` · remplace ${esc(ex.orig)}` : ""}${adv() && ex.e1 ? ` · e1RM ${fr(ex.e1)} kg` : ""}</div>
      ${!ex.bw && ex.sets.every(s => !s.kg) ? `<div class="xs mt8 red">Première fois : choisis une charge qui te laisse 2 à 3 répétitions en réserve. L'app calcule la suite.</div>` : ""}
      ${ex.note ? `<div class="xs mt8">📝 ${esc(ex.note)}</div>` : ""}${cueOf(ex) ? `<div class="cue mt8">🗣️ <b>Thomas :</b> ${esc(cueOf(ex))}</div>` : ""}</div></div>
    <div class="acts"><button data-a="go" data-r="fiche" data-p="${esc(ex.name)}">📖 Fiche</button><button data-a="ex-swap" data-x="${xi}">🔄 Remplacer</button><button data-a="ex-prog" data-x="${xi}">📈 Progression</button><button data-a="ex-rest" data-x="${xi}">⏱️ Repos</button><button data-a="ex-ss" data-x="${xi}">🔗 ${ex.ss ? "SS " + esc(ex.ss) : "Superset"}</button><button data-a="ex-video" data-x="${xi}">📹 Vidéo${(ex.videos || []).length ? " ✓" : ""}</button>${!isCoach() && !S().current?.mirror ? `<button data-a="ex-question" data-x="${xi}">💬 Question</button>` : ""}${isCoach() && S().current?.mirror ? `<button data-a="ex-cue" data-x="${xi}">🗣️ Consigne</button>` : ""}<button data-a="ex-more" data-x="${xi}">${I.dots.replace("<svg", '<svg width="18"')}</button></div>
    ${sugBox}
    ${ex.live ? `<div class="sug" style="box-shadow:0 0 0 1.5px var(--red) inset">🎚️ ${esc(ex.live.txt)}<div class="row mt8" style="gap:8px"><button class="btn btn-red btn-xs" data-a="live-adj" data-x="${xi}" data-v="1">Appliquer</button><button class="btn btn-line btn-xs" data-a="live-adj" data-x="${xi}" data-v="0">Garder</button></div></div>` : ""}
    ${L ? `<details class="prevbox"><summary>↺ La dernière fois · ${fmtDate(today(new Date(L.date)), { weekday: "short", day: "numeric", month: "short" })}${L.week ? ` · semaine ${L.week}` : ""}</summary><div class="xs mt4">${L.ex.sets.filter(s => s.done).map((s, i) => `<div>${s.type === "W" ? "Échauf." : "Série " + (L.ex.sets.filter(x => x.done && x.type !== "W").indexOf(s) + 1)} : ${esc(prevTxt(s))}</div>`).join("")}${L.ex.myNote ? `<div class="mt4">📝 ${esc(L.ex.myNote)}</div>` : ""}</div></details>` : ""}
    ${(() => { const past = notesPassees(ex.name); return past.length ? `<details class="prevbox"><summary>📝 Mes notes des séances précédentes (${past.length})</summary><div class="xs mt4">${past.map(p => `<div class="mt4"><b>${fmtDate(p.d, { weekday: "short", day: "numeric", month: "short" })}</b> · ${p.l.map(esc).join(" · ")}</div>`).join("")}</div></details>` : ""; })()}
    ${stall ? `<div class="sug" style="box-shadow:0 0 0 1.5px var(--warn) inset">📹 <b>Tu bloques sur cet exercice depuis ${stall.weeks} semaines.</b> Filme une série de profil et envoie-la à Thomas : il corrige ta technique et ajuste ta progression. <button class="link xs" data-a="stall-video" data-n="${esc(ex.name)}">Envoyer une vidéo</button></div>` : ""}
    ${(() => {
      const row = (s, si) => {
      const lab = s.type === "W" ? "É" : String(++n);
      const pv = s.type === "W" ? prevWu[wu++] : prevW[wi++];
      const meta = [s.type !== "N" ? `<span class="tag ${s.type === "W" ? "" : "r"}" ${s.type === "E" ? `data-a="tq-edit" data-x="${xi}" data-s="${si}" style="cursor:pointer"` : ""}>${E.SET_TYPES[s.type]}${s.type === "E" && s.tq?.["À l'échec"] != null ? ` à ${s.tq["À l'échec"]}` : ""}</span>` : "", ...(s.tech || []).map(t => `<span class="tag" ${E.TECH_DETAIL[t] ? `data-a="tq-edit" data-x="${xi}" data-s="${si}" style="cursor:pointer"` : ""}>${(E.TECHS.find(x => x[1] === t) || ["⚡"])[0]} ${esc(t)}${E.techSummary(t, s.td?.[t]) ? ` · ${esc(E.techSummary(t, s.td[t]))}` : ""}</span>`), `<span>${s.lo !== s.hi ? `${s.lo}-${s.hi}` : s.lo} ${unit.toLowerCase()} · RPE ${String(s.trpe).replace(".", ",")}${adv() && s.pct ? ` · ${s.pct} %` : ""}</span>`, s.pain ? `<span class="tag" style="background:var(--warn);color:#fff">Douleur</span>` : ""].filter(Boolean).join("");
      return `<div class="swwrap"><div class="swbg"><span>🗑️ Supprimer</span></div><div class="set ${s.done ? "done" : ""} ${s.type === "W" ? "w" : ""}" data-sw data-x="${xi}" data-s="${si}"><button class="n" data-a="set-menu" data-x="${xi}" data-s="${si}" aria-label="Notes et options de la série">${lab}${s.type !== "N" && s.type !== "W" ? `<small>${E.SET_TYPES[s.type].split(" ")[0].toLowerCase()}</small>` : ""}${pv ? `<small class="npv">préc.<br>${pv.kg != null && pv.kg !== "" ? fr(pv.kg, 1) + "×" : ""}${pv.reps ?? "–"}${pv.rpe ? "<br>@" + String(pv.rpe).replace(".", ",") : ""}</small>` : ""}</button>
        <input inputmode="decimal" data-i="set" data-k="kg" data-x="${xi}" data-s="${si}" value="${ex.bw ? kgTxt(s.kg || "") : kgTxt(s.kg)}" placeholder="${ex.bw ? "PDC" : E.isAssisted(ex.name) ? "aide" : "kg"}" aria-label="${E.isAssisted(ex.name) ? "Aide (poids en moins)" : "Charge"}">
        <input inputmode="numeric" data-i="set" data-k="reps" data-x="${xi}" data-s="${si}" value="${s.reps ?? ""}" placeholder="${s.lo}" aria-label="${unit}">
        <button class="rpe-btn ${s.rpe == null ? "ph" : ""}" data-a="rpe-pick" data-x="${xi}" data-s="${si}" aria-label="RPE de la série">${s.rpe != null ? String(s.rpe).replace(".", ",") : String(s.trpe).replace(".", ",")}</button>
        <button class="tick" data-a="tick" data-x="${xi}" data-s="${si}" aria-label="Valider la série">${I.check}</button>
        <textarea class="snote" rows="${Math.min(6, Math.max(1, Math.ceil((s.note || "").length / 34)))}" data-i="setnote" data-x="${xi}" data-s="${si}" placeholder="${pv?.note ? "La dernière fois : " + esc(pv.note) : "Note…"}" aria-label="Note de la série">${esc(s.note || "")}</textarea><button class="tqbtn" data-a="set-tq" data-x="${xi}" data-s="${si}" aria-label="Techniques d'intensification">⚡ Techniques</button>
        <div class="setmeta">${meta}${ex.unit === "s" && s.type !== "W" ? ` <button class="chip sm" data-a="chrono" data-x="${xi}" data-s="${si}">⏱️ Chrono</button>` : ""}</div></div></div>`;
      };
      const wIdx = ex.sets.map((x, i) => i).filter(i => ex.sets[i].type === "W"), tIdx = ex.sets.map((x, i) => i).filter(i => ex.sets[i].type !== "W");
      const mob = ex.mob || [];
      const wbox = ex.noWu ? `<div class="xs muted mt8">Pas d'échauffement pour cet exercice · <button class="link xs" data-a="wu-toggle" data-x="${xi}">en ajouter un</button></div>`
        : `<div class="wubox mt8"><div class="row between"><b class="small">🔥 Échauffement</b><span class="row" style="gap:10px"><button class="link xs" data-a="wu-mob" data-x="${xi}">+ Mobilité</button><button class="link xs" data-a="add-set" data-x="${xi}" data-t="W">+ Série</button><button class="link xs muted" data-a="wu-toggle" data-x="${xi}">Pas besoin</button></span></div>
          ${mob.map((m, mi) => `<div class="row mt4" style="gap:8px;align-items:center"><button class="tick sm ${m.done ? "on" : ""}" data-a="wu-mob-done" data-x="${xi}" data-v="${mi}" aria-label="Fait">${I.check}</button><span class="grow small">${esc(m.t)}</span><button class="icon-btn sm" data-a="wu-mob-del" data-x="${xi}" data-v="${mi}" aria-label="Retirer">✕</button></div>`).join("")}
          ${wIdx.length ? `<div class="sethead mt4"><span>Montée</span><span>${ex.bw ? "Lest" : "Kg"}</span><span>${unit}</span><span>RPE</span><span></span></div>${wIdx.map(i => row(ex.sets[i], i)).join("")}` : mob.length ? "" : `<p class="xs muted" style="margin:6px 0 0">Ajoute des séries de montée en charge ou des exercices de mobilité.</p>`}</div>`;
      return wbox + `<div class="sethead mt8"><span>Série</span><span>${ex.bw ? "Lest" : E.isAssisted(ex.name) ? "Aide kg" : "Kg"}</span><span>${unit}</span><span>RPE</span><span></span></div>` + tIdx.map(i => row(ex.sets[i], i)).join("");
    })()}
    <div class="row mt8" style="gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-xs" data-a="add-set" data-x="${xi}">+ Série</button>${ex.sets.some(s => !s.done) && ex.sets.length > 1 ? `<button class="btn btn-ghost btn-xs" data-a="ex-all" data-x="${xi}" style="margin-left:auto">✓ Tout valider</button>` : ""}</div>
    <label class="field mt8"><span>📝 Ma note sur l'exercice <small class="muted">(gardée pour la prochaine fois)</small></span><textarea rows="${(ex.myNote ?? S().exoNotes?.[ex.name] ?? "").length > 40 ? 3 : 1}" data-i="exnote" data-x="${xi}" placeholder="Ex. siège cran 4, gêne épaule droite">${esc(ex.myNote ?? S().exoNotes?.[ex.name] ?? "")}</textarea></label><button class="link xs mt4" data-a="go" data-r="notes">Toutes mes notes et conseils</button>
  </article>`;
}
changes["i:set"] = (el) => {
  const ex = S().current.exercises[+el.dataset.x], si = +el.dataset.s, s = ex.sets[si], k = el.dataset.k;
  const v = num(el.value);
  if (k === "kg") { s.kg = isNaN(v) ? null : v; ex.sets.forEach((o, i) => { if (i > si && !o.done && o.g === s.g && o.type === s.type) o.kg = s.kg; }); if (ex.e1 && s.kg) s.pct = Math.round((s.kg + (ex.bwAdd || 0)) / ex.e1 * 100); }
  else if (k === "reps") s.reps = isNaN(v) ? null : Math.round(v);
  else s.rpe = isNaN(v) ? null : Math.min(10, Math.max(5, v));
  save();
};
changes["i:exnote"] = (el) => { const ex = S().current.exercises[+el.dataset.x]; ex.myNote = el.value; const st = S(); st.exoNotes = st.exoNotes || {}; if (el.value.trim()) st.exoNotes[ex.name] = el.value; else delete st.exoNotes[ex.name]; save(); };
changes["i:setnote"] = (el) => { S().current.exercises[+el.dataset.x].sets[+el.dataset.s].note = el.value; if (el.classList.contains("snote")) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; } save(); };
// Effort de la série : on choisit, on n'écrit pas
export const RPE_INFO = { 6: ["Facile", "4 rép. ou plus en réserve"], 6.5: ["Facile à modéré", "3 à 4 rép. en réserve"], 7: ["Modéré", "3 rép. en réserve"], 7.5: ["Assez dur", "2 à 3 rép. en réserve"], 8: ["Dur", "2 rép. en réserve"], 8.5: ["Très dur", "1 à 2 rép. en réserve"], 9: ["Effort extrême", "1 rép. en réserve"], 9.5: ["Presque maximal", "peut-être 1 rép. de plus"], 10: ["Effort maximal", "aucune rép. en réserve"] };
const RPE_STEPS = [6, 7, 7.5, 8, 8.5, 9, 9.5, 10];
let rpeSel = null;
function rpeSheet(xi, si) {
  const s = S().current.exercises[xi].sets[si], v = rpeSel ?? s.rpe ?? s.trpe ?? 8, info = RPE_INFO[v] || ["", ""];
  sheet(`<h2 class="h3 center">Effort de la série (RPE)</h2><div class="rpe-big">${String(v).replace(".", ",")}</div><p class="center mt8" style="margin-bottom:0"><b>${info[0]}</b></p><p class="small muted center" style="margin-top:4px">${info[1]}</p>
    <div class="rpe-seg">${RPE_STEPS.map(r => `<button class="${r === v ? "on" : ""}" data-a="rpe-set" data-x="${xi}" data-s="${si}" data-v="${r}">${String(r).replace(".", ",")}</button>`).join("")}</div>
    ${s.trpe ? `<p class="xs muted center mt8">Prévu : RPE ${String(s.trpe).replace(".", ",")}</p>` : ""}
    <div class="row mt16" style="gap:8px"><button class="btn btn-line" style="flex:0 0 34%" data-a="rpe-clear" data-x="${xi}" data-s="${si}">Effacer</button><button class="btn btn-red grow" data-a="rpe-ok" data-x="${xi}" data-s="${si}">Terminé</button></div>`, null, { keep: !!document.getElementById("sheet") });
}
actions["rpe-pick"] = (b, d) => { rpeSel = null; rpeSheet(+d.x, +d.s); };
actions["rpe-set"] = (b, d) => { rpeSel = +d.v; buzz(8); rpeSheet(+d.x, +d.s); };
actions["rpe-ok"] = (b, d) => { const s = S().current.exercises[+d.x].sets[+d.s]; s.rpe = rpeSel ?? s.rpe ?? s.trpe; rpeSel = null; save(); closeSheet(); rerender(); };
actions["rpe-clear"] = (b, d) => { S().current.exercises[+d.x].sets[+d.s].rpe = null; rpeSel = null; save(); closeSheet(); rerender(); };
actions["adv-toggle"] = () => { update(st => st.settings.adv = !adv()); rerender(); };
// Records de l'exercice : charge la plus lourde, meilleur 1RM estimé, meilleur volume sur une série (comparés à tout l'historique)
function recordsFor(ex, s) {
  if (s.type === "W" || !s.kg || !s.reps || ex.unit === "s" || E.isAssisted(ex.name)) return [];
  const best = { kg: 0, e1: 0, vol: 0 }; let seen = false;
  (E.hist() || []).forEach(w => (w.exercises || []).filter(x => x.name === ex.name).forEach(x => (x.sets || []).filter(t => t.done && t.type !== "W" && t.kg && t.reps).forEach(t => {
    seen = true; best.kg = Math.max(best.kg, t.kg); best.e1 = Math.max(best.e1, E.e1rm(t.kg, t.reps, t.rpe ?? t.trpe)); best.vol = Math.max(best.vol, t.kg * t.reps);
  })));
  if (!seen) return [];
  const here = { kg: s.kg, e1: E.e1rm(s.kg, s.reps, s.rpe ?? s.trpe), vol: s.kg * s.reps }, got = ex.rec || (ex.rec = { kg: 0, e1: 0, vol: 0 }), out = [];
  if (here.kg > best.kg && here.kg > got.kg) out.push({ k: "kg", v: here.kg, txt: `${E.fmtKg(here.kg)} kg (avant ${E.fmtKg(best.kg)})` });
  if (here.e1 > best.e1 * 1.005 && here.e1 > got.e1 * 1.005) out.push({ k: "e1", v: here.e1, txt: `${E.fmtKg(Math.round(here.e1 * 10) / 10)} kg (avant ${E.fmtKg(Math.round(best.e1 * 10) / 10)})` });
  if (here.vol > best.vol && here.vol > got.vol) out.push({ k: "vol", v: here.vol, txt: `${E.fmtKg(here.vol)} kg (${E.fmtKg(s.kg)} × ${s.reps})` });
  got.kg = Math.max(got.kg, here.kg); got.e1 = Math.max(got.e1, here.e1); got.vol = Math.max(got.vol, here.vol);
  if (out.length) (ex.recsHit = ex.recsHit || []).push(...out.map(r => ({ k: r.k, txt: r.txt })));
  return out;
}
actions.tick = (b, d) => {
  const ex = S().current.exercises[+d.x], s = ex.sets[+d.s];
  if (S().current.pausedAt) { const c = S().current; c.pauseMs = E.pauseMs(c); c.pausedAt = null; toast("Séance reprise 💪"); }
  s.done = !s.done;
  if (s.done && s.reps == null) s.reps = s.lo;
  const recs = s.done ? recordsFor(ex, s) : [];
  save(); buzz(s.done ? 18 : 8); rerender();
  if (recs.length) setTimeout(() => celebrate(ex.name, recs), 250);
  if (s.done) startRest(s.type === "W" ? 60 : ex.rest);
  if (s.done && s.type !== "W" && detKeys(s).some(t => !Object.keys(s.td?.[t] || {}).length)) techQtySheet(+d.x, +d.s);
};
// Menu « combien ? » pour chaque technique d'intensification utilisée sur la série
const detKeys = (s) => [...new Set([...(s.tech || []), ...(s.type === "E" ? ["À l'échec"] : [])])].filter(t => E.TECH_DETAIL[t]);
const tdOf = (s, t) => ((s.td = s.td || {})[t] = s.td[t] || {});
const syncTq = (s, t) => { const q = E.techQty(t, s.td?.[t]); s.tq = { ...(s.tq || {}) }; if (q != null) s.tq[t] = q; else delete s.tq[t]; };
function techQtySheet(xi, si) {
  const ex = S().current.exercises[xi], s = ex?.sets[si]; if (!s) return;
  const ts = detKeys(s); if (!ts.length) return;
  const sc = ex.step || 2.5;
  ts.forEach(t => { const D = E.TECH_DETAIL[t], d = tdOf(s, t); if (D.list && !(d.list || []).length) d.list = [{}]; if (D.list?.prefill === "drop" && d.list.length && d.list[0].kg == null && s.kg) d.list[0].kg = E.roundTo(s.kg * .8, sc); });
  const inp = (t, f, v, extra) => `<input class="chip" style="width:100%;text-align:center" ${f[2] === "text" ? "" : 'inputmode="decimal"'} ${extra} placeholder="${esc(f[1])}" value="${v ?? ""}">`;
  sheet(`<h2 class="h2">⚡ Technique d'intensification</h2><p class="xs muted">${esc(ex.name)} · série ${si + 1}${s.kg ? ` · ${E.fmtKg(s.kg)} kg × ${s.reps ?? "–"}` : ""}</p>
    ${ts.map(t => { const D = E.TECH_DETAIL[t], d = tdOf(s, t); return `<div class="card soft mt12" style="padding:12px"><b>${(E.TECHS.find(x => x[1] === t) || [""])[0]} ${esc(t)}</b>
      ${(D.fields || []).map(f => f[2] === "chips" ? `<div class="lbl mt8">${esc(f[1])}</div><div class="chips wrap mt4">${f[3].map(o => `<button class="chip ${d[f[0]] === o ? "on" : ""}" data-a="td-chip" data-x="${xi}" data-s="${si}" data-t="${esc(t)}" data-f="${f[0]}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`
        : `<label class="field mt8"><span>${esc(f[1])}</span>${inp(t, f, d[f[0]], `data-i="tdf" data-x="${xi}" data-s="${si}" data-t="${esc(t)}" data-f="${f[0]}" data-ty="${f[2] || "num"}"`)}</label>`).join("")}
      ${D.list ? `<div class="lbl mt12">${esc(D.list.label)}</div><div class="row xs muted" style="gap:6px;padding-left:28px">${D.list.fields.map(f => `<span class="grow" style="text-align:center">${esc(f[1])}</span>`).join("")}<span style="width:36px"></span></div>${(d.list || []).map((r, j) => `<div class="row mt4" style="gap:6px;align-items:center"><span class="num" style="width:22px">${j + 1}</span>${D.list.fields.map(f => `<div class="grow">${inp(t, f, r[f[0]], `data-i="tdl" data-x="${xi}" data-s="${si}" data-t="${esc(t)}" data-j="${j}" data-f="${f[0]}" data-ty="${f[2] || "num"}"`)}</div>`).join("")}<button class="icon-btn" data-a="td-del" data-x="${xi}" data-s="${si}" data-t="${esc(t)}" data-j="${j}" aria-label="Supprimer la ligne">✕</button></div>`).join("")}
        <button class="btn btn-line btn-sm mt8" data-a="td-add" data-x="${xi}" data-s="${si}" data-t="${esc(t)}">${esc(D.list.add)}</button>` : ""}</div>`; }).join("")}
    <button class="btn btn-red mt16" data-a="set-close">OK</button>`);
}
const tdVal = (el) => el.dataset.ty === "text" ? el.value.trim() : (el.value.trim() === "" ? "" : num(el.value));
changes["i:tdf"] = (el) => { const s = S().current.exercises[+el.dataset.x].sets[+el.dataset.s], t = el.dataset.t; tdOf(s, t)[el.dataset.f] = tdVal(el); syncTq(s, t); save(); rerender(); };
changes["i:tdl"] = (el) => { const s = S().current.exercises[+el.dataset.x].sets[+el.dataset.s], t = el.dataset.t, d = tdOf(s, t); (d.list = d.list || [])[+el.dataset.j] = { ...(d.list[+el.dataset.j] || {}), [el.dataset.f]: tdVal(el) }; syncTq(s, t); save(); rerender(); };
actions["td-chip"] = (b, d) => { const s = S().current.exercises[+d.x].sets[+d.s], x = tdOf(s, d.t); x[d.f] = x[d.f] === d.v ? "" : d.v; syncTq(s, d.t); save(); techQtySheet(+d.x, +d.s); rerender(); };
actions["td-add"] = (b, d) => { const s = S().current.exercises[+d.x].sets[+d.s], x = tdOf(s, d.t), last = (x.list || []).at(-1) || {}; (x.list = x.list || []).push(d.t === "Dropset" && last.kg ? { kg: E.roundTo(last.kg * .8, S().current.exercises[+d.x].step || 2.5) } : {}); save(); techQtySheet(+d.x, +d.s); };
actions["td-del"] = (b, d) => { const s = S().current.exercises[+d.x].sets[+d.s], x = tdOf(s, d.t); x.list.splice(+d.j, 1); syncTq(s, d.t); save(); techQtySheet(+d.x, +d.s); rerender(); };
actions["tq-edit"] = (b, d) => techQtySheet(+d.x, +d.s);
// Chrono pour les exercices tenus (gainage, planche…) : compte les secondes, vibre au but, remplit la série
let CH = null;
function chronoDraw() {
  const el = document.getElementById("ch-time"); if (!el || !CH) return;
  const left = CH.prep ? Math.ceil((CH.t0 - Date.now()) / 1000) : null;
  if (CH.prep && left <= 0) { CH.prep = false; CH.t0 = Date.now(); buzz(30); }
  if (CH.prep) { el.textContent = String(Math.max(1, left)); el.style.opacity = ".6"; return; }
  el.style.opacity = "1";
  const sec = CH.run ? Math.floor((Date.now() - CH.t0) / 1000) : CH.el;
  if (CH.run) CH.el = sec;
  el.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  if (CH.run && CH.goal && sec >= CH.goal && !CH.hit) { CH.hit = true; buzz(60); toast("Objectif atteint 🎯"); }
  const ok = document.getElementById("ch-ok"); if (ok) ok.textContent = `Valider ${sec} s`;
}
// Le chrono est un bandeau flottant : l'écran reste libre (défiler, noter, valider une autre série) pendant qu'il tourne
function chronoSheet() {
  if (!CH || !S().current) { document.getElementById("chbar")?.remove(); return; }
  const ex = S().current.exercises[CH.x]; if (!ex) { document.getElementById("chbar")?.remove(); return; }
  let el = document.getElementById("chbar");
  if (!el) { el = document.createElement("div"); el.id = "chbar"; el.className = "rest chrono-f"; document.body.append(el); }
  el.innerHTML = `<div class="row between" style="gap:8px"><div style="min-width:0"><div class="xs" style="opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">⏱️ ${esc(ex.name)} · série ${CH.s + 1}${CH.goal ? ` · objectif ${CH.goal} s` : ""}</div><span class="t" id="ch-time">0:00</span></div>
    <div class="row" style="gap:5px;flex:none">${CH.run || CH.prep ? `<button class="btn btn-xs" data-a="chrono-stop" aria-label="Pause">⏸</button>` : `<button class="btn btn-xs" data-a="chrono-go" aria-label="Démarrer">▶</button><button class="btn btn-xs" data-a="chrono-go" data-p="5">5 s</button>`}<button class="btn btn-xs" data-a="chrono-reset" aria-label="Remettre à zéro">↺</button><button class="btn btn-xs" id="ch-ok" data-a="chrono-ok">Valider ${CH.el || 0} s</button><button class="btn btn-xs" data-a="chrono-close" aria-label="Fermer le chrono">✕</button></div></div>`;
  clearInterval(CH.iv); CH.iv = setInterval(() => { if (!document.getElementById("ch-time") || !S().current) { clearInterval(CH?.iv); document.getElementById("chbar")?.remove(); return; } chronoDraw(); }, 200); chronoDraw();
}
actions["chrono-close"] = () => { if (CH?.iv) clearInterval(CH.iv); CH = null; document.getElementById("chbar")?.remove(); };
actions.chrono = (b, d) => { const ex = S().current.exercises[+d.x], s = ex.sets[+d.s]; if (CH?.iv) clearInterval(CH.iv); CH = { x: +d.x, s: +d.s, run: false, prep: false, el: 0, t0: 0, goal: s.lo || null, hit: false }; chronoSheet(); };
actions["chrono-go"] = (b, d) => { if (!CH) return; const prep = +d.p || 0; CH.hit = false; if (prep) { CH.prep = true; CH.t0 = Date.now() + prep * 1000; } else CH.t0 = Date.now() - CH.el * 1000; CH.run = true; chronoSheet(); };
actions["chrono-stop"] = () => { if (!CH) return; if (CH.run && !CH.prep) CH.el = Math.floor((Date.now() - CH.t0) / 1000); CH.run = false; CH.prep = false; chronoSheet(); };
actions["chrono-reset"] = () => { if (!CH) return; CH.run = false; CH.prep = false; CH.el = 0; CH.hit = false; chronoSheet(); };
actions["chrono-ok"] = () => {
  if (!CH) return; if (CH.run && !CH.prep) CH.el = Math.floor((Date.now() - CH.t0) / 1000);
  clearInterval(CH.iv); const ex = S().current.exercises[CH.x], s = ex.sets[CH.s], sec = CH.el; CH = null;
  document.getElementById("chbar")?.remove();
  if (sec > 0) { s.reps = sec; if (!s.done) { s.done = true; startRest(ex.rest); } save(); buzz(18); }
  rerender();
};
actions["prog-restore"] = async () => {
  try {
    const c = await cloud(); if (!c) return toast("Connecte-toi d'abord : Profil, puis Mon compte");
    try { await c.ensureSession(); } catch { toast("Connecte-toi d'abord avec thomboulet@gmail.com (Profil, Mon compte)"); return go("account"); }
    const { restoreMigrated } = await import("./account.js"), r = await restoreMigrated(true);
    if (!r?.p) return toast("Aucun programme TB trouvé sur ce compte");
    try { localStorage.setItem("cxs.progHeal", "2"); } catch { }
    toast("Programme restauré : 5 séances, semaine " + (S().plan?.week || 1)); rerender();
  } catch (e) { toast("Restauration impossible : " + e.message); }
};
actions["add-set"] = (b, d) => {
  const ex = S().current.exercises[+d.x];
  if (d.t === "W") { const top = ex.sets.find(s => s.type !== "W")?.kg; const w = ex.sets.filter(s => s.type === "W").length; ex.sets.splice(w, 0, { g: -1, type: "W", kg: top ? E.roundTo(top * .5, ex.step) : null, reps: 8, lo: 8, hi: 8, trpe: 5, rpe: null, pct: null, tech: [], note: "", done: false }); }
  else { const l = ex.sets.filter(s => s.type !== "W").at(-1) || ex.sets.at(-1); ex.sets.push({ ...l, type: l?.type === "T" ? "B" : (l?.type || "N"), tech: [...(l?.tech || [])], note: "", done: false, rpe: null, pain: false }); }
  save(); closeSheet(); rerender();
};
actions["ex-prog"] = (b, d) => progSheet(+d.x);
function progSheet(xi) {
  const ex = S().current.exercises[xi], e1 = Math.round(E.currentE1rm(ex.name) * 10) / 10, st = ex.step || 2.5, pending = ex.sets.filter(s => !s.done && s.type !== "W");
  const last = ex.sug?.last;
  sheet(`<h2 class="h2">📈 ${esc(ex.name)}</h2>${last ? `<p class="small muted mt4">Dernière fois : ${esc(last)}</p>` : ""}${ex.sug && premium() ? `<div class="sug">💡 ${esc(ex.sug.txt)}</div>` : ""}
    ${methodeBox(ex, xi)}
    <div class="lbl mt12">Aujourd'hui · ${pending.length} série${pending.length > 1 ? "s" : ""} à faire</div>
    ${ex.bw ? `<p class="small muted">Exercice au poids du corps : joue sur les répétitions ou ajoute du lest dans le carnet.</p>` : `<div class="row mt8" style="gap:6px">${[-2, -1, 1, 2].map(k => `<button class="btn btn-line btn-sm grow" data-a="pg-kg" data-x="${xi}" data-v="${k * st}">${k > 0 ? "+" : "−"}${E.fmtKg(Math.abs(k * st))} kg</button>`).join("")}</div>`}
    <div class="row mt8" style="gap:6px"><button class="btn btn-line btn-sm grow" data-a="pg-rep" data-x="${xi}" data-v="-1">−1 rep</button><button class="btn btn-line btn-sm grow" data-a="pg-rep" data-x="${xi}" data-v="1">+1 rep</button><button class="btn btn-line btn-sm grow" data-a="pg-set" data-x="${xi}">+1 série</button></div>
    ${ex.bw ? "" : `<div class="lbl mt16">Mon 1RM estimé · ${e1 ? E.fmtKg(e1) + " kg" : "pas encore connu"}</div>
    <p class="xs muted mt4">Il sert à calculer toutes tes charges sur cet exercice. Ajuste-le si les charges proposées sont trop légères ou trop lourdes : les prochaines séances suivent.</p>
    ${e1 ? `<div class="row mt8" style="gap:6px">${[-5, -2.5, 2.5, 5].map(v => `<button class="btn btn-line btn-sm grow" data-a="pg-e1" data-x="${xi}" data-v="${v}">${v > 0 ? "+" : "−"}${E.fmtKg(Math.abs(v))} kg</button>`).join("")}</div>` : `<p class="small">Fais une première série : l'app le calcule tout de suite après.</p>`}`}
    <button class="btn btn-red mt16" data-a="set-close">OK</button>`);
}
actions["pg-kg"] = (b, d) => { const ex = S().current.exercises[+d.x]; ex.sets.forEach(s => { if (!s.done && s.type !== "W") s.kg = E.roundTo((s.kg || 0) + +d.v, ex.step || 2.5); }); save(); toast(`${+d.v > 0 ? "+" : ""}${E.fmtKg(+d.v)} kg sur les séries restantes`); rerender(); progSheet(+d.x); };
actions["pg-rep"] = (b, d) => { const ex = S().current.exercises[+d.x]; ex.sets.forEach(s => { if (!s.done && s.type !== "W") { s.reps = Math.max(1, (s.reps || s.lo) + +d.v); s.lo = Math.max(1, s.lo + +d.v); s.hi = Math.max(s.lo, s.hi + +d.v); } }); save(); rerender(); progSheet(+d.x); };
actions["pg-set"] = (b, d) => { actions["add-set"](b, { x: d.x }); progSheet(+d.x); };
actions["pg-e1"] = (b, d) => {
  const ex = S().current.exercises[+d.x], add = ex.bwAdd || 0, lest = E.nudgeE1rm(ex.name, +d.v); if (!lest) return;
  // nudgeE1rm renvoie le 1RM du lest seul : pour un lesté, la base des % est lest + poids de corps
  const v = lest + add, old = ex.e1 || v; ex.e1 = v;
  ex.sets.forEach(s => { if (!s.done && s.kg) { s.kg = E.roundTo(Math.max(0, (s.kg + add) * v / old - add), ex.step || 2.5); if (s.pct) s.pct = Math.round((s.kg + add) / v * 100); } });
  save(); toast(`1RM estimé : ${E.fmtKg(v)} kg, charges recalculées`); rerender(); progSheet(+d.x);
};
actions["ex-rest"] = (b, d) => {
  const ex = S().current.exercises[+d.x];
  sheet(`<h2 class="h2">Temps de repos</h2><p class="small muted">${esc(ex.name)}</p><div class="chips wrap mt12">${[45, 60, 75, 90, 120, 150, 180, 240, 300].map(x => `<button class="chip ${ex.rest === x ? "on" : ""}" data-a="ex-rest-set" data-x="${d.x}" data-v="${x}">${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}</button>`).join("")}</div><label class="li mt12" style="padding:6px 0"><span class="grow small">📌 Toujours ce repos pour ${esc(ex.name)}</span><input type="checkbox" id="rest-keep" ${S().restFor?.[ex.name] ? "checked" : ""} style="width:22px;height:22px;accent-color:var(--red)"></label><p class="xs muted mt8">Le minuteur démarre tout seul dès que tu valides une série.</p>`);
};
actions["ex-rest-set"] = (b, d) => {
  const ex = S().current.exercises[+d.x], keep = document.getElementById("rest-keep")?.checked;
  update(st => { st.current.exercises[+d.x].rest = +d.v; st.restFor = st.restFor || {}; if (keep) st.restFor[ex.name] = +d.v; else delete st.restFor[ex.name]; });
  closeSheet(); rerender();
};
// Tout valider : chaque série pas encore faite est validée avec ce qui est écrit (ou la cible), un seul minuteur ensuite
actions["ex-all"] = (b, d) => {
  const ex = S().current.exercises[+d.x], todo = ex.sets.filter(s => !s.done); if (!todo.length) return;
  let last = null; const recs = [];
  ex.sets.forEach(s => { if (s.done) { if (s.kg != null) last = s.kg; return; } if (s.kg == null && last != null && s.type !== "W") s.kg = last; if (s.reps == null) s.reps = s.lo; s.done = true; if (s.kg != null) last = s.kg; if (s.type !== "W") recs.push(...recordsFor(ex, s)); });
  save(); buzz(25); rerender(); toast(`${todo.length} série${todo.length > 1 ? "s" : ""} validée${todo.length > 1 ? "s" : ""}`);
  if (recs.length) setTimeout(() => celebrate(ex.name, recs), 250);
  startRest(ex.rest);
};
actions["ex-more"] = (b, d) => {
  const xi = +d.x, ex = S().current.exercises[xi], L = S().current.exercises.length;
  sheet(`<h2 class="h2">${esc(ex.name)}</h2><div class="list mt12">
    ${xi > 0 ? `<button class="li" data-a="ex-move" data-x="${xi}" data-v="-1"><span class="grow">⬆️ Monter</span></button>` : ""}
    ${xi < L - 1 ? `<button class="li" data-a="ex-move" data-x="${xi}" data-v="1"><span class="grow">⬇️ Descendre</span></button>` : ""}
    <button class="li" data-a="ex-ss" data-x="${xi}"><span class="grow">🔗 Superset${ex.ss ? ` (actuel : ${esc(ex.ss)})` : ""}</span>${I.chev}</button>
    <button class="li" data-a="ex-tech" data-x="${xi}"><span class="grow">⚡ Technique sur toutes les séries</span>${I.chev}</button>
    <button class="li" data-a="ex-del" data-x="${xi}"><span class="grow" style="color:var(--red)">🗑️ Retirer de la séance</span></button></div>`);
};
actions["ex-order"] = () => orderSheet();
function orderSheet() {
  const a = S().current.exercises;
  sheet(`<h2 class="h2">Réorganiser</h2><p class="small muted">Change l'ordre de ta séance : machine prise, envie de commencer par un autre mouvement.</p>
    <div class="list mt12" id="ordlist">${a.map((ex, i) => `<div class="li" data-oi="${i}" style="gap:8px"><span class="num" style="width:22px">${i + 1}</span><span class="grow small"><b>${esc(ex.name)}</b><br><span class="xs muted">${ex.sets.filter(s => s.done).length}/${ex.sets.length} séries</span></span><span data-ohandle style="touch-action:none;cursor:grab;font-size:26px;padding:8px 6px;user-select:none" aria-label="Glisser pour déplacer">⠿</span></div>`).join("")}</div>
    <button class="btn btn-red mt12" data-a="set-close">Terminé</button>`);
}
// Glisser-déposer : on attrape la poignée ⠿, la ligne suit le doigt, les autres s'écartent
document.addEventListener("pointerdown", (e) => {
  const h = e.target.closest?.("[data-ohandle]"); if (!h) return;
  const row = h.closest("[data-oi]"), list = row.parentElement; e.preventDefault();
  const from = +row.dataset.oi; let to = from; const startY = e.clientY;
  const rows = [...list.children], rects = rows.map(r => r.getBoundingClientRect()), hgt = rects[from].height;
  row.style.cssText += ";position:relative;z-index:5;box-shadow:0 6px 18px #0008;background:var(--card,#1b222c)"; try { h.setPointerCapture(e.pointerId); } catch { }
  const mv = (ev) => {
    const dy = ev.clientY - startY; row.style.transform = `translateY(${dy}px)`;
    const c = rects[from].top + rects[from].height / 2 + dy;
    const f = rects.findIndex(r => c < r.top + r.height / 2); to = f === -1 ? rows.length - 1 : f;
    rows.forEach((r, k) => { if (k === from) return; r.style.transition = "transform .12s"; r.style.transform = from < to && k > from && k <= to ? `translateY(${-hgt}px)` : from > to && k < from && k >= to ? `translateY(${hgt}px)` : ""; });
  };
  const up = () => {
    h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up);
    if (to !== from && S().current) { const a = S().current.exercises; const [x] = a.splice(from, 1); a.splice(to, 0, x); save(); buzz?.(); }
    orderSheet();
  };
  h.addEventListener("pointermove", mv); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
});
actions["ord-mv"] = (b, d) => { const a = S().current.exercises, i = +d.x, j = i + +d.v; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; save(); orderSheet(); };
actions["ex-move"] = (b, d) => { const a = S().current.exercises, i = +d.x, j = i + +d.v; [a[i], a[j]] = [a[j], a[i]]; save(); closeSheet(); rerender(); };
actions["ex-del"] = (b, d) => { if (!confirm("Retirer cet exercice de la séance ?")) return; S().current.exercises.splice(+d.x, 1); save(); closeSheet(); rerender(); };
actions["ex-tech"] = (b, d) => {
  sheet(`<h2 class="h2">Technique d'intensification</h2><p class="small muted">S'applique à toutes les séries de travail.</p><div class="chips wrap mt12">${E.TECHS.map(([e, t]) => `<button class="chip" data-a="ex-tech-set" data-x="${d.x}" data-v="${esc(t)}">${e} ${esc(t)}</button>`).join("")}</div>`);
};
actions["ex-tech-set"] = (b, d) => { S().current.exercises[+d.x].sets.forEach(s => { if (s.type !== "W" && !s.tech.includes(d.v)) s.tech.push(d.v); }); save(); closeSheet(); rerender(); };
function setMenu(xi, si) {
  const ex = S().current.exercises[xi], s = ex.sets[si];
  sheet(`<h2 class="h2">Série ${si + 1} · ${esc(ex.name)}</h2>
    <div class="lbl mt12">Type de série</div><div class="chips wrap mt8">${Object.entries(E.SET_TYPES).filter(([k]) => s.type === "W" || ["N", "T", "B", "A"].includes(k)).map(([k, l]) => `<button class="chip ${s.type === k ? "on" : ""}" data-a="set-type" data-x="${xi}" data-s="${si}" data-v="${k}">${l}</button>`).join("")}</div>
    <div class="li mt8" style="padding:8px 0"><span class="grow">🩹 Douleur ou gêne</span><button class="switch ${s.pain ? "on" : ""}" data-a="set-pain" data-x="${xi}" data-s="${si}" aria-label="Douleur"></button></div>
    <div class="row mt12" style="gap:8px"><button class="btn btn-line btn-sm grow" data-a="set-dup" data-x="${xi}" data-s="${si}">Dupliquer</button><button class="btn btn-line btn-sm grow" data-a="set-del" data-x="${xi}" data-s="${si}" style="color:var(--red)">Supprimer</button></div>
    <button class="btn btn-red mt12" data-a="set-close">OK</button>`);
}
actions["set-menu"] = (b, d) => setMenu(+d.x, +d.s);
actions["set-type"] = (b, d) => { const s = S().current.exercises[+d.x].sets[+d.s]; s.type = d.v; if (d.v === "W") s.trpe = 5; save(); if (d.v === "E") { rerender(); techQtySheet(+d.x, +d.s); } else setMenu(+d.x, +d.s); };
actions["set-tech"] = (b, d) => { const s = S().current.exercises[+d.x].sets[+d.s], adding = !s.tech.includes(d.v); s.tech = adding ? [...s.tech, d.v] : s.tech.filter(t => t !== d.v); if (!adding && s.tq) delete s.tq[d.v]; save(); rerender(); if (adding && E.TECH_DETAIL[d.v]) techQtySheet(+d.x, +d.s); else if (d.tq) tqMenu(+d.x, +d.s); else setMenu(+d.x, +d.s); };
actions["set-pain"] = (b, d) => { const s = S().current.exercises[+d.x].sets[+d.s]; s.pain = !s.pain; save(); setMenu(+d.x, +d.s); };
actions["set-dup"] = (b, d) => { const a = S().current.exercises[+d.x].sets; a.splice(+d.s + 1, 0, { ...a[+d.s], tech: [...a[+d.s].tech], done: false, rpe: null }); save(); closeSheet(); rerender(); };
// Glisser une série vers la gauche pour la supprimer (avec « Annuler » pendant 5 s)
let swipe = null;
document.addEventListener("pointerdown", (e) => {
  const row = e.target.closest?.("[data-sw]"); if (!row || e.target.closest("button.tick")) return;
  swipe = { row, x0: e.clientX, y0: e.clientY, dx: 0, on: false, id: e.pointerId };
}, true);
document.addEventListener("pointermove", (e) => {
  if (!swipe || e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x0, dy = e.clientY - swipe.y0;
  if (!swipe.on) { if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.5 && dx < 0) { swipe.on = true; swipe.row.style.transition = "none"; document.activeElement?.blur?.(); } else if (Math.abs(dy) > 14) { swipe = null; return; } else return; }
  swipe.dx = Math.min(0, dx); swipe.row.style.transform = `translateX(${swipe.dx}px)`; swipe.row.parentElement.classList.add("sw-on"); swipe.row.parentElement.classList.toggle("armed", -swipe.dx > Math.min(130, swipe.row.getBoundingClientRect().width * .35)); e.preventDefault();
}, { passive: false, capture: true });
const swEnd = (e) => {
  if (!swipe || e.pointerId !== swipe.id) return; const { row, dx, on } = swipe; swipe = null; if (!on) return;
  const w = row.getBoundingClientRect().width;
  if (-dx > Math.min(130, w * .35) && S().current) {
    const ex = S().current.exercises[+row.dataset.x], si = +row.dataset.s, gone = ex.sets[si]; if (!gone) return;
    row.style.transition = "transform .15s"; row.style.transform = `translateX(-${w}px)`;
    setTimeout(() => {
      ex.sets.splice(si, 1); save(); buzz(14); rerender();
      document.getElementById("undo-bar")?.remove();
      const bar = document.createElement("div"); bar.id = "undo-bar";
      bar.style.cssText = "position:fixed;left:16px;right:16px;bottom:96px;z-index:200;background:#222a35;color:#fff;border-radius:14px;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;box-shadow:0 8px 24px #0008";
      bar.innerHTML = `<span>Série supprimée</span><button style="color:#7aa7ff;font-weight:700;background:none;border:0">Annuler</button>`;
      bar.querySelector("button").onclick = () => { if (S().current) { ex.sets.splice(Math.min(si, ex.sets.length), 0, gone); save(); rerender(); } bar.remove(); };
      document.body.appendChild(bar); setTimeout(() => bar.remove(), 5000);
    }, 140);
  } else { row.style.transition = "transform .15s"; row.style.transform = ""; row.parentElement.classList.remove("armed", "sw-on"); }
};
document.addEventListener("pointerup", swEnd, true);
document.addEventListener("pointercancel", swEnd, true);
actions["set-del"] = (b, d) => { S().current.exercises[+d.x].sets.splice(+d.s, 1); save(); closeSheet(); rerender(); };
actions["set-close"] = () => { closeSheet(); rerender(); };

// Choisir un exercice : recherche par nom ou par muscle, filtres muscle et matériel, fiche, exercice perso
const nrm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[-'’]/g, " ");
// Les mots qu'on tape vraiment pour chercher un muscle
const MUS_ALIAS = { "Pecs": "pectoraux poitrine pec", "Dos-largeur": "dos dorsaux dorsal grand dorsal lats largeur", "Dos-épaisseur": "dos epaisseur rhomboides milieu du dos", "Épaules-avant": "epaules epaule deltoide anterieur", "Épaules-latéral": "epaules epaule deltoide lateral", "Épaules-arrière": "epaules epaule deltoide posterieur arriere coiffe", "Trapèzes": "trapeze trap", "Biceps": "bras biceps", "Triceps": "bras triceps", "Avant-bras": "avant bras poignet prise grip", "Abdos": "abdominaux abdos ventre sangle gainage obliques core", "Lombaires": "bas du dos lombaires erecteurs", "Quadriceps": "jambes cuisses quadri quads", "Ischios": "jambes ischio jambiers ischios arriere cuisse", "Fessiers": "fesses fessier glutes", "Adducteurs": "adducteurs interieur cuisse", "Mollets": "mollet jambes", "Cou": "cou nuque", "Mobilite": "mobilite etirement souplesse", "Mobilité": "mobilite etirement souplesse echauffement", "Cardio": "cardio endurance conditionnement" };
const pk = { cb: null, title: "", q: "", mus: "", eq: "", multi: false, added: 0, pre: null };
export function filterExercises(q, mus, eq, pre = null) {
  const terms = nrm(q).split(/\s+/).filter(t => t.length > 1);
  const list = pre || E.allExercises();
  const qq = nrm(q).trim();
  const score = (n) => { const nn = nrm(n), m0 = E.musclesOf(n)[0]; let s = 0; if (qq && nn === qq) s += 20; else if (qq && nn.startsWith(qq)) s += 6; if (terms.every(t => nn.includes(t))) s += 4; if (terms.some(t => nrm(m0 + " " + (MUS_ALIAS[m0] || "")).includes(t))) s += 2; if (mus && m0 === mus) s += 2; return s; };
  const out = list.filter(n => {
    const ms = E.musclesOf(n);
    if (mus && !ms.includes(mus)) return false;
    if (eq && E.equipOf(n) !== eq) return false;
    if (!terms.length) return true;
    const hay = nrm(n + " " + ms.map(m => m + " " + (MUS_ALIAS[m] || "")).join(" ") + " " + E.equipOf(n));
    return terms.every(t => hay.includes(t) || hay.includes(t.replace(/s$/, "")));
  });
  return terms.length || mus ? out.map(n => [score(n), n]).sort((a, b) => b[0] - a[0] || a[1].localeCompare(b[1], "fr")).map(x => x[1]) : out;
}
export function pickExercise(cb, title = "Ajouter un exercice", opts = {}) {
  Object.assign(pk, { cb, title, multi: !!opts.multi, added: 0, pre: opts.pre || null }, opts.keep ? {} : { q: "", mus: opts.mus || "", eq: "" });
  drawPicker();
}
function drawPicker() {
  sheet(`<div class="row between"><h2 class="h2">${esc(pk.title)}</h2>${pk.multi ? `<button class="btn btn-red btn-xs" data-a="pick-done" style="width:auto">Terminé${pk.added ? ` (${pk.added})` : ""}</button>` : ""}</div>
    <div class="search mt12">${I.search}<input id="pq" placeholder="Nom ou muscle : squat, dorsaux, triceps…" autocomplete="off" value="${esc(pk.q)}"></div>
    <div class="mt8">${chips([["", "Tous les muscles"], ...E.MUSCLES.map(m => [m, m])], pk.mus, "pick-mus")}</div>
    <div class="mt4">${chips([["", "Tout le matériel"], ...E.EQUIP.map(m => [m, m])], pk.eq, "pick-eq")}</div>
    <div class="mt4">${chips([["", "Tous les faisceaux"], ...FX.MUSCLES_FX.flatMap(m => m.f.map(([h, n]) => [h, n.replace(/ \(.*\)/, "")]))], pk.fx || "", "pick-fx")}</div>
    <div id="pl" class="mt12"></div>`, (w) => {
    const inp = w.querySelector("#pq");
    inp.addEventListener("input", () => { pk.q = inp.value; drawPickList(); });
    drawPickList();
    w.querySelectorAll(".chips").forEach(r => { const on = r.querySelector(".chip.on"); if (on) r.scrollLeft = on.offsetLeft - 16; });
  });
}
function drawPickList() {
  const box = document.getElementById("pl"); if (!box) return;
  const r = filterExercises(pk.q, pk.mus, pk.eq, pk.pre).filter(n => !pk.fx || FX.headsOf(n, E.musclesOf).d.includes(pk.fx));
  box.innerHTML = `<p class="xs muted">${r.length} exercice${r.length > 1 ? "s" : ""}</p>` + (r.length ? `<div class="list">${r.slice(0, 150).map(n => `<div class="li" style="gap:6px"><button class="grow" style="text-align:left" data-a="pick-ex" data-n="${esc(n)}"><span class="small"><b>${esc(n)}</b></span><br><span class="xs muted">${esc(E.musclesOf(n).join(" · "))} · ${esc(E.equipOf(n))} · ${({ E: "↔️ étirement", C: "🎯 contraction", M: "⚖️ mixte" })[FX.headsOf(n, E.musclesOf).t]}</span></button><button class="icon-btn" data-a="pick-fiche" data-n="${esc(n)}" aria-label="Fiche technique">📖</button><button class="icon-btn" data-a="pick-ex" data-n="${esc(n)}" aria-label="Choisir">${I.plus.replace("<svg", '<svg width="18"')}</button></div>`).join("")}</div>` : `<p class="empty small">Aucun exercice.</p>`)
    + `<button class="btn btn-line btn-sm mt12" data-a="pick-new" style="width:100%">＋ Créer mon exercice${pk.q ? ` « ${esc(pk.q)} »` : ""}</button>`;
}
actions["pick-mus"] = (b, d) => { pk.mus = d.v; drawPicker(); };
actions["pick-eq"] = (b, d) => { pk.eq = d.v; drawPicker(); };
actions["pick-fx"] = (b, d) => { pk.fx = d.v; drawPicker(); };
actions["pick-ex"] = (b, d) => {
  if (pk.multi) { pk.cb?.(d.n); pk.added++; toast(`${d.n} ajouté`); b.closest(".li").style.opacity = ".5"; const t = document.querySelector('[data-a="pick-done"]'); if (t) t.textContent = `Terminé (${pk.added})`; return; }
  closeSheet(); pk.cb?.(d.n);
};
actions["pick-done"] = () => { closeSheet(); rerender(); };
// Fiche technique dans la fenêtre, avec retour à la liste
actions["pick-fiche"] = (b, d) => ficheSheet(d.n, true);
export function ficheSheet(name, backToPicker = false) {
  const f = E.ficheOf(name), fam = f?.fam || {};
  const li = (v) => Array.isArray(v) ? `<ul class="small" style="padding-left:18px;margin:6px 0">${v.map(x => `<li>${esc(typeof x === "string" ? x : Object.values(x).join(" : "))}</li>`).join("")}</ul>` : v ? `<p class="small" style="margin:6px 0">${esc(v)}</p>` : "";
  sheet(`${backToPicker ? `<button class="link small" data-a="pick-back">← Retour à la liste</button>` : ""}
    <h2 class="h2 mt8" style="color:var(--red)">${esc(name)}</h2><p class="small muted">${esc(E.musclesOf(name).join(" · "))} · ${esc(E.equipOf(name))}${fam.nom ? ` · ${esc(fam.nom.split("(")[0].trim())}` : ""}</p>
    ${f?.video ? `<a class="btn btn-red btn-sm mt12" href="${esc(f.video)}" target="_blank" rel="noopener" style="width:100%">▶️ Voir la vidéo de Thomas</a>` : ""}
    ${f?.setup ? `<div class="lbl mt12">🛠️ Installation</div>${li(f.setup)}` : ""}${f?.cues?.length ? `<div class="lbl mt12">🎯 Points clés</div>${li(f.cues)}` : ""}
    ${fam.exec ? `<div class="lbl mt12">▶️ Exécution</div>${li(fam.exec)}` : ""}${fam.erreurs ? `<div class="lbl mt12">⚠️ Erreurs fréquentes</div>${li(fam.erreurs)}` : ""}${fam.resp ? `<div class="lbl mt12">🌬️ Respiration</div>${li(fam.resp)}` : ""}
    ${!f ? `<p class="small muted mt12">Exercice créé par toi.</p>` : ""}
    <div class="row mt16" style="gap:8px">${f && !E.isCustomExercise(name) ? `<button class="btn btn-line btn-sm grow" data-a="go" data-r="fiche" data-p="${esc(name)}">Fiche complète</button>` : ""}${backToPicker ? `<button class="btn btn-red btn-sm grow" data-a="pick-ex" data-n="${esc(name)}">Choisir</button>` : ""}</div>`);
}
actions["pick-back"] = () => { pickExercise(pk.cb, pk.title, { multi: pk.multi, keep: true, pre: pk.pre }); };
actions["pick-new"] = () => {
  sheet(`<button class="link small" data-a="pick-back">← Retour à la liste</button><h2 class="h2 mt8">Créer mon exercice</h2>
    <form data-f="new-ex" class="mt12"><label class="field"><span>Nom</span><input name="n" value="${esc(pk.q)}" required maxlength="60"></label>
    <div class="grid2 mt8"><label class="field"><span>Muscle principal</span><select name="m1">${E.MUSCLES.map(m => `<option ${m === pk.mus ? "selected" : ""}>${m}</option>`).join("")}</select></label><label class="field"><span>Muscle secondaire</span><select name="m2"><option value="">Aucun</option>${E.MUSCLES.map(m => `<option>${m}</option>`).join("")}</select></label></div>
    <div class="grid2 mt8"><label class="field"><span>Matériel</span><select name="eq">${E.EQUIP.map(m => `<option ${m === pk.eq ? "selected" : ""}>${m}</option>`).join("")}</select></label><label class="field"><span>Mesuré en</span><select name="unit"><option value="reps">Répétitions</option><option value="s">Secondes</option></select></label></div>
    <label class="field mt8"><span>Points clés (facultatif)</span><textarea name="cues" rows="2" placeholder="Un conseil par ligne"></textarea></label>
    <button class="btn btn-red mt12">Créer et choisir</button></form>`);
};
forms["new-ex"] = (v) => {
  const n = v.n.trim(); if (!n) return;
  if (E.allExercises().some(x => x.toLowerCase() === n.toLowerCase())) return toast("Cet exercice existe déjà : cherche-le dans la liste.");
  update(st => (st.customExercises = st.customExercises || []).push({ n, mus: [v.m1, v.m2].filter(Boolean), eq: v.eq, unit: v.unit === "s" ? "s" : undefined, cues: v.cues.split("\n").map(x => x.trim()).filter(Boolean), setup: "" }));
  toast("Exercice créé"); closeSheet(); pk.cb?.(n); if (pk.multi) pickExercise(pk.cb, pk.title, { multi: true, keep: true });
};
actions["add-ex"] = async () => {
  await Promise.all([E.loadFiches(), E.loadLib()]);
  pickExercise((n) => { S().current.exercises.push(E.blankExercise(n)); save(); rerender(); setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 50); });
};
actions["ex-swap"] = async (b, d) => {
  await Promise.all([E.loadFiches(), E.loadLib()]);
  const xi = +d.x, ex = S().current.exercises[xi], alts = E.alternatives(ex.name);
  sheet(`<h2 class="h2">Remplacer</h2><p class="small muted">${esc(ex.name)} · machine prise, douleur, matériel absent : les charges sont recalculées.</p>
    <button class="btn btn-red btn-sm mt8" data-a="swap-any" data-x="${xi}" style="width:100%">🔎 Chercher par nom ou par muscle</button>
    ${ex.name !== ex.orig ? `<button class="btn btn-line btn-sm mt8" data-a="swap" data-x="${xi}" data-n="${esc(ex.orig)}" style="width:100%">Revenir à ${esc(ex.orig)}</button>` : ""}
    ${alts.length ? `<h3 class="sec">Variantes proches <small>${esc(E.musclesOf(ex.name)[0] || "")}</small></h3><div class="list">${alts.slice(0, 16).map(n => `<div class="li" style="gap:6px"><button class="grow" style="text-align:left" data-a="swap" data-x="${xi}" data-n="${esc(n)}"><span class="small"><b>${esc(n)}</b></span><br><span class="xs muted">${esc(E.musclesOf(n).join(" · "))} · ${esc(E.equipOf(n))}</span></button><button class="icon-btn" data-a="fiche-sheet" data-n="${esc(n)}" aria-label="Fiche">📖</button></div>`).join("")}</div>` : ""}`);
};
function doSwap(xi, n) {
  const cur = S().current, ex = cur.exercises[xi];
  // Remplacement pour cette séance seulement : le programme n'est pas modifié
  const fresh = E.blankExercise(n);
  ex.name = n; ex.unit = fresh.unit; ex.bw = fresh.bw; ex.step = fresh.step; ex.e1 = fresh.e1; ex.bwAdd = fresh.bwAdd; ex.sug = fresh.sug;
  const add = fresh.bwAdd || 0;
  ex.sets.forEach(s => { if (s.done) return; s.kg = fresh.bw ? null : fresh.e1 ? (s.type === "W" ? E.roundTo((fresh.sets[0].kg || 0) * .6, fresh.step) : E.roundTo(Math.max(0, E.loadFor(fresh.e1, s.lo, s.trpe) - add), fresh.step)) : fresh.sets[0].kg; s.pct = fresh.e1 && s.kg ? Math.round((s.kg + add) / fresh.e1 * 100) : null; });
  save(); closeSheet(); rerender(); toast("Exercice remplacé, charges recalculées");
}
actions.swap = (b, d) => doSwap(+d.x, d.n);
actions["stall-video"] = (b, d) => { window.__prefill = `Salut Thomas, je bloque sur ${d.n} depuis plusieurs semaines. Voici ma vidéo de profil : `; sessionStorage.setItem("cxs.min", "1"); go("chat"); };
actions["stall-snooze"] = (b, d) => { E.snoozeStall(d.n); toast("Rappel masqué pendant 3 semaines"); rerender(); };
actions["swap-any"] = (b, d) => pickExercise((n) => doSwap(+d.x, n), "Remplacer par", { mus: E.musclesOf(S().current.exercises[+d.x].name)[0] || "" });
actions["fiche-sheet"] = (b, d) => ficheSheet(d.n);

// Minuteur de repos (démarre seul à la validation d'une série)
function showRest() {
  document.querySelector(".rest")?.remove();
  const v = null;
  const el = document.createElement("div"); el.className = "rest";
  el.className = "rest" + (sessionStorage.getItem("cxs.restBig") === "1" ? " big" : "");
  el.innerHTML = `<div class="row between" style="gap:8px"><div class="row" style="gap:8px;align-items:baseline"><span class="xs" style="opacity:.8">⏱️</span><span class="t" id="rest-t"></span></div><div class="row" style="gap:5px">${v ? `<button class="xp" data-a="rest-big" aria-label="Afficher le verset">${sessionStorage.getItem("cxs.restBig") === "1" ? "▾" : "✝ ▴"}</button>` : ""}<button class="btn btn-xs" data-a="rest-add" data-v="-15">−15</button><button class="btn btn-xs" data-a="rest-add" data-v="30">+30</button><button class="btn btn-xs" data-a="rest-skip">Passer</button></div></div><div class="bar"><i id="rest-bar"></i></div>`;
  document.body.append(el);
  const tick = () => {
    const left = Math.max(0, Math.ceil((restEnd - Date.now()) / 1000)), t = document.getElementById("rest-t"), b = document.getElementById("rest-bar");
    if (!t) return clearInterval(restT);
    t.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; b.style.width = `${100 - left / restTotal * 100}%`;
    if (left <= 0) { clearInterval(restT); buzz([180, 90, 180]); if (Date.now() - restEnd < 3000) beep(); el.remove(); }
  };
  clearInterval(restT); tick(); restT = setInterval(tick, 250);
}
function startRest(sec) { restTotal = sec; restEnd = Date.now() + sec * 1000; showRest(); unlockAudio(); scheduleRest(sec, nextLabel()); }
// Ce qui vient après le repos (pour la notification) : prochain exercice avec une série à faire
function nextLabel() { const ex = (S().current?.exercises || []).find(e => e.sets.some(x => !x.done)); return ex ? ex.name : ""; }
actions["rest-add"] = (b, d) => { restEnd += +d.v * 1000; restTotal = Math.max(1, restTotal + +d.v); scheduleRest(Math.max(0, Math.round((restEnd - Date.now()) / 1000)), nextLabel()); };
actions["rest-big"] = () => { const big = sessionStorage.getItem("cxs.restBig") !== "1"; sessionStorage.setItem("cxs.restBig", big ? "1" : "0"); showRest(); };
actions["rest-skip"] = () => { if (restEnd > Date.now()) scheduleRest(0); restEnd = 0; clearInterval(restT); document.querySelector(".rest")?.remove(); };
onLeave(() => { });

// Pause : le chrono s'arrête, le repos en cours est annulé ; valider une série reprend la séance automatiquement
actions["wk-pause"] = () => {
  const cur = S().current; if (!cur) return;
  if (cur.pausedAt) { update(st => { st.current.pauseMs = E.pauseMs(st.current); st.current.pausedAt = null; }); toast("Séance reprise 💪"); }
  else { actions["rest-skip"](); update(st => { st.current.pausedAt = new Date().toISOString(); }); toast("Séance en pause : le temps ne compte plus"); }
  rerender();
};
actions.finish = () => {
  const cur = S().current, n = cur.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
  if (!n) { if (confirm("Aucune série validée. Abandonner cette séance ?")) { update(st => st.current = null); actions["rest-skip"](); go("home"); } return; }
  if (cur.reopen) {
    if (!confirm("Enregistrer les modifications de cette séance ?")) return;
    actions["rest-skip"](); clearInterval(clockT); actions["chrono-close"]();
    E.finishSession(cur); pushStats(); toast("Séance mise à jour"); return go("carnet");
  }
  if (!confirm("Terminer la séance et enregistrer tes séries ?")) return;
  actions["rest-skip"](); clearInterval(clockT); actions["chrono-close"]();
  // Chrono oublié : au-delà de 2 h 30 (ou du double de la durée visée), on demande la vraie durée
  if (cur.pausedAt) update(st => { st.current.pauseMs = E.pauseMs(st.current); st.current.pausedAt = null; });
  const el = Math.round(E.actifMs(S().current) / 6e4);
  if (!cur.backdate && !cur.durMin && (el > 150 || (cur.target && el > cur.target * 2))) {
    const r = prompt(`Le chrono indique ${el} min. Tu as peut-être oublié de l'arrêter : combien de temps a duré ta séance (en minutes) ?`, String(cur.target || 60));
    const m = num(r || ""); if (m > 0 && m < 400) cur.durMin = Math.round(m);
  }
  const late = !!cur.backdate;
  E.finishSession(cur); pushStats();
  if (late) { toast("Séance ajoutée à ton carnet ✅"); return go("carnet"); }
  go("done");
  autoPublier(S().workouts.at(-1)).catch(() => { });
};
routes.done = () => {
  const w = S().workouts.at(-1); if (!w) return go("home");
  const mins = Math.round((new Date(w.end) - new Date(w.start)) / 6e4);
  const adj = w.exercises.filter(e => !e.bw && e.sets.some(s => s.done && s.type !== "W")).map(e => {
    const g = E.parseScheme(e.scheme).at(-1); const s = E.suggestion(e.name, g.rpe || 8, g.lo, g.hi, e.step); return s ? { n: e.name, s } : null;
  }).filter(Boolean);
  const recsAll = w.exercises.flatMap(e => (e.recsHit || []).map(r => ({ ...r, name: e.name })));
  $app.innerHTML = `<section class="loader done" style="justify-content:flex-start;padding-top:calc(40px + var(--safe-t));text-align:center;overflow:auto">
    ${tbLogo(84)}
    <div><h1 class="h1" style="color:#fff">Séance terminée 💪</h1><p style="opacity:.8" class="mt8">${esc(w.title)}</p></div>
    <div style="width:100%;max-width:560px"><div class="stat3"><div data-a="done-dur" style="cursor:pointer"><b>${mins} ✏️</b><span>minutes</span></div><div><b>${w.setsDone}</b><span>séries</span></div><div><b>${(w.volume / 1000).toFixed(1).replace(".", ",")}</b><span>tonnes</span></div></div></div>
    ${medalHtml(w, { planned: w.exercises.reduce((a, e) => a + e.sets.filter(x => x.type !== "W").length, 0), recs: recsAll })}
    ${recsAll.length ? `<div style="width:100%;max-width:560px;text-align:left;background:rgba(255,255,255,.12);border-radius:18px;padding:14px"><b>🏆 Records battus pendant la séance</b>${recsAll.map(r => `<div class="row between small mt8"><span>${esc(r.name)} · ${recLabel(r.k)[1]}</span><b>${esc(r.txt)}</b></div>`).join("")}</div>` : ""}
    ${w.records.length ? `<div style="width:100%;max-width:560px;text-align:left;background:rgba(255,255,255,.12);border-radius:18px;padding:14px"><b>🏆 Nouveau${w.records.length > 1 ? "x" : ""} record${w.records.length > 1 ? "s" : ""}</b>${w.records.map(r => `<div class="row between small mt8"><span>${esc(r.name)}</span><b>${Math.round(r.after)} kg <span style="opacity:.7;font-weight:400">1RM estimé</span></b></div>`).join("")}</div>` : ""}
    ${adj.length ? `<div style="width:100%;max-width:560px;text-align:left;background:rgba(255,255,255,.12);border-radius:18px;padding:14px"><b>🎯 Pour la prochaine séance</b>${premium() ? adj.map(a => `<div class="small mt8"><b>${esc(a.n)}</b><br><span style="opacity:.85">${esc(a.s.txt)}</span></div>`).join("") : `<p class="small mt8" style="opacity:.85">Tes charges sont recalculées. Les conseils détaillés (charge ou reps à viser selon ton RPE) sont dans Premium.</p>`}</div>` : ""}
    ${blocPartageSeance(w)}
    ${!isCoach() && canMsg() ? `<button class="btn" style="max-width:560px;background:rgba(255,255,255,.16);color:#fff" data-a="share-coach" data-k="seance" data-id="${w.id}">💬 Envoyer le récap à Thomas</button>` : ""}
    <button class="btn" style="max-width:560px;background:#fff;color:var(--red)" data-a="go" data-r="home">Retour à l'accueil</button></section>`;
};

// =====================================================================
// CRÉER SON PROGRAMME : séances, exercices, séries écrites une par une, règles de surcharge, cycle entier
// =====================================================================
let draft = null;
export const bdDraft = () => draft;
// Accès au brouillon de l'éditeur pour l'écran « Volume de la semaine » (js/views/volume.js)
export const builderDraft = () => draft;
export function setBuilderDraft(p) { draft = p; }
export const blankDraft = () => ({ id: "my-" + Date.now(), custom: true, name: "Mon programme", lvl: "Perso", split: "Perso", weeks: 8, deload: { every: 4 }, days: [true, false, true, false, true, false, false], s: [["Séance A", "Lundi", []]], prof: "", desc: "Programme créé par moi." });
// Coach : ouvre l'éditeur complet du client (semaines, techniques, surcharge) sur le programme d'un membre
export function openBuilderForMember(memberId, name, program, { enCours = false } = {}) {
  const p = JSON.parse(JSON.stringify(program || { name: "Programme", s: [["Séance A", "Lundi", []]] }));
  p.custom = true; p.id = "my-" + Date.now(); p.forMember = { id: memberId, name, enCours }; p.weeks = p.weeks || 12; p.lvl = p.lvl || "Tous niveaux";
  if (p.deload === undefined && !p.phases) p.deload = { every: 5 };
  if (!Array.isArray(p.days) || p.days.length !== 7) p.days = E.DAY_NAMES.map(n => p.s.some(x => x[1] === n));
  if (!p.days.some(Boolean)) p.days = [true, false, true, false, true, false, false];
  draft = p; go("builder");
}
const KINDS = [["F", "Force"], ["P", "Principal"], ["S", "Secondaire"], ["I", "Isolation"], ["U", "Unilatéral"], ["C", "Gainage"], ["N", "Street"], ["M", "Mobilité"], ["X", "Autre"]];
const ST_SHORT = { N: "Normale", W: "Échauf.", T: "Top set", B: "Back-off", D: "Dégressive", A: "AMRAP", E: "Échec" };
const newRow = (n) => { const x = E.migrateRow({ sets: 3, lo: 8, hi: 12, rpe: 8, pct: null, tech: [], rest: 120 }); return [n, "P", "", null, null, x]; };
const PRESETS = [
  ["3×8-12", "3x8-12 RPE8"], ["4×6-8", "4x6-8 RPE8"], ["5×5", "5x5 RPE8"], ["3×10-15", "3x10-15 RPE8"],
  ["Top set + back-off", "1x5@82% + 3x8@72%"], ["Force 5×3", "5x3@85%"], ["Pyramide", "1x10 RPE7 + 1x8 RPE8 + 1x6 RPE9"], ["5/3/1", "1x5@65% + 1x5@75% + 1x5@85% AMRAP"], ["+ dégressive", "3x8-10 RPE9 + 1x10-12 RPE10 DS"],
];
// Copie un programme existant en programme modifiable, avec tout le cycle écrit
function toDraft(p) {
  const d = JSON.parse(JSON.stringify(p));
  const W = E.weeksOf(p);
  d.s.forEach(se => se[2] = se[2].map(r => {
    if (r[5]?.sets) { E.migrateRow(r[5]); return r; }
    const weeks = {}; for (let w = 1; w <= W; w++) weeks[w] = E.parseSets(E.schemeFor(p, r, w));
    const base = weeks[1]; delete weeks[1];
    return [r[0], r[1], r[2] || "", r[3] || null, r[4] || null, { sets: base, rest: 120, prog: { ...E.DEF_PROG }, weeks, auto: true }];
  }));
  if (!d.phases && !p.custom) d.phases = Array.from({ length: W }, (_, i) => E.phaseOf(p, i + 1) === "Allègement" ? "Deload" : E.phaseOf(p, i + 1));
  return Object.assign(d, { id: "my-" + Date.now(), custom: true, name: p.name + " (perso)", lvl: "Perso", weeks: W, from: p.id });
}
routes.builder = async () => {
  await Promise.all([E.loadPrograms(), E.loadFiches(), E.loadLib()]);
  const mineP = S().customPrograms || [], editing = R.param && mineP.some(p => p.id === R.param);
  if (!premium() && mineP.length >= 1 && !editing && !(draft && mineP.some(p => p.id === draft.id))) {
    $app.innerHTML = header("Créer mon programme", "", { back: "carnet" }) + `<main class="page"><div class="card"><h2 class="h2">Un programme personnel en gratuit</h2><p class="small muted">Tu as déjà créé « ${esc(mineP[0].name)} ». Avec le Bâtisseur, crée autant de séances, de programmes et de cycles que tu veux.</p><button class="btn btn-red mt12" data-a="go" data-r="offers">Voir le Bâtisseur · 7 jours offerts</button><button class="btn btn-line mt8" data-a="go" data-r="builder" data-p="${mineP[0].id}">Modifier mon programme</button></div></main>${tabbar("builder")}`;
    return;
  }
  if (false) {
    $app.innerHTML = header("Créer mon programme", "", { back: "train" }) + `<main class="page"><div class="card locked" style="min-height:300px;position:relative"><h2 class="h2">Ton programme, tes règles</h2><p class="small muted">Séances, exercices, séries une par une, top set et back-off, % du 1RM ou kg, RPE, règles de surcharge, techniques et tempo semaine par semaine.</p>${lockVeil("Bâtisseur")}</div></main>${tabbar("train")}`;
    return;
  }
  if (R.param?.startsWith("lib/") || (R.param === "lib" && R.param2)) { const id = +(R.param2 || R.param.slice(4)), lp = E.extra.programs.find(x => x.lib === id); if (lp) { draft = JSON.parse(JSON.stringify(lp)); draft.custom = true; draft.weeks = draft.weeks || E.weeksOf(lp); } history.replaceState(null, "", "#/builder"); R.param = null; R.param2 = null; }
  if (window.__bdPublish) { window.__bdPublish = false; draft = null; R.param = null; draft = { id: "my-" + Date.now(), custom: true, name: "Nouveau programme", lvl: "Tous niveaux", split: "", weeks: 12, deload: { every: 4 }, days: [true, false, true, false, true, false, false], s: [["Séance A", "Lundi", []]], prof: "", desc: "", publish: true }; }
  if (R.param === "copie" && R.param2) { const src = E.program(R.param2); if (src) draft = toDraft(src); history.replaceState(null, "", "#/builder"); R.param = null; }
  if (!draft || (R.param && draft.id !== R.param && !draft.lib)) {
    const ex = R.param && (S().customPrograms || []).find(p => p.id === R.param);
    draft = ex ? JSON.parse(JSON.stringify(ex)) : { id: "my-" + Date.now(), custom: true, name: "Mon programme", lvl: "Perso", split: "Perso", weeks: 8, deload: { every: 4 }, days: [true, false, true, false, true, false, false], s: [["Séance A", "Lundi", []]], prof: "", desc: "Programme créé par moi." };
  }
  const D = draft; D.s.forEach(se => se[2].forEach(r => { r[5] = E.migrateRow(r[5] || { sets: 3 }); }));
  if (!D.phases && D.deload === undefined) D.deload = { every: 4 };
  const dl = D.phases ? "phases" : !D.deload ? "none" : D.deload.w ? "last" : String(D.deload.every);
  if (bdSolo && !(D.id === bdSolo.id || D.from === bdSolo.id) || bdSolo?.i >= D.s.length) bdSolo = null;
  const solo = !!bdSolo, cache = solo ? ' style="display:none"' : "";
  $app.innerHTML = header(solo ? "Modifier la séance" : D.forMember ? "Programme de " + esc(D.forMember.name) : D.from ? "Personnaliser" : "Créer mon programme", "", { back: D.forMember ? "admin" : "train" }) + `<main class="page">
    <div${cache}><label class="field"><span>Nom</span><input data-c="bd" data-k="name" value="${esc(D.name)}" maxlength="70"></label>
    <div class="grid2 mt8"><label class="field"><span>Durée du cycle</span><select data-c="bd" data-k="weeks">${Array.from({ length: 14 }, (_, i) => i + 3).map(w => `<option ${D.weeks === w ? "selected" : ""} value="${w}">${w} semaines</option>`).join("")}</select></label>
      <label class="field"><span>Semaines d'allègement</span><select data-c="bd-deload"><option value="phases" ${D.phases ? "selected" : ""}>Par phases nommées</option><option value="4" ${dl === "4" ? "selected" : ""}>Toutes les 4 semaines</option><option value="5" ${dl === "5" ? "selected" : ""}>Toutes les 5 semaines</option><option value="6" ${dl === "6" ? "selected" : ""}>Toutes les 6 semaines</option><option value="last" ${dl === "last" ? "selected" : ""}>Dernière semaine du cycle</option><option value="none" ${dl === "none" ? "selected" : ""}>Aucune</option></select></label></div>
    <div class="field mt8"><span>Jours d'entraînement</span><div class="row" style="gap:4px">${E.DAY_SHORT.map((l, i) => `<button class="chip sm ${D.days[i] ? "on" : ""}" data-a="bd-day" data-v="${i}" style="padding:6px 10px">${l}</button>`).join("")}</div></div>
    ${D.phases ? `<div class="field mt8"><span>Phases (touche une semaine pour la renommer)</span><div class="phases-row hscroll">${D.phases.map((ph, i) => `<button class="ph ph-${phaseKey(ph)}" data-a="bd-ph" data-v="${i}"><b>S${i + 1}</b><span>${esc(ph === "Deload" ? "Allègement" : ph)}</span></button>`).join("")}</div></div>` : ""}</div>
    ${solo ? `<button class="link small" data-a="bd-solo-off">Voir tout le programme</button>` : ""}
    ${D.s.length && !solo ? `<button class="btn btn-line btn-sm mt12" data-a="fx-bd" data-s="" style="width:100%">💪 Volume de la semaine par muscle</button>` : ""}
    ${D.s.map((se, si) => solo && si !== bdSolo.i ? "" : `<div class="card mt16" id="bd-s-${si}"><div class="row" style="gap:6px"><input class="inp grow" data-c="bd-s" data-s="${si}" value="${esc(se[0])}" aria-label="Nom de la séance" style="text-align:left;font-weight:800"><button class="icon-btn" data-a="fx-bd" data-s="${si}" aria-label="Volume par faisceau de la séance">💪</button>${D.s.length > 1 ? `<button class="icon-btn" data-a="bd-smv" data-s="${si}" data-v="-1" aria-label="Monter la séance" ${si ? "" : "disabled style=\"opacity:.3\""}>↑</button><button class="icon-btn" data-a="bd-sdel" data-s="${si}" aria-label="Supprimer la séance">${I.close}</button>` : ""}${isCoach() ? `<button class="icon-btn" data-a="bd-stpl" data-s="${si}" aria-label="Ranger la séance dans mes modèles">💾</button>` : ""}</div>
      ${se[2].map((r, ri) => { const x = r[5], pr = x.prog || {}; const rules = [pr.load === "double" ? `double progression jusqu'à ${pr.to || "?"} reps puis +${String(pr.step).replace(".", ",")}${x.sets.some(z => z.pct) ? " %" : " kg"}` : pr.load !== "auto" ? `${pr.load === "rpe" ? "RPE" : "charge"} +${String(pr.step).replace(".", ",")}${pr.load === "pct" ? " %" : pr.load === "kg" ? " kg" : ""}${pr.every > 1 ? ` / ${pr.every} sem.` : " / sem."}` : "progression auto", pr.addSet?.every ? `+1 série / ${pr.addSet.every} sem.` : "", pr.reps?.every ? `${pr.reps.delta > 0 ? "+" : ""}${pr.reps.delta} rep / ${pr.reps.every} sem.` : "", Object.keys(x.weeks || {}).length ? `${Object.keys(x.weeks).length} sem. écrites` : ""].filter(Boolean).join(" · ");
        const nx = se[2][ri + 1], linked = r[3] && nx && nx[3] === r[3];
        return `<div class="bd-ex ${r[3] ? "ss" : ""}"${r[3] ? ` style="--ss:${E.ssCol(r[3])}"` : ""}><div class="row" style="gap:6px;align-items:flex-start"><span class="num xs" style="width:18px;padding-top:3px">${ri + 1}</span><button class="grow" style="text-align:left" data-a="bd-edit" data-s="${si}" data-r="${ri}">${r[3] ? `<span class="tag sstag">🔗 Superset ${esc(r[3])}</span> ` : ""}${x.ab ? `<span class="tag">${x.ab === "A" ? "Semaines A (impaires)" : "Semaines B (paires)"}</span> ` : ""}<br><b class="small" style="color:var(--red)">${esc(r[0])}</b><br><span class="xs">S1 : ${esc(E.setsTxt(E.weekPlan(x, 1, D).sets).replace(/x/g, "×") || "aucune série")}</span><br><span class="xs muted">${esc(rules)}</span></button>
          <div class="col" style="gap:4px"><button class="icon-btn sm" data-a="bd-rmv" data-s="${si}" data-r="${ri}" data-v="-1" aria-label="Monter" ${ri ? "" : "disabled style=\"opacity:.3\""}>↑</button><button class="icon-btn sm" data-a="bd-rmv" data-s="${si}" data-r="${ri}" data-v="1" aria-label="Descendre" ${ri < se[2].length - 1 ? "" : "disabled style=\"opacity:.3\""}>↓</button></div></div>
          <div class="row" style="gap:4px 12px;padding-left:24px;flex-wrap:wrap"><button class="link xs" data-a="bd-ab" data-s="${si}" data-r="${ri}">${x.ab ? "A/B : " + x.ab : "Alterner A/B"}</button>${nx ? `<button class="link xs" data-a="bd-link" data-s="${si}" data-r="${ri}">${linked ? "✂️ Délier" : "🔗 Superset avec ↓"}</button>` : ""}</div></div>`; }).join("")}
      <button class="btn btn-line btn-sm mt12" data-a="bd-add" data-s="${si}" style="width:100%">+ Exercices</button></div>`).join("")}
    <div${cache}>
    <button class="btn btn-line mt12" style="width:100%" data-a="vol-open">🧮 Construire par volume hebdo (séries par muscle, MV → MRV)</button>
    <button class="btn btn-red mt12" style="width:100%" data-a="go" data-r="builder-meso">🧱 Mésocycles, volume et intensité du cycle${D.meso?.length ? ` · ${D.meso.length} blocs` : ""}</button>
    <button class="btn btn-line mt8" style="width:100%" data-a="go" data-r="builder-weeks">📅 Écrire la séance semaine par semaine</button>
    <button class="btn btn-ghost mt12" data-a="bd-sadd">+ Ajouter une séance</button>${isCoach() ? `<button class="btn btn-ghost mt8" data-a="bd-sfrom">+ Séance depuis un modèle</button>` : ""}
    </div>
    <p class="xs muted mt12">Touche un exercice pour écrire ses séries, ses règles de surcharge et chaque semaine du cycle. Les charges en % se calculent sur ton 1RM estimé.</p>
    ${D.forMember ? envoiMembre(D) : `<div class="row mt12" style="gap:8px"><button class="btn btn-red grow" data-a="bd-save">Enregistrer</button><button class="btn btn-line grow" data-a="bd-use">Enregistrer et suivre</button></div>`}
    ${isCoach() ? `<label class="field mt12"><span>Pour qui (affiché dans la banque)</span><input data-c="bd" data-k="prof" value="${esc(D.prof || "")}" placeholder="Ex. père de famille, 3 séances, reprise"></label><button class="btn btn-red mt8" data-a="bd-publish" style="width:100%">📤 ${D.lib ? "Mettre à jour dans la banque des membres" : "Publier dans la banque des membres"}</button>` : ""}
    ${(S().customPrograms || []).some(p => p.id === D.id) ? `<button class="btn btn-ghost mt8" data-a="bd-del" style="color:var(--red)">Supprimer ce programme</button>` : ""}
  </main>${tabbar("train")}`;
  if (bdFocus != null) { const el = document.getElementById("bd-s-" + bdFocus); bdFocus = null; if (el) { el.scrollIntoView({ block: "start" }); el.style.boxShadow = "0 0 0 2px var(--red) inset"; } }
};
changes.bd = (el) => { const k = el.dataset.k; draft[k] = k === "weeks" ? +el.value : el.value; if (k === "weeks") draft.s.forEach(se => se[2].forEach(r => { const x = r[5]; if (x?.ab) for (let w = 1; w <= +el.value; w++) if ((w % 2 === 1) !== (x.ab === "A")) { x.weeks = x.weeks || {}; x.weeks[w] = []; } })); if (k === "weeks" && draft.phases) draft.phases = Array.from({ length: +el.value }, (_, i) => draft.phases[i] || "Accumulation"); rerender(); };
changes["bd-deload"] = (el) => { const v = el.value; if (v === "phases") { if (!draft.phases) { const W = draft.weeks || 8; draft.phases = Array.from({ length: W }, (_, i) => i === W - 1 ? "Deload" : i < Math.ceil(W / 2) ? "Accumulation" : "Intensification"); delete draft.deload; } return rerender(); } delete draft.phases; draft.deload = v === "none" ? null : v === "last" ? { w: [draft.weeks] } : { every: +v }; rerender(); };
changes["bd-s"] = (el) => { draft.s[+el.dataset.s][0] = el.value; };
actions["bd-solo-off"] = () => { bdSolo = null; rerender(); };
actions["bd-day"] = (b, d) => { draft.days[+d.v] = !draft.days[+d.v]; rerender(); };
actions["bd-sadd"] = () => { draft.s.push([`Séance ${String.fromCharCode(65 + draft.s.length)}`, "", []]); rerender(); };
actions["bd-sdel"] = (b, d) => { if (!confirm("Supprimer cette séance ?")) return; draft.s.splice(+d.s, 1); rerender(); };
actions["bd-smv"] = (b, d) => { const a = draft.s, i = +d.s, j = i + +d.v; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; rerender(); };
actions["bd-rmv"] = (b, d) => { const a = draft.s[+d.s][2], i = +d.r, j = i + +d.v; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; rerender(); };
actions["bd-add"] = (b, d) => pickExercise((n) => { draft.s[+d.s][2].push(newRow(n)); }, "Ajouter des exercices", { multi: true });

// ---------- Vue « semaine par semaine » : écrire chaque séance, semaine après semaine ----------
// Pour chaque exercice et chaque semaine : séries et reps, charge ou %, RPE, techniques, ou pas du tout cette semaine.
const WK = { si: 0, w: 1 };
routes["builder-weeks"] = async () => {
  await Promise.all([E.loadPrograms(), E.loadFiches(), E.loadLib()]);
  if (!draft) return go("train");
  const D = draft, W = D.weeks || 8;
  D.s.forEach(se => se[2].forEach(r => { r[5] = E.migrateRow(r[5] || { sets: 3 }); }));
  WK.si = Math.min(WK.si, D.s.length - 1); WK.w = Math.min(Math.max(1, WK.w), W);
  const se = D.s[WK.si];
  const weeks = Array.from({ length: W }, (_, i) => i + 1).map(w => `<button class="chip sm ${w === WK.w ? "on" : ""}" data-a="bw-w" data-v="${w}">S${w}${E.isDeload(D, w) ? " ↓" : ""}</button>`).join("");
  const sess = D.s.map((x, i) => `<button class="chip sm ${i === WK.si ? "on" : ""}" data-a="bw-s" data-v="${i}">${esc(String(x[0]).split("·")[0].trim())}</button>`).join("");
  const rows = se[2].map((r, ri) => {
    const x = r[5], pl = E.weekPlan(x, WK.w, D), off = !pl.sets.length, hand = !!x.weeks?.[WK.w];
    return `<div class="card mt8"><div class="row between" style="gap:8px"><b class="small">${esc(r[0])}${r[3] ? ` <span class="tag sstag" style="--ss:${E.ssCol(r[3])}">Superset ${esc(r[3])}</span>` : ""}</b><span class="xs muted">${off ? "pas cette semaine" : hand ? "écrite à la main" : "selon les règles"}</span></div>
      <input class="inp mt4" style="text-align:left" data-c="bw-sets" data-r="${ri}" value="${esc(off ? "" : E.setsTxt(pl.sets))}" placeholder="${off ? "Pas cette semaine : écris 3x8-10 RPE8 pour la remettre" : "3x8-10 RPE8"}" aria-label="Séries de ${esc(r[0])} en semaine ${WK.w}">
      ${off ? "" : `<div class="chips wrap mt4">${E.TECHS.slice(1, 9).map(([e, t]) => `<button class="chip sm ${(x.techW?.[WK.w] || []).includes(t) ? "on" : ""}" data-a="bw-tech" data-r="${ri}" data-v="${esc(t)}">${e} ${esc(t)}</button>`).join("")}</div>`}
      <div class="row mt4" style="gap:12px;flex-wrap:wrap">
        <button class="link xs" data-a="bw-edit" data-r="${ri}">Détail des séries</button>
        <button class="link xs" data-a="bw-off" data-r="${ri}">${off ? "Remettre" : "Retirer cette semaine"}</button>
        ${hand ? `<button class="link xs" data-a="bw-reset" data-r="${ri}">Revenir aux règles</button>` : ""}
        <button class="link xs" data-a="bw-copy" data-r="${ri}">Copier sur les semaines suivantes</button></div></div>`;
  }).join("");
  $app.innerHTML = header("Semaine par semaine", esc(D.name), { back: "builder" }) + `<main class="page">
    <div class="lbl">Séance</div><div class="chips wrap mt4">${sess}</div>
    <div class="lbl mt12">Semaine</div><div class="chips wrap mt4">${weeks}</div>
    <p class="xs muted mt8">${esc(E.phaseOf(D, WK.w))} · écris les séries comme « 4x6-8 RPE8 », « 1x5@85% + 3x8@70% » ou « 4x10@60kg RPE9 ». Tu peux changer reps, séries, charge, RPE et technique d'une semaine à l'autre, ou retirer un exercice pour une semaine.</p>
    ${rows || `<p class="empty small">Cette séance n'a pas encore d'exercice.</p>`}
    <button class="btn btn-line mt12" style="width:100%" data-a="bw-add">+ Ajouter un exercice à partir de la semaine ${WK.w}</button>
    <div class="row mt12" style="gap:8px"><button class="btn btn-ghost grow" data-a="bw-w" data-v="${WK.w - 1}" ${WK.w > 1 ? "" : "disabled"}>← S${WK.w - 1}</button><button class="btn btn-ghost grow" data-a="bw-w" data-v="${WK.w + 1}" ${WK.w < W ? "" : "disabled"}>S${WK.w + 1} →</button></div>
    ${D.forMember ? envoiMembre(D) : `<button class="btn btn-red mt16" style="width:100%" data-a="bd-save">Enregistrer</button>`}
  </main>`;
};
const wkRow = (r) => draft.s[WK.si][2][+r][5];
actions["bw-w"] = (b, d) => { WK.w = +d.v; rerender(); };
actions["bw-s"] = (b, d) => { WK.si = +d.v; rerender(); };
changes["bw-sets"] = (el) => {
  const x = wkRow(el.dataset.r), txt = el.value.trim();
  if (!txt) { x.weeks = x.weeks || {}; x.weeks[WK.w] = []; return rerender(); }
  const parsed = E.parseSets(txt);
  if (!parsed.length) return toast("Séries illisibles : écris par exemple « 3x8-10 RPE8 »");
  const warm = E.weekPlan(x, WK.w, draft).sets.filter(s => s.t === "W");
  x.weeks = x.weeks || {}; x.weeks[WK.w] = [...warm, ...parsed];
  rerender();
};
actions["bw-off"] = (b, d) => { const x = wkRow(d.r); x.weeks = x.weeks || {}; if (!E.weekPlan(x, WK.w, draft).sets.length) delete x.weeks[WK.w]; else x.weeks[WK.w] = []; if (!x.weeks[WK.w] && !x.sets?.length) x.weeks[WK.w] = E.parseSets("3x8-10 RPE8"); rerender(); };
actions["bw-reset"] = (b, d) => { const x = wkRow(d.r); delete x.weeks?.[WK.w]; rerender(); };
actions["bw-copy"] = (b, d) => { const x = wkRow(d.r), src = JSON.parse(JSON.stringify(E.weekPlan(x, WK.w, draft).sets)); x.weeks = x.weeks || {}; for (let w = WK.w + 1; w <= (draft.weeks || 8); w++) x.weeks[w] = JSON.parse(JSON.stringify(src)); toast(`Copiée sur les semaines ${WK.w + 1} à ${draft.weeks || 8}`); rerender(); };
actions["bw-tech"] = (b, d) => { const x = wkRow(d.r); x.techW = x.techW || {}; const a = x.techW[WK.w] || []; x.techW[WK.w] = a.includes(d.v) ? a.filter(t => t !== d.v) : [...a, d.v]; if (!x.techW[WK.w].length) delete x.techW[WK.w]; rerender(); };
actions["bw-edit"] = (b, d) => { ed.si = WK.si; ed.ri = +d.r; ed.w = WK.w; weekEditor(); };
actions["bw-add"] = () => pickExercise((n) => { const row = newRow(n); row[5].weeks = {}; for (let k = 1; k < WK.w; k++) row[5].weeks[k] = []; draft.s[WK.si][2].push(row); rerender(); }, `Ajouter à partir de la semaine ${WK.w}`);

// ---------- Éditeur d'un exercice ----------
const ed = { si: 0, ri: 0, w: null }; // w = null : séries de base (semaine 1) ; sinon semaine écrite
const edRow = () => draft.s[ed.si][2][ed.ri];
const edSets = () => { const x = edRow()[5]; if (ed.w == null) return x.sets; if (!x.weeks?.[ed.w]) { x.weeks = x.weeks || {}; x.weeks[ed.w] = E.weekPlan(x, ed.w, draft).sets; } return x.weeks[ed.w]; };
const fmtN = (v) => v == null || v === "" ? "" : String(v).replace(".", ",");
function setTable(sets, unitS) {
  return `<div class="stab"><div class="stab-h"><span>Type</span><span>${unitS ? "Sec." : "Reps"}</span><span>Charge</span><span></span><span>RPE</span><span></span></div>
    ${sets.map((s, i) => `<div class="stab-r"><select data-c="bx" data-f="t" data-i="${i}" aria-label="Type de série">${Object.entries(ST_SHORT).map(([k, l]) => `<option value="${k}" ${s.t === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <input data-c="bx" data-f="reps" data-i="${i}" value="${s.lo}${s.hi && s.hi !== s.lo ? "-" + s.hi : ""}" inputmode="text" aria-label="Répétitions">
      <input data-c="bx" data-f="load" data-i="${i}" value="${fmtN(s.pct ?? s.kg)}" inputmode="decimal" placeholder="auto" aria-label="Charge">
      <select data-c="bx" data-f="unit" data-i="${i}" aria-label="Unité"><option value="pct" ${s.pct != null ? "selected" : ""}>%</option><option value="kg" ${s.kg != null ? "selected" : ""}>kg</option><option value="" ${s.pct == null && s.kg == null ? "selected" : ""}>–</option></select>
      <select data-c="bx" data-f="rpe" data-i="${i}" aria-label="RPE"><option value="">–</option>${[5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(r => `<option value="${r}" ${s.rpe === r ? "selected" : ""}>${String(r).replace(".", ",")}</option>`).join("")}</select>
      <button class="icon-btn sm" data-a="bx-del" data-i="${i}" aria-label="Supprimer la série">${I.close}</button>
      ${(s.tech || []).length ? `<div class="stab-t">${s.tech.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>` : ""}</div>`).join("")}</div>
    <div class="row mt8" style="gap:6px"><button class="btn btn-ghost btn-xs" data-a="bx-add">+ Série</button><button class="btn btn-ghost btn-xs" data-a="bx-add" data-t="W">+ Échauffement</button><button class="btn btn-ghost btn-xs" data-a="bx-tech">⚡ Technique</button></div>`;
}
function exEditor(keep = true) {
  const r = edRow(), x = r[5], pr = x.prog, unitS = E.unitOf(r[0], r[1]) === "s";
  const W = draft.weeks || 8;
  sheet(`<div class="row between"><h2 class="h2" style="color:var(--red)">${esc(r[0])}</h2><button class="btn btn-red btn-xs" data-a="bx-close" style="width:auto">OK</button></div>
    <p class="xs muted">${esc(E.musclesOf(r[0]).join(" · "))} · <button class="link xs" data-a="bx-swap">Remplacer</button> · <button class="link xs" data-a="fiche-sheet" data-n="${esc(r[0])}">Fiche</button> · <button class="link xs" data-a="bx-remove" style="color:var(--red)">Retirer</button></p>
    <div class="grid3 mt8"><label class="field"><span>Type</span><select data-c="bx-k" data-k="kind">${KINDS.map(([k, l]) => `<option value="${k}" ${r[1] === k ? "selected" : ""}>${l}</option>`).join("")}</select></label><label class="field"><span>Repos (s)</span><input data-c="bx-k" data-k="rest" inputmode="numeric" value="${x.rest ?? 120}"></label><label class="field"><span>Superset</span><input data-c="bx-k" data-k="ss" value="${esc(r[3] || "")}" placeholder="A, B…" maxlength="2"></label></div>
    <div class="grid2 mt8"><label class="field"><span>Tempo (descente-pause-montée)</span><input data-c="bx-k" data-k="tempo" value="${esc(r[4] || "")}" placeholder="ex. 3-1-1"></label><label class="field"><span>Consigne</span><input data-c="bx-k" data-k="note" value="${esc(r[2] || "")}" placeholder="ex. pause en bas"></label></div>
    <h3 class="sec">Séries · semaine 1</h3>
    <div class="chips mt4">${PRESETS.map(([l, v], i) => `<button class="chip sm" data-a="bx-preset" data-i="${i}">${l}</button>`).join("")}</div>
    <div class="mt8">${setTable(x.sets, unitS)}</div>
    <p class="xs muted mt4">Reps : « 8 » ou « 8-10 ». Charge vide : calculée sur ton RPE. Top set et back-off : choisis le type de chaque série.</p>
    ${draft.meso?.length || Array.isArray(x.meso) ? `<div class="card soft mt12" style="padding:12px"><b class="small">🧱 Mésocycles</b><select class="inp mt4" data-c="bx-meso" style="text-align:left"><option value="auto" ${x.meso === undefined ? "selected" : ""}>Suit les blocs du programme (selon le type d'exercice)</option><option value="follow" ${x.meso === true ? "selected" : ""}>Suit toujours les blocs du programme</option><option value="off" ${x.meso === false ? "selected" : ""}>Ignore les blocs : règle de surcharge ci-dessous</option><option value="own" ${Array.isArray(x.meso) ? "selected" : ""}>Ses propres blocs</option></select>${Array.isArray(x.meso) ? `<button class="btn btn-line btn-sm mt8" data-a="ms-ex" data-s="${ed.si}" data-r="${ed.ri}">Régler ses blocs (${x.meso.length})</button>` : ""}</div>` : ""}
    <h3 class="sec">Surcharge progressive</h3>
    <div class="chips wrap mt4">${PROG_PRESETS.map(([l], i) => `<button class="chip sm" data-a="bx-pp" data-i="${i}">${l}</button>`).join("")}</div>
    <button class="btn btn-line btn-sm mt8" data-a="bx-mod" style="width:100%">📚 Modèles de progression (force, hypertrophie, densité…)</button>
    ${pr.load === "double" ? `<div class="card soft mt8" style="padding:12px"><b class="small">🔁 Double progression</b><p class="xs muted" style="margin:4px 0 8px">Les reps montent d'une à chaque étape jusqu'au haut de la fourchette, puis la charge monte et on repart du bas. Ex. 3×8 → 3×9 → 3×10 → charge +2,5 kg et 3×8.</p>
      <div class="grid3"><label class="field"><span>Reps jusqu'à</span><input data-c="bx-p" data-k="to" inputmode="numeric" value="${pr.to || ""}" placeholder="${(x.sets.find(z => z.t !== "W")?.lo || 8) + 2}"></label>
      <label class="field"><span>Puis charge +${x.sets.some(z => z.pct) ? " %" : " kg"}</span><input data-c="bx-p" data-k="step" inputmode="decimal" value="${fmtN(pr.step)}"></label>
      <label class="field"><span>Une étape toutes les</span><select data-c="bx-p" data-k="every">${[1, 2, 3, 4].map(n => `<option value="${n}" ${pr.every === n ? "selected" : ""}>${n} sem.</option>`).join("")}</select></label></div></div>` : ""}
    <div class="grid3 mt8"><label class="field"><span>Charge</span><select data-c="bx-p" data-k="load">${E.LOAD_MODES.map(([k, l]) => `<option value="${k}" ${pr.load === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      ${pr.load === "double" ? "<span></span><span></span>" : `<label class="field"><span>De combien</span><input data-c="bx-p" data-k="step" inputmode="decimal" value="${fmtN(pr.step)}" ${pr.load === "auto" ? "disabled" : ""}></label>
      <label class="field"><span>Toutes les</span><select data-c="bx-p" data-k="every" ${pr.load === "auto" ? "disabled" : ""}>${[1, 2, 3, 4].map(n => `<option value="${n}" ${pr.every === n ? "selected" : ""}>${n} sem.</option>`).join("")}</select></label>`}</div>
    <div class="grid3 mt8"><label class="field"><span>+1 série toutes les</span><select data-c="bx-p" data-k="addEvery"><option value="">Jamais</option>${[1, 2, 3, 4].map(n => `<option value="${n}" ${pr.addSet?.every === n ? "selected" : ""}>${n} sem.</option>`).join("")}</select></label>
      <label class="field"><span>Séries max</span><input data-c="bx-p" data-k="addMax" inputmode="numeric" value="${pr.addSet?.max ?? ""}" placeholder="5" ${pr.addSet ? "" : "disabled"}></label><span></span></div>
    <div class="grid3 mt8"><label class="field"><span>Reps</span><select data-c="bx-p" data-k="repsDelta"><option value="">Fixes</option><option value="-1" ${pr.reps?.delta === -1 ? "selected" : ""}>−1 rep</option><option value="-2" ${pr.reps?.delta === -2 ? "selected" : ""}>−2 reps</option><option value="1" ${pr.reps?.delta === 1 ? "selected" : ""}>+1 rep</option></select></label>
      <label class="field"><span>Toutes les</span><select data-c="bx-p" data-k="repsEvery" ${pr.reps ? "" : "disabled"}>${[1, 2, 3, 4, 6].map(n => `<option value="${n}" ${pr.reps?.every === n ? "selected" : ""}>${n} sem.</option>`).join("")}</select></label>
      <label class="field"><span>Reps min</span><input data-c="bx-p" data-k="repsMin" inputmode="numeric" value="${pr.reps?.min ?? ""}" placeholder="3" ${pr.reps ? "" : "disabled"}></label></div>
    <h3 class="sec">Tout le cycle · ${W} semaines <small>touche une semaine pour l'écrire</small></h3>
    <div class="list">${Array.from({ length: W }, (_, i) => i + 1).map(w => { const pl = E.weekPlan(x, w, draft); return `<button class="li" data-a="bx-week" data-w="${w}"><span class="num" style="width:30px">S${w}</span><span class="grow xs"><b>${esc(E.setsTxt(pl.sets).replace(/x/g, "×") || "–")}</b>${pl.tempo || r[4] ? ` · tempo ${esc(pl.tempo || r[4])}` : ""}${x.techW?.[w]?.length ? ` · ${esc(x.techW[w].join(", "))}` : ""}<br><span class="muted">${esc(E.phaseOf(draft, w))}${pl.custom ? " · écrite à la main" : ""}</span></span>${I.chev}</button>`; }).join("")}</div>`, null, { keep });
}
function weekEditor(keep = true) {
  const r = edRow(), x = r[5], w = ed.w, unitS = E.unitOf(r[0], r[1]) === "s", pl = E.weekPlan(x, w, draft);
  const sets = x.weeks?.[w] || pl.sets;
  sheet(`<button class="link small" data-a="bx-back">← ${esc(r[0])}</button>
    <div class="row between mt8"><h2 class="h2">Semaine ${w}</h2><span class="tag ${pl.deload ? "" : "r"}">${esc(E.phaseOf(draft, w))}</span></div>
    <p class="xs muted">${x.weeks?.[w] ? "Écrite à la main : elle ne suit plus les règles." : "Calculée par tes règles. Modifie une valeur pour l'écrire à la main."}</p>
    <div class="mt8">${setTable(sets, unitS)}</div>
    <div class="grid2 mt12"><label class="field"><span>Tempo cette semaine</span><input data-c="bx-wt" value="${esc(x.tempoW?.[w] || "")}" placeholder="${esc(r[4] || "ex. 3-1-1")}"></label><span></span></div>
    <div class="lbl mt12">Technique d'intensification cette semaine</div>
    <div class="chips wrap mt8">${E.TECHS.slice(1).map(([e, t]) => `<button class="chip sm ${(x.techW?.[w] || []).includes(t) ? "on" : ""}" data-a="bx-wtech" data-v="${esc(t)}">${e} ${esc(t)}</button>`).join("")}</div>
    <div class="row mt16" style="gap:8px">${x.weeks?.[w] ? `<button class="btn btn-line btn-sm grow" data-a="bx-wreset">Revenir aux règles</button>` : ""}<button class="btn btn-line btn-sm grow" data-a="bx-wcopy">Copier sur les semaines suivantes</button></div>
    <div class="row mt8" style="gap:8px">${w > 1 ? `<button class="btn btn-ghost btn-sm grow" data-a="bx-wnav" data-v="-1">← S${w - 1}</button>` : ""}${w < (draft.weeks || 8) ? `<button class="btn btn-ghost btn-sm grow" data-a="bx-wnav" data-v="1">S${w + 1} →</button>` : ""}</div>`, null, { keep });
}
// Quand on réécrit les séries de base d'un programme copié, les semaines pré-écrites suivent les nouvelles règles
function baseChanged() { const x = edRow()[5]; if (ed.w == null && x.auto && Object.keys(x.weeks || {}).length) { x.weeks = {}; delete x.auto; toast("Le cycle suit maintenant tes séries et tes règles"); } }
const redrawEd = () => { baseChanged(); ed.w == null ? exEditor() : weekEditor(); };
actions["bd-edit"] = (b, d) => { ed.si = +d.s; ed.ri = +d.r; ed.w = null; exEditor(false); };
actions["bx-close"] = () => { closeSheet(); rerender(); };
actions["bx-back"] = () => { ed.w = null; exEditor(); };
actions["bx-week"] = (b, d) => { ed.w = +d.w; weekEditor(); };
actions["bx-wnav"] = (b, d) => { ed.w += +d.v; weekEditor(); };
actions["bx-remove"] = () => { if (!confirm("Retirer cet exercice du programme ?")) return; draft.s[ed.si][2].splice(ed.ri, 1); closeSheet(); rerender(); };
actions["bx-swap"] = () => pickExercise((n) => { edRow()[0] = n; ed.w = null; exEditor(false); }, "Remplacer par", { mus: E.musclesOf(edRow()[0])[0] || "" });
changes["bx-k"] = (el) => { const r = edRow(), k = el.dataset.k, v = el.value.trim(); if (k === "kind") r[1] = v; else if (k === "rest") r[5].rest = Math.max(15, Math.round(num(v)) || 120); else if (k === "ss") r[3] = v.toUpperCase() || null; else if (k === "tempo") r[4] = v || null; else if (k === "note") r[2] = v; };
// Raccourcis de surcharge : un geste pour les règles les plus courantes
const PROG_PRESETS = [
  ["🔁 Double progression", (x) => { const lo = x.sets.find(z => z.t !== "W")?.lo || 8; x.sets.forEach(z => { if (z.t !== "W") z.hi = z.lo; }); x.prog = { ...E.DEF_PROG, load: "double", to: lo + 2, step: x.sets.some(z => z.pct) ? 2.5 : 2.5, every: 1, reps: null, addSet: null }; }],
  ["+1 rep / sem.", (x) => { x.prog = { ...E.DEF_PROG, load: "auto", reps: { delta: 1, every: 1, min: 1 }, addSet: null }; }],
  ["+2,5 kg / sem.", (x) => { x.prog = { ...E.DEF_PROG, load: x.sets.some(z => z.pct) ? "pct" : "kg", step: 2.5, every: 1 }; if (!x.sets.some(z => z.pct || z.kg)) toast("Indique une charge (kg ou %) sur tes séries pour qu'elle monte."); }],
  ["+1 série / 2 sem.", (x) => { x.prog = { ...(x.prog || E.DEF_PROG), addSet: { every: 2, max: (x.sets.filter(z => z.t !== "W").length || 3) + 2 } }; }],
  ["Auto (RPE)", (x) => { x.prog = { ...E.DEF_PROG }; }],
];
actions["bx-pp"] = (b, d) => { const x = edRow()[5]; PROG_PRESETS[+d.i][1](x); toast("Règle appliquée : regarde le cycle en bas"); redrawEd(); };
changes["bx-meso"] = (el) => { const x = edRow()[5], v = el.value; if (v === "auto") delete x.meso; else if (v === "follow") x.meso = true; else if (v === "off") x.meso = false; else x.meso = JSON.parse(JSON.stringify(Array.isArray(x.meso) ? x.meso : draft.meso || [])); redrawEd(); };
changes["bx-p"] = (el) => {
  const pr = edRow()[5].prog, k = el.dataset.k, v = el.value;
  if (k === "to") pr.to = Math.round(num(v)) || null; else if (k === "load") { pr.load = v; if (v === "double" && !pr.to) { const lo = edRow()[5].sets.find(z => z.t !== "W")?.lo || 8; pr.to = lo + 2; pr.reps = null; } } else if (k === "step") pr.step = num(v) || 0; else if (k === "every") pr.every = +v;
  else if (k === "addEvery") pr.addSet = v ? { every: +v, max: pr.addSet?.max || 5 } : null; else if (k === "addMax" && pr.addSet) pr.addSet.max = Math.round(num(v)) || 5;
  else if (k === "repsDelta") pr.reps = v ? { delta: +v, every: pr.reps?.every || 4, min: pr.reps?.min || 3 } : null; else if (k === "repsEvery" && pr.reps) pr.reps.every = +v; else if (k === "repsMin" && pr.reps) pr.reps.min = Math.round(num(v)) || 1;
  if (k === "load" && v === "pct" && !edRow()[5].sets.some(s => s.pct)) toast("Indique un % sur tes séries pour que la charge monte en %.");
  redrawEd();
};
changes.bx = (el) => {
  const sets = edSets(), s = sets[+el.dataset.i], f = el.dataset.f, v = el.value.trim();
  if (f === "t") { s.t = v; if (v === "W") { s.rpe = 5; } }
  else if (f === "reps") { const m = v.match(/(\d+)\s*(?:[-–à]\s*(\d+))?/); if (m) { s.lo = +m[1]; s.hi = +(m[2] || m[1]); } }
  else if (f === "rpe") s.rpe = v ? Math.min(10, Math.max(4, num(v))) : null;
  else if (f === "load") { const n = num(v); const unit = s.kg != null ? "kg" : "pct"; s.pct = null; s.kg = null; if (n > 0) s[unit] = n; }
  else if (f === "unit") { const val = s.pct ?? s.kg; s.pct = null; s.kg = null; if (v && val) s[v] = val; else if (v === "pct") s.pct = 70; else if (v === "kg") s.kg = 20; }
  redrawEd();
};
actions["bx-add"] = (b, d) => { const sets = edSets(), l = sets.filter(s => s.t !== "W").at(-1); if (d.t === "W") sets.splice(sets.filter(s => s.t === "W").length, 0, { t: "W", lo: 8, hi: 8, pct: l?.pct ? Math.round(l.pct * .5) : null, kg: null, rpe: 5, tech: [] }); else sets.push(l ? { ...l, t: l.t === "T" ? "B" : l.t, tech: [...(l.tech || [])] } : { t: "N", lo: 8, hi: 12, rpe: 8, pct: null, kg: null, tech: [] }); redrawEd(); };
actions["bx-del"] = (b, d) => { const sets = edSets(); if (sets.length <= 1) return toast("Garde au moins une série."); sets.splice(+d.i, 1); redrawEd(); };
actions["bx-preset"] = (b, d) => { const x = edRow()[5]; x.sets = E.parseSets(PRESETS[+d.i][1]); if (x.sets.some(s => s.pct) && x.prog.load === "auto") x.prog = { ...x.prog, load: "pct", step: 1.5 }; redrawEd(); };
actions["bx-tech"] = () => sheet(`<button class="link small" data-a="bx-tback">← Retour</button><h2 class="h2 mt8">Technique sur une série</h2><p class="small muted">Choisis la série puis la technique.</p>
  ${edSets().map((s, i) => `<div class="mt12"><b class="small">Série ${i + 1} · ${ST_SHORT[s.t]}</b><div class="chips wrap mt4">${E.TECHS.slice(1).map(([e, t]) => `<button class="chip sm ${(s.tech || []).includes(t) ? "on" : ""}" data-a="bx-stech" data-i="${i}" data-v="${esc(t)}">${e} ${esc(t)}</button>`).join("")}</div></div>`).join("")}`, null, { keep: true });
actions["bx-tback"] = () => redrawEd();
actions["bx-stech"] = (b, d) => { const s = edSets()[+d.i]; s.tech = (s.tech || []).includes(d.v) ? s.tech.filter(t => t !== d.v) : [...(s.tech || []), d.v]; b.classList.toggle("on"); };
changes["bx-wt"] = (el) => { const x = edRow()[5]; x.tempoW = x.tempoW || {}; if (el.value.trim()) x.tempoW[ed.w] = el.value.trim(); else delete x.tempoW[ed.w]; };
actions["bx-wtech"] = (b, d) => { const x = edRow()[5]; x.techW = x.techW || {}; const a = x.techW[ed.w] || []; x.techW[ed.w] = a.includes(d.v) ? a.filter(t => t !== d.v) : [...a, d.v]; if (!x.techW[ed.w].length) delete x.techW[ed.w]; weekEditor(); };
actions["bx-wreset"] = () => { const x = edRow()[5]; delete x.weeks[ed.w]; weekEditor(); };
actions["bx-wcopy"] = () => { const x = edRow()[5], src = JSON.parse(JSON.stringify(x.weeks?.[ed.w] || E.weekPlan(x, ed.w, draft).sets)); x.weeks = x.weeks || {}; for (let w = ed.w + 1; w <= (draft.weeks || 8); w++) x.weeks[w] = JSON.parse(JSON.stringify(src)); if (x.tempoW?.[ed.w]) for (let w = ed.w + 1; w <= draft.weeks; w++) x.tempoW[w] = x.tempoW[ed.w]; toast(`Copiée sur les semaines ${ed.w + 1} à ${draft.weeks}`); weekEditor(); };

function saveDraft() {
  if (!draft.s.some(s => s[2].length)) { toast("Ajoute au moins un exercice."); return false; }
  if (!premium() && (S().customPrograms || []).some(p => p.id !== draft.id)) { toast("Gratuit : un seul programme personnel. Passe au Bâtisseur pour en créer d'autres."); return false; }
  const nd = draft.days.filter(Boolean).length; if (!nd) { toast("Choisis au moins un jour."); return false; }
  let k = 0; draft.days.forEach((on, i) => { if (on && draft.s[k]) draft.s[k++][1] = E.DAY_NAMES[i]; });
  update(st => { st.customPrograms = (st.customPrograms || []).filter(p => p.id !== draft.id); st.customPrograms.push(JSON.parse(JSON.stringify(draft))); });
  return true;
}
actions["bd-publish"] = async () => {
  if (!draft.s.some(s => s[2].length)) return toast("Ajoute au moins un exercice.");
  let k = 0; draft.days.forEach((on, i) => { if (on && draft.s[k]) draft.s[k++][1] = E.DAY_NAMES[i]; });
  const { id, from, lib, publish, ...data } = JSON.parse(JSON.stringify(draft));
  const c = await cloud(); try { if (lib) await c.libraryUpdate(lib, { name: draft.name, data }); else await c.libraryAdd("program", draft.name, data); const { refreshLibrary } = await import("../library.js"); await refreshLibrary(); toast(lib ? "Programme mis à jour pour tous" : "Programme publié : tes membres le voient dans la banque"); draft = null; go("admin-db"); } catch (e) { toast("Publication impossible : " + e.message); }
};
// Deux façons d'envoyer (décision C72) : ajuster le programme en cours (charges, exercice ajouté, séries…) sans rien remettre
// à zéro, ou envoyer un nouveau programme qui repart en semaine 1.
function envoiMembre(D) {
  const n = esc(D.forMember.name);
  if (!D.forMember.enCours) return `<button class="btn btn-red mt12" style="width:100%" data-a="bd-send" data-m="nouveau">Envoyer à ${n}</button><p class="xs muted mt8">Nouveau programme : il démarre en semaine 1.</p>`;
  return `<button class="btn btn-red mt12" style="width:100%" data-a="bd-send" data-m="ajustement">🔧 Enregistrer l'ajustement</button>
    <p class="xs muted mt4">${n} garde ce programme, sa semaine, sa séance suivante et toutes ses stats. Seules tes modifications changent.</p>
    <button class="btn btn-line btn-sm mt8" style="width:100%" data-a="bd-send" data-m="nouveau">📤 L'envoyer comme nouveau programme (repart en semaine 1)</button>`;
}
actions["bd-send"] = async (b, dd = {}) => {
  if (!draft?.forMember) return;
  const mode = dd.m === "ajustement" ? "ajustement" : "nouveau";
  if (mode === "nouveau" && draft.forMember.enCours && !confirm(`Envoyer un nouveau programme ? ${draft.forMember.name} repartira en semaine 1.`)) return;
  if (!draft.s.some(s => s[2].length)) return toast("Ajoute au moins un exercice.");
  let k = 0; draft.days.forEach((on, i) => { if (on && draft.s[k]) draft.s[k++][1] = E.DAY_NAMES[i]; });
  const { id, forMember, from, lib, publish, prof, ...prog } = JSON.parse(JSON.stringify(draft));
  try {
    prog.envoi = { mode, at: new Date().toISOString() };
    const c = await cloud(); await c.coachPlanSet(forMember.id, prog);
    if (mode === "ajustement") await c.notify("🔧 Programme ajusté", `Thomas a ajusté ton programme « ${prog.name} ». Tu restes à la même semaine.`, forMember.id).catch(() => { });
    else await c.notify("📋 Ton nouveau programme", `Thomas t'a préparé « ${prog.name} ». Il démarre en semaine 1 dans l'onglet Coaching.`, forMember.id).catch(() => { });
    buzz(); toast(mode === "ajustement" ? "Ajustement enregistré : il s'applique chez le client à sa prochaine ouverture" : "Programme envoyé : il s'applique chez le client à sa prochaine ouverture"); draft = null; go("member", forMember.id);
  } catch (e) { toast("Envoi impossible : " + e.message); }
};
actions["bd-save"] = () => {
  if (draft?.from && draft.from === S().plan?.programId && !draft.forMember) return actions["bd-use"]();
  if (saveDraft()) { const followed = draft.id === S().plan?.programId; toast("Programme enregistré"); draft = null; tMode = "carnet"; carnetSub = followed ? "seances" : "programmes"; go("carnet"); }
};
actions["bd-use"] = () => {
  if (!saveDraft()) return; if (S().current) return toast("Enregistré. Termine ta séance en cours pour changer.");
  const keepWeek = draft.from && draft.from === S().plan?.programId ? Math.min(S().plan.week, draft.weeks) : 1;
  update(st => st.plan = { programId: draft.id, startedAt: today(), week: keepWeek, idx: 0, cycle: st.plan?.cycle || 1 });
  toast(keepWeek > 1 ? `C'est parti, tu restes en semaine ${keepWeek}` : "C'est parti avec ton programme"); draft = null; tMode = "carnet"; carnetSub = "seances"; pushStats(); go("carnet");
};
actions["bd-del"] = () => { if (!confirm("Supprimer ce programme ?")) return; const id = draft.id; update(st => { st.customPrograms = st.customPrograms.filter(p => p.id !== id); if (st.plan?.programId === id) st.plan = { programId: st.profile.startProgram || "tb-rep3", startedAt: today(), week: 1, idx: 0, cycle: 1 }; }); draft = null; go("train", "banque"); };

// Historique d'un exercice, consultable pendant la séance (toutes les séances passées, les plus récentes d'abord)
actions["ex-hist"] = (b, d) => {
  const cur = S().current, ex = cur?.exercises?.[+d.x]; if (!ex) return;
  const rows = [];
  (E.hist() || []).slice().reverse().forEach(w => {
    (w.exercises || []).filter(x => x.name === ex.name).forEach(x => {
      const done = (x.sets || []).filter(s => s.done && s.type !== "W");
      if (done.length) rows.push({ d: w.end || w.start, sets: done, title: w.title });
    });
  });
  const best = rows.length ? rows.reduce((a, r) => { const top = r.sets.reduce((m, s) => (E.e1rm(s.kg, s.reps, s.rpe) > E.e1rm(m.kg, m.reps, m.rpe) ? s : m)); return E.e1rm(top.kg, top.reps, top.rpe) > (a.v || 0) ? { v: E.e1rm(top.kg, top.reps, top.rpe), s: top, d: r.d } : a; }, {}) : null;
  sheet(`<h2 class="h2">${esc(ex.name)}</h2><p class="xs muted">Tes séances précédentes sur cet exercice.</p>
    ${best?.s ? `<div class="card soft mt8"><b class="small">🏆 Meilleure série estimée</b><p class="small" style="margin:4px 0 0">${fr(best.s.kg)} kg × ${best.s.reps}${best.s.rpe != null ? ` @${String(best.s.rpe).replace(".", ",")}` : ""} · 1RM estimé ${fr(best.v)} kg · ${fmtDate(best.d.slice(0, 10))}</p></div>` : ""}
    ${rows.length ? `<div class="list mt8">${rows.slice(0, 25).map(r => `<div class="li" style="align-items:flex-start"><span class="grow small"><b>${fmtDate(r.d.slice(0, 10))}</b> <span class="xs muted">· ${esc(r.title || "")}</span><br>${r.sets.map(s => `${s.kg ? fr(s.kg) + " kg × " : ""}${s.reps ?? "–"}${s.rpe != null ? ` @${String(s.rpe).replace(".", ",")}` : ""}`).join(" · ")}</span></div>`).join("")}</div>` : `<p class="empty small mt8">Pas encore de séance enregistrée sur cet exercice.</p>`}`);
};

// « En savoir plus » sur l'indice d'une séance du programme suivi
actions["idx-info"] = (b, d) => { const p = E.program(d.p), se = p?.s.find(x => x[0] === d.s), ind = p && se ? indiceDuMoteur(p, se, +d.w) : null; if (ind) feuilleIndice(ind, se[0]); };

// =====================================================================
// SÉANCES : rouvrir, rattraper une séance oubliée, durée, supersets
// =====================================================================
const durOf = (w) => w.durMin || Math.max(1, Math.round((new Date(w.end || Date.now()) - new Date(w.start)) / 6e4));
actions["set-hint-ok"] = () => { update(st => { st.settings.setHintSeen = true; }); rerender(); };
// Rouvrir une séance enregistrée avec l'écran de séance (séries, notes, sensations, techniques)
actions["w-reopen"] = async (b, d) => {
  if (S().current) return toast("Termine d'abord la séance en cours");
  const w = S().workouts.find(x => x.id === +d.id); if (!w) return;
  await Promise.all([E.loadPrograms(), E.loadFiches(), E.loadLib()]);
  const c = JSON.parse(JSON.stringify(w)); c.reopen = w.id; delete c.mirror;
  wEdit = null; closeSheet(); sessionStorage.removeItem("cxs.min"); update(st => { st.current = c; }); go("workout");
};
// Durée : séance rouverte ou rattrapée
actions["dur-edit"] = () => {
  const cur = S().current; if (!cur) return;
  const r = prompt("Durée de la séance (minutes)", String(durOf(cur))); const m = num(r || "");
  if (!(m > 0 && m < 400)) return; update(st => { st.current.durMin = Math.round(m); }); rerender();
};
// Durée corrigée depuis l'écran de fin (chrono oublié)
actions["done-dur"] = () => {
  const w = S().workouts.at(-1); if (!w) return;
  const r = prompt("Durée réelle de la séance (minutes)", String(durOf(w))); const m = num(r || "");
  if (!(m > 0 && m < 400)) return;
  const c = JSON.parse(JSON.stringify(w)); c.start = new Date(new Date(c.end).getTime() - Math.round(m) * 6e4).toISOString(); E.saveWorkout(c); pushStats(); toast("Durée corrigée"); rerender();
};
// Séance loupée… mais faite : on la note après coup, rangée le bon jour
actions["missed-done"] = (b, d) => {
  if (S().current) return toast("Termine d'abord la séance en cours");
  const k = d.v;
  sheet(`<h2 class="h2">✅ Séance faite le ${fmtDate(k, { weekday: "long", day: "numeric" })}</h2><p class="small muted">Tu l'as faite mais pas notée : elle compte dans ta série et ton programme avance.</p>
    <div class="list mt12"><button class="li" data-a="md-detail" data-v="${k}"><span class="em">📝</span><span class="grow small"><b>La noter en détail</b><br><span class="xs muted">Charges, répétitions, notes, comme pendant une séance</span></span>${I.chev}</button>
    <button class="li" data-a="md-quick" data-v="${k}"><span class="em">⚡</span><span class="grow small"><b>La valider telle que prévue</b><br><span class="xs muted">Toutes les séries comptées avec les charges proposées</span></span>${I.chev}</button></div>
    <label class="field mt12"><span>⏱️ Durée (minutes)</span><input id="md-dur" inputmode="numeric" value="${S().settings.sessionMin || 60}"></label>`);
};
async function lateSession(k) {
  await Promise.all([E.loadPrograms(), E.loadFiches(), E.loadLib()]);
  const s0 = E.buildSession(); if (!s0) { toast("Choisis d'abord un programme."); return null; }
  const m = num(document.getElementById("md-dur")?.value || ""), slot = E.slotOf(k);
  s0.backdate = k; s0.backTime = slot?.time || "18:00"; s0.durMin = m > 0 && m < 400 ? Math.round(m) : 60; s0.start = new Date().toISOString();
  return s0;
}
actions["md-detail"] = async (b, d) => { const s0 = await lateSession(d.v); if (!s0) return; closeSheet(); sessionStorage.removeItem("cxs.min"); update(st => { st.current = s0; }); go("workout"); };
actions["md-quick"] = async (b, d) => {
  const s0 = await lateSession(d.v); if (!s0) return;
  s0.exercises.forEach(ex => ex.sets.forEach(x => { x.done = true; if (x.reps == null) x.reps = x.lo; }));
  closeSheet(); E.finishSession(s0); pushStats(); toast("Séance ajoutée à ton carnet ✅"); rerender();
};
// Superset pendant la séance : lettre libre, ou lier avec l'exercice suivant
actions["ex-ss"] = (b, d) => {
  const xi = +d.x, a = S().current.exercises, ex = a[xi];
  const used = [...new Set(a.map(e => e.ss).filter(Boolean))].sort(), next = "ABCDEFGH".split("").find(l => !used.includes(l)) || "A";
  sheet(`<h2 class="h2">🔗 Superset · ${esc(ex.name)}</h2><p class="small muted">Les exercices qui portent la même lettre s'enchaînent sans repos entre eux.</p>
    <div class="chips wrap mt12">${[...new Set([...used, next])].map(l => `<button class="chip ${ex.ss === l ? "on" : ""}" data-a="ex-ss-set" data-x="${xi}" data-v="${l}">Superset ${l}</button>`).join("")}<button class="chip ${!ex.ss ? "on" : ""}" data-a="ex-ss-set" data-x="${xi}" data-v="">Aucun</button></div>
    ${xi < a.length - 1 ? `<button class="btn btn-line btn-sm mt12" style="width:100%" data-a="ex-ss-next" data-x="${xi}">Lier avec « ${esc(a[xi + 1].name)} »</button>` : ""}
    <button class="btn btn-red mt12" data-a="set-close">OK</button>`);
};
actions["ex-ss-set"] = (b, d) => { update(st => { const e = st.current.exercises[+d.x]; if (d.v) e.ss = d.v; else delete e.ss; }); closeSheet(); rerender(); };
actions["ex-ss-next"] = (b, d) => {
  update(st => { const a = st.current.exercises, i = +d.x, used = a.map(e => e.ss).filter(Boolean); const l = a[i].ss || a[i + 1].ss || "ABCDEFGH".split("").find(x => !used.includes(x)) || "A"; a[i].ss = l; a[i + 1].ss = l; });
  closeSheet(); rerender(); toast("Superset créé");
};

// ---------- Éditeur : phases nommées, semaines A/B, supersets visuels, modèles de séance ----------
export const PHASES = ["Accumulation", "Intensification", "Réalisation", "Peak", "Deload", "Test"];
export const phaseKey = (ph) => ({ Accumulation: "acc", Intensification: "int", "Réalisation": "rea", Peak: "pk", Deload: "dl", "Allègement": "dl", Test: "test" })[ph] || "perso";
actions["bd-ph"] = (b, d) => {
  const i = +d.v, cur = draft.phases[i];
  sheet(`<h2 class="h2">Semaine ${i + 1}</h2><div class="chips wrap mt12">${PHASES.map(p => `<button class="chip ${cur === p ? "on" : ""}" data-a="bd-ph-set" data-i="${i}" data-v="${p}">${p === "Deload" ? "Allègement" : p}</button>`).join("")}</div>
    <form data-f="bd-ph" class="mt12"><input type="hidden" name="i" value="${i}"><label class="field"><span>Ou un nom à toi</span><input name="nm" maxlength="24" value="${PHASES.includes(cur) ? "" : esc(cur)}" placeholder="Ex. Prépa compétition"></label><label class="li mt8" style="padding:6px 0"><span class="grow small">Appliquer aussi aux semaines suivantes</span><input type="checkbox" name="all"></label><button class="btn btn-red mt8">OK</button></form>`);
};
const setPhase = (i, v, all) => { for (let k = i; k < (all ? draft.phases.length : i + 1); k++) draft.phases[k] = v; closeSheet(); rerender(); };
actions["bd-ph-set"] = (b, d) => setPhase(+d.i, d.v, false);
forms["bd-ph"] = (v) => { const nm = (v.nm || "").trim(); if (nm) setPhase(+v.i, nm, !!v.all); else closeSheet(); };
// A/B : l'exercice ne tombe qu'une semaine sur deux (A = semaines impaires, B = paires). Les autres semaines restent écrites à la main.
actions["bd-ab"] = (b, d) => {
  const x = draft.s[+d.s][2][+d.r][5], W = draft.weeks || 8, next = !x.ab ? "A" : x.ab === "A" ? "B" : null;
  x.weeks = x.weeks || {};
  for (let w = 1; w <= W; w++) { if (Array.isArray(x.weeks[w]) && !x.weeks[w].length) delete x.weeks[w]; }
  if (next) for (let w = 1; w <= W; w++) if ((w % 2 === 1) !== (next === "A")) x.weeks[w] = [];
  if (next) x.ab = next; else delete x.ab;
  rerender();
};
actions["bd-link"] = (b, d) => {
  const a = draft.s[+d.s][2], i = +d.r, r = a[i], n = a[i + 1]; if (!n) return;
  if (r[3] && n[3] === r[3]) { n[3] = null; if (!(a[i - 1] && a[i - 1][3] === r[3])) r[3] = null; }
  else { const used = a.map(x => x[3]).filter(Boolean); const l = r[3] || n[3] || "ABCDEFGH".split("").find(x => !used.includes(x)) || "A"; r[3] = l; n[3] = l; }
  rerender();
};
// Modèles de séance (coach) : rangés dans l'espace coach, réutilisables dans n'importe quel programme
async function seancesTpl() { const c = await cloud(); const st = await c.storeGet(["seances"]); return { c, items: st.seances?.items || [] }; }
actions["bd-stpl"] = async (b, d) => {
  const se = draft.s[+d.s]; if (!se[2].length) return toast("Séance vide");
  try { const { c, items } = await seancesTpl(); items.push({ id: Date.now(), name: String(se[0]).split("·")[0].trim(), rows: JSON.parse(JSON.stringify(se[2])) }); await c.storeSet("seances", { items }); toast("Séance rangée dans tes modèles"); }
  catch (e) { toast("Enregistrement impossible : " + e.message); }
};
actions["bd-sfrom"] = async () => {
  try { const { items } = await seancesTpl(); window.__tpl = items;
    sheet(`<h2 class="h2">Séance depuis un modèle</h2>${items.length ? `<div class="list mt12">${items.map(x => `<button class="li" data-a="bd-sfrom-go" data-id="${x.id}"><span class="grow small"><b>${esc(x.name)}</b><br><span class="xs muted">${x.rows.length} exercices · ${esc(x.rows.slice(0, 3).map(r => r[0]).join(", "))}</span></span>${I.chev}</button>`).join("")}</div>` : `<p class="small muted mt8">Aucun modèle : touche 💾 sur une séance pour la ranger.</p>`}`);
  } catch (e) { toast("Chargement impossible : " + e.message); }
};
actions["bd-sfrom-go"] = (b, d) => { const x = (window.__tpl || []).find(t => t.id === +d.id); if (!x) return; draft.s.push([x.name, "", JSON.parse(JSON.stringify(x.rows))]); closeSheet(); bdFocus = draft.s.length - 1; rerender(); };

// Frise des phases du cycle : blocs consécutifs (accumulation, intensification, allègement…), semaine en cours marquée
export function phaseFrise(p, W, cur) {
  const bl = []; for (let w = 1; w <= W; w++) { const ph = E.phaseOf(p, w), l = bl[bl.length - 1]; if (l && l.ph === ph) l.n++; else bl.push({ ph, n: 1, from: w }); }
  if (bl.length < 2) return "";
  return `<div class="card mt12"><div class="row between"><b class="small">🧭 Les phases de ton cycle</b><span class="xs muted">semaine ${cur}/${W}</span></div>
    <div class="frise mt8">${bl.map(b => `<div class="fz ph-${phaseKey(b.ph)} ${cur >= b.from && cur < b.from + b.n ? "on" : ""}" style="flex:${b.n}"><b>${esc(b.ph)}</b><span>S${b.from}${b.n > 1 ? "–" + (b.from + b.n - 1) : ""}</span></div>`).join("")}</div>
    <div class="frise-pin" style="left:${((cur - 0.5) / W * 100).toFixed(1)}%"></div></div>`;
}

// ---------- Connaissances : Exercices | Documentation | Science ----------
let savoirSub = "exos", sciTh = "tout", sciQ = "";
actions["savoir-sub"] = (b, d) => { savoirSub = d.v; rerender(); };
function scienceBody() {
  const l = SC.filtrer(SC.FICHES, sciTh, sciQ), coach = (S().coachPublic?.biblio?.items || []).filter(x => !sciQ || (x.t + " " + (x.r || "")).toLowerCase().includes(sciQ));
  return `<p class="small muted mt12">Ce que disent les études, résumé et expliqué. Chaque fiche renvoie vers les articles sur PubMed.</p>
    <div class="mt8">${chips(SC.THEMES, sciTh, "sci-th")}</div>
    <input class="mt8" id="sci-q" data-i="sci-q" type="search" placeholder="Chercher : protéines, repos, sommeil…" value="${esc(sciQ)}" autocomplete="off">
    ${coach.length ? `<h2 class="sec">📌 Choisis par Thomas</h2><div class="list">${coach.map(x => `<a class="li" href="${esc(x.url || "#")}" target="_blank" rel="noopener"><span class="em">${{ podcast: "🎧", video: "🎬", article: "📰" }[x.type] || "📰"}</span><span class="grow"><b class="small">${esc(x.t)}</b>${x.r ? `<br><span class="xs muted">${esc(x.r)}</span>` : ""}</span>${I.chev}</a>`).join("")}</div>` : ""}
    <h2 class="sec">🔬 Les fiches</h2>${l.length ? `<div class="list">${l.map(f => `<button class="li" data-a="sci-open" data-id="${f.id}"><span class="em">${f.ic}</span><span class="grow"><b class="small">${esc(f.t)}</b><br><span class="xs muted">${esc(f.court)}</span></span>${S().sciRead?.[f.id] ? `<span class="xs muted">lu</span>` : I.chev}</button>`).join("")}</div>` : `<p class="empty small">Rien pour « ${esc(sciQ)} ».</p>`}
    <h2 class="sec">🎧 Podcasts</h2><div class="list">${SC.PODCASTS.map(p => `<a class="li" href="${esc(p.url)}" target="_blank" rel="noopener"><span class="em">🎧</span><span class="grow"><b class="small">${esc(p.t)}</b><br><span class="xs muted">${esc(p.d)}</span></span>${I.chev}</a>`).join("")}</div>`;
}
actions["sci-th"] = (b, d) => { sciTh = d.v; rerender(); };
changes["i:sci-q"] = (el) => { sciQ = el.value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); clearTimeout(window.__sciT); window.__sciT = setTimeout(() => { rerender(); const i = document.getElementById("sci-q"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 350); };
actions["sci-open"] = (b, d) => {
  const f = SC.FICHES.find(x => x.id === d.id); if (!f) return; update(st => { st.sciRead = st.sciRead || {}; st.sciRead[f.id] = true; });
  sheet(`<div class="xs muted">${esc((SC.THEMES.find(t => t[0] === f.th) || ["", ""])[1])}</div><h2 class="h2 mt4">${f.ic} ${esc(f.t)}</h2>
    <div class="card soft mt12"><b class="small">En bref</b><p class="small mt4" style="margin-bottom:0">${esc(f.court)}</p></div>
    <div class="prose mt12">${f.corps.map(x => `<p class="small">${esc(x)}</p>`).join("")}</div>
    <div class="card mt8" style="box-shadow:0 0 0 1.5px var(--red) inset"><b class="small">👉 En pratique</b><p class="small mt4" style="margin-bottom:0">${esc(f.faire)}</p></div>
    <h3 class="lbl mt16">Les études</h3><div class="list">${f.refs.map(([t, u]) => `<a class="li" href="${esc(u)}" target="_blank" rel="noopener"><span class="em">📄</span><span class="grow xs">${esc(t)}</span>${I.chev}</a>`).join("")}</div>
    <p class="xs muted mt8">Résumé rédigé pour l'app à partir des études citées. Ouvre le lien pour lire le résumé officiel sur PubMed.</p>`);
};

// Correction de Thomas en haut du détail de la séance
function revueHaut(rv) {
  const m = RV.moyenne(rv.grades);
  return `<div class="card mt8" style="box-shadow:0 0 0 1.5px #2F6FED inset"><div class="row between"><b class="small">${rv.reaction || "✅"} Vue par ton coach</b>${m != null ? `<span class="tag">${String(m).replace(".", ",")}/5 · ${RV.verdict(m)}</span>` : ""}</div>
    ${rv.grades ? `<div class="mt8">${RV.CRITERES.filter(([k]) => rv.grades[k]).map(([k, l]) => `<div class="row between xs" style="padding:2px 0"><span>${l}</span><span style="color:#F5A623;letter-spacing:1px">${"★".repeat(rv.grades[k])}<span style="color:var(--line)">${"★".repeat(5 - rv.grades[k])}</span></span></div>`).join("")}</div>` : ""}
    ${rv.note ? `<p class="small mt8" style="margin-bottom:0;white-space:pre-wrap">${esc(rv.note)}</p>` : ""}</div>`;
}

// Consignes personnelles écrites par Thomas pour cet exercice (fiche athlète › Consignes par exercice)
export const cueOf = (ex) => { const c = S().coachSettings?.cues || {}; return ex.cue || c[ex.name] || (ex.orig && c[ex.orig]) || ""; };

// Notes laissées sur cet exercice lors des dernières séances (note d'exercice et notes de séries)
function notesPassees(name) {
  const out = [];
  for (const w of (E.hist() || []).slice().reverse()) {
    for (const x of (w.exercises || []).filter(e => e.name === name)) {
      const l = [...(x.myNote ? [x.myNote] : []), ...(x.sets || []).filter(t => t.done && t.note).map((t, i) => `${t.type === "W" ? "échauf." : "série " + (i + 1)} : ${t.note}`)];
      if (l.length) out.push({ d: today(new Date(w.end || w.start)), l });
    }
    if (out.length >= 5) break;
  }
  return out;
}
actions["wu-toggle"] = (b, d) => { update(st => { const e = st.current.exercises[+d.x]; e.noWu = !e.noWu; if (e.noWu) e.sets = e.sets.filter(z => z.type !== "W" || z.done); }); rerender(); };
actions["wu-mob"] = (b, d) => { const t = prompt("Exercice de mobilité ou d'activation", "Rotations d'épaules × 10"); if (!t?.trim()) return; update(st => { const e = st.current.exercises[+d.x]; e.mob = [...(e.mob || []), { t: t.trim().slice(0, 80) }]; }); rerender(); };
actions["wu-mob-done"] = (b, d) => { update(st => { const m = st.current.exercises[+d.x].mob[+d.v]; m.done = !m.done; }); buzz(8); rerender(); };
actions["wu-mob-del"] = (b, d) => { update(st => { st.current.exercises[+d.x].mob.splice(+d.v, 1); }); rerender(); };
// Vidéo d'une série pour le coach, déposée depuis la séance
actions["ex-video"] = (b, d) => {
  const xi = +d.x, ex = S().current.exercises[xi], inp = document.createElement("input");
  inp.type = "file"; inp.accept = "video/*"; inp.setAttribute("capture", "environment");
  inp.onchange = async () => { const f = inp.files?.[0]; if (!f) return; if (f.size > 200e6) return toast("Vidéo trop lourde (200 Mo max)");
    toast("Envoi de la vidéo…");
    try { const c = await cloud(); await c.videoEnvoyer(f, { mvt: ex.name, note: `Séance « ${S().current.title} » du ${fmtDate(today(), { day: "numeric", month: "long" })}` });
      update(st => { const e = st.current.exercises[xi]; e.videos = [...(e.videos || []), { at: new Date().toISOString() }]; }); toast("Vidéo envoyée à Thomas"); rerender(); }
    catch (e) { toast("Envoi impossible : " + e.message); } };
  inp.click();
};
// Consigne permanente écrite par le coach pendant la séance en direct : visible tout de suite et à chaque séance suivante
actions["ex-cue"] = async (b, d) => {
  const xi = +d.x, ex = S().current.exercises[xi], id = S().current.mirror?.id; if (!id) return;
  let cur = ex.cue || ""; try { const c = await cloud(); const st = await c.coachSettingsGet(id); cur = st?.data?.cues?.[ex.name] ?? st?.cues?.[ex.name] ?? cur; } catch { }
  sheet(`<h2 class="h2">🗣️ Consigne · ${esc(ex.name)}</h2><p class="small muted">Elle s'affiche sur cet exercice à chacune de ses séances, et dans « Mes notes ».</p><form data-f="ex-cue" data-x="${xi}" class="mt8"><textarea name="t" rows="5" maxlength="1500" class="inp" style="text-align:left" placeholder="Garde les coudes à 45°.&#10;Descends en 3 secondes.">${esc(cur)}</textarea><button class="btn btn-red mt12">Enregistrer</button></form>`);
};
forms["ex-cue"] = async (v, f) => {
  const xi = +f.dataset.x, ex = S().current.exercises[xi], id = S().current.mirror?.id, t = (v.t || "").trim();
  try { const c = await cloud(); const st = await c.coachSettingsGet(id), data = st?.data || st || {}; const cues = { ...(data.cues || {}) }; if (t) cues[ex.name] = t; else delete cues[ex.name]; await c.coachSettingsSet(id, { ...data, cues }); }
  catch (e) { return toast("Enregistrement impossible : " + e.message); }
  update(st => { st.current.exercises[xi].cue = t; }); closeSheet(); toast("Consigne enregistrée"); rerender();
};

// ---------- Surcharge progressive : modèles (créateur) et méthode par exercice (séance) ----------
actions["bx-mod"] = () => {
  const grp = [...new Set(SU.MODELES.map(m => m.g))];
  sheet(`<h2 class="h2">📚 Modèles de progression</h2><p class="small muted">Les modèles en % partent du 1RM estimé de la personne : ils s'adaptent à son niveau de départ. Tu peux tout ajuster ensuite.</p>
    ${grp.map(g => `<div class="lbl mt12">${esc(g)}</div>${SU.MODELES.filter(m => m.g === g).map(m => `<div class="card mt8"><b class="small">${esc(m.n)}</b><p class="xs muted" style="margin:4px 0 8px">${esc(m.d)}</p><div class="row" style="gap:8px"><button class="btn btn-red btn-xs" data-a="bx-mod-ok" data-id="${m.id}">Cet exercice</button><button class="btn btn-line btn-xs" data-a="bx-mod-ok" data-id="${m.id}" data-all="1">Toute la séance</button></div></div>`).join("")}`).join("")}
    <button class="btn btn-line mt12" data-a="bx-back">Retour</button>`);
};
actions["bx-mod-ok"] = (b, d) => {
  const m = SU.modele(d.id); if (!m) return;
  const rows = d.all ? draft.s[ed.si][2] : [edRow()];
  rows.forEach(r => { r[5] = E.migrateRow(r[5] || { sets: 3 }); m.f(r[5]); });
  toast(`« ${m.n} » appliqué${d.all ? " à toute la séance" : ""}`); ed.w = null; exEditor(false);
};
function methodeBox(ex, xi) {
  const meth = S().surcharge?.[ex.name] || "";
  const L = E.lastExercise(ex.name), cible = { lo: ex.sets.find(z => z.type !== "W")?.lo || 8, hi: ex.sets.find(z => z.type !== "W")?.hi || 10, rpe: ex.sets.find(z => z.type !== "W")?.trpe || 8 };
  const dec = meth && L ? SU.decider(meth, L.ex.sets.filter(z => z.done && z.type !== "W"), cible, { step: ex.step || 2.5, rest: ex.rest }) : null;
  return `<div class="lbl mt12">Ma façon de progresser sur cet exercice</div>
    <div class="chips wrap mt4">${SU.METHODES.map(([k, l]) => `<button class="chip sm ${meth === k ? "on" : ""}" data-a="sc-meth" data-x="${xi}" data-v="${k}">${l}</button>`).join("")}</div>
    ${dec ? `<div class="sug mt8">📊 <b>La dernière fois</b> : ${esc(dec.lu)}<br>👉 <b>Aujourd'hui</b> : ${esc(dec.txt)}${dec.kg || dec.reps || dec.sets || dec.tempo || dec.rest || dec.tech ? `<br><button class="btn btn-red btn-xs mt8" data-a="sc-apply" data-x="${xi}">Appliquer aux séries restantes</button>` : ""}</div>` : meth ? `<p class="xs muted mt4">La suggestion apparaîtra après une première séance avec cette méthode.</p>` : ""}`;
}
actions["sc-meth"] = (b, d) => { const ex = S().current.exercises[+d.x]; update(st => { st.surcharge = { ...(st.surcharge || {}), [ex.name]: d.v }; }); progSheet(+d.x); };
actions["sc-apply"] = (b, d) => {
  const xi = +d.x, ex = S().current.exercises[xi], meth = S().surcharge?.[ex.name], L = E.lastExercise(ex.name); if (!meth || !L) return;
  const cible = { lo: ex.sets.find(z => z.type !== "W")?.lo || 8, hi: ex.sets.find(z => z.type !== "W")?.hi || 10, rpe: ex.sets.find(z => z.type !== "W")?.trpe || 8 };
  const dec = SU.decider(meth, L.ex.sets.filter(z => z.done && z.type !== "W"), cible, { step: ex.step || 2.5, rest: ex.rest }); if (!dec) return;
  const base = dec.best?.kg;
  update(st => { const e = st.current.exercises[xi], todo = e.sets.filter(z => !z.done && z.type !== "W");
    if (dec.kg != null && base) todo.forEach(z => { z.kg = E.roundTo(base + dec.kg, e.step || 2.5); });
    if (dec.reps) todo.forEach(z => { z.lo = Math.max(1, z.lo + dec.reps); z.hi = Math.max(z.lo, (z.hi || z.lo) + dec.reps); z.reps = z.lo; });
    if (dec.rpe) todo.forEach(z => { z.trpe = Math.min(10, (z.trpe || 8) + dec.rpe); });
    if (dec.sets) { const l = todo.at(-1) || e.sets.at(-1); e.sets.push({ ...l, done: false, rpe: null, note: "" }); }
    if (dec.tempo) e.tempo = dec.tempo;
    if (dec.rest) e.rest = Math.max(45, (e.rest || 120) + dec.rest);
    if (dec.tech) { const l = todo.at(-1); if (l) l.tech = [...new Set([...(l.tech || []), dec.tech])]; } });
  closeSheet(); toast("Appliqué"); rerender();
};
// Pendant la séance : après une série de travail notée avec son RPE, on propose d'ajuster les suivantes
function ajusteApres(d) {
  const ex = S().current?.exercises[+d.x], s = ex?.sets[+d.s]; if (!s?.done || s.type === "W") return;
  const a = SU.ajusterEnDirect(s, ex.step || 2.5);
  if (a && ex.sets.some(z => !z.done && z.type !== "W")) { ex.live = a; save(); rerender(); }
}
const baseTick = actions.tick; actions.tick = (b, d) => { baseTick(b, d); ajusteApres(d); };
const baseRpeOk = actions["rpe-ok"]; actions["rpe-ok"] = (b, d) => { baseRpeOk(b, d); ajusteApres(d); };
actions["live-adj"] = (b, d) => { update(st => { const e = st.current.exercises[+d.x]; if (d.v === "1") e.sets.forEach(z => { if (!z.done && z.type !== "W" && z.kg) z.kg = E.roundTo(z.kg * (1 + e.live.pct / 100), e.step || 2.5); }); delete e.live; }); rerender(); };

// Techniques d'intensification d'une série, dans leur propre petit menu
function tqMenu(xi, si) { const s = S().current.exercises[xi].sets[si];
  sheet(`<h2 class="h2">⚡ Techniques · série ${si + 1}</h2><p class="small muted">Dégressive, rest-pause, cluster, isométrie, partielles…</p><div class="chips wrap mt8">${E.TECHS.filter(([, t]) => !["Échauffement", "Montée en gamme"].includes(t)).map(([e, t]) => `<button class="chip ${s.tech.includes(t) ? "on" : ""}" data-a="set-tech" data-x="${xi}" data-s="${si}" data-v="${esc(t)}" data-tq="1">${e} ${esc(t)}</button>`).join("")}</div><button class="btn btn-red mt16" data-a="set-close">OK</button>`); }
actions["set-tq"] = (b, d) => tqMenu(+d.x, +d.s);
actions["ex-fold"] = (b, d) => { update(st => { const e = st.current.exercises[+d.x]; e.closed = !e.closed; }); rerender(); };
// Dernière série de travail validée : l'exercice se replie tout seul
const baseTick2 = actions.tick; actions.tick = (b, d) => { baseTick2(b, d); const e = S().current?.exercises[+d.x]; if (e && !e.closed && e.sets.filter(z => z.type !== "W").every(z => z.done) && !e.live) { e.closed = true; save(); setTimeout(rerender, 350); } };

// Question à Thomas sur cet exercice, avec la série en cours jointe
actions["ex-question"] = async (b, d) => { const { questionExo } = await import("./chat.js"); questionExo(S().current.exercises[+d.x]); };
