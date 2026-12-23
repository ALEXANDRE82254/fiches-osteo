/* Anciens patients Kiné 4000 : import sur l'appareil (PATIENTS.TXT + TRAITEMENT.TXT), recherche, ouverture en fiche.
   Aucune donnée de patient dans ce fichier : il est public. Rangement : collection « kine », par paquets de 400.
   Une ligne = [n°, nom, prénom, naissance, tél, tél 2, adresse, CP, ville, note, type (h/dog/client/ecurie), [[date, séances]…], homonyme] */
(function(){
"use strict";
const N=400,MAX=40;let KA=[],IDX=null,on=false;
const key=s=>nz(s).replace(/[^a-z0-9]+/g," ").trim(),digs=s=>String(s||"").replace(/\D/g,"");
const fr=d=>d?d.slice(8,10)+"/"+d.slice(5,7)+"/"+d.slice(0,4):"";
const isoD=s=>{const m=/^((?:19|20)\d\d)(\d\d)(\d\d)$/.exec((s||"").trim());if(!m)return"";const t=new Date(m[1]+"-"+m[2]+"-"+m[3]+"T12:00:00Z");return isNaN(t)||t.getUTCDate()!=+m[3]||t>Date.now()?"":m[1]+"-"+m[2]+"-"+m[3]};
const tel=s=>{const v=(s||"").trim(),g=digs(v);return g.length==10?g.replace(/(..)(?=.)/g,"$1 "):g.length<6?"":v};
const cap=s=>(s||"").toLowerCase().replace(/(^|[\s'’-])([a-zà-ÿ])/g,(m,a,b)=>a+b.toUpperCase());
const clean=s=>(s||"").replace(/[\x00-\x1f]+/g," ").replace(/\s+/g," ").trim();
function typ(n,p){const w=(key(n)+" "+key(p)).split(" "),h=x=>w.includes(x);if(/^a (chevaux|ecurie)\b/.test(key(n))||h("ecurie"))return"ecurie";if(h("chien")||h("chat"))return"dog";if(h("cheval")||h("chevaux"))return"client";return"h"}
function parseP(t){const out=[];let c=null,bad=0;t.split(/\r?\n/).forEach(l=>{const n=l.split(";").length-1;
  if(n>=9&&/^\d{1,6};[^;]+;[^;]*;(Monsieur|Madame|Enfant|Mademoiselle|)(;|$)/.test(l)){c=l.split(";");out.push(c)}
  else if(l.trim()){if(c&&c.length<13){const x=l.split(";");c[c.length-1]+="\n"+x[0];c.push(...x.slice(1))}else bad++}});return{out,bad}}
function parseT(t){const out=[],re=/^\d{1,6};([^;\r\n]*);([^;\r\n]*);(\d{0,8});[^;\r\n]*;(\d*);\d*;[^;\r\n]*;/gm;let m;while((m=re.exec(t)))out.push({k:key(m[1])+"|"+key(m[2]),d:isoD(m[3]),n:+m[4]||0});return out}
function build(P,T){const by=new Map(),rows=[];let dup=0;
 P.forEach(p=>{const a=clean(p[4]),b=clean(p[5]),r=[p[0],clean(p[1]),clean(p[2]),isoD(p[8]),tel(p[10]),tel(p[11]),[a,b].filter(Boolean).join(", "),/^\d{5}$/.test(p[6].trim())?p[6].trim():"",clean(p[7]),[p[9],p[12]].map(clean).filter(Boolean).join(" · "),typ(p[1],p[2]),[],0];
  const k=key(r[1])+"|"+key(r[2]),L=by.get(k)||[],s=r[3]&&L.find(x=>x[3]==r[3]);
  if(s){dup++;if(r[4]&&digs(r[4])!=digs(s[4])){if(!s[4])s[4]=r[4];else if(!s[5])s[5]=r[4];else if(digs(s[5])!=digs(r[4]))s[9]=[s[9],"Autre tél : "+r[4]].filter(Boolean).join(" · ")}
   if(!s[7]&&!s[8]&&!s[6]){s[6]=r[6];s[7]=r[7];s[8]=r[8]}if(!s[5])s[5]=r[5];if(r[9]&&!s[9].includes(r[9]))s[9]=[s[9],r[9]].filter(Boolean).join(" · ");return}
  L.push(r);by.set(k,L);rows.push(r)});
 let tr=0;by.forEach(L=>{if(L.length>1)L.forEach(r=>r[12]=1)});
 T.forEach(t=>{const L=by.get(t.k);if(!L||L.length!=1||!t.d)return;L[0][11].push([t.d,t.n]);tr++});
 rows.forEach(r=>r[11].sort((a,b)=>a[0]<b[0]?-1:1));return{rows,dup,tr}}
async function imp(files){const S=document.getElementById("k4st"),say=t=>{if(S)S.textContent=t;st(t)};
 try{let P=null,T=null,bad=0;for(const f of files){const t=new TextDecoder("windows-1252").decode(await f.arrayBuffer());
   if(/^\d{1,6};[^;\r\n]+;[^;\r\n]*;(Monsieur|Madame|Enfant|Mademoiselle);/m.test(t)){const r=parseP(t);P=r.out;bad=r.bad}
   else if(/^\d{1,6};[^;\r\n]*;[^;\r\n]*;\d{8};\d*;\d*;\d*;/m.test(t))T=parseT(t)}
  if(!P||!P.length){say("Il me faut le fichier PATIENTS.TXT.");return}
  if(!db){say("Appli pas encore prête : réessaie dans quelques secondes.");return}
  if(!T){say("Il me faut aussi TRAITEMENT.TXT : choisis les deux fichiers ensemble.");return}
  const r=build(P,T),n=Math.ceil(r.rows.length/N),old=await db.collection("kine").get();
  for(let i=0;i<n;i++){await db.doc("kine/k"+i).set({l:r.rows.slice(i*N,(i+1)*N),n:i});say("Import… "+Math.round(100*(i+1)/n)+" %")}
  for(const x of old.docs)if(!(+x.id.slice(1)<n))await db.doc("kine/"+x.id).delete();
  window.__k4rep={lus:P.length,ranges:r.rows.length,doublons:r.dup,traitements:T.length,rattaches:r.tr,illisibles:bad};
  say("✓ "+r.rows.length+" anciens patients importés ("+r.dup+" doublons regroupés, "+r.tr+" traitements rattachés). Cherche un nom pour les retrouver.")
 }catch(e){say("Échec de l’import : "+(e&&e.message||e))}}
/* --- recherche --- */
function idx(){if(!IDX)IDX=KA.map(r=>key([r[1],r[2],r[8]].join(" "))+" "+digs(r[4])+" "+digs(r[5]));return IDX}
const same=(k,d,r)=>key(d.nom)==key(r[1])&&key(d.pre)==key(r[2])&&((d.naiss&&d.naiss==r[3])||(digs(d.tel).length>5&&[digs(r[4]),digs(r[5])].includes(digs(d.tel))));
const KS=["human","ped","dog","client","ecurie"];
function linked(r){for(const k of KS){const d=D[k].find(x=>x.k4===r[0]);if(d)return[k,d]}return null}
function search(){const q=document.getElementById("q"),L=document.getElementById("list");if(!q||!L||!KA.length||!kind())return;const raw=key(q.value);if(raw.length<2)return;
 const num=digs(q.value),w=num.length>=6&&!/[a-z]/.test(raw)?[num]:raw.split(" "),I=idx(),done=new Set();KS.forEach(k=>D[k].forEach(d=>d.k4&&done.add(d.k4)));
 const hit=[];for(let i=0;i<KA.length;i++)if(w.every(x=>I[i].includes(x))&&!done.has(KA[i][0]))hit.push(KA[i]);
 if(!hit.length)return;if(!L.children.length)L.textContent="";
 const f=w[0];hit.sort((a,b)=>(key(b[1]).startsWith(f)-key(a[1]).startsWith(f))||(a[1]+" "+a[2]).localeCompare(b[1]+" "+b[2],"fr"));
 const h=document.createElement("div");h.className="sm2";h.style.cssText="margin:8px 0 2px;font-weight:700";h.textContent="📁 Anciens patients Kiné 4000 ("+hit.length+")";L.append(h);
 hit.slice(0,MAX).forEach(r=>{const b=document.createElement("button");b.className="it";b.dataset.k4=r[0];b.textContent=({dog:"🐾 ",client:"👤 ",ecurie:"🏠 "}[r[10]]||"📁 ")+r[1].toUpperCase()+" "+cap(r[2]);const s=document.createElement("small");s.textContent=[r[3]&&"né(e) le "+fr(r[3]),r[8]&&cap(r[8]),r[4]].filter(Boolean).join(" · ");b.append(s);b.onclick=()=>openK(r);L.append(b)});
 if(hit.length>MAX){const p=document.createElement("div");p.className="sm2";p.textContent="… et "+(hit.length-MAX)+" autres : ajoute le prénom.";L.append(p)}}
function openK(r){const l=linked(r);if(l){go(l[0],l[1].id);return}
 const strip=s=>clean(s.replace(/^A\s+(?=CHEVAUX|ECURIE)/i,"").replace(/\b(CHIEN|CHAT|CHEVAUX|CHEVAL|ECURIE)\b/gi," "));
 let k=r[10],d=null;if(k=="h"){const y=r[3]?(Date.now()-new Date(r[3]))/31557600000:99;k=y<15?"ped":"human";for(const x of["human","ped"]){const e=D[x].find(o=>!o.k4&&same(x,o,r));if(e){d=e;k=x;break}}}
 const put=(f,v)=>{if(v&&!d[f])d[f]=v},neu=!d;if(neu)d={id:k[0]+"k4"+r[0],nom:"",consults:[]};
 if(k=="human"||k=="ped"){put("nom",cap(r[1]));put("pre",cap(r[2]));put("naiss",r[3])}
 else if(k=="dog"){put("pn",cap(strip(r[1])));put("pp",cap(strip(r[2])));if(/\bchat\b/.test(key(r[1]+" "+r[2])))put("esp","Chat")}
 else if(k=="client"){put("nom",cap(strip(r[1])));put("pp",cap(strip(r[2])))}
 else put("nom",cap(strip([r[1],r[2]].join(" ")))||cap(r[1]));
 put("tel",r[4]||r[5]);put("adr",r[6]);if(!d.cp&&!d.ville&&(r[7]||r[8])){d.cp=r[7];d.vil=cap(r[8]);d.ville=(d.cp+" "+d.vil).trim()}
 if(k!="client"&&k!="ecurie"&&r[11].length&&(neu||!d.d0))d.d0=r[11][0][0];
 d.k4=r[0];d.k4h={t:r[11],n:r[9],t2:r[4]&&r[5]&&digs(r[4])!=digs(r[5])?r[5]:"",hom:r[12]||0};
 if(neu)D[k].push(d);touch(k,d);go(k,d.id);st("Fiche ouverte depuis Kiné 4000 ✓")}
/* --- rappel de l'ancien dossier dans la fiche --- */
function card(){const m=document.getElementById("main");if(!m||fin)return;const o=m.querySelector("#k4card");if(o)o.remove();const d=typeof obj=="function"&&obj();if(!d||!d.k4h||!m.children.length)return;const H=d.k4h,T=H.t||[],n=T.reduce((a,x)=>a+(x[1]||0),0);
 const c=document.createElement("details");c.id="k4card";c.className="card np";
 c.innerHTML='<summary style="cursor:pointer;font-weight:700">📁 Ancien dossier Kiné 4000'+(T.length?" : "+n+" séance"+(n>1?"s":"")+", de "+T[0][0].slice(0,4)+" à "+T[T.length-1][0].slice(0,4):"")+'</summary>'
  +(H.t2?'<p>Autre téléphone : '+esc(H.t2)+'</p>':"")+(H.n?'<p>Note : '+esc(H.n)+'</p>':"")
  +(T.length?'<ul style="margin:6px 0;padding-left:20px">'+T.slice().reverse().map(x=>'<li>Traitement commencé le '+fr(x[0])+(x[1]?' : '+x[1]+' séance'+(x[1]>1?'s':''):'')+'</li>').join("")+'</ul>':'<p class="sub">'+(H.hom?"Plusieurs patients portent ce nom : les séances n’ont pas été rattachées, à vérifier dans Kiné 4000.":"Aucun traitement daté.")+'</p>');
 m.append(c)}
const RL=window.renderList0;window.renderList0=function(){RL();try{search()}catch(e){}};
const RM=window.renderMain;window.renderMain=function(){RM();try{card()}catch(e){}};
/* --- bouton dans Réglages --- */
function ui(){const g=document.querySelector("#tools .tgD .tgb2");if(!g||document.getElementById("k4f"))return;const l=document.createElement("label");l.className="btn";l.style.cssText="text-align:center;font-size:13px;grid-column:1/-1";l.innerHTML='📁 Importer mes patients Kiné 4000 (PATIENTS.TXT + TRAITEMENT.TXT)<input type="file" id="k4f" accept=".txt,.TXT,text/plain" multiple hidden>';const s=document.createElement("div");s.id="k4st";s.className="sm2";s.style.gridColumn="1/-1";s.setAttribute("role","status");g.append(l,s);
 l.querySelector("input").onchange=e=>{const f=[...e.target.files];e.target.value="";if(f.length)imp(f)}}
try{BKC.includes("kine")||BKC.push("kine")}catch(e){}
function start(){if(on)return;if(!db){setTimeout(start,400);return}on=true;db.collection("kine").onSnapshot(s=>{KA=[].concat(...s.docs.map(x=>x.data()).filter(Boolean).sort((a,b)=>a.n-b.n).map(x=>x.l||[]));IDX=null;const e=document.getElementById("k4st");if(e&&KA.length&&!/Import…|✓|Échec/.test(e.textContent))e.textContent=KA.length+" anciens patients Kiné 4000 disponibles";clearTimeout(start.t);start.t=setTimeout(()=>{try{renderList()}catch(x){}},300)},()=>{})}
ui();start();
})();
