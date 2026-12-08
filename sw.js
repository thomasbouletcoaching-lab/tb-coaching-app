// Service worker TB my Coach : l'app fonctionne hors ligne en salle.
// Après chaque modification de l'app, augmenter ce numéro de version.
// « transformers-cache » (moteur de la photo du repas, ~94 Mo) n'est jamais effacé : sinon il serait retéléchargé à chaque mise à jour.
const C = "cxs-v190";
const SHELL = ["./", "index.html", "coach.html", "manifest-coach.webmanifest", "css/app.css", "js/app.js", "js/core.js", "js/sync.js", "js/saisie.js", "js/faisceaux.js", "js/surcharge.js", "js/meso.js", "js/views/meso.js", "js/views/muscles.js", "js/views/regularite.js", "js/views/rep.js", "js/views/chat.js", "js/store.js", "js/engine.js", "js/energy.js", "js/nutrition.js", "js/photo-repas.js", "js/recipes.js", "js/config.js", "js/views/onboarding.js", "js/views/home.js", "js/views/agenda.js", "js/views/train.js", "js/views/activite.js", "js/portions.js", "js/nutri-semaine.js", "js/anneaux-seances.js", "js/bilan-reglages.js", "js/recap.js", "js/reseau.js", "js/push.js", "js/science.js", "js/revue.js", "js/cardio.js", "js/views/cardio.js", "js/sante.js", "js/views/sante.js", "js/factures.js", "js/video-calc.js", "js/views/video.js", "js/video-store.js", "js/stats-realise.js", "js/views/stats.js", "js/views/video-canal.js", "js/envoi-programme.js", "js/views/quizexos.js", "js/views/reseau.js", "js/activite-calc.js", "js/douleur.js", "js/views/douleur.js", "js/views/food.js", "js/views/meals.js", "js/views/supps.js", "js/shop.js", "js/quests.js", "js/genre.js", "js/paliers.js", "js/views/trophees.js", "js/views/coach.js", "js/views/more.js", "js/views/crise.js", "js/crise.js", "js/views/recup.js", "js/library.js", "js/cloud.js", "js/views/season.js", "js/views/admin.js", "js/volume.js", "js/views/volume.js", "js/adherence.js", "js/progress.js", "js/views/checkin.js", "js/views/anamnese.js", "js/views/suivi.js", "js/views/suivi-coach.js", "js/fx.js", "js/nutri-rules.js", "js/nutri-totals.js", "js/tbconvert.js", "js/views/account.js", "js/views/coachfood.js", "js/views/coachprog.js", "js/views/live.js", "js/views/nutri-advice.js", "js/views/nutri-detail.js", "js/views/vocal.js", "js/exercices.js", "js/exercices-base.js", "js/programme.js", "js/views/programme.js", "js/generateur.js", "js/views/monplan.js", "js/atelier.js", "js/views/atelier.js", "js/roadmap.js", "js/views/roadmap.js", "js/indice.js", "js/views/indice-ui.js", "js/semaine.js", "js/views/semaine.js", "js/soutenabilite.js", "js/views/soutenabilite.js", "js/recuperation.js", "js/views/fatigue.js", "js/profils.js", "js/views/profil.js", "js/views/bibliotheque.js", "js/views/hybride.js", "js/hybride.js", "js/hybride-quetes.js", "js/hybride-generation.js", "js/armoire.js", "js/animaux.js", "data/hybride.json", "data/exercices.json", "data/fiches.json", "data/lib.json", "data/programs.json", "data/nutrition-models.json", "manifest.webmanifest", "assets/logo-grec.jpg", "assets/favicon-96-grec.png", "assets/icon-192-grec.png", "js/social.js", "js/views/social.js", "js/progression.js", "js/progression-etat.js", "js/views/progression.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && !k.startsWith("tb-media") && k !== "transformers-cache").map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.pathname.startsWith("/coach/")) return; // l'espace coach a son propre service worker : on ne l'intercepte pas
  if (e.request.method !== "GET") return;
  if (u.hostname.includes("openfoodfacts") || u.hostname.includes("supabase")) return; // toujours en ligne
  // Fichiers de l'app (même origine) : réseau d'abord, pour que chaque ouverture reçoive la dernière version.
  // Le cache ne sert qu'en secours hors ligne (salle sans réseau).
  if (u.origin === location.origin) {
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })
      .catch(() => caches.match(e.request)));
    return;
  }
  // Polices et autres ressources externes : cache d'abord.
  e.respondWith(caches.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok && u.hostname.includes("fonts.")) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
// notifications
self.addEventListener("push",e=>{ let d={}; try{ d=e.data?e.data.json():{}; }catch(err){ d={body:e.data&&e.data.text()}; }
  // tag unique par message (sinon un nouveau message remplace l'ancien sans sonner) + renotify : son et vibration à chaque fois
  const kind=d.kind||d.tag||"info", tag=kind==="cxs_queue"?(d.tag||"cxs-"+(d.at||Date.now())):kind==="message"||kind==="lead"?kind+"-"+(d.at||Date.now()):kind;
  // conversation déjà ouverte à l'écran : notification discrète, retirée aussitôt (iOS exige d'en afficher une)
  const chatHash=(String(d.url||"").split("#")[1]||"");
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(ws=>ws.some(w=>w.visibilityState==="visible"&&chatHash&&/^\/(chat|groupe)/.test(chatHash)&&w.url.endsWith("#"+chatHash)))
    .then(ouverte=>self.registration.showNotification(d.title||"TB my Coach",{body:d.body||"",icon:"icon-192.png",badge:"icon-192.png",tag,renotify:!ouverte&&!d.silent,silent:!!(ouverte||d.silent),
      vibrate:ouverte||d.silent?[]:[200,100,200],timestamp:d.at||Date.now(),data:{url:d.url||"./",kind}}).then(()=>{ if(ouverte) return self.registration.getNotifications({tag}).then(ns=>ns.forEach(n=>n.close())); }))
    .then(()=>self.clients.matchAll({type:"window",includeUncontrolled:true})).then(ws=>{ ws.forEach(w=>{ try{ w.postMessage({type:"push",kind}); }catch(err){} }); }) // l'app ouverte met à jour son centre de notifications
    .then(()=>self.registration.getNotifications()).then(ns=>{ // pastille sur l'icône de l'app (écran d'accueil)
      if(self.navigator&&self.navigator.setAppBadge) return self.navigator.setAppBadge(Math.max(1,ns.length)).catch(()=>{}); }).catch(()=>{})); });
self.addEventListener("notificationclick",e=>{ e.notification.close(); const url=new URL((e.notification.data&&e.notification.data.url)||"./",self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(ws=>{ for(const w of ws){ if(w.url.startsWith(self.registration.scope)&&"focus" in w){ try{ w.postMessage({type:"open",url}); }catch(err){} return w.focus(); } } return self.clients.openWindow(url); })); });
self.addEventListener("message",e=>{ if(e.data==="clear-badge"){ e.waitUntil(self.registration.getNotifications().then(ns=>ns.forEach(n=>n.close())).then(()=>self.navigator&&self.navigator.clearAppBadge?self.navigator.clearAppBadge().catch(()=>{}):null)); } });

// médias : téléchargés une fois, puis servis depuis le téléphone (y compris par morceaux pour les vidéos)
async function media(r,u){ const key=u.origin+u.pathname, c=await caches.open(MC); let hit=await c.match(key);
  if(!hit){ let res; try{ res=await fetch(u.href,{mode:"cors",credentials:"omit"}); }catch(err){ return fetch(r); }
    if(!res.ok) return res; const len=+res.headers.get("content-length")||0; if(len>40e6) return res;
    await c.put(key,res.clone()); trim(c); hit=res; }
  const rg=r.headers.get("range"); if(!rg) return hit;
  const blob=await hit.blob(), size=blob.size, m=/bytes=(\d*)-(\d*)/.exec(rg); if(!m) return new Response(blob,{headers:{"Content-Type":blob.type}});
  let a=m[1]===""?Math.max(0,size-(+m[2]||0)):+m[1], b=m[2]===""||m[1]===""?size-1:Math.min(+m[2],size-1); if(a>b||a>=size) return new Response(null,{status:416,headers:{"Content-Range":`bytes */${size}`}});
  const part=blob.slice(a,b+1); return new Response(part,{status:206,headers:{"Content-Type":blob.type||"video/mp4","Content-Range":`bytes ${a}-${b}/${size}`,"Content-Length":String(part.size),"Accept-Ranges":"bytes"}}); }
async function trim(c){ try{ const k=await c.keys(); if(k.length>200) await Promise.all(k.slice(0,k.length-200).map(x=>c.delete(x))); }catch(err){} }
