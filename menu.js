/* Réglages présentés comme un menu (idée reprise de Gustave) : une liste simple, puis une page par sujet.
   Les blocs d'origine restent en place : on ne fait que les montrer ou les cacher. */
(function(){
"use strict";
const T=document.getElementById("tools");if(!T)return;
const NEWS=[["381","Jour et heure modifiables directement sur chaque rendez-vous et chaque étape de tournée. Chaque rendez-vous peut être au cabinet, à domicile ou en écurie, avec sa couleur et le temps de route. Météo des journées bloquées : aussi à l’étranger (Sardaigne…) ou à une adresse précise. Agenda : glisse une personne en attente sur le planning ou dans une tournée, création de fiche en haut des listes d’attente, et météo sur les journées bloquées."]];
/* [clé, icône, titre, détail, action directe] ; sans action : ouvre une page */
const M=[["G","Moi et mon cabinet"],
 ["profil","👤","Mon profil","Coordonnées, photo, signature, IBAN, mot de passe",()=>{const w=document.createElement("div"),b=document.createElement("button");w.className="prov";w.style.display="none";b.dataset.predit=prCur().id;w.append(b);document.body.append(w);b.click();w.remove()}],
 ["voir","🧩","Ce que je vois","Masquer chevaux, chiens, acupuncture… ce qui ne me sert pas"],
 ["coul","🎨","Couleurs","Fond blanc ou sombre, écran du code"],
 ["mail","📧","Ma boîte mail","Toujours la même pour les boutons e-mail"],
 ["groupe","📣","Message à mes patients","Ayant eu une séance dans les derniers mois ou années : vacances, remplacement…"],
 ["sms","📩","SMS automatiques","Confirmation, rappel 24 h ou 48 h avant, recharger des SMS"],
 ["rdvl","🌐","Rendez-vous en ligne","Site des patients, places proposées, demandes à valider"],
 ["gcal","📅","Google Agenda","Voir mes rendez-vous dans mon agenda Google, être prévenu si j’ai déjà quelque chose"],
 ["cabinet","🏥","Mon cabinet","Équipe, horaires du planning, zone de travail"],
 ["tarifs","💶","Mes tarifs","Humains, enfants, chiens, chevaux",()=>{const b=document.createElement("button");b.dataset.tarifs="";b.hidden=true;document.body.append(b);b.click();b.remove()}],
 ["km","🚗","Mes kilomètres et ma voiture","Forfait ou frais réels, factures en photo, évaluation de l’année",()=>{const c=document.getElementById("toolsx");c&&c.click();const b=document.querySelector('#finnav [data-fin="km"]');b&&b.click()}],
 ["abo","💳","Mon abonnement et mes factures","Bientôt : quand l’appli sera proposée à d’autres praticiens"],
 ["G","Mes données"],
 ["kine","📁","Mon ancien logiciel","Kiné 4000, Vega, Topaze, Doctolib, Excel… : récupérer mes patients et leurs bilans"],
 ["papier","📝","Mes fiches papier","Chiens et chats : mes anciennes fiches scannées, à relire et à valider"],
 ["autre","🔁","Vers un autre logiciel","Remettre dans Kiné 4000 ou ailleurs les fiches faites ici"],
 ["stats","📊","Statistiques","Poser une question sur tous mes patients"],
 ["contacts","📇","Mes contacts","Importer depuis l’ordinateur ou le téléphone"],
 ["drive","☁","Mes appareils","Mêmes fiches et mêmes réglages partout"],
 ["save","💾","Sauvegarde et export","Copies automatiques, fiche perdue, deuxième adresse, clé USB"],
 ["secu","🔐","Sécurité","Mot de passe du cabinet, verrouillage, liens, journal"],
 ["ia","✨","Claude","Clé pour corriger et résumer mes textes dictés"],
 ["G","Aide"],
 ["aide","🧭","Besoin d’aide ?","L’application expliquée pas à pas",()=>{const b=document.getElementById("wizbtn");b&&b.click()}],
 ["news","🆕","Nouvelles fonctionnalités","Ce qui a changé dans l’appli"]];
const P={gcal:"📅 Google Agenda",rdvl:"🌐 Rendez-vous en ligne",sms:"📩 SMS automatiques",coul:"🎨 Couleurs",voir:"🧩 Ce que je vois",groupe:"📣 Message à mes patients",secu:"🔐 Sécurité",cabinet:"🏥 Mon cabinet",abo:"💳 Mon abonnement et mes factures",kine:"📁 Mon ancien logiciel",papier:"📝 Mes fiches papier",autre:"🔁 Vers un autre logiciel",stats:"📊 Statistiques",mail:"📧 Ma boîte mail",contacts:"📇 Mes contacts",drive:"☁ Mes appareils",save:"💾 Sauvegarde et export",ia:"✨ Claude",news:"🆕 Nouvelles fonctionnalités"};
const css=document.createElement("style");css.textContent=`#tools .mpoff{display:none!important}#mnh{display:flex;align-items:center;gap:10px;background:var(--k-bar);color:#fff;border-radius:10px;padding:8px 10px;width:100%;max-width:860px;margin:0 auto;box-sizing:border-box}#mnh b{flex:1;font-size:18px}#tools.open #mnh button,#tools.open #mnb button{background:rgba(255,255,255,.18);color:#fff;border:0;min-width:46px;min-height:42px;padding:6px 12px;font-size:16px!important}#tools.open #mnb button{background:var(--k-bar);align-self:flex-start}
#mnu,.mnp,#mnb,#tools.mn>.tg,#tools.mn>div:not(#mnh):not(.row){width:100%;max-width:860px;margin-left:auto;margin-right:auto;box-sizing:border-box}#mnu h4{margin:14px 4px 6px;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--k-nav)}#mnu .mng{border:1px solid var(--k-lbd);border-radius:10px;overflow:hidden}
#tools.open #mnu .mni{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:0;border-bottom:1px solid var(--k-lbd);border-radius:0;background:var(--k-l1);color:var(--k-ltx);padding:11px 12px;min-height:58px;font-size:16px!important}#tools.open #mnu .mni:nth-child(even){background:var(--k-l2)}#mnu .mni:last-child{border-bottom:0!important}#mnu .mni:hover{filter:brightness(.96)}
#mnu .mni i{font-style:normal;font-size:22px;width:30px;text-align:center;flex:none}#mnu .mni span{flex:1;min-width:0}#mnu .mni strong{display:block;color:var(--k-nav)}#mnu .mni small{color:var(--k-lmu);font-size:13px}#mnu .mni em{font-style:normal;font-size:12px;background:var(--k-sel);color:var(--k-ltx);border-radius:9px;padding:2px 8px;white-space:nowrap}
.mnp{background:var(--card);border:1px solid var(--k-lbd);border-radius:10px;padding:12px 14px}.mnp p{margin:4px 0 10px}.mnn{border-top:1px solid var(--k-lbd);padding:9px 0}.mnn:first-child{border-top:0}.mnn b{color:var(--k-nav)}`;document.head.append(css);
const $i=id=>document.getElementById(id),VER=(NEWS[0]||[])[0],seen=()=>{try{return localStorage.getItem("newsSeen")==VER}catch(e){return true}};
let PG="";
const H=document.createElement("div");H.id="mnh";const U=document.createElement("div");U.id="mnu";const X=document.createElement("div");X.className="mnp";const B=document.createElement("div");B.id="mnb";
const row=T.querySelector(".row");row.after(H,U,X);T.append(B);
/* le bloc Kiné 4000 a sa propre page */
function split(){const f=$i("k4f"),g=T.querySelector(".tgD");if(f&&!$i("mnk")&&g){const s=document.createElement("section");s.className="tg tgD";s.id="mnk";const p=document.createElement("p");p.className="sm2";p.style.margin="0";p.innerHTML='<b>1. Patients :</b> choisis PATIENTS.TXT et TRAITEMENT.TXT (dossier C:\\EXPORT).<br><b>2. Bilans :</b> touche encore le bouton, puis choisis DSMDOC.FIC et DSMDOC.MMO (dossier C:\\X4\\DONNEE).';s.append(p,f.closest("label"),$i("k4st"));g.after(s)}}
function pageOf(e){if(e==H||e==B)return"*";if(e==U)return"";if(e==X)return"x";if(e.id=="st")return"*";if(e==row||e.id=="prset"||e.id=="wizbtn")return"-";if(e.id=="mnk")return"kine";if(e.id=="cabset"||e.querySelector("#geoset"))return"cabinet";if(e.classList.contains("tgC"))return"contacts";if(e.classList.contains("tgD"))return"save ia";if(/Google Drive|Drive/.test(e.textContent))return"drive";return"*"}
const TXT={papier:()=>window.__pap?window.__pap.html():"",gcal:()=>window.__gcal?window.__gcal.html():"",rdvl:()=>window.__rdvl?window.__rdvl.html():"",sms:()=>window.__smsa?window.__smsa.html():"",autre:()=>window.__xf?window.__xf.html():"",coul:()=>window.__themes?window.__themes.html():"",voir:()=>window.__voir?window.__voir.html():"",groupe:()=>window.__msg?window.__msg.html():"",secu:()=>window.__secu?window.__secu.html():"",save:()=>(window.__sv?window.__sv.html()+'<hr style="border:0;border-top:1px solid var(--bd);margin:16px 0">':"")+(window.__bk&&PR=="p0"?window.__bk.html():""),kine:()=>window.__rep?window.__rep.html():"",mail:()=>window.__mail?window.__mail.html():"",stats:()=>window.__stats?window.__stats.html():"",cabinet:()=>'<button type="button" class="pri" data-mnteam>👥 Équipe du cabinet</button>',
 abo:()=>'<p><b>Pas encore actif.</b> Tu n’as rien à payer et rien à régler ici.</p><p>Quand l’appli sera proposée à d’autres praticiens, chacun trouvera sur cette page son abonnement et ses factures d’abonnement.</p><p class="sm2">Les factures de tes patients restent dans leurs fiches et dans « Recettes ».</p>',
 drive:()=>window.__part?window.__part.html():"",
 news:()=>NEWS.map(n=>'<div class="mnn"><b>Version '+n[0]+'</b><br>'+n[1]+'</div>').join("")};
function show(p){split();PG=p;T.classList.toggle("mn",p!="all");const all=p=="all";
 [...T.children].forEach(e=>{const g=pageOf(e);let on=all?!(e==H||e==U||e==X||e==B):g=="*"||(g=="-"?false:g=="x"?!!TXT[p]:g.split(" ").includes(p));e.classList.toggle("mpoff",!on)});
 const D=T.querySelector(".tgD:not(#mnk)");if(D){const h=D.querySelector("h4");h&&h.classList.toggle("mpoff",!all);[["aiset","ia"],["expall","save"],["bkx","save"],["bki","save"]].forEach(z=>{const e=$i(z[0]);if(e)e.classList.toggle("mpoff",!all&&z[1]!=p)})}
 if(all)return;
 H.innerHTML=(p?'<button type="button" data-mnb aria-label="Retour aux réglages">◀</button>':"")+'<b>'+(p?P[p]:"⚙ Réglages")+'</b><button type="button" data-mnx aria-label="Fermer les réglages">✕</button>';
 B.classList.toggle("mpoff",!p);B.innerHTML='<button type="button" data-mnb aria-label="Retour aux réglages">◀</button>';
 X.innerHTML=TXT[p]?TXT[p]():"";if(p=="stats"&&window.__stats)window.__stats.mount();if(p=="kine"&&window.__rep)window.__rep.mount();
 if(p=="cabinet"){const d=T.querySelector("#cabset details");if(d)d.open=true}
 if(p=="news"){try{localStorage.setItem("newsSeen",VER)}catch(e){}dot()}
 if(!p){let h="",o=false;M.forEach(m=>{if(m[0]=="G"){h+=(o?"</div>":"")+"<h4>"+m[1]+'</h4><div class="mng">';o=true;return}h+='<button type="button" class="mni" data-mn="'+m[0]+'"><i>'+m[1]+"</i><span><strong>"+m[2]+"</strong><small>"+m[3]+"</small></span>"+(m[0]=="abo"?"<em>bientôt</em>":m[0]=="news"&&!seen()?"<em>nouveau</em>":"")+"</button>"});U.innerHTML=h+"</div>"}
 T.scrollTop=0}
function dot(){const g=$i("gear");if(!g)return;g.style.position="relative";let d=g.querySelector(".mnd");if(seen()){d&&d.remove();return}if(!d){d=document.createElement("span");d.className="mnd";d.style.cssText="position:absolute;top:3px;right:3px;width:9px;height:9px;border-radius:50%;background:#d6303f";g.append(d)}}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("#gear,#mnh button,#mnb button,[data-mn],[data-mnteam]");if(!t)return;
 if(t.id=="gear"){show(e.isTrusted||window.__menuUser?"":"all");window.__menuUser=0;return}/* ouverture par l'appli (guide pas à pas) : tout est visible, comme avant */
 if(t.hasAttribute("data-mnx")){const c=$i("toolsx");c&&c.click();return}
 if(t.hasAttribute("data-mnb")){show("");return}
 if(t.hasAttribute("data-mnteam")){const c=$i("prset");c&&c.click();return}
 const m=M.find(z=>z[0]==t.dataset.mn);if(!m)return;if(m[4])m[4]();else show(m[0])});
window.__menu=show;window.__menuM=M;dot();
})();
