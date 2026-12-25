/* Rendez-vous reçus par un lien privé (…/#ag=…). Ce qui suit le # reste dans le téléphone : ce n'est envoyé à aucun serveur. On l'efface de l'adresse aussitôt lu, et rien n'est ajouté sans toucher le bouton. */
(function(){
"use strict";
const K="agLien",e2=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const lire=()=>{const m=/^#ag=([\w-]{20,20000})$/.exec(location.hash);if(!m)return false;try{sessionStorage.setItem(K,m[1])}catch(e){window._agLien=m[1]}history.replaceState(null,"",location.pathname+location.search);return true};
const garde=()=>{try{return sessionStorage.getItem(K)||window._agLien||""}catch(e){return window._agLien||""}},oubli=()=>{window._agLien="";try{sessionStorage.removeItem(K)}catch(e){}};
async function ouvrir(t){const u=Uint8Array.from(atob(t.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text())}
let vu=false;
async function proposer(){const t=garde();if(!t||vu)return;vu=true;let J;try{J=await ouvrir(t);if(J.app!="fiches-osteo"||!J.agenda)throw 0}catch(e){oubli();vu=false;st("Ce lien est incomplet : touche-le de nouveau dans la conversation.");return}
 /* attendre que le praticien soit choisi et le planning chargé */
 for(let i=0;i<600;i++){let ok=false;try{ok=prCur().ok&&!document.querySelector("#gateov,.prov,#wiz,#cofbox,.recbox")&&window.__cab&&window.__cab.imp}catch(e){}if(ok)break;await new Promise(r=>setTimeout(r,500))}
 await new Promise(r=>setTimeout(r,1500));const R=J.rdv||[],B=J.blk||[],D=R.map(r=>r.d).sort(),f=d=>new Date(d+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"});
 const o=document.createElement("div");o.className="recbox";o.innerHTML='<div class="card"><h3 style="margin-top:0">📥 Tes rendez-vous de Gustave</h3><p><b>'+R.length+" rendez-vous</b>"+(D.length?", du "+e2(f(D[0]))+" au "+e2(f(D[D.length-1])):"")+(B.length?", et "+B.map(b=>"« "+e2(b.t)+" »").join(", "):"")+'.</p><p class="sm2">Rien n’est remplacé : une heure déjà prise reste telle quelle.</p><button type="button" class="pri" data-y style="width:100%;font-size:18px;min-height:54px">✔ Les mettre dans mon agenda</button><p style="margin:10px 0 0"><button type="button" data-n>Plus tard</button></p></div>';document.body.append(o);
 o.onclick=e=>{if(e.target.closest("[data-n]")){o.remove();return}if(!e.target.closest("[data-y]"))return;o.remove();oubli();try{window.__cab.imp(J)}catch(x){st("Les rendez-vous n’ont pas pu être ajoutés.")}}}
lire();window.addEventListener("hashchange",()=>{if(lire()){vu=false;proposer()}});
(window.__appReady||Promise.resolve()).then(proposer);
})();
