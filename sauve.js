/* Sauvegarde automatique (Réglages, Sauvegarde) : copie protégée par mot de passe, écrite toute seule dans un à trois dossiers choisis (clé USB, disque externe, dossier de l'ordinateur).
   Rien ne part sur Internet. Fichier .osteo = "EDA1" + sel (16) + iv (12) + contenu compressé et chiffré (AES-GCM, clé tirée du mot de passe par PBKDF2).
   La clé, non exportable, et les dossiers choisis restent sur l'appareil (base « osteo-sauve »), jamais dans les fiches ni dans le Drive. */
(function(){
"use strict";
const $=i=>document.getElementById(i),e2=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CAN=!!window.showDirectoryPicker,KEEP=14,MONTHS=12,TAG="EDA1";let S={dirs:[],key:null,salt:null},busy=false,MSG="",ASK=false;
const lg=k=>{try{return localStorage.getItem(k)||""}catch(e){return""}},ls=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let dbp=null;const base=()=>dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open("osteo-sauve",1);r.onupgradeneeded=()=>r.result.createObjectStore("s");r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}));
const io=(m,f)=>base().then(d=>new Promise((ok,ko)=>{const t=d.transaction("s",m),r=f(t.objectStore("s"));t.oncomplete=()=>ok(r.result);t.onerror=()=>ko(t.error)}));
const keep=()=>io("readwrite",s=>s.put(S,"etat"));
const DEV=()=>{let v=lg("bkDev");if(!v){v=Math.random().toString(36).slice(2,5).toUpperCase();ls("bkDev",v)}return v};
/* --- chiffrement --- */
async function mk(pw,salt){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw.normalize("NFC").trim()),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:600000},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
const pipe=(b,s)=>new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer();
async function pack(){const out={app:"fiches-osteo",date:new Date().toISOString(),c:{}};let n=0;for(const c of BKC.concat(window.BKX||[])){const s=await db.collection(c).get();out.c[c]=s.docs.map(x=>({id:x.id||(x.data()||{}).id,data:x.data()}));n+=s.docs.length}
 /* texte des bilans de chevaux, déjà rédigé : la page de lecture n'a pas les règles de l'appli */
 try{const X={};D.horse.forEach(h=>(h.consults||[]).forEach(c=>{try{X[c.id]=genReport(h,c)}catch(e){}}));out.txt=X}catch(e){}
 const iv=crypto.getRandomValues(new Uint8Array(12)),z=await pipe(new TextEncoder().encode(JSON.stringify(out)),new CompressionStream("gzip")),c=await crypto.subtle.encrypt({name:"AES-GCM",iv},S.key,z);return{n,blob:new Blob([TAG,S.salt,iv,c],{type:"application/octet-stream"})}}
async function unpack(buf,key){const u=new Uint8Array(buf);return JSON.parse(new TextDecoder().decode(await pipe(await crypto.subtle.decrypt({name:"AES-GCM",iv:u.slice(20,32)},key,u.slice(32)),new DecompressionStream("gzip"))))}
const isP=u=>u.length>32&&String.fromCharCode(...u.slice(0,4))==TAG;
/* --- la clé de secours : mode d'emploi, page de lecture (marche sans internet et sans l'appli) et copie de l'application, à côté des copies --- */
const KL="LIRE MES FICHES.html",KN="LISEZ-MOI.txt",vz=()=>"Application version "+(window.__ver||"0")+".zip";
const has=(d,n)=>d.getFileHandle(n).then(()=>true,()=>false),wr=async(d,n,b)=>{const f=await d.getFileHandle(n,{create:true}),w=await f.createWritable();await w.write(b);await w.close()};
const LM=()=>["CLÉ DE SECOURS - OSTÉO 360","","1. POUR LIRE TES FICHES, même sans internet et sans l'application :","   - double-clique sur « "+KL+" »","   - choisis le fichier « Osteo 360 ... .osteo » (ou « Easy Digital App ... .osteo ») le plus récent (la date est dans le nom)","   - tape ton mot de passe du cabinet (celui écrit sur papier)","   Tu peux chercher, lire et imprimer. Rien n'est modifié.","","2. POUR TOUT REMETTRE DANS L'APPLICATION, sur un appareil neuf :","   - ouvre "+location.origin+location.pathname,"   - Réglages, Sauvegarde et export, Restaurer une sauvegarde","   - choisis le même fichier .osteo, puis tape ton mot de passe","","3. SI L'APPLICATION N'EXISTE PLUS :","   le fichier « "+vz()+" » contient toute l'application (sans aucune fiche).","   Un informaticien peut la remettre en ligne : ce sont de simples fichiers web, à poser sur n'importe quel hébergement en https.","","SANS LE MOT DE PASSE, PERSONNE NE PEUT OUVRIR LES COPIES.","Garde-le sur papier, dans un endroit fermé à clé, mais pas avec cette clé USB.",""].join("\r\n");
async function kit(d){if(await has(d,vz())&&await has(d,KL)&&await has(d,KN))return;const g=u=>fetch(u,{cache:"no-cache"}).then(r=>{if(!r.ok)throw new Error(u);return r});
 const[h,l,sw]=await Promise.all([g("lecteur.html").then(r=>r.text()),g("lisible.js").then(r=>r.text()),g("sw.js").then(r=>r.text())]),tag='<script src="lisible.js"><\/script>';if(!h.includes(tag))throw new Error("lecteur");
 await wr(d,KL,"\uFEFF"+h.split(tag).join("<script>"+l.replace(/<\//g,"<\\/")+"<\/script>"));await wr(d,KN,"\uFEFF"+LM());
 if(!window.JSZip)await loadJs("libs/jszip.min.js");const L=[...new Set((/addAll\(\[([^\]]*)\]/.exec(sw)[1].match(/"[^"]+"/g)||[]).map(x=>x.slice(1,-1)).filter(x=>x!="./").concat("index.html","sw.js","lecteur.html","lisible.js"))],z=new JSZip();
 for(const f of L)z.file(f,await g(f).then(r=>r.arrayBuffer()));await wr(d,vz(),await z.generateAsync({type:"blob",compression:"DEFLATE"}));
 const old=[];for await(const[n,x] of d.entries())if(x.kind=="file"&&/^Application version \d+\.zip$/.test(n)&&n!=vz())old.push(n);for(const n of old)await d.removeEntry(n).catch(()=>{})}
/* --- écriture --- */
const day=()=>today(),name=()=>"Osteo 360 "+DEV()+" "+day()+".osteo";
async function tidy(d){const re=new RegExp("^(?:Osteo 360|Easy Digital App) "+DEV()+" (\\d{4}-\\d\\d-\\d\\d)\\.osteo$"),L=[];for await(const [n,h] of d.entries()){const m=re.exec(n);if(m&&h.kind=="file")L.push([m[1],n])}
 L.sort((a,b)=>a[0]<b[0]?1:-1);const ok=new Set(L.slice(0,KEEP).map(x=>x[1])),M={};L.forEach(x=>M[x[0].slice(0,7)]=x[1]);/* la plus ancienne de chaque mois */Object.keys(M).sort().reverse().slice(0,MONTHS).forEach(m=>ok.add(M[m]));for(const x of L)if(!ok.has(x[1]))await d.removeEntry(x[1]).catch(()=>{});return Math.min(L.length,ok.size)}
/* user : touché par la personne (le navigateur peut alors redemander l'accès au dossier) */
async function run(user){if(busy||!S.key||!S.dirs.length||!db)return false;busy=true;let ok=0;ASK=false;
 try{const L=[];for(const d of S.dirs){let p="denied";try{p=await d.h.queryPermission({mode:"readwrite"});if(p=="prompt"&&user)p=await d.h.requestPermission({mode:"readwrite"})}catch(e){}if(p=="granted")L.push(d);else{d.er="accès à redonner";if(p=="prompt")ASK=true}}
  if(L.length){say("Sauvegarde en cours…");const P=await pack(),last=+lg("bkNb")||0,drop=last>20&&P.n<last*.8;
   for(const d of L){try{const f=await d.h.getFileHandle(name(),{create:true});if(drop){/* beaucoup moins de fiches qu'avant : on n'écrase et on n'efface rien */const o=await f.getFile();if(o.size>P.blob.size)throw new Error("moins")}
     const w=await f.createWritable();await w.write(P.blob);await w.close();
     /* relecture : la copie doit se rouvrir entièrement */const r=await unpack(await(await f.getFile()).arrayBuffer(),S.key);if(Object.values(r.c).reduce((a,x)=>a+x.length,0)!=P.n)throw new Error("copie incomplète");
     d.nb=drop?d.nb:await tidy(d.h);d.t=Date.now();d.er="";ok++;try{await kit(d.h);d.kit=1}catch(e){d.kit=0}}
    catch(e){d.er=e&&e.message=="moins"?"cet appareil a beaucoup moins de fiches qu’avant : l’ancienne copie est gardée":e&&(e.name=="NotFoundError"||e.name=="NotReadableError"||e.name=="InvalidStateError")?"dossier introuvable : la clé USB est-elle branchée ?":e&&e.name=="QuotaExceededError"?"plus de place":e&&e.message||"échec"}}
   if(ok){ls("lastBk",Date.now());ls("bkNb",P.n);ls("bkDirty","")}}
  await keep()}catch(e){say("Échec de la sauvegarde : "+(e&&e.message||e))}
 busy=false;if(ok)say("✓ Sauvegarde faite et vérifiée.");else if(user)say("⚠ La sauvegarde n’a pas pu se faire.");paint();try{window.__homeDraw&&window.__homeDraw()}catch(e){}return ok>0}
const say=t=>{MSG=t;const e=$("svm");if(e)e.textContent=t};
function tick(){if(!S.key||!S.dirs.length||document.visibilityState!="visible")return;const t=+lg("lastBk")||0,h=(Date.now()-t)/36e5,neu=!t||new Date(t).toDateString()!=new Date().toDateString();if(neu||(lg("bkDirty")=="1"&&h>=2))run(false)}
/* --- page --- */
const when=t=>t?new Date(t).toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"})+" à "+new Date(t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):"jamais";
function body(){let h='<h3 style="margin-top:0">💾 Sauvegarde automatique</h3>';
 if(!S.key)h+='<p>Une copie de <b>toutes tes fiches</b>, protégée par un mot de passe, sur un support à toi : clé USB ou disque externe.</p><p><b>1. Choisis le mot de passe du cabinet</b>. C’est le même pour les copies et pour Google.</p><button type="button" class="pri" id="svk">🔑 Choisir le mot de passe du cabinet</button>';
 else if(!CAN)h+='<p>Cet appareil ne permet pas la sauvegarde toute seule. Touche <b>« 💾 Sauvegarde complète »</b> ci-dessous une fois par semaine : le fichier est protégé par ton mot de passe.</p><p>La sauvegarde automatique marche sur ordinateur, avec Chrome ou Edge.</p>';
 else{h+=S.dirs.map((d,i)=>'<div class="svd"><span>📁 <b>'+e2(d.h.name||"Dossier choisi")+'</b><br><small>Dernière copie : '+when(d.t)+(d.nb?" · "+d.nb+" gardée"+(d.nb>1?"s":""):"")+(d.t?d.kit?"<br>✓ Page de lecture et copie de l’appli":"<br>Page de lecture : à la prochaine copie avec internet":"")+(d.er?'<br><b class="hal">⚠ '+e2(d.er)+"</b>":"")+'</small></span><button type="button" data-svx="'+i+'">Retirer</button></div>').join("");
  if(!S.dirs.length)h+='<p><b>2. Branche ta clé USB</b>, touche le bouton, choisis la clé, puis accepte.</p>';if(S.dirs.length<3)h+='<button type="button" class="'+(S.dirs.length?"":"pri")+'" id="svf">📁 '+(S.dirs.length?"Ajouter une autre clé, ou un dossier de cet ordinateur":"Choisir ma clé USB")+"</button> ";
  if(S.dirs.length)h+='<button type="button" class="pri" id="svg">💾 Sauvegarder maintenant</button><p class="sm2">Quand l’appli est ouverte et la clé branchée : une copie par jour, refaite après tes changements (toutes les 2 heures au plus). Je garde les '+KEEP+' derniers jours, puis une copie par mois pendant un an. Débranche la clé quand tu pars : elle reste à l’abri d’un virus ou d’une panne.</p><p class="sm2"><b>Pour vérifier :</b> ouvre la clé et double-clique sur « LIRE MES FICHES ». Si tu vois tes patients, ta copie est bonne.</p>'}
 if(S.key)h+='<p><button type="button" id="svn" style="font-size:13px!important">🔑 Changer le mot de passe</button></p>';
 return h+'<p id="svm" role="status" style="font-weight:600">'+e2(MSG)+"</p>"}
function paint(){const e=$("sv");if(e&&!e.contains(document.activeElement&&document.activeElement.id=="svp"?document.activeElement:null))e.innerHTML=body()}
const css=document.createElement("style");css.textContent="#sv input,.svi{width:100%;box-sizing:border-box;font-size:17px;min-height:46px}#tools.open #sv button{min-height:46px;font-size:16px!important}.svd{display:flex;align-items:center;gap:10px;border:1px solid var(--k-lbd);border-radius:10px;padding:10px;margin:0 0 8px}.svd span{flex:1;min-width:0;overflow-wrap:anywhere}.svw{background:#fff3cd;color:#664d03;border-radius:10px;padding:10px!important}.svd .hal{color:var(--k-red)}";document.head.append(css);
document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("#svk,#svf,#svg,#svn,[data-svx],[data-hbk]");if(!t)return;
 if(t.dataset.hbk){run(true);return}
 if(t.id=="svk"){adopt();if(!S.key){await window.__cof.ask(window.__cof.locked()?"in":"new");adopt();if(S.key&&window.__gdst&&window.__gdst().on)window.__driveConnect()}paint();return}
 if(t.id=="svn"){if(!await pinGate())return;if(await window.__cof.ask("new")&&window.__gdst&&window.__gdst().on)window.__driveConnect();paint();return}
 if(t.id=="svf"){let h;try{h=await showDirectoryPicker({id:"sauvegarde",mode:"readwrite",startIn:"desktop"})}catch(x){if(x&&x.name!="AbortError")say("Ce dossier est refusé par le navigateur. Crée un dossier « Sauvegarde » sur la clé et choisis-le.");return}
  for(const d of S.dirs)if(await d.h.isSameEntry(h).catch(()=>false)){say("Ce dossier est déjà choisi.");return}S.dirs.push({h,t:0,er:""});await keep();paint();run(true);return}
 if(t.id=="svg"){run(true);return}
 if(t.dataset.svx){if(!t.dataset.arm){t.dataset.arm=1;t.textContent="⚠ Confirmer ?";return}S.dirs.splice(+t.dataset.svx,1);await keep();say("Les copies déjà faites restent sur le support.");paint()}});
/* --- bouton « Sauvegarde complète » : protégé lui aussi dès qu'un mot de passe existe --- */
/* un seul mot de passe : celui du cabinet. Les copies déjà faites gardent celui du jour où elles ont été faites */
function adopt(){const c=window.__cof&&window.__cof.key();if(!c||(S.salt&&S.key&&S.salt.every((x,i)=>x==c.salt[i])))return false;const was=!!S.key;S.key=c.key;S.salt=c.salt;keep();if(was&&S.dirs.length){ls("lastBk","");setTimeout(()=>run(false),1500)}return true}
window.addEventListener("coffre",()=>{if(adopt())paint()});
window.bkExport=async function(b){if(!db)return;adopt();if(!S.key){await window.__cof.ask(window.__cof.locked()?"in":"new");adopt();if(!S.key){st("Choisis d’abord le mot de passe du cabinet : la sauvegarde doit être protégée.");return}}b.disabled=true;st("Sauvegarde…");try{const P=await pack(),dl=await claude.use("downloads");await dl.save({filename:name(),data:P.blob});ls("lastBk",Date.now());ls("bkDirty","");st("Sauvegarde protégée enregistrée ✓")}catch(er){st(er&&er.code=="declined"?"Enregistrement annulé.":"Échec : "+(er&&er.message||er))}finally{b.disabled=false}};
/* --- restauration : mot de passe si besoin, puis confirmation --- */
const box=(h,f)=>new Promise(ok=>{const o=boxEl(h),end=v=>{o.remove();ok(v)};o.querySelector("[data-n]").onclick=()=>end(null);f(o,end)});
const BI=window.bkImport;window.bkImport=async function(file){if(!db||!file)return;try{const buf=await file.arrayBuffer(),u=new Uint8Array(buf);let o=null;
  if(isP(u)){const salt=u.slice(4,20);if(S.key&&S.salt&&salt.every((x,i)=>x==S.salt[i]))try{o=await unpack(buf,S.key)}catch(e){}
   let er="";while(!o){const p=await box('<h3 style="margin-top:0">🔑 Mot de passe de sauvegarde</h3><input class="svi" type="text" autocomplete="off" autocapitalize="none" spellcheck="false"><p style="color:#c0392b">'+er+'</p><button type="button" class="pri" data-y>Ouvrir</button> <button type="button" data-n>Annuler</button>',(x,end)=>{const i=x.querySelector("input");i.focus();x.querySelector("[data-y]").onclick=()=>end(i.value);i.onkeydown=e=>{if(e.key=="Enter")end(i.value)}});if(p===null)return;st("Ouverture…");try{const C=window.__cof;try{o=await unpack(buf,await C.mk(p,salt))}catch(e){o=await unpack(buf,await mk(p,salt))}}catch(e){er="Mot de passe incorrect, ou fichier abîmé."}}}
  else if(window.__cof.isB(u)||(u[0]==31&&u[1]==139)){/* copie datée prise dans le Drive (ou dans la deuxième adresse) */let z=null,er="";try{z=await window.__cof.openB(new Blob([buf]))}catch(e){}
   while(!z){const p=await box('<h3 style="margin-top:0">🔑 Mot de passe du cabinet</h3><input class="svi" type="text" autocomplete="off" autocapitalize="none" spellcheck="false"><p style="color:#c0392b">'+er+'</p><button type="button" class="pri" data-y>Ouvrir</button> <button type="button" data-n>Annuler</button>',(x,end)=>{const i=x.querySelector("input");i.focus();x.querySelector("[data-y]").onclick=()=>end(i.value)});if(p===null)return;try{z=await window.__cof.openB(new Blob([buf]),p)}catch(e){er="Mot de passe incorrect, ou fichier abîmé."}}
   const q=JSON.parse(new TextDecoder().decode(await pipe(await z.arrayBuffer(),new DecompressionStream("gzip"))));if(q.app!="osteo-sauve")throw new Error("fichier non reconnu");o={app:"fiches-osteo",date:q.date,c:{}};(q.rows||[]).forEach(r=>{if(!r.del&&r.d)(o.c[r.c]=o.c[r.c]||[]).push({id:r.id,data:r.d})})}
  else o=JSON.parse(new TextDecoder().decode(buf));
  if(!o||o.app!="fiches-osteo"||!o.c)throw new Error("fichier non reconnu");const n=k=>(o.c[k]||[]).length;
  const y=await box('<h3 style="margin-top:0">📥 Restaurer cette sauvegarde ?</h3><p>Faite le <b>'+new Date(o.date).toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"})+"</b> : "+(n("humans")+n("peds"))+" patients, "+n("dogs")+" chiens et chats, "+n("horses")+' chevaux.</p><p>⚠ Les fiches changées <b>depuis cette date</b> reviendront à leur ancien contenu, sur tous tes appareils reliés.</p><button type="button" data-n class="pri">Annuler</button> <button type="button" data-y>Oui, restaurer</button>',(x,end)=>{x.querySelector("[data-y]").onclick=()=>end(1)});if(!y){st("Restauration annulée.");return}
  return BI(new File([JSON.stringify(o)],"s.json",{type:"application/json"}))}catch(er){st("Échec de la restauration : "+(er&&er.message||er))}};
{const f=$("bkf");if(f)f.accept=".osteo,.gz,.json,application/json"}
/* --- ligne de l'accueil --- */
window.__bk={html:()=>'<div id="sv">'+body()+"</div>",line:()=>{const t=+lg("lastBk")||0,j=t?Math.floor((Date.now()-t)/864e5):-1,b=(a,x)=>'<button type="button" class="hrv" '+a+'><span class="hal">'+x+"</span></button>";
  if(S.key&&S.dirs.length){if(ASK)return b('data-hbk="1"',"💾 Touche ici pour faire la sauvegarde du jour");if(j<0||j>=3)return b('data-hbk="1"',"⚠ "+(j<0?"Pas encore de sauvegarde":"Dernière sauvegarde il y a "+j+" jours")+" : branche ta clé USB, puis touche ici");const v=S.dirs.filter(d=>Date.now()-(d.t||0)>14*864e5);if(v.length)return b('data-hbk="1"',"💾 « "+e2(v[0].h.name)+" » n’a pas été mise à jour depuis plus de 14 jours : branche-la, puis touche ici");return"<p>💾 Sauvegarde sur ton support : "+when(t)+"</p>"}
  return j<0||j>7?b('data-hsave="1"',"⚠ "+(j<0?"Aucune sauvegarde faite depuis cet appareil":"Dernière sauvegarde il y a "+j+" jours")+" : touche ici"):"<p>💾 Sauvegarde faite "+(j?"il y a "+j+" jour"+(j>1?"s":""):"aujourd’hui")+"</p>"}};
window.addEventListener("load",()=>{const f=window.__osteoChanged;window.__osteoChanged=function(){ls("bkDirty","1");return f&&f.apply(this,arguments)}});
io("readonly",s=>s.get("etat")).then(async v=>{if(v&&v.dirs)S=v;try{await window.__cof.ready;adopt()}catch(e){}const go=()=>{setTimeout(tick,20000);setInterval(tick,6e5);document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="visible")setTimeout(tick,3000)})};window.__appReady?window.__appReady.then(go):go();try{window.__homeDraw&&window.__homeDraw()}catch(e){}}).catch(()=>{});
window.__bk._run=run;window.__bk._tick=tick;
})();
