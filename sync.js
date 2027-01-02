/* Synchronisation avec Google Drive (dossier visible « Fiches ostéopathie » dans Mon Drive).
   Droit demandé : drive.file = l'application ne voit que les fichiers qu'elle a créés elle-même. */
(function(){
"use strict";
var CFG=window.OSTEO_CFG||{},SCOPE="https://www.googleapis.com/auth/drive.file",API="https://www.googleapis.com/drive/v3",UP="https://www.googleapis.com/upload/drive/v3";
var tok=null,tokExp=0,client=null,fid=null,busy=false,again=false,timer=null,btn,lab;
function set(t){if(lab)lab.textContent=t}
function loadGsi(){return new Promise(function(ok,ko){if(window.google&&google.accounts&&google.accounts.oauth2)return ok();var s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.onload=ok;s.onerror=function(){ko(new Error("Google indisponible (hors connexion ?)"))};document.head.appendChild(s)})}
var needAuth=false;
/* appareil déjà relié avant cette version : ce n'est plus sa première synchronisation */
try{if(localStorage.getItem("gd_on")=="1"&&!localStorage.getItem("gd_synced"))localStorage.setItem("gd_synced","1")}catch(e){}
/* premier branchement d'un appareil sur un Drive déjà rempli : l'équipe, le planning, les tarifs et la signature du Drive passent avant ceux de l'appareil.
   Si un collègue a rempli la première fiche à son nom, elle devient une fiche de plus au lieu de remplacer celle du titulaire. */
var SHARED=/^(prats|cabcfg|tarifs|settings|reglage)$/;
function premier(remote,rows){if(lsg("gd_synced")=="1")return Promise.resolve(rows);
 var me=rows.filter(function(r){return r.c=="prats"&&r.id=="p0"&&!r.del&&r.d&&r.d.nom})[0],x=remote["prats__p0.json"],add=Promise.resolve([]);
 if(me&&x)add=rd(x.id,"prats__p0.json").then(function(o){var k=function(p){return String((p.nom||"")+"|"+(p.pre||"")).trim().toLowerCase()};/* même nom et prénom qui se recoupe (« Alexandre » et « Charles-Alexandre ») : c'est la même personne */var mo=function(p){return nrm(p.pre).split(/[^a-z]+/).filter(Boolean)},nrm=function(t){return String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()};if(!o||!o.d||!o.d.nom||k(o.d)==k(me.d)||(nrm(o.d.nom)==nrm(me.d.nom)&&mo(o.d).some(function(z){return mo(me.d).indexOf(z)>=0})))return[];
  var id="pr"+Date.now().toString(36),d=Object.assign({},me.d,{id:id});delete d.neuf;delete d.h;var L=[{p:"prats/"+id,c:"prats",id:id,d:d,t:Date.now()}],sg=rows.filter(function(r){return r.c=="settings"&&r.id=="signature"&&!r.del})[0];if(sg)L.push({p:"settings/signature_"+id,c:"settings",id:"signature_"+id,d:sg.d,t:Date.now()});
  return L.reduce(function(q,r){return q.then(function(){return window.__osteo.put(r)})},Promise.resolve()).then(function(){try{prSet(id)}catch(e){}return L})});
 return add.then(function(L){return rows.concat(L).map(function(r){return SHARED.test(r.c)&&remote[fname(r)]&&!L.includes(r)?Object.assign({},r,{t:-1,d:null}):r})})}
var forceChooser=false;
function lsg(k){try{return localStorage.getItem(k)||""}catch(e){return ""}}
function lss(k,v){try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k)}catch(e){}}
function reqOpts(interactive){var o={},hint=lsg("gd_hint");
 if(hint)o.hint=hint;
 if(!interactive)o.prompt="none";
 else if(forceChooser)o.prompt="select_account";
 else o.prompt=lsg("gd_consented")=="1"?"":"consent";
 return o}
function whoAmI(t){return fetch(API+"/about?fields=user(emailAddress)",{headers:{Authorization:"Bearer "+t}}).then(function(r){return r.ok?r.json():null}).then(function(j){var m=j&&j.user&&j.user.emailAddress;if(m){lss("gd_hint",m);showAcc()}}).catch(function(){})}
var accEl=null;
function showAcc(){if(!accEl)return;var m=lsg("gd_hint");accEl.textContent=m?"Compte Drive : "+m+" · ":"";var a=document.createElement("a");a.href="#";a.textContent="changer de compte";a.style.cssText="color:inherit;text-decoration:underline";a.onclick=function(e){e.preventDefault();lss("gd_hint","");lss("gd_consented","");lss("gd_synced","0");fid=null;forceChooser=true;tok=null;needAuth=false;showAcc();connect(true).then(function(){forceChooser=false;if(tok&&btn)btn.textContent="☁ Synchroniser maintenant"})};accEl.appendChild(a);accEl.style.display=m?"":"none"}
/* une seule demande à Google à la fois, et chaque attente reçoit la réponse. (Avant : seule la toute première demande était servie ; après une heure ou une reconnexion, la synchronisation restait bloquée sans rien dire.) */
var WAIT=[],asking=0,lastTry=0;
function served(t,e){var W=WAIT;WAIT=[];asking=0;W.forEach(function(w){t?w[0](t):w[1](e)});tell()}
function token(interactive){return loadGsi().then(function(){return new Promise(function(ok,ko){
 if(tok&&Date.now()<tokExp-60000)return ok(tok);
 if(!interactive&&needAuth)return ko(new Error("reconnexion nécessaire"));
 WAIT.push([ok,ko]);if(asking&&!interactive)return;asking=Date.now();lastTry=asking;
 if(!interactive)setTimeout(function(){if(asking&&WAIT.length&&Date.now()-asking>=24000){needAuth=true;served(null,new Error("reconnexion nécessaire"))}},25000);
 if(!client)client=google.accounts.oauth2.initTokenClient({client_id:CFG.clientId,scope:SCOPE,callback:function(r){if(r&&r.access_token){tok=r.access_token;tokExp=Date.now()+(r.expires_in||3600)*1000;try{localStorage.setItem("gd_on","1");localStorage.setItem("gd_consented","1")}catch(e){}needAuth=false;whoAmI(tok);served(tok)}else{needAuth=true;served(null,new Error(r&&r.error||"connexion refusée"))}},error_callback:function(e){needAuth=true;served(null,new Error(e&&e.type||"connexion annulée"))}});
 client.requestAccessToken(reqOpts(interactive))})})}
function gj(path,opt){return token(false).then(function(t){opt=opt||{};opt.headers=Object.assign({Authorization:"Bearer "+t},opt.headers||{});var ac=new AbortController(),tm=setTimeout(function(){ac.abort()},120000);opt.signal=ac.signal;return fetch(path,opt).then(function(r){clearTimeout(tm);return r},function(e){clearTimeout(tm);throw new Error(e&&e.name=="AbortError"?"réseau trop lent":"pas de réseau")})}).then(function(r){if(r.status==401)tok=null;if(!r.ok)return r.text().then(function(x){throw new Error("Drive "+r.status+" "+x.slice(0,120))});return r})}
/* deux appareils reliés en même temps ont pu créer chacun leur dossier : on écrit dans le plus ancien et on lit dans tous */
var fids=[];
function folder(){if(fid)return Promise.resolve(fid);
 var q=encodeURIComponent("name='"+CFG.dossier.replace(/'/g,"\\'")+"' and mimeType='application/vnd.google-apps.folder' and trashed=false");
 return gj(API+"/files?q="+q+"&orderBy=createdTime&fields=files(id)").then(function(r){return r.json()}).then(function(j){if(j.files&&j.files.length){fid=j.files[0].id;fids=j.files.map(function(f){return f.id});return fid}
  return gj(API+"/files?fields=id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:CFG.dossier,mimeType:"application/vnd.google-apps.folder"})}).then(function(r){return r.json()}).then(function(f){fid=f.id;fids=[fid];return fid})})}
/* contenu d'un fichier, déchiffré si besoin (null : chiffré avec une clé que cet appareil n'a pas) */
/* quand le chiffrement est actif, une fiche en clair n'est jamais prise sans ton accord : elle peut venir d'un appareil pas à jour, ou de quelqu'un d'autre */
var PLAIN={},ACC=false,REDO={};function strict(){return !ACC&&window.__cof&&window.__cof.on()}
function rd(id,n){return gj(API+"/files/"+id+"?alt=media").then(function(r){return r.json()}).then(function(o){if(o&&!o.e&&strict()){PLAIN[n]=1;return null}if(o&&!o.e&&window.__cof&&window.__cof.on())REDO[n]=1;return window.__cof?window.__cof.open(o,n):o}).then(function(o){return o&&window.__sain(o)&&fname(o)==n?o:null})}
var KEYS=[],anyE=false,asked=false;
function listRemote(){var out={};KEYS=[];anyE=false;function page(tk){var q=encodeURIComponent("("+(fids.length?fids:[fid]).map(function(i){return"'"+i+"' in parents"}).join(" or ")+") and trashed=false");
 return gj(API+"/files?q="+q+"&pageSize=1000&fields=nextPageToken,files(id,name,mimeType,createdTime,appProperties)"+(tk?"&pageToken="+tk:"")).then(function(r){return r.json()}).then(function(j){(j.files||[]).forEach(function(f){var a=f.appProperties||{};if(a.cof){KEYS.push(Object.assign({id:f.id,ct:f.createdTime||""},a));return}if(a.e)anyE=true;if(f.mimeType=="application/vnd.google-apps.folder"||!/\.json$/.test(f.name))return;var t=+((f.appProperties||{}).t||0);if(!out[f.name]||out[f.name].t<t)out[f.name]={id:f.id,t:t,e:a.e||""}});return j.nextPageToken?page(j.nextPageToken):out})}return page()}
var fname=function(r){return (r.c+"__"+r.id).replace(/[\\/:*?"<>|]/g,"_")+".json"};
/* témoin du mot de passe du cabinet : le plus ancien fait foi */
function key0(){return KEYS.sort(function(a,b){return a.ct<b.ct?-1:a.ct>b.ct?1:0})[0]||null}
function mark(r){return window.__cof&&window.__cof.on()?window.__cof.kid()+"."+r.t:""}
function upload(r,ex){return (mark(r)?window.__cof.seal({c:r.c,id:r.id,d:r.d,t:r.t,del:r.del||0},fname(r)):Promise.resolve({c:r.c,id:r.id,d:r.d,t:r.t,del:r.del||0})).then(function(o){return upload2(r,ex,o)})}
function upload2(r,ex,o){var meta={name:fname(r),appProperties:{t:String(r.t)}};if(o.e)meta.appProperties.e=mark(r);if(!ex)meta.parents=[fid];
 var b="osteo"+Date.now(),body="--"+b+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+JSON.stringify(meta)+"\r\n--"+b+"\r\nContent-Type: application/json\r\n\r\n"+JSON.stringify(o)+"\r\n--"+b+"--";
 return gj(UP+"/files"+(ex?"/"+ex.id:"")+"?uploadType=multipart&fields=id",{method:ex?"PATCH":"POST",headers:{"Content-Type":"multipart/related; boundary="+b},body:body})}
function pool(items,n,fn){var i=0,err=null;return new Promise(function(ok){var run=0;function next(){if(i>=items.length&&run==0)return ok(err);while(run<n&&i<items.length){(function(it){run++;fn(it).catch(function(e){err=e}).then(function(){run--;next()})})(items[i++])}}next()})}
/* photo du praticien : une fiche remplie de nouveau sans photo (appareil neuf) n'efface pas la photo connue, sauf si elle a été retirée exprès (noph) */
function noPh(d){return d&&!d.photo&&!d.noph}
function keepPh(r,x){if(r.c!="prats"||!x||!noPh(r.d))return Promise.resolve(r);
 return rd(x.id,fname(r)).then(function(o){if(!o||!o.d||!o.d.photo)return r;r.d.photo=o.d.photo;return window.__osteo.put(r).then(function(){return r})})}
var ST={at:0,er:"",done:0,tot:0},sayT=0;try{ST.at=+localStorage.getItem("gd_at")||0}catch(e){}
function tell(){try{window.__part&&window.__part.changed()}catch(e){}}
window.__gdst=function(){return{on:lsg("gd_on")=="1",need:lsg("gd_on")=="1"&&needAuth,busy:busy,at:ST.at,er:ST.er,done:ST.done,tot:ST.tot,pl:ST.pl||0}};
/* l'essentiel d'abord : réglages et praticiens, puis fiches et rendez-vous, puis anciens patients, bilans et photos */
var RK={prats:0,reglage:0,cabcfg:0,tarifs:0,settings:0,appareil:0,humans:1,peds:1,dogs:1,horses:1,cab:1,cabct:1,kine:2,kineb:3,photos:4,kmp:4,kmcp:4,journal:4};
function rk(n){var c=n.split("__")[0];return c in RK?RK[c]:1}
function step(){ST.done++;if(Date.now()-sayT>800){sayT=Date.now();set("Synchronisation… "+ST.done+" / "+ST.tot);tell()}}
var SKIP={};
function sync(){if(busy){again=true;return Promise.resolve()}busy=true;ST.done=ST.tot=0;PLAIN={};tell();var dirty={},ft=null;function later(c){dirty[c]=1;if(!ft)ft=setTimeout(flush,4000)}function flush(){clearTimeout(ft);ft=null;var D=Object.keys(dirty);dirty={};D.forEach(function(c){window.__osteo.fire(c)})}
 set("Synchronisation…");var up=0,down=0;
 return folder().then(function(){return Promise.all([listRemote(),window.__osteo.raw().then(function(r){return r.filter(function(x){return x.c!="cfg"&&x.c!="corbeille"})})])}).then(function(a){if(!window.__cof)return a;var u=asked;asked=false;return window.__cof.check(key0(),anyE,u).then(function(){return a})}).then(function(a){return premier(a[0],a[1]).then(function(r){return[a[0],r]})}).then(function(a){var remote=a[0],rows=a[1],local={};
  var ups=[],downs=[];rows.forEach(function(r){var n=fname(r);local[n]=1;var x=remote[n];if(!x||(r.t||0)>x.t||((r.t||0)==x.t&&mark(r)&&(x.e!=mark(r)||REDO[n]))){delete REDO[n];ups.push([r,x])}});
  var byName={};rows.forEach(function(r){byName[fname(r)]=r});var COL=window.__devCol&&window.__devCol(),PV=window.__privC||{};
  Object.keys(remote).forEach(function(n){var r=byName[n];if(!r||remote[n].t>(r.t||0)){if(COL&&(PV[n.split("__")[0]]||SKIP[n]==remote[n].t))return;if(strict()&&!remote[n].e){PLAIN[n]=1;return}downs.push([n,remote[n]])}});
  ups.sort(function(a,b){return rk(fname(a[0]))-rk(fname(b[0]))});downs.sort(function(a,b){return rk(a[0])-rk(b[0])});ST.tot=ups.length+downs.length;
  var e1=null;return pool(ups,4,function(u){up++;return keepPh(u[0],u[1]).then(function(r){return upload(r,u[1])}).then(step)}).then(function(x){e1=x;return pool(downs,4,function(d){down++;return rd(d[1].id,d[0]).then(function(o){if(!o||!o.c||!o.id||o.c=="cfg")return;if(COL&&o.c=="memos"&&o.d&&(o.d.prat||"p0")=="p0"){SKIP[d[0]]=d[1].t;return}var L=byName[d[0]],T=o.t||d[1].t;if(o.c=="prats"&&noPh(o.d)&&L&&L.d&&L.d.photo){o.d.photo=L.d.photo;T=Math.max(T,d[1].t)+1;again=true}return window.__osteo.put({p:o.c+"/"+o.id,c:o.c,id:o.id,d:o.d,t:T,del:o.del?1:undefined},true).then(function(){later(o.c)})}).then(step)})}).then(function(e2){flush();if(e1||e2)throw (e1||e2);
   /* déjà dans le Drive, à la même date ou plus récent : la copie locale peut partir */
   if(COL){var X=rows.filter(function(r){var x=remote[fname(r)];return (PV[r.c]||(r.c=="memos"&&r.d&&(r.d.prat||"p0")=="p0"))&&x&&x.t>=(r.t||0)});if(X.length)return window.__osteo.drop(X.map(function(r){return r.p})).then(function(){var c={};X.forEach(function(r){c[r.c]=1});Object.keys(c).forEach(function(k){window.__osteo.fire(k)})})}})})
 .then(function(){ST.pl=Object.keys(PLAIN).length;if(!ST.pl)lss("gd_synced","1");ST.at=Date.now();ST.er="";lss("gd_at",String(ST.at));try{window.__part&&window.__part.synced()}catch(e){}try{window.__sauve&&window.__sauve()}catch(e){}set("Drive à jour ✓ "+new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})+(up||down?" (↑"+up+" ↓"+down+")":""))})
 .catch(function(e){flush();ST.er=e&&e.message||String(e);set("Drive : "+ST.er)}).then(function(){busy=false;ST.tot=0;tell();if(again&&!needAuth){again=false;return sync()}})}
function schedule(){if(!tok)return;clearTimeout(timer);timer=setTimeout(function(){sync()},4000)}

/* Copie des PDF (comptes rendus, factures) dans le Drive : PDF / client / animal */
var fcache={};
function safe(x){return (x||"").replace(/[\\\/:*?"<>|]/g," ").replace(/\s+/g," ").trim().slice(0,80)}
function sub(parent,name){var key=parent+"/"+name;if(fcache[key])return Promise.resolve(fcache[key]);
 var q=encodeURIComponent("name='"+name.replace(/'/g,"\\'")+"' and mimeType='application/vnd.google-apps.folder' and '"+parent+"' in parents and trashed=false");
 return gj(API+"/files?q="+q+"&fields=files(id)").then(function(r){return r.json()}).then(function(j){if(j.files&&j.files.length)return j.files[0].id;
  return gj(API+"/files?fields=id",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:name,mimeType:"application/vnd.google-apps.folder",parents:[parent]})}).then(function(r){return r.json()}).then(function(f){return f.id})}).then(function(id){fcache[key]=id;return id})}
/* patients humains : pas de PDF lisible dans le Drive, il se refait à tout moment depuis la fiche */
window.__drivePdf=function(blob,name,info){if(!tok)return Promise.resolve(false);info=info||{};if(/^(human|ped)$/.test(info.k||"")&&!/^Facture-MATH/.test(name))return Promise.resolve(false);
 return folder().then(function(){return sub(fid,"PDF")}).then(function(a){return sub(a,safe(info.c)||"Sans client")}).then(function(b){return info.a?sub(b,safe(info.a)):b}).then(function(par){
  var bd="osteopdf"+Date.now(),meta=JSON.stringify({name:name,parents:[par],mimeType:"application/pdf"});
  var body=new Blob(["--"+bd+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+meta+"\r\n--"+bd+"\r\nContent-Type: application/pdf\r\n\r\n",blob,"\r\n--"+bd+"--"]);
  return gj(UP+"/files?uploadType=multipart&fields=id",{method:"POST",headers:{"Content-Type":"multipart/related; boundary="+bd},body:body})}).then(function(){set("PDF copié dans le Drive ✓");return true}).catch(function(e){set("PDF non copié : "+(e&&e.message||e));return false})};
window.__driveLink=function(blob,name,info){if(!tok)return Promise.resolve(null);info=info||{};if(/^(human|ped)$/.test(info.k||""))return Promise.resolve(null);
 return folder().then(function(){return sub(fid,"PDF")}).then(function(a){return sub(a,safe(info.c)||"Sans client")}).then(function(b){return info.a?sub(b,safe(info.a)):b}).then(function(par){
  var bd="osteolnk"+Date.now(),meta=JSON.stringify({name:name,parents:[par],mimeType:"application/pdf"});
  var body=new Blob(["--"+bd+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+meta+"\r\n--"+bd+"\r\nContent-Type: application/pdf\r\n\r\n",blob,"\r\n--"+bd+"--"]);
  return gj(UP+"/files?uploadType=multipart&fields=id,webViewLink",{method:"POST",headers:{"Content-Type":"multipart/related; boundary="+bd},body:body}).then(function(r){return r.json()})}).then(function(f){
  return gj(API+"/files/"+f.id+"/permissions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role:"reader",type:"anyone"})}).then(function(){set("Lien Drive créé ✓");return f.webViewLink||("https://drive.google.com/file/d/"+f.id+"/view")})}).catch(function(e){set("Lien non créé : "+(e&&e.message||e));return null})};
try{document.documentElement.classList.add("hasdrive")}catch(e){}
window.__osteoChanged=schedule;
window.__gd={gj:gj,folder:folder,keyGet:function(){return folder().then(listRemote).then(key0)},
 keyPut:function(p,name,id){return folder().then(function(){var b="osteocle"+Date.now(),m={name:name,appProperties:p};if(!id)m.parents=[fid];return gj(UP+"/files"+(id?"/"+id:"")+"?uploadType=multipart&fields=id",{method:id?"PATCH":"POST",headers:{"Content-Type":"multipart/related; boundary="+b},body:"--"+b+"\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"+JSON.stringify(m)+"\r\n--"+b+"\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\nCe fichier permet de verifier le mot de passe du cabinet. Il ne contient pas le mot de passe. Ne pas effacer.\r\n--"+b+"--"})})}};
function connect(interactive){if(interactive)needAuth=false;return token(interactive).then(function(){return sync()}).catch(function(e){set(interactive?"Drive : "+(e&&e.message||e):"Drive : touche « Reconnecter » pour synchroniser");if(btn){btn.style.display="";if(!interactive)btn.textContent="☁ Reconnecter Google Drive"}})}
window.__gdPlain={list:function(){return Object.keys(PLAIN)},ok:function(){if(busy)return Promise.resolve();ACC=true;return sync().then(function(){ACC=false;return sync()},function(){ACC=false})}};
/* connexion seule, sans rien télécharger (premier écran d'un appareil neuf) */
window.__driveLogin=function(autre){if(autre){lss("gd_hint","");lss("gd_consented","");fid=null;fids=[];tok=null;forceChooser=true}needAuth=false;return token(true).then(function(t){forceChooser=false;return t},function(e){forceChooser=false;throw e})};window.__driveLogin.pret=loadGsi;
window.__driveConnect=function(){asked=true;return connect(true).then(function(){if(tok&&btn)btn.textContent="☁ Synchroniser maintenant";return !!tok})};
function ui(){var st=document.getElementById("st");if(!st)return;var w=document.createElement("div");w.style.cssText="display:flex;gap:6px;align-items:center;flex-wrap:wrap";btn=document.createElement("button");btn.textContent="☁ Connecter Google Drive";btn.style.fontSize="13px";lab=document.createElement("span");lab.style.cssText="font-size:12px";accEl=document.createElement("div");accEl.style.cssText="font-size:12px;flex-basis:100%;display:none";w.append(btn,lab,accEl);st.parentNode.insertBefore(w,st);showAcc();
 if(!CFG.clientId){btn.textContent="☁ Google Drive : à configurer";btn.onclick=function(){set("Il manque l’identifiant client Google (fichier config.js).")};return}
 btn.onclick=function(){connect(true).then(function(){if(tok)btn.textContent="☁ Synchroniser maintenant"})};
 window.__appReady.then(function(){/* relu ici : un appareil neuf vient peut-être de se connecter sur le premier écran */if(lsg("gd_on")!="1")return;connect(false).then(function(){if(tok)btn.textContent="☁ Synchroniser maintenant"})});
 /* planning ouvert : toutes les 40 secondes, pour que deux téléphones voient les mêmes rendez-vous ; ailleurs, toutes les 2 minutes */
 setInterval(function(){var ag=false;try{ag=fin=="agenda"&&!document.body.classList.contains("home")}catch(e){}if(tok&&document.visibilityState=="visible"&&Date.now()-(ST.at||0)>(ag?35000:115000))sync()},10000);
 document.addEventListener("visibilitychange",function(){if(document.visibilityState=="visible"&&tok&&Date.now()-(ST.at||0)>15000)setTimeout(function(){sync()},300)});
 window.__gdNow=function(){return tok&&navigator.onLine!==false?sync():Promise.resolve()};
 /* l'autorisation Google dure une heure : elle se renouvelle au toucher d'un dessin ou d'une fiche, sans rien demander si le compte est encore ouvert */
 document.addEventListener("click",function(e){if(!CFG.clientId||lsg("gd_on")!="1"||!e.target.closest||!e.target.closest("[data-h],#hb,.it,.icnav")||(tok&&Date.now()<tokExp-300000)||Date.now()-lastTry<600000||!navigator.onLine)return;lastTry=Date.now();tok=null;needAuth=false;connect(false).then(function(){if(tok&&btn)btn.textContent="☁ Synchroniser maintenant"})});
 window.addEventListener("online",function(){if(tok)sync()})}
if(document.readyState=="loading")document.addEventListener("DOMContentLoaded",ui);else ui();
})();
