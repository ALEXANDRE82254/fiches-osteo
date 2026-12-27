/* Nouvelle fiche : dès les premières lettres, montre les fiches qui existent déjà (« est-ce que je l'ai déjà vu ? »). Un appui ouvre la bonne fiche. */
(function(){
"use strict";
const F={horse:["nom","own","ownp"],client:["nom","pp"],dog:["nom","pn","pp"],human:["nom","pre"],ped:["nom","pre"]},mots=s=>nz(String(s||"")).split(/[^a-z0-9]+/).filter(Boolean),fr=d=>d.split("-").reverse().join("/");
const nomDe=(k,d)=>k=="horse"||k=="dog"?d.nom||"":k=="client"?cname(d):[(d.nom||"").toUpperCase(),d.pre].filter(Boolean).join(" ");
const vu=d=>{const t=today(),L=(d.consults||[]).map(c=>String(c.date||"").slice(0,10)).filter(x=>x&&x<=t).sort();return L.length?"vu le "+fr(L[L.length-1])+(L.length>1?" ("+L.length+" séances)":""):"pas encore de séance"};
/* une fiche qui a déjà une séance passée n'est pas « nouvelle » : pas de liste */
const neuve=d=>!(d.consults||[]).some(c=>c.date&&c.date<today())&&!d.photo&&!(d.docs||[]).length;
function trouve(k,f,v,ici){const T=mots(v);if(T.join("").length<2)return[];const o=[],voir=(kk,d,hay,s)=>{if(d.id==ici||!nomDe(kk,d).trim())return;const H=mots(hay);if(T.every(t=>H.some(w=>w.startsWith(t))))o.push({k:kk,d,n:nomDe(kk,d),s})};
 if(k=="horse")D.horse.forEach(d=>{const c=byId("client",d.cl),e=byId("ecurie",d.ec||(c||{}).ec),ow=cname(c);voir("horse",d,f=="nom"?d.nom:ow,[ow,e&&e.nom,vu(d)].filter(Boolean).join(" · "))});
 else if(k=="client")D.client.forEach(d=>voir("client",d,[d.nom,d.pp].join(" "),D.horse.filter(h=>h.cl==d.id).map(h=>h.nom).join(", ")));
 else if(k=="dog")D.dog.forEach(d=>{const ow=cname({nom:d.pn,pp:d.pp});voir("dog",d,f=="nom"?d.nom:ow,[d.esp=="Chat"?"chat":"",ow,vu(d)].filter(Boolean).join(" · "))});
 else ["human","ped"].forEach(kk=>D[kk].forEach(d=>voir(kk,d,[d.nom,d.pre].join(" "),[kk=="ped"?"enfant":"",d.naiss?"né(e) le "+fr(d.naiss):"",vu(d)].filter(Boolean).join(" · "))));
 const q=T.join(" "),g=x=>mots(x.n).join(" ").startsWith(q)?0:1;return o.sort((a,b)=>g(a)-g(b)||a.n.localeCompare(b.n,"fr")).slice(0,12)}
/* la fiche commencée ne contient qu'un nom : on l'enlève en ouvrant la vraie */
const VIDE=new Set(["id","nom","pre","pn","pp","maj","consults","d0","esp","age","age_auto","by","pr"]);
function ouvre(k,d,z){const vide=neuve(d)&&!(d.consults||[]).length&&Object.keys(d).every(x=>VIDE.has(x)||d[x]===""||d[x]==null||d[x]===false);
 if(vide){clearTimeout(timers[k+d.id]);pend.delete(k+d.id);D[k]=D[k].filter(x=>x.id!=d.id);try{db.doc(K[k]+"/"+d.id).delete()}catch(e){}}
 go(z.k,z.d.id);st("Fiche de "+z.n+" ouverte"+(vide?". La fiche vide commencée a été enlevée.":""))}
document.addEventListener("input",e=>{const el=e.target,f=el.dataset&&el.dataset.f,k=kind();if(!f||el.dataset.c||!F[k]||!F[k].includes(f)||el!==document.activeElement||!window.__ecu||el.closest("#pa"))return;const d=obj();if(!d)return;const pr=k=="horse"&&f!="nom";if(!neuve(d)&&!pr)return;
 const L=neuve(d)?trouve(k,f,el.value,d.id):[],T=mots(el.value),PL=pr&&T.join("").length>1?D.client.filter(c=>c.id!=d.cl&&T.every(t=>mots(cname(c)).some(w=>w.startsWith(t)))).slice(0,10):[],K4=/^(human|ped|dog)$/.test(k)&&f!="pre"&&window.__k4find?window.__k4find(el.value,5):[];if(!L.length&&!K4.length&&!PL.length){window.__ecu.ferme();return}
 const o=[];if(PL.length){o.push(["👤 Propriétaire déjà connu : touche pour le mettre sur ce cheval"]);PL.forEach(c=>o.push([cname(c),[D.horse.filter(h=>h.cl==c.id).map(h=>h.nom).filter(Boolean).slice(0,4).join(", "),(byId("ecurie",c.ec)||{}).nom,c.tel].filter(Boolean).join(" · "),()=>{d.cl=c.id;if(!d.ec&&c.ec)d.ec=c.ec;touch("horse",d);keepScroll(renderMain);st("Propriétaire : "+cname(c))}]))}
 if(L.length){o.push([pr?"🐴 Ses chevaux déjà dans tes fiches : touche pour ouvrir":"✔ Déjà dans tes fiches : touche pour l’ouvrir"]);L.forEach(z=>o.push([z.n,z.s,()=>ouvre(k,d,z)]))}
 if(K4.length){o.push(["📁 Dans Kiné 4000"]);K4.forEach(z=>o.push([z.l,[z.n?"né(e) le "+z.n:"",z.tel].filter(Boolean).join(" · "),()=>{const r=window.__k4fiche&&window.__k4fiche(z.id);if(r)ouvre(k,d,{k:r[0],d:r[1],n:z.l})}]))}
 let C=[];try{C=document.getElementById("sg")?ctSearch(el.value).slice(0,5):[]}catch(er){}if(C.length){o.push(["📇 Dans tes contacts"]);C.forEach(x=>o.push([cn(x),x.t||"sans numéro",()=>sgPick(el,x)]))}
 try{sgHide()}catch(er){}window.__ecu.menu(el,o)});
window.__deja={trouve};
})();
