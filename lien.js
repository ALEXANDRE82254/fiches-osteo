/* Rendez-vous reçus par un lien privé (…/#ag=…). Ce qui suit le # reste dans le téléphone : ce n'est envoyé à aucun serveur. Lu une fois, il est effacé de l'adresse et gardé sur l'appareil : la proposition revient à chaque ouverture jusqu'à la réponse, et rien n'est ajouté sans toucher le bouton. */
(function(){
"use strict";
const K="agLien",e2=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const lire=()=>{const m=/^#ag=([\w-]{20,20000})$/.exec(location.hash);if(!m)return false;try{localStorage.setItem(K,m[1])}catch(e){window._agLien=m[1]}history.replaceState(null,"",location.pathname+location.search);return true};
const garde=()=>{try{return localStorage.getItem(K)||window._agLien||""}catch(e){return window._agLien||""}},oubli=()=>{window._agLien="";try{localStorage.removeItem(K)}catch(e){}};
async function ouvrir(t){const u=Uint8Array.from(atob(t.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text())}
let vu=false;
async function proposer(){const t=garde();if(!t||vu)return;vu=true;let J;try{J=await ouvrir(t);if(J.app!="fiches-osteo"||!J.agenda)throw 0}catch(e){oubli();vu=false;st("Ce lien est incomplet : touche-le de nouveau dans la conversation.");return}
 /* attendre que le praticien soit choisi et le planning chargé */
 for(let i=0;i<600;i++){let ok=false;try{ok=prCur().ok&&!document.querySelector("#gateov,.prov,#wiz,#cofbox,.recbox")&&window.__cab&&window.__cab.imp}catch(e){}if(ok)break;await new Promise(r=>setTimeout(r,500))}
 await new Promise(r=>setTimeout(r,1500));const R=J.rdv||[],B=J.blk||[],D=R.map(r=>r.d).sort(),f=d=>new Date(d+"T12:00:00").toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"});
 const o=document.createElement("div");o.className="recbox";const DB=B.map(b=>b.d).sort(),abs=!R.length&&B.length;const G=window.__cab.all().filter(x=>!x.blk&&!/^(absent|annule)$/.test(x.st||"")&&abs&&x.date>=DB[0]&&x.date<=DB[DB.length-1]&&window.__cab.prat(x)==PR).length;o.innerHTML=abs?'<div class="card"><h3 style="margin-top:0">🟣 Bloquer ton agenda</h3><p><b>'+e2(B[0].t)+"</b><br>du "+e2(f(DB[0]))+" au "+e2(f(DB[DB.length-1]))+", journées entières.</p>"+(G?"<p>⚠ <b>"+G+" rendez-vous</b> "+(G>1?"sont déjà pris":"est déjà pris")+" ces jours-là : ils restent en place, à déplacer.</p>":"")+'<button type="button" class="pri" data-y style="width:100%;font-size:18px;min-height:54px">✔ Bloquer ces jours</button><p style="margin:10px 0 0"><button type="button" data-n>Plus tard</button> <button type="button" data-z>Ne plus proposer</button></p></div>':'<div class="card"><h3 style="margin-top:0">'+(J.maj?"📖 Mise à jour depuis ton agenda papier":"📥 Tes rendez-vous de Gustave")+'</h3><p><b>'+R.length+" rendez-vous</b>"+(D.length?", du "+e2(f(D[0]))+" au "+e2(f(D[D.length-1])):"")+(B.length?", et "+[...new Set(B.map(b=>"« "+e2(b.t)+" »"))].join(", "):"")+'.</p><p class="sm2">'+(J.maj?"Ce qui manque est ajouté, et une personne notée à une autre heure le même jour est déplacée. Rien n’est supprimé, et tu pourras tout annuler.":"Rien n’est remplacé : une heure déjà prise reste telle quelle.")+'</p><button type="button" class="pri" data-y style="width:100%;font-size:18px;min-height:54px">'+(J.maj?"✔ Mettre à jour mon agenda":"✔ Les mettre dans mon agenda")+'</button><p style="margin:10px 0 0"><button type="button" data-n>Plus tard</button> <button type="button" data-z>Ne plus proposer</button></p></div>';document.body.append(o);
 o.onclick=e=>{if(e.target.closest("[data-n]")){o.remove();return}if(e.target.closest("[data-z]")){o.remove();oubli();return}if(!e.target.closest("[data-y]"))return;o.remove();oubli();try{window.__cab.imp(J)}catch(x){st("Les rendez-vous n’ont pas pu être ajoutés.")}}}
lire();window.addEventListener("hashchange",()=>{if(lire()){vu=false;proposer()}});
(window.__appReady||Promise.resolve()).then(proposer);
})();

/* Adresse reçue par un lien privé (…/#lieu=…) : { n: animal, la, lo, v: "code postal ville" }. Rien n'est changé sans toucher le bouton. */
(function(){
"use strict";
const K="lieuLien",e2=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const lire=()=>{const m=/^#lieu=([\w-]{10,2000})$/.exec(location.hash);if(!m)return false;try{localStorage.setItem(K,m[1])}catch(e){}window._lieu=m[1];history.replaceState(null,"",location.pathname+location.search);return true};
const garde=()=>{try{return localStorage.getItem(K)||window._lieu||""}catch(e){return window._lieu||""}},oubli=()=>{window._lieu="";try{localStorage.removeItem(K)}catch(e){}};
let vu=false;
async function proposer(){const t=garde();if(!t||vu)return;vu=true;let J;try{J=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))));J.la=+J.la;J.lo=+J.lo;if(!J.n||!(Math.abs(J.la)<=90&&Math.abs(J.lo)<=180))throw 0}catch(e){oubli();vu=false;st("Ce lien est incomplet : touche-le de nouveau dans la conversation.");return}
 let pret=false;for(let i=0;i<600;i++){try{pret=prCur().ok&&!document.querySelector("#gateov,.prov,#wiz,#cofbox,.recbox")&&D.horse}catch(e){}if(pret)break;await new Promise(r=>setTimeout(r,500))}
 await new Promise(r=>setTimeout(r,1200));if(!estP0()){vu=false;return}
 const q=nz(J.n).trim(),H=()=>{const A=D.horse.filter(h=>nz(h.nom).trim()==q);return A.length?A:D.horse.filter(h=>nz(h.nom).includes(q))};let L=H();for(let i=0;!L.length&&i<8;i++){await new Promise(r=>setTimeout(r,1000));L=H()}
 const o=document.createElement("div");o.className="recbox";const prop=h=>byId("client",h&&h.cl),ecu=h=>h&&byId("ecurie",h.ec||(prop(h)||{}).ec);
 const nomL=h=>{const e=ecu(h),c=prop(h);return e&&e.nom||(c&&cname(c)?"Chez "+[c.pp,c.nom].filter(Boolean).join(" "):J.n+", "+String(J.v||"").replace(/^\d+\s*/,""))};
 o.innerHTML='<div class="card"><h3 style="margin-top:0">📍 Adresse de '+e2(J.n)+'</h3><p><b>'+e2(J.v||"")+'</b>, point GPS précis · <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='+J.la+","+J.lo+'">voir sur la carte</a></p>'
  +(L.length>1?'<label>Quel cheval ?<select data-h style="width:100%;font-size:17px;min-height:46px">'+L.map(h=>'<option value="'+e2(h.id)+'">'+e2([h.nom,cname(prop(h))].filter(Boolean).join(" · "))+"</option>").join("")+"</select></label>":L.length?"":"<p>⚠ Je ne trouve pas "+e2(J.n)+" dans tes chevaux sur cet appareil : sa fiche va être créée.</p>")
  +'<label style="display:block;margin:10px 0">Nom de l’écurie ou du lieu<input data-e autocapitalize="words" style="width:100%;box-sizing:border-box;font-size:17px;min-height:46px"></label><p class="sm2" data-m></p><button type="button" class="pri" data-y style="width:100%;font-size:18px;min-height:54px">✔ Mettre cette adresse</button><p style="margin:10px 0 0"><button type="button" data-n>Plus tard</button> <button type="button" data-z>Ne plus proposer</button></p></div>';document.body.append(o);
 const I=o.querySelector("[data-e]"),S=o.querySelector("[data-h]"),ch=()=>S?L.find(h=>h.id==S.value):L[0],cible=()=>{const v=nz(I.value).trim(),e0=ecu(ch());return e0&&nz(e0.nom).trim()==v?e0:D.ecurie.find(e=>nz(e.nom).trim()==v)};
 const dit=()=>{const e=cible(),h=ch(),n=e?D.horse.filter(x=>x!==h&&(ecu(x)||{}).id==e.id).length:0;o.querySelector("[data-m]").textContent=n?"⚠ "+n+(n>1?" autres chevaux sont":" autre cheval est")+" aussi dans cette écurie : l’adresse change pour "+(n>1?"eux":"lui")+" aussi. Sinon, écris un autre nom.":""};
 const init=()=>{I.value=nomL(ch());dit()};init();I.oninput=dit;if(S)S.onchange=init;
 o.onclick=ev=>{const b=ev.target;if(b.closest("[data-n]")){o.remove();return}if(b.closest("[data-z]")){o.remove();oubli();return}if(!b.closest("[data-y]"))return;const nom=I.value.trim();if(!nom){I.focus();return}
  let h=ch(),e=cible();const R=Date.now().toString(36);if(!h){h={id:"h"+R,nom:J.n,consults:[]};D.horse.push(h)}if(!e){e={id:"e"+R,nom,ville:""};D.ecurie.push(e)}
  if(nz(e.ville)!=nz(J.v||""))e.adr="";e.ville=J.v||e.ville;e.lat=J.la;e.lon=J.lo;e.gps=1;h.ec=e.id;touch("ecurie",e);touch("horse",h);oubli();o.remove();try{document.body.classList.remove("home");fin="";go("horse",h.id)}catch(x){}st("Adresse mise sur la fiche de "+(h.nom||J.n)+" ✓")}}
lire();window.addEventListener("hashchange",()=>{if(lire()){vu=false;proposer()}});
(window.__appReady||Promise.resolve()).then(proposer);
})();
