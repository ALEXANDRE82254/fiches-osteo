/* Sauvegardes datées dans le Google Drive de l'appli : une par heure s'il y a eu du changement, faite pendant que l'appli est ouverte et connectée.
   Sous-dossier « Sauvegardes ». Fichier « fiches » : tout sauf photos et anciens patients. Fichier « photos et anciens patients » : une fois par jour s'il a changé.
   Copie possible vers une deuxième adresse Google (à la demande). Retour en arrière fiche par fiche. Aucune donnée de patient dans ce fichier : il est public. */
(function(){
"use strict";
const API="https://www.googleapis.com/drive/v3",UP="https://www.googleapis.com/upload/drive/v3",BIG=/^(photos|kine|kineb|kmp|kmcp)$/,HR=36e5,DAY=864e5,DIR="Sauvegardes",DIR2="Double sécurité Fiches ostéopathie";
const g=k=>{try{return localStorage.getItem(k)||""}catch(e){return""}},s=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}},$i=i=>document.getElementById(i);
const esc2=x=>String(x==null?"":x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const p2=n=>String(n).padStart(2,"0"),lab=t=>{const d=new Date(+t);return p2(d.getDate())+"/"+p2(d.getMonth()+1)+"/"+d.getFullYear()+" à "+p2(d.getHours())+" h "+p2(d.getMinutes())},stamp=()=>{const d=new Date();return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())+" "+p2(d.getHours())+"h"+p2(d.getMinutes())};
const say=t=>{const e=$i("dsm");if(e)e.textContent=t};
/* --- accès Drive : le compte de l'appli (celui de la synchronisation), ou un deuxième compte --- */
const main={call:(u,o)=>window.__gd.gj(u,o),root:()=>window.__gd.folder(),dir:DIR};
let t2=null,x2=0;
const second={dir:DIR2,root:()=>Promise.resolve("root"),call:async(u,o)=>{if(!t2||Date.now()>x2)throw new Error("reconnecte la deuxième adresse");o=o||{};const r=await fetch(u,Object.assign({},o,{headers:Object.assign({},o.headers,{Authorization:"Bearer "+t2})}));if(!r.ok)throw new Error("Drive "+r.status);return r}};
const list=async(A,q,f)=>{const out=[];let p="";do{const j=await(await A.call(API+"/files?q="+encodeURIComponent(q)+"&pageSize=200&orderBy=createdTime desc&fields=nextPageToken,files("+f+")"+(p?"&pageToken="+p:""))).json();out.push(...j.files||[]);p=j.nextPageToken}while(p);return out};
async function dir(A){if(A.id)return A.id;const r=await A.root(),l=await list(A,"name='"+A.dir+"' and mimeType='application/vnd.google-apps.folder' and trashed=false"+(r=="root"?"":" and '"+r+"' in parents"),"id");
 if(l.length)return A.id=l[0].id;const j=await(await A.call(API+"/files?fields=id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:A.dir,mimeType:"application/vnd.google-apps.folder",parents:[r]})})).json();return A.id=j.id}
const files=async A=>(await list(A,"'"+await dir(A)+"' in parents and trashed=false","id,name,size,appProperties")).filter(f=>f.appProperties&&f.appProperties.sv).sort((a,b)=>b.appProperties.at-a.appProperties.at);
const zip=o=>new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream("gzip"))).blob(),unzip=async b=>JSON.parse(await new Response(b.stream().pipeThrough(new DecompressionStream("gzip"))).text());
async function put(A,kind,rows,sig){const C=window.__cof&&window.__cof.on(),b="sv"+Date.now(),z0=await zip({app:"osteo-sauve",v:1,date:new Date().toISOString(),rows:rows.map(r=>({c:r.c,id:r.id,d:r.d,t:r.t,del:r.del}))}),z=C?await window.__cof.sealB(z0):z0,meta={name:(kind=="A"?"Fiches ":"Photos et anciens patients ")+stamp()+".json.gz"+(C?".osteo":""),parents:[await dir(A)],appProperties:{sv:kind,at:String(Date.now()),sig,n:String(rows.filter(r=>!r.del).length),k:C?window.__cof.kid():""}};
 await A.call(UP+"/files?uploadType=multipart&fields=id",{method:"POST",headers:{"Content-Type":"multipart/related; boundary="+b},body:new Blob(["--"+b+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+JSON.stringify(meta)+"\r\n--"+b+"\r\nContent-Type: application/gzip\r\n\r\n",z,"\r\n--"+b+"--"])})}
const sigOf=R=>R.length+"-"+R.reduce((m,r)=>Math.max(m,r.t||0),0)+"-"+R.reduce((m,r)=>(m+(r.t||0)%1000003)%1000000007,0);
const split=async()=>{const R=(await window.__osteo.raw()).filter(r=>r.c!="cfg"&&r.c!="corbeille"&&r.c!="journal"&&r.c!="appareil");return{A:R.filter(r=>!BIG.test(r.c)),B:R.filter(r=>BIG.test(r.c))}};
/* ce qu'on garde : tout sur 2 jours, une par jour sur 30 jours, une par mois sur 12 mois ; les autres vont à la corbeille du Drive */
function keep(F){const now=Date.now(),K=new Set(),seen=new Set();[["A",2*DAY,30*DAY],["B",0,3*DAY]].forEach(([k,a,b])=>F.filter(f=>f.appProperties.sv==k).forEach((f,i)=>{const at=+f.appProperties.at,d=new Date(at),day=k+d.toDateString(),mo=k+d.getFullYear()+"m"+d.getMonth();
  if(i<2||now-at<a){K.add(f.id);seen.add(day);seen.add(mo);return}if(now-at<b&&!seen.has(day)){seen.add(day);seen.add(mo);K.add(f.id);return}if(k=="A"&&now-at<370*DAY&&!seen.has(mo)){seen.add(mo);K.add(f.id)}}));return F.filter(f=>!K.has(f.id))}
/* anciennes copies encore lisibles (ou faites avec l'ancien mot de passe) : chiffrées à leur tour, relues avant de remplacer l'original */
async function coffre(A,max){const C=window.__cof;if(!C||!C.on())return 0;const F=(await files(A)).filter(f=>f.appProperties.k!=C.kid()&&(!f.appProperties.k||C.has(f.appProperties.k))).slice(0,max);let n=0;
 for(const f of F){const p=await C.openB(await(await A.call(API+"/files/"+f.id+"?alt=media")).blob()),z=await C.sealB(p);if((await C.openB(z)).size!=p.size)throw new Error("copie illisible");const b="sc"+Date.now();
  await A.call(UP+"/files/"+f.id+"?uploadType=multipart&fields=id",{method:"PATCH",headers:{"Content-Type":"multipart/related; boundary="+b},body:new Blob(["--"+b+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+JSON.stringify({name:f.name.replace(/\.osteo$/,"")+".osteo",appProperties:{k:C.kid()}})+"\r\n--"+b+"\r\nContent-Type: application/octet-stream\r\n\r\n",z,"\r\n--"+b+"--"])});n++}return n}
let busy=false;
async function backup(A,force){const F=await files(A),L=k=>F.find(f=>f.appProperties.sv==k),R=await split();let n=0;
 if(!R.A.some(r=>!r.del))return 0;
 for(const[k,w]of[["A",HR-6e4],["B",DAY]]){const l=L(k),sg=sigOf(R[k]);if(!R[k].length||(l&&l.appProperties.sig==sg))continue;if(!force&&l&&Date.now()-l.appProperties.at<w)continue;await put(A,k,R[k],sg);n++}
 if(n)for(const f of keep(await files(A)))try{await A.call(API+"/files/"+f.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({trashed:true})})}catch(e){}
 return n}
/* appelé après chaque synchronisation réussie (toutes les 2 minutes au plus) */
let next=0;
window.addEventListener("coffre",()=>{next=0});
window.__sauve=async()=>{/* un appareil de collègue n'a pas tout : il ne fait pas la sauvegarde du cabinet */if((window.__devCol&&window.__devCol())||busy||Date.now()<next||!window.CompressionStream)return;busy=true;try{await backup(main);await coffre(main,4);s("sv_at",String(Date.now()));s("sv_er","");next=Date.now()+5*6e4}catch(e){s("sv_er",String(e&&e.message||e));next=Date.now()+5*6e4}busy=false;info();rappel()};
/* --- deuxième adresse --- */
function login2(){return new Promise((ok,ko)=>{if(!(window.google&&google.accounts&&google.accounts.oauth2))return ko(new Error("connecte d’abord Google Drive"));
 const h=g("gd2_hint"),c=google.accounts.oauth2.initTokenClient({client_id:window.OSTEO_CFG.clientId,scope:"https://www.googleapis.com/auth/drive.file",callback:r=>{if(r&&r.access_token){t2=r.access_token;x2=Date.now()+((r.expires_in||3600)-60)*1000;ok()}else ko(new Error(r&&r.error||"connexion refusée"))},error_callback:e=>ko(new Error(e&&e.type=="popup_closed"?"fenêtre fermée":e&&e.type||"connexion annulée"))});
 c.requestAccessToken(h?{hint:h,prompt:""}:{prompt:"select_account"})})}
async function copy2(){if(busy){say("Une sauvegarde est en cours. Réessaie dans une minute.");return}
 try{if(!t2||Date.now()>x2){say("Choisis ta deuxième adresse Google…");await login2()}busy=true;const m=((await(await second.call(API+"/about?fields=user(emailAddress)")).json()).user||{}).emailAddress||"";
  if(m&&m==g("gd_hint")){t2=null;s("gd2_hint","");throw new Error("c’est la même adresse que celle de l’appli. Choisis-en une autre.")}
  if(m&&m!=g("gd2_hint")){second.id=null;s("gd2_hint",m)}say("Copie en cours… laisse cette page ouverte.");const n=await backup(second,true);await coffre(second,99);s("gd2_at",String(Date.now()));busy=false;draw();say(n?"Copie faite ✓":"Déjà à jour ✓")}catch(e){busy=false;say("Copie non faite : "+(e&&e.message||e))}rappel()}
function rappel(){let b=$i("sv2r");const on=PR=="p0"&&g("gd2_hint")&&Date.now()-(+g("gd2_at")||0)>7*DAY;if(!on){if(b)b.remove();return}if(b)return;const h=$i("finnav");if(!h)return;b=document.createElement("button");b.type="button";b.id="sv2r";b.dataset.sv="c2";b.style.cssText="width:100%;margin:6px 0";b.textContent="🛟 Refaire la copie sur la 2e adresse";h.after(b)}
/* --- revenir en arrière --- */
const NC={humans:"Adulte",peds:"Enfant",dogs:"Chien ou chat",horses:"Cheval",clients:"Propriétaire",ecuries:"Écurie",cab:"Rendez-vous"};let DIFF=null,FL=null;
const nom=r=>{const d=r.d||{};return[d.nom,d.pre,d.pn||d.pp?"("+[d.pn,d.pp].filter(Boolean).join(" ")+")":"",r.c=="cab"&&d.date?d.date.split("-").reverse().join("/")+" "+(d.start||""):""].filter(Boolean).join(" ")||"Sans nom"};
async function openS(id){say("Lecture de la sauvegarde…");const bl=await(await main.call(API+"/files/"+id+"?alt=media")).blob(),o=await unzip(window.__cof?await window.__cof.openB(bl):bl),now=new Map((await window.__osteo.raw()).map(r=>[r.c+"/"+r.id,r]));
 DIFF=(o.rows||[]).filter(r=>NC[r.c]&&!r.del&&r.d).map(r=>{const n=now.get(r.c+"/"+r.id);return{r,s:!n||n.del?"supprimée depuis":(n.t||0)>(r.t||0)&&JSON.stringify(n.d)!=JSON.stringify(r.d)?"modifiée depuis":""}}).filter(x=>x.s);say("");dif("")}
function dif(q){const e=$i("dsd");if(!e||!DIFF)return;const L=DIFF.map((x,i)=>[x,i]).filter(([x])=>!q||nz(nom(x.r)).includes(nz(q))).sort((a,b)=>(a[0].s<b[0].s?1:a[0].s>b[0].s?-1:0)||nom(a[0].r).localeCompare(nom(b[0].r),"fr"));
 if(!$i("dsq"))e.innerHTML='<input type="search" id="dsq" placeholder="Chercher un nom" aria-label="Chercher un nom" style="width:100%;box-sizing:border-box;margin:8px 0"><div id="dsl"></div>';
 $i("dsl").innerHTML=L.length?L.slice(0,60).map(([x,i])=>'<div style="display:flex;gap:8px;align-items:center;border-top:1px solid var(--bd);padding:8px 0"><span style="flex:1;min-width:0"><b>'+esc2(nom(x.r))+'</b><br><small>'+NC[x.r.c]+' · '+x.s+'</small></span><button type="button" data-svr="'+i+'">↩ Remettre</button></div>').join("")+(L.length>60?'<p class="sm2">'+(L.length-60)+' autres : tape un nom.</p>':""):'<p>Aucune fiche supprimée ou modifiée depuis cette sauvegarde.</p>'}
async function back(b){const x=DIFF[+b.dataset.svr];if(!x)return;if(!b.dataset.arm){b.dataset.arm=1;b.textContent="⚠ Confirmer";setTimeout(()=>{if(b.isConnected&&b.dataset.arm){delete b.dataset.arm;b.textContent="↩ Remettre"}},5000);return}
 delete b.dataset.arm;const r=x.r;await db.doc(r.c+"/"+r.id).set(r.d);b.disabled=true;b.textContent="Remise ✓"}
/* --- page des réglages --- */
function info(){const e=$i("dsi");if(!e)return;const er=g("sv_er");e.innerHTML=!window.CompressionStream?"Cet appareil est trop ancien pour la sauvegarde automatique.":g("gd_on")!="1"?"⚠ Google Drive n’est pas connecté sur cet appareil : pas de sauvegarde automatique.":er?"⚠ La dernière sauvegarde automatique n’a pas marché ("+esc2(er)+").":g("sv_at")?"✓ Vérifiée le "+lab(g("sv_at")):"La première se fera après la prochaine synchronisation."}
function html(){setTimeout(()=>{info();draw()},0);return'<p><b>🛟 Sauvegarde dans Google Drive</b><br>Une copie datée de toutes les fiches part dans le Google Drive de l’appli, <b>toutes les heures</b> s’il y a eu du changement, tant que l’appli est ouverte et connectée.</p><p id="dsi" role="status"></p><p id="dsm" role="status" style="font-weight:700"></p><div id="dsb"></div>'}
function draw(){const e=$i("dsb");if(!e)return;DIFF=null;if(PR!="p0"){e.innerHTML='<p class="sm2">Seul '+esc2(prP(prGet("p0")))+' peut remettre une ancienne fiche ou choisir une deuxième adresse.</p>';return}
 const h=g("gd2_hint");e.innerHTML='<p><button type="button" class="pri" data-corb>🗑 Effacés récemment</button> <button type="button" class="pri" data-sv="list">↩ Retrouver une fiche perdue</button></p><div id="dsf"></div><div id="dsd"></div><hr style="border:0;border-top:1px solid var(--bd);margin:14px 0"><p><b>Double sécurité : une deuxième adresse Google</b><br>'+(h?"Adresse : <b>"+esc2(h)+"</b><br>Dernière copie : "+(g("gd2_at")?lab(g("gd2_at")):"jamais"):"Une copie complète est rangée dans le Drive d’une autre adresse. Prends une adresse que toi seul utilises : la copie contient tous les patients.")+'</p><p><button type="button" data-sv="c2">'+(h?"🛟 Copier maintenant":"🛟 Choisir l’adresse et copier")+'</button>'+(h?' <button type="button" data-sv="x2">Changer d’adresse</button>':"")+'</p><p class="sm2">Cette copie se fait quand tu touches le bouton. L’appli te le rappelle au bout de 7 jours.</p>'}
document.addEventListener("input",e=>{if(e.target.id=="dsq")dif(e.target.value)});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-sv],[data-svo],[data-svr]");if(!b)return;const a=b.dataset.sv;if(PR!="p0")return;
 /* la fenêtre de Google doit s'ouvrir tout de suite après l'appui : si le code vient d'être demandé, il faut toucher le bouton une 2e fois */
 const open=Date.now()-PINT<9e5;if(!open){if(!await pinGate())return;if(a=="c2"){say("Code bon ✓ Touche encore une fois le bouton pour copier.");st("Code bon ✓ Touche encore une fois le bouton pour copier.");return}}
 try{if(a=="c2"){await copy2();const m=$i("dsm");if(!m)st(g("gd2_at")&&Date.now()-g("gd2_at")<6e4?"Copie faite ✓":"Copie non faite : va dans Réglages, Sauvegarde")}
  else if(a=="x2"){t2=null;second.id=null;s("gd2_hint","");s("gd2_at","");draw()}
  else if(a=="list"){say("Lecture…");FL=(await files(main)).filter(f=>f.appProperties.sv=="A");say("");$i("dsd").innerHTML="";$i("dsf").innerHTML=FL.length?'<p class="sm2">Choisis une date d’avant le problème. Rien n’est changé tant que tu ne touches pas « Remettre ».</p><select id="dss" style="width:100%">'+FL.map(f=>'<option value="'+esc2(f.id)+'">'+lab(f.appProperties.at)+' ('+esc2(f.appProperties.n)+' éléments)</option>').join("")+'</select><p><button type="button" data-svo>Ouvrir cette sauvegarde</button></p>':"<p>Pas encore de sauvegarde.</p>"}
  else if("svo"in b.dataset)await openS($i("dss").value);else if(b.dataset.svr)await back(b)}catch(er){say("Impossible : "+(er&&er.message||er))}});
window.__sv={html,keep,rappel};setTimeout(rappel,4000);
})();
