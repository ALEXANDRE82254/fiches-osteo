/* Administrateur (première fiche, p0) : lui seul retire l'accès d'un praticien ou efface sa fiche. */
(function(){
"use strict";
const $q=s=>document.querySelector(s),e2=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),adm=()=>PR=="p0",col=()=>!!(window.__devCol&&window.__devCol());
const g=k=>{try{return localStorage.getItem(k)||""}catch(e){return""}},s=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
const seances=id=>{const o=[];["human","ped","dog","horse"].forEach(k=>(D[k]||[]).forEach(d=>{const n=(d.consults||[]).filter(c=>c.prat==id).length;if(n)o.push([k,d,n])}));return o},nb=id=>seances(id).reduce((a,x)=>a+x[2],0);
const frais=async()=>{const t=PINT;PINT=0;const k=await pinGate();if(!k)PINT=t;return k};
/* la liste des praticiens : qui est l'administrateur, et ses boutons */
const l0=prList;prList=function(){const r=l0.apply(this,arguments),b=$q("#prlist");if(!b)return r;
 b.querySelectorAll(".prr").forEach(x=>{const m=x.querySelector("[data-predit]");if(!m)return;const id=m.dataset.predit,p=prGet(id);if(id=="p0"){const t=document.createElement("small");t.className="adk";t.textContent="👑 Administrateur";x.querySelector("b").append(t);return}
  if(!adm()){if(id!=PR)x.querySelectorAll("[data-predit]").forEach(z=>z.remove());return}
  const d=document.createElement("div");d.className="adb";d.innerHTML='<button type="button" data-ada="'+e2(id)+'">'+(p.off?"✔ Rendre l’accès":"🚫 Retirer l’accès")+'</button><button type="button" data-ade="'+e2(id)+'">🗑 Effacer</button>';x.append(d)});return r};
const f0=prForm;prForm=function(){const r=f0.apply(this,arguments);if(!adm())document.querySelectorAll("#prform [data-proff]").forEach(b=>b.remove());return r};
const boite=h=>prBox("adbox",h),ferme=()=>{const b=$q("#adbox");if(b)b.remove()};
const couper=n=>"<p><b>Pour lui couper vraiment l’accès</b>, fais aussi ces deux choses :</p><ol><li><b>Change le mot de passe du cabinet</b>, puis tape le nouveau sur tes appareils.<br><button type=\"button\" class=\"pri\" data-cof=\"new\">🔑 Changer le mot de passe du cabinet</button></li><li>S’il connaît le <b>mot de passe Google</b>, change-le aussi, et déconnecte ses appareils.<br><a class=\"btn\" target=\"_blank\" rel=\"noopener\" href=\"https://myaccount.google.com/security\">Ouvrir la page Google</a></li></ol><p class=\"sub\">Sans cela, "+e2(n)+" pourrait encore se relier avec les mots de passe qu’il connaît.</p>";
document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-ada],[data-ade],[data-adx],[data-ado]");if(!t)return;const d=t.dataset;if("adx"in d){ferme();return}if(!adm())return;
 const id=d.ada||d.ade||d.ado,p=prAll().find(x=>x.id==id);if(!p||id=="p0")return;const n=prP(p);
 if(d.ada){if(!await frais())return;await prSave(Object.assign({},p,{off:!p.off})).catch(()=>{});prList();if(p.off)return;boite("<h2>"+e2(n)+" n’a plus accès</h2><p>Son nom n’est plus proposé, et l’appli se bloque sur son appareil dès qu’il a internet. Ses séances restent dans les fiches.</p>"+couper(n)+'<p><button type="button" data-adx>Fermer</button></p>');return}
 if(d.ade){const k=nb(id);boite("<h2>Effacer "+e2(n)+" ?</h2>"+(k?"<p><b>"+k+" séance"+(k>1?"s":"")+"</b> "+(k>1?"sont":"est")+" à son nom. "+(k>1?"Elles restent":"Elle reste")+' dans les fiches des patients.</p><p><button type="button" class="pri" data-ado="'+e2(id)+'" data-m="1">C’est moi en double : mettre '+(k>1?"ces séances":"cette séance")+" à mon nom, puis effacer</button></p>":"<p>Aucune séance n’est à son nom. Les patients et le planning ne changent pas.</p>")+'<p><button type="button" data-ado="'+e2(id)+'">🗑 Effacer sa fiche de praticien</button> <button type="button" data-adx>Annuler</button></p>');return}
 if(d.ado){if(!await frais())return;if(d.m){const me=prGet("p0"),L=seances(id);L.forEach(([k,x])=>{x.consults.forEach(c=>{if(c.prat==id){c.prat="p0";c.pratn=prName(me)}});touch(k,x)})}
  PST=PST.filter(x=>x.id!=id);s("pratsCache",JSON.stringify(PST));try{await db.doc("prats/"+id).delete();await db.doc("settings/signature_"+id).delete()}catch(x){}ferme();prList();st("Fiche de "+n+" effacée");if(!d.m)boite("<h2>"+e2(n)+" est effacé</h2><p>Si c’était un doublon, c’est fini : tu peux fermer.</p><p>Si c’était un collègue :</p>"+couper(n)+'<p><button type="button" class="pri" data-adx>Fermer</button></p>')}});
/* appareil d'un praticien retiré : l'appli se bloque (et se débloque toute seule si l'accès est rendu) */
const S0=prSet;prSet=function(id){const r=S0.apply(this,arguments);if(col()&&id!="p0")s("monPrat",id);return r};
function garde(){try{if(!PST.some(p=>p.id=="p0"))return;const ok=i=>PST.some(p=>p.id==i&&!p.off),m=col()?g("monPrat"):"",b=$q("#adstop");
 if(m&&!ok(m)){if(!b){const a=prGet("p0"),o=document.createElement("div");o.id="adstop";o.innerHTML='<div class="card"><h2>🔒 Accès retiré</h2><p><b>'+e2(prP(a))+"</b>, l’administrateur, a retiré ton accès à Ostéo 360.</p><p>Si c’est une erreur, vois avec lui. L’appli se rouvrira toute seule s’il te rend l’accès.</p></div>";document.body.append(o)}return}
 if(b)b.remove();if(PRok&&PR!="p0"&&!ok(PR)&&!$q("#prform")&&!$q("#prgate")){PRok=false;try{sessionStorage.removeItem("prat")}catch(e){}prGate()}}catch(e){}}
(window.__appReady||Promise.resolve()).then(()=>{setTimeout(garde,1500);setInterval(garde,4000)});
window.__adm={garde};
const c=document.createElement("style");c.textContent=".adk{display:block;font-weight:600;color:#8a6100;font-size:13px}.adb{flex-basis:100%;display:flex;gap:8px;flex-wrap:wrap}.prr{flex-wrap:wrap}.adb button{min-height:42px;font-size:14px}#adbox{z-index:9600}#adbox ol{padding-left:20px}#adbox li{margin:0 0 14px}#adbox .btn,#adbox button{min-height:46px;margin:6px 0 0}#adstop{position:fixed;inset:0;z-index:9980;background:var(--bg,#fff);display:flex;padding:18px}#adstop .card{margin:auto;max-width:440px;font-size:17px}";document.head.append(c);
})();
