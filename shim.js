/* Couche autonome : stockage local (IndexedDB), téléchargements, dictée, code d'entrée à 4 chiffres */
(function(){
"use strict";
var DBN="fiches-osteo",ST="docs",dbp=null,LS={};
function open(){if(dbp)return dbp;dbp=new Promise(function(ok,ko){var r=indexedDB.open(DBN,1);r.onupgradeneeded=function(){r.result.createObjectStore(ST,{keyPath:"p"})};r.onsuccess=function(){ok(r.result)};r.onerror=function(){ko(r.error)}});return dbp}
function tx(mode,fn){return open().then(function(d){return new Promise(function(ok,ko){var t=d.transaction(ST,mode),s=t.objectStore(ST),res=fn(s);t.oncomplete=function(){ok(res&&res.result!==undefined?res.result:undefined)};t.onerror=function(){ko(t.error)}})})}
function all(col){return open().then(function(d){return new Promise(function(ok,ko){var out=[],r=d.transaction(ST).objectStore(ST).openCursor();r.onsuccess=function(){var c=r.result;if(c){if(c.value.c===col&&!c.value.del)out.push(c.value);c.continue()}else ok(out)};r.onerror=function(){ko(r.error)}})})}
function allRaw(){return open().then(function(d){return new Promise(function(ok,ko){var r=d.transaction(ST).objectStore(ST).getAll();r.onsuccess=function(){ok(r.result.filter(function(x){return x.c})) };r.onerror=function(){ko(r.error)}})})}
function changed(){try{window.__osteoChanged&&window.__osteoChanged()}catch(e){}}
function snap(rows){return{docs:rows.map(function(x){return{id:x.id,data:function(){return JSON.parse(JSON.stringify(x.d))},exists:true}}),metadata:{fromCache:false}}}
function fire(col){(LS[col]||[]).forEach(function(cb){all(col).then(function(r){cb(snap(r))})})}
var db={
 collection:function(col){return{
  onSnapshot:function(cb,err){(LS[col]=LS[col]||[]).push(cb);all(col).then(function(r){cb(snap(r))},function(e){err&&err(e)});return function(){LS[col]=(LS[col]||[]).filter(function(x){return x!==cb})}},
  get:function(){return all(col).then(snap)}}},
 doc:function(path){var i=path.indexOf("/"),col=path.slice(0,i),id=path.slice(i+1);return{
  set:function(v){return tx("readwrite",function(s){return s.put({p:path,c:col,id:id,d:JSON.parse(JSON.stringify(v)),t:Date.now()})}).then(function(){fire(col);changed()})},
  get:function(){return open().then(function(d){return new Promise(function(ok,ko){var r=d.transaction(ST).objectStore(ST).get(path);r.onsuccess=function(){var x=r.result;if(x&&x.del)x=null;ok({exists:!!x,id:id,data:function(){return x?JSON.parse(JSON.stringify(x.d)):undefined}})};r.onerror=function(){ko(r.error)}})})},
  delete:function(){return tx("readwrite",function(s){return s.put({p:path,c:col,id:id,d:null,del:1,t:Date.now()})}).then(function(){fire(col);changed()})}}}
};
var dl={save:function(o){return new Promise(function(ok){var u=URL.createObjectURL(o.data),a=document.createElement("a");a.href=u;a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(u)},4000);ok()})}};
function dictation(){var SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return null;var rec=null,fin=[],stt=[];
 function state(s){stt.forEach(function(f){f({state:s})})}
 return{start:function(o){return new Promise(function(ok,ko){try{rec=new SR();rec.lang=(o&&o.language=="fr"?"fr-FR":(o&&o.language)||"fr-FR");rec.continuous=true;rec.interimResults=false;
  rec.onresult=function(e){for(var i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)fin.forEach(function(f){f({text:e.results[i][0].transcript})})};
  rec.onend=function(){state("idle")};rec.onerror=function(){state("idle")};rec.start();state("listening");ok()}catch(er){ko(er)}})},
  stop:function(){try{rec&&rec.stop()}catch(e){}return Promise.resolve()},onFinal:function(f){fin.push(f)},onState:function(f){stt.push(f)},onPartial:function(){}}}
var DICT=null;try{DICT=dictation()}catch(e){}
window.__osteo={raw:allRaw,fire:fire,put:function(row){return tx("readwrite",function(s){return s.put(row)}).then(function(){fire(row.c)})}};
window.claude={use:function(n){return Promise.resolve(n=="db"?db:n=="downloads"?dl:n=="dictation"?DICT:null)}};
/* ---- code d'entrée ---- */
function sha(t){return crypto.subtle.digest("SHA-256",new TextEncoder().encode("ostéo:"+t)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,"0")}).join("")})}
/* même numéro que V dans sw.js : à changer ensemble */
var VER="227";
var ov=null;
function show(html){if(!ov){ov=document.createElement("div");ov.id="gateov";ov.style.cssText="position:fixed;inset:0;z-index:9999;background:#fcfdff url(cabinet.svg) center bottom/max(100%,820px) auto no-repeat;color:#23302b;display:flex;align-items:flex-start;justify-content:center;font-family:system-ui,sans-serif;overflow:auto;padding:max(14px,3vh) 0 20px;box-sizing:border-box";(document.body||document.documentElement).appendChild(ov)}
 ov.innerHTML='<div style="max-width:330px;width:86%;text-align:center;background:rgba(255,255,255,.93);border-radius:20px;padding:14px 18px 6px;box-shadow:0 8px 30px rgba(27,44,74,.22)"><img src="icon-192.png" width="96" height="96" alt="Logo" style="margin-bottom:2px"><div style="font-weight:800;font-size:19px;color:#1f2f86">Easy Digital App</div>'+html+'<p style="font-size:12px;color:#888;margin:8px 0 4px">Version '+VER+'</p></div>';return ov}
var IS='style="width:100%;box-sizing:border-box;padding:10px;font-size:22px;text-align:center;letter-spacing:6px;border:1px solid #bbb;border-radius:8px;margin:6px 0"',BS='style="padding:10px 18px;font-size:16px;border-radius:8px;border:1px solid #888;background:#eee;margin:4px"',BP='style="padding:10px 18px;font-size:16px;border-radius:8px;border:0;background:#2f5d50;color:#fff;margin:4px"',DS='style="width:100%;box-sizing:border-box;padding:10px;font-size:16px;border:1px solid #bbb;border-radius:8px;margin:6px 0"';
function q(id){return ov.querySelector("#"+id)}
function msg(t){q("m").textContent=t}
var fails=0,lock=0;
/* plus aucun code gardé sur l'appareil : on efface celui de la version précédente */
try{localStorage.removeItem("codeMem");localStorage.removeItem("codeMemOff")}catch(e){}
/* ---- empreinte (ou visage) de l'appareil, par WebAuthn : rien ne sort de l'appareil ---- */
var fpb=function(a){return btoa(String.fromCharCode.apply(null,new Uint8Array(a)))},fpu=function(t){return Uint8Array.from(atob(t),function(c){return c.charCodeAt(0)})},rnd=function(n){return crypto.getRandomValues(new Uint8Array(n))};
var FP={ok:false,
 has:function(){try{return FP.ok&&!!localStorage.getItem("fpId")}catch(e){return false}},
 init:function(){try{return window.PublicKeyCredential&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function(v){FP.ok=!!v},function(){}):Promise.resolve()}catch(e){return Promise.resolve()}},
 add:function(){return navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:"Fiches ostéopathie"},user:{id:rnd(16),name:"Fiches ostéopathie",displayName:"Fiches ostéopathie"},pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required",residentKey:"discouraged"},timeout:60000,attestation:"none"}}).then(function(c){localStorage.setItem("fpId",fpb(c.rawId));localStorage.removeItem("fpNo");return true})},
 check:function(){var id;try{id=localStorage.getItem("fpId")}catch(e){}if(!id)return Promise.resolve(false);
  return navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:"public-key",id:fpu(id),transports:["internal"]}],userVerification:"required",timeout:60000,extensions:{uvm:true}}}).then(function(c){FP.why="";var u=null;try{u=c.getClientExtensionResults().uvm}catch(e){}
   /* uvm : 2 empreinte, 8 voix, 16 visage, 32 lieu, 64 œil ; 4 code PIN, 128 schéma */
   if(u&&u.length&&!u.some(function(x){return x[0]&(2|16|64)})&&u.some(function(x){return x[0]&(4|128)})){FP.del();FP.why="Cet appareil utilise son code PIN, pas ton doigt. Je retire ce bouton : tape ton code de l’appli.";return false}
   return !!c&&fpb(c.rawId)===id&&(new Uint8Array(c.response.authenticatorData)[32]&4)===4},function(){return false})},
 del:function(){try{localStorage.removeItem("fpId");localStorage.setItem("fpNo","1")}catch(e){}}};
window.__fp=FP;
/* opts : create = nouveau code (tapé une seule fois, chiffres visibles) ; date = question de secours ; err = message ; forgot = bouton « Code oublié ? » (après une erreur) */
function ask(title,opts){return new Promise(function(res){opts=opts||{};var f=!opts.create&&FP.has(),act=!opts.create&&FP.ok&&!f;
 show('<h2 style="margin:6px 0">'+title+'</h2>'+(f?'<button id="fp" '+BP.replace("margin:4px","margin:8px 0;width:100%")+'>👆 Ouvrir avec mon empreinte</button><p style="margin:4px 0;font-size:14px">ou tape ton code</p>':"")+'<input id="a" name="z'+Date.now()+'" type="text" inputmode="numeric" maxlength="4" autocomplete="off" data-lpignore="true" placeholder="····" '+(opts.create?IS:IS.replace('style="','style="-webkit-text-security:disc;'))+'>'+(opts.date?'<p style="font-size:13px;margin:8px 0 0">Pour retrouver ton code si tu l’oublies : date de naissance de ton fils (ou une autre date que tu retiendras)</p><input id="d" type="date" '+DS+'>':"")+'<p id="m" style="color:#b00;font-size:14px;min-height:18px"></p><button id="ok" '+BP+'>Valider</button>'+(f?'<p><button id="fx" '+BS+'>On me demande un code PIN : retirer l’empreinte ici</button></p>':"")+(act?'<p><label style="font-size:14px;display:inline-flex;gap:8px;align-items:center"><input id="fa" type="checkbox" style="width:20px;height:20px"> 👆 Activer mon empreinte sur cet appareil</label></p>':"")+(opts.forgot?'<p><button id="fg" '+BS+'>Code oublié ? Répondre à la question</button></p>':""));
  if(opts.err)msg(opts.err);
  var go=function(){var a=q("a").value;if(!/^\d{4}$/.test(a)){msg("Le code comporte 4 chiffres.");return}if(opts.date&&!q("d").value){msg("Indique la date de naissance.");return}res({p:a,d:opts.date?q("d").value:"",f:!!(q("fa")&&q("fa").checked)})};
  q("ok").onclick=go;if(!f)q("a").focus();ov.onkeydown=function(e){if(e.key=="Enter"&&e.target.id!="fp"&&e.target.id!="fg")go()};var fg=q("fg");if(fg)fg.onclick=function(){res("forgot")};
  var fx=q("fx");if(fx)fx.onclick=function(){FP.del();["fp","fx"].forEach(function(i){q(i).remove()});msg("Empreinte retirée de cet appareil. Tape ton code.");q("a").focus()};var b=q("fp");if(b)b.onclick=function(){b.disabled=true;msg("");FP.check().then(function(k){if(k)res("fp");else{b.disabled=false;if(!FP.has()){["fp","fx"].forEach(function(i){var e=q(i);if(e)e.remove()})}msg(FP.why||"Empreinte non reconnue. Réessaie, ou tape ton code.")}})}})}
/* après un bon code : proposer l'empreinte (une fois), ou l'activer si la case est cochée */
function offerFp(want){return new Promise(function(res){var no;try{no=localStorage.getItem("fpNo")=="1"}catch(e){}if(!FP.ok||FP.has()||(no&&!want)){res();return}
 show('<h2 style="margin:6px 0">👆 Ton empreinte</h2><p>La prochaine fois, veux-tu ouvrir l’appli avec l’empreinte déjà enregistrée sur cet appareil ?</p><p style="font-size:13px">⚠ Si l’appareil te demande un <b>code PIN</b> au lieu du doigt, il n’a pas d’empreinte : annule et touche « Non ».</p><p style="font-size:13px">Ton code marchera toujours.</p><p id="m" style="color:#b00;font-size:14px;min-height:18px"></p><button id="ok" '+BP+'>Oui, activer</button><button id="no" '+BS+'>Non</button>');
 q("ok").onclick=function(){q("ok").disabled=true;msg("");FP.add().then(function(){res()},function(){q("ok").disabled=false;msg("L’empreinte n’a pas été activée. Réessaie, ou touche Non.")})};
 q("no").onclick=function(){try{localStorage.setItem("fpNo","1")}catch(e){}res()}})}
function askSec(t){return new Promise(function(res){show('<h2 style="margin:6px 0">Code oublié</h2><p id="qt"></p><input id="a" name="z'+Date.now()+'" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="····" '+IS.replace('style="','style="-webkit-text-security:disc;')+'><p id="m" style="color:#b00;min-height:18px"></p><button id="ok" '+BP+'>Valider</button><button id="no" '+BS+'>Retour</button>');q("qt").textContent=t;q("a").focus();q("ok").onclick=function(){/^\d{4}$/.test(q("a").value)?res(q("a").value):msg("La réponse comporte 4 chiffres.")};q("no").onclick=function(){res(null)}})}
function askDate(){return new Promise(function(res){show('<h2 style="margin:6px 0">Code oublié</h2><p>Date de naissance de ton fils (ou la date que tu avais choisie)</p><input id="d" type="date" '+DS+'><p id="m" style="color:#b00;min-height:18px"></p><button id="ok" '+BP+'>Valider</button><button id="no" '+BS+'>Retour</button>');q("ok").onclick=function(){q("d").value?res(q("d").value):msg("Choisis une date.")};q("no").onclick=function(){res(null)}})}
async function gate(){
 await FP.init();
 var cur=await db.doc("cfg/applock").get(),dat=cur.exists?cur.data():null,err="";
 if(!dat){var r=await ask("Crée ton code à 4 chiffres",{create:1,date:1});await db.doc("cfg/applock").set({h:await sha(r.p),q:await sha("dn:"+r.d)});await offerFp();return}
 for(;;){
  if(Date.now()<lock){show('<p>Trop d’essais : réessaie dans quelques secondes.</p>');await new Promise(function(r){setTimeout(r,Math.max(500,lock-Date.now()))});continue}
  var r=await ask("Code d’entrée",{forgot:!!err,err:err});
  if(r=="fp")return;
  if(r=="forgot"){var P=null;try{var ps=await db.doc("prats/p0").get();P=ps.exists?ps.data():null}catch(e){}
   var d=P&&P.sh?await askSec(P.sq):await askDate();if(!d)continue;if(P&&P.sh?await sha("sq:p0:"+d)!==P.sh:await sha("dn:"+d)!==dat.q){err="Ce n’est pas la bonne réponse.";fails++;if(fails>=5){lock=Date.now()+30000;fails=0}continue}
   var n=await ask("Nouveau code à 4 chiffres",{create:1});dat.h=await sha(n.p);await db.doc("cfg/applock").set(dat);return}
  if(await sha(r.p)===dat.h){await offerFp(r.f);return}
  err="Code incorrect.";fails++;if(fails>=5){lock=Date.now()+30000;fails=0}}}
var released=false;
window.__appReady=new Promise(function(ok){window.__appReadyOk=ok});
var gating=false;
function start(){if(gating)return;gating=true;ov=null;
 var st=document.createElement("style");st.id="gatecss";st.textContent="body>*:not(#gatecover):not(#gateov){visibility:hidden}";document.head.appendChild(st);
 var cv=document.createElement("div");cv.id="gatecover";cv.style.cssText="position:fixed;inset:0;background:#fff;z-index:9998";document.body.appendChild(cv);
 gate().then(function(){released=true;gating=false;if(ov)ov.remove();cv.remove();st.remove();window.__appReadyOk();
 /* demande au navigateur de ne pas effacer les fiches tout seul quand la mémoire manque */
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persisted().then(function(k){return k||navigator.storage.persist()}).catch(function(){})}catch(e){}}).catch(function(e){show('<p>Stockage local indisponible sur ce navigateur.</p>')})}
/* bandeau « nouvelle version » : compare le numéro en ligne à celui de l'appli ouverte */
function verCheck(){if(!navigator.onLine||document.getElementById("newver"))return;fetch("sw.js?v="+Date.now(),{cache:"no-store"}).then(function(r){return r.ok?r.text():""}).then(function(t){var m=t.match(/osteo-v(\d+)/);if(!m||+m[1]<=+VER||document.getElementById("newver"))return;
 var b=document.createElement("button");b.id="newver";b.type="button";b.textContent="🔄 Nouvelle version "+m[1]+" : touche ici pour mettre à jour";b.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:9000;width:max-content;max-width:calc(100vw - 24px);background:#1d4d3c;color:#fff;border:0;border-radius:12px;padding:10px 14px;font-size:14px;font-weight:600;box-shadow:0 3px 12px rgba(0,0,0,.35)";
 b.onclick=function(){b.disabled=true;b.textContent="Mise à jour…";try{document.activeElement&&document.activeElement.blur()}catch(e){}var go=function(){location.reload()};var u=navigator.serviceWorker&&navigator.serviceWorker.getRegistration?navigator.serviceWorker.getRegistration().then(function(r){return r&&r.update()}).catch(function(){}):Promise.resolve();Promise.race([u,new Promise(function(r){setTimeout(r,4000)})]).then(function(){setTimeout(go,1200)})};
 document.body.appendChild(b)}).catch(function(){})}
setTimeout(verCheck,8000);setInterval(verCheck,3e5);document.addEventListener("visibilitychange",function(){if(document.visibilityState=="visible")setTimeout(verCheck,1500)});
if("serviceWorker"in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
/* appli laissée de côté plus de 2 minutes : on redemande le code au retour (rien de ce qui est saisi n'est perdu) */
var away=0;document.addEventListener("visibilitychange",function(){if(document.visibilityState=="hidden"){away=Date.now();return}if(away&&released&&!gating&&Date.now()-away>12e4){try{window.__relock&&window.__relock()}catch(e){}start()}away=0});
if(document.readyState=="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
