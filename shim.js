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
var ov=null;
function show(html){if(!ov){ov=document.createElement("div");ov.id="gateov";ov.style.cssText="position:fixed;inset:0;z-index:9999;background:#fff;color:#23302b;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif";(document.body||document.documentElement).appendChild(ov)}
 ov.innerHTML='<div style="max-width:340px;width:90%;text-align:center"><img src="icon-192.png" width="96" height="96" alt="" style="margin-bottom:8px">'+html+'</div>';return ov}
var IS='style="width:100%;box-sizing:border-box;padding:10px;font-size:22px;text-align:center;letter-spacing:6px;border:1px solid #bbb;border-radius:8px;margin:6px 0"',BS='style="padding:10px 18px;font-size:16px;border-radius:8px;border:1px solid #888;background:#eee;margin:4px"',BP='style="padding:10px 18px;font-size:16px;border-radius:8px;border:0;background:#2f5d50;color:#fff;margin:4px"',DS='style="width:100%;box-sizing:border-box;padding:10px;font-size:16px;border:1px solid #bbb;border-radius:8px;margin:6px 0"';
function q(id){return ov.querySelector("#"+id)}
function msg(t){q("m").textContent=t}
var fails=0,lock=0;
function memGet(){try{return localStorage.getItem("codeMem")||""}catch(e){return""}}
function memSet(v){try{v?localStorage.setItem("codeMem",v):localStorage.removeItem("codeMem")}catch(e){}}
/* opts : create = nouveau code (tapé une seule fois, chiffres visibles) ; date = question de secours ; err = message ; forgot = bouton « Code oublié ? » (après une erreur) */
function ask(title,opts){return new Promise(function(res){opts=opts||{};var pre=opts.create?"":memGet(),off=false;try{off=localStorage.getItem("codeMemOff")=="1"}catch(e){}
 show('<h2 style="margin:6px 0">'+title+'</h2><input id="a" type="'+(opts.create?"text":"password")+'" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="····" '+IS+'>'+(opts.date?'<p style="font-size:13px;margin:8px 0 0">Pour retrouver ton code si tu l’oublies : date de naissance de ton fils</p><input id="d" type="date" '+DS+'>':"")+'<label style="display:flex;gap:8px;align-items:center;justify-content:center;font-size:14px;margin:8px 0"><input id="mem" type="checkbox" style="width:20px;height:20px"'+(off?"":" checked")+'> Pré-remplir mon code sur cet appareil</label><p id="m" style="color:#b00;font-size:14px;min-height:18px"></p><button id="ok" '+BP+'>Valider</button>'+(opts.forgot?'<p><button id="fg" '+BS+'>Code oublié ? Répondre à la question</button></p>':""));
  if(pre)q("a").value=pre;if(opts.err)msg(opts.err);
  var go=function(){var a=q("a").value;if(!/^\d{4}$/.test(a)){msg("Le code comporte 4 chiffres.");return}if(opts.date&&!q("d").value){msg("Indique la date de naissance.");return}res({p:a,d:opts.date?q("d").value:"",m:q("mem").checked})};
  q("ok").onclick=go;if(!pre)q("a").focus();ov.onkeydown=function(e){if(e.key=="Enter")go()};var fg=q("fg");if(fg)fg.onclick=function(){res("forgot")}})}
function memo(r){memSet(r.m?r.p:"");try{r.m?localStorage.removeItem("codeMemOff"):localStorage.setItem("codeMemOff","1")}catch(e){}}
function askDate(){return new Promise(function(res){show('<h2 style="margin:6px 0">Code oublié</h2><p>Date de naissance de ton fils</p><input id="d" type="date" '+DS+'><p id="m" style="color:#b00;min-height:18px"></p><button id="ok" '+BP+'>Valider</button><button id="no" '+BS+'>Retour</button>');q("ok").onclick=function(){q("d").value?res(q("d").value):msg("Choisis une date.")};q("no").onclick=function(){res(null)}})}
async function gate(){
 var cur=await db.doc("cfg/applock").get(),dat=cur.exists?cur.data():null,err="";
 if(!dat){var r=await ask("Crée ton code à 4 chiffres",{create:1,date:1});await db.doc("cfg/applock").set({h:await sha(r.p),q:await sha("dn:"+r.d)});memo(r);return}
 for(;;){
  if(Date.now()<lock){show('<p>Trop d’essais : réessaie dans quelques secondes.</p>');await new Promise(function(r){setTimeout(r,Math.max(500,lock-Date.now()))});continue}
  var r=await ask("Code d’entrée",{forgot:!!err,err:err});
  if(r=="forgot"){var d=await askDate();if(!d)continue;if(await sha("dn:"+d)!==dat.q){err="Date incorrecte.";fails++;if(fails>=5){lock=Date.now()+30000;fails=0}continue}
   var n=await ask("Nouveau code à 4 chiffres",{create:1});dat.h=await sha(n.p);await db.doc("cfg/applock").set(dat);await db.doc("cfg/pin").set({h:dat.h,q:dat.q});memo(n);return}
  if(await sha(r.p)===dat.h){memo(r);return}
  err="Code incorrect.";memSet("");fails++;if(fails>=5){lock=Date.now()+30000;fails=0}}}
var released=false;
window.__appReady=new Promise(function(ok){window.__appReadyOk=ok});
function start(){
 var st=document.createElement("style");st.id="gatecss";st.textContent="body>*:not(#gatecover):not(#gateov){visibility:hidden}";document.head.appendChild(st);
 var cv=document.createElement("div");cv.id="gatecover";cv.style.cssText="position:fixed;inset:0;background:#fff;z-index:9998";document.body.appendChild(cv);
 gate().then(function(){released=true;if(ov)ov.remove();cv.remove();st.remove();window.__appReadyOk()}).catch(function(e){show('<p>Stockage local indisponible sur ce navigateur.</p>')})}
if("serviceWorker"in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
if(document.readyState=="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
