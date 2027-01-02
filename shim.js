/* Couche autonome : stockage local (IndexedDB), téléchargements, dictée, code d'entrée à 4 chiffres */
(function(){
"use strict";
/* fond blanc par défaut, même si l'appareil est en mode sombre. Choix gardé sur l'appareil (Réglages, Couleurs) */
window.__theme=function(){var t="",g="",D=document.documentElement;try{t=localStorage.getItem("thm")||"";g=localStorage.getItem("thg")||""}catch(e){}if(t=="auto")D.removeAttribute("data-theme");else D.setAttribute("data-theme",t=="sombre"?"dark":"light");D.setAttribute("data-gate",g=="nuit"?"nuit":"clair")};window.__theme();
/* l'appli ne s'affiche jamais à l'intérieur d'un autre site (piège à clics) */
try{if(window.top!==window.self&&window.top.location.origin!==location.origin)throw 0}catch(e){document.documentElement.style.setProperty("display","none","important")}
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
  delete:function(){try{window.__jrDel&&window.__jrDel(path)}catch(e){}return tx("readwrite",function(s){return s.put({p:path,c:col,id:id,d:null,del:1,t:Date.now()})}).then(function(){fire(col);changed()})}}}
};
var dl={save:function(o){return new Promise(function(ok){var u=URL.createObjectURL(o.data),a=document.createElement("a");a.href=u;a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(u)},4000);ok()})}};
/* « étiopathe » s'écrit sans h après le é : corrigé dans toute dictée et dans toute case remplie */
window.__etio=function(t){return String(t).replace(/([éèeÉE])\u0301?th?iopat(?:h)?(?=e|i)/gi,function(m,a){return(a=="É"||a=="E"?(m==m.toUpperCase()?"ÉTIOPATH":"Étiopath"):"étiopath")})};
window.addEventListener("change",function(e){var t=e.target;if(!t||!/^(TEXTAREA|INPUT)$/.test(t.tagName)||t.tagName=="INPUT"&&!/^(text|search)$/.test(t.type))return;var v=window.__etio(t.value);if(v!==t.value){t.value=v;t.dispatchEvent(new Event("input",{bubbles:true}))}},true);
function dictation(){var SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return null;var rec=null,fin=[],stt=[];
 function state(s){stt.forEach(function(f){f({state:s})})}
 return{start:function(o){return new Promise(function(ok,ko){try{rec=new SR();rec.lang=(o&&o.language=="fr"?"fr-FR":(o&&o.language)||"fr-FR");rec.continuous=true;rec.interimResults=false;
  rec.onresult=function(e){for(var i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)fin.forEach(function(f){f({text:window.__etio(e.results[i][0].transcript)})})};
  rec.onend=function(){state("idle")};rec.onerror=function(){state("idle")};rec.start();state("listening");ok()}catch(er){ko(er)}})},
  stop:function(){try{rec&&rec.stop()}catch(e){}return Promise.resolve()},onFinal:function(f){fin.push(f)},onState:function(f){stt.push(f)},onPartial:function(){}}}
var DICT=null;try{DICT=dictation()}catch(e){}
/* appareil d'un collègue ou d'un remplaçant : les données réservées au titulaire (chevaux, clients, écuries, tournées, MATH®) n'y sont pas gardées */
window.__devCol=function(){try{return localStorage.getItem("devCol")=="1"}catch(e){return false}};
/* tout ce qui arrive de l'extérieur (Google Drive, sauvegarde restaurée) passe ici avant d'entrer dans la base :
   une image doit être une image, un identifiant ne contient ni guillemet ni balise. Rend null si la fiche est refusée */
window.__sain=function(o){if(!o||typeof o!="object"||typeof o.c!="string"||!/^[a-z]{1,30}$/.test(o.c)||(typeof o.id!="string"&&typeof o.id!="number")||/["<>`]/.test(String(o.id))||String(o.id).length>200||(o.d!=null&&typeof o.d!="object"))return null;
 var IMG=/^data:image\/(jpeg|jpg|png|webp|gif|svg\+xml)(;[\w=.-]+)*,[^"'<>`\s\\]*$/i;
 function w(v,k,n){if(n>40)return null;if(typeof v=="string"){if(/^(photo\d?|phg|img)$/.test(k)||(o.c=="photos"&&k=="d"&&n==1))return IMG.test(v)?v:"";return /^(id|pid|cl|ec|ct|cid|pr|prat|dev)$/.test(k)?v.replace(/["<>`]/g,""):v}
  if(Array.isArray(v))return v.map(function(x){return w(x,k,n+1)});if(v&&typeof v=="object"){var r={};Object.keys(v).forEach(function(x){if(x!="__proto__")r[x]=w(v[x],x,n+1)});return r}return v}
 o.d=o.d==null?o.d:w(o.d,"",0);return o};
window.__privC={contacts:1,horses:1,clients:1,ecuries:1,agenda:1,math:1,mathcli:1,mathstock:1,km:1,kmp:1};
window.__osteo={/* retire de cet appareil seulement, sans rien effacer ailleurs */drop:function(L){return tx("readwrite",function(s){L.forEach(function(p){s.delete(p)})})},raw:allRaw,fire:fire,put:function(row,quiet){return tx("readwrite",function(s){return s.put(row)}).then(function(){if(!quiet)fire(row.c)})}};
window.claude={use:function(n){return Promise.resolve(n=="db"?db:n=="downloads"?dl:n=="dictation"?DICT:null)}};
/* ---- code d'entrée ---- */
function sha(t){return crypto.subtle.digest("SHA-256",new TextEncoder().encode("ostéo:"+t)).then(function(b){return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,"0")}).join("")})}
/* même numéro que V dans sw.js : à changer ensemble */
var VER="382";window.__ver=VER;
var ov=null;
/* écran d'ouverture, d'après l'image d'Alex : ses dessins autour, le logo, le nom et le code au milieu */
var GCSS=`#gateov{position:fixed;inset:0;z-index:9999;overflow:auto;box-sizing:border-box;color:#f2f6fa;color-scheme:dark;font-family:Inter,system-ui,sans-serif;background:#05080d radial-gradient(60% 55% at 50% 45%,#12303a 0,#0a141c 55%,#05080d 100%)}
#gateov:before{content:"";position:fixed;inset:0;pointer-events:none;background:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800' preserveAspectRatio='xMidYMid slice'><path d='M543 448L609 470M543 448L623 512M543 448L600 530M543 448L671 358M1109 373L1016 309M1109 373L1092 376M1109 373L1176 318M1109 373L1025 513M609 470L623 512M609 470L600 530M609 470L671 358M222 410L88 504M222 410L157 515M222 410L140 337M222 410L253 315M756 634L785 492M113 243L228 194M113 243L36 371M113 243L1 168M113 243L105 266M113 243L142 197M113 243L140 337M113 243L255 216M113 243L253 315M113 243L256 207M109 648L88 504M109 648L229 586M109 648L157 515M109 648L120 791M1179 772L1197 797M1179 772L1150 678M1179 772L1165 643M785 492L623 512M189 12L347 56M189 12L121 48M228 194L378 184M228 194L105 266M228 194L142 197M228 194L255 216M228 194L253 315M228 194L256 207M36 371L88 504M36 371L105 266M36 371L140 337M529 674L600 530M623 512L600 530M623 512L671 358M1197 797L1150 678M1197 797L1165 643M1008 566L1157 606M1008 566L1025 513M378 184L347 56M378 184L255 216M378 184L256 207M920 320L1016 309M920 320L934 216M1016 309L1092 376M1016 309L1176 318M1016 309L934 216M1150 678L1157 606M1150 678L1165 643M1 168L105 266M1 168L142 197M1092 376L1176 318M1092 376L1025 513M88 504L229 586M88 504L157 515M934 216L956 142M105 266L142 197M105 266L140 337M105 266L255 216M105 266L253 315M105 266L256 207M1157 606L1165 643M1157 606L1025 513M142 197L121 48M142 197L140 337M142 197L255 216M142 197L253 315M142 197L256 207M229 586L157 515M140 337L253 315M255 216L253 315M255 216L256 207M253 315L256 207' stroke='%236fa8b8' stroke-opacity='.17' fill='none'/><path d='M543 448h.1M1109 373h.1M609 470h.1M222 410h.1M756 634h.1M113 243h.1M109 648h.1M832 34h.1M1179 772h.1M785 492h.1M189 12h.1M634 48h.1M228 194h.1M36 371h.1M529 674h.1M623 512h.1M600 530h.1M549 223h.1M1197 797h.1M1008 566h.1M378 184h.1M347 56h.1M920 320h.1M1016 309h.1M1150 678h.1M1 168h.1M1092 376h.1M1176 318h.1M88 504h.1M934 216h.1M105 266h.1M1157 606h.1M142 197h.1M121 48h.1M956 142h.1M671 358h.1M229 586h.1M157 515h.1M140 337h.1M255 216h.1M1165 643h.1M365 708h.1M253 315h.1M1025 513h.1M120 791h.1M256 207h.1' stroke='%23a8dce6' stroke-opacity='.5' stroke-width='4' stroke-linecap='round'/></svg>") center/cover}
#gateov .gw{position:relative;min-height:100%;box-sizing:border-box;display:grid;grid-template-columns:1fr auto 1fr;gap:clamp(20px,5vw,80px);align-items:center;padding:18px}
#gateov .gc{display:flex;flex-direction:column;gap:clamp(8px,2vh,20px);align-items:center}
#gateov .gc.l{justify-self:end}#gateov .gc.r{justify-self:start}
#gateov .gi{width:150px;text-align:center;font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;line-height:1.25}
#gateov .gi img{display:block;width:clamp(70px,14vh,118px);height:clamp(70px,14vh,118px);margin:0 auto 4px;filter:drop-shadow(0 0 14px rgba(90,200,210,.28))}
#gateov .gp{width:330px;max-width:calc(100vw - 32px);filter:drop-shadow(0 0 22px rgba(80,205,210,.42)) drop-shadow(0 0 40px rgba(240,130,100,.18))}
#gateov .g1{padding:2px;background:linear-gradient(150deg,#ffd9b0,#e98a6a 14%,#4aa6ad 38%,#a8f0ee 52%,#2f7f8c 68%,#f0a27c 90%,#ffe2c4);clip-path:polygon(26px 0,calc(100% - 26px) 0,100% 26px,100% calc(100% - 26px),calc(100% - 26px) 100%,26px 100%,0 calc(100% - 26px),0 26px)}
#gateov .g2{padding:16px 24px 10px;text-align:center;background:linear-gradient(160deg,#2b2a33,#16323b 35%,#0f2530 70%,#2c2628);clip-path:polygon(25px 0,calc(100% - 25px) 0,100% 25px,100% calc(100% - 25px),calc(100% - 25px) 100%,25px 100%,0 calc(100% - 25px),0 25px)}
#gateov .gl{width:136px;height:136px;border-radius:30px;display:block;margin:0 auto 8px;box-shadow:0 6px 18px rgba(31,47,134,.32)}
#gateov .gn{font-size:19px;font-weight:700;letter-spacing:.02em}
#gateov h2{margin:8px 0 2px;font-size:22px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#fff}
#gateov p{margin:6px 0;font-size:14px;color:#d5e2e8}
#gateov .gd{position:relative;display:flex;justify-content:center;gap:10px;margin:12px 0 4px}
#gateov .gd i{width:46px;height:46px;box-sizing:border-box;border:1.5px solid rgba(200,225,232,.55);border-radius:10px;display:grid;place-items:center;font:700 22px/1 system-ui;font-style:normal;color:#fff;background:rgba(255,255,255,.05)}
#gateov .gd i.on{background:rgba(150,235,240,.14)!important;color:#fff!important;border-color:#fff;box-shadow:0 0 10px rgba(150,235,240,.6)}
#gateov .gd input{position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;border:0;padding:0;margin:0;caret-color:transparent}
#gateov .gk{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px auto 10px;max-width:230px}
#gateov .gk button{height:48px;font:600 21px/1 system-ui;color:#fff;background:rgba(255,255,255,.10);border:1px solid rgba(200,225,232,.28);border-radius:9px;margin:0;padding:0;touch-action:manipulation;cursor:pointer}
#gateov .gk button:active{background:rgba(150,235,240,.42)}
#gateov .gb{display:block;width:100%;min-height:46px;margin:8px 0;padding:8px 12px;box-sizing:border-box;font:700 16px/1.25 system-ui;border-radius:10px;cursor:pointer;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(200,225,232,.4)}
#gateov .gb.pr{background:linear-gradient(90deg,#c65a45,#2f7f8c);border-color:rgba(255,255,255,.55);letter-spacing:.06em}
#gateov button:focus-visible{outline:3px solid #a8f0ee;outline-offset:2px}#gateov button:disabled{opacity:.5}
#gateov #m{color:#ffb3a6;font-weight:600;min-height:18px;margin:4px 0}
#gateov input[type=date]{width:100%;box-sizing:border-box;padding:10px;font-size:16px;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(200,225,232,.45);border-radius:9px;margin:6px 0}
#gateov .gv{font-size:12px;color:#a9bcc5}
@media(max-width:820px){#gateov .gw{grid-template-columns:1fr;justify-items:center;align-content:center;gap:12px;padding:12px 8px}#gateov .gc{flex-direction:row;justify-content:center;align-items:flex-start;gap:4px;justify-self:center!important;width:100%;max-width:400px}#gateov .gi{flex:1 1 0;width:auto;min-width:0;font-size:9.5px;letter-spacing:0}#gateov .gi img{width:clamp(48px,9vh,74px);height:clamp(48px,9vh,74px)}#gateov .gl{width:94px;height:94px;border-radius:21px}#gateov .g2{padding:12px 22px 6px}}
@media(max-width:820px) and (max-height:760px){#gateov .gi img{width:44px;height:44px}#gateov .gk button{height:42px}#gateov .gl{width:72px;height:72px;border-radius:16px}}
@media(max-width:820px) and (max-height:640px){#gateov .gc.r{display:none}}`;
var gi=function(k,t){return'<div class="gi"><img src="icones/'+k+'.webp" alt="">'+t+'</div>'};
function show(html){if(!ov){var s=document.createElement("style");s.textContent=GCSS;ov=document.createElement("div");ov.id="gateov";ov.innerHTML='<div class="gw"><div class="gc l" aria-hidden="true">'+gi("ecuries","Écuries")+gi("cabinet","Planning du cabinet")+gi("patients","Humains et enfants")+gi("tournees","Tournées chevaux")+'</div><div class="gp"><div class="g1"><div class="g2"><img class="gl" src="icon-512.png" alt="Ostéo 360"><div id="gb"></div><p class="gv">Version '+VER+'</p></div></div></div><div class="gc r" aria-hidden="true">'+gi("chevaux","Chevaux")+gi("chien","Chiens")+gi("chat","Chats")+'</div></div>';ov.prepend(s);(document.body||document.documentElement).appendChild(ov)}
 ov.querySelector("#gb").innerHTML=html;ov.onkeydown=null;return ov}
var BS='class="gb"',BP='class="gb pr"',DS="";
/* quatre cases et un clavier ; vis = chiffres visibles (création du code) */
function pad(){return'<div class="gd"><i></i><i></i><i></i><i></i><input id="a" name="z'+Date.now()+'" type="text" inputmode="none" maxlength="4" autocomplete="off" data-lpignore="true" aria-label="Code à 4 chiffres"></div><p id="m" role="alert"></p><div class="gk">'+[1,2,3,4,5,6,7,8,9].map(function(n){return'<button type="button" data-n="'+n+'">'+n+'</button>'}).join("")+'<span></span><button type="button" data-n="0">0</button><button type="button" data-n="x" aria-label="Effacer">⌫</button></div>'}
/* fin = appelée toute seule dès le 4e chiffre (code existant seulement, jamais à la création) */
function padOn(vis,fin){var a=q("a"),tm=0,au=function(){clearTimeout(tm);if(fin&&a.value.length==4)tm=setTimeout(function(){if(a.isConnected&&a.value.length==4)fin()},150)},B=ov.querySelectorAll(".gd i"),dr=function(){a.value=a.value.replace(/\D/g,"").slice(0,4);B.forEach(function(b,i){b.textContent=i<a.value.length?(vis?a.value[i]:"●"):"";b.className=i==a.value.length?"on":""})};a.oninput=function(){msg("");dr();au()};
 ov.querySelector(".gk").onclick=function(e){var n=e.target.dataset&&e.target.dataset.n;if(!n)return;a.value=n=="x"?a.value.slice(0,-1):(a.value+n).slice(0,4);msg("");dr();au()};dr();a.focus({preventScroll:true})}
function q(id){return ov.querySelector("#"+id)}
function msg(t){q("m").textContent=t}
/* essais de code : comptés sur l'appareil, même si on ferme l'appli. 5 erreurs = 30 s, puis 5 min, puis 30 min à chaque nouvelle série */
window.__try={get:function(k){try{var o=JSON.parse(localStorage.getItem("try_"+k)||"{}");return o.at&&Date.now()-o.at>864e5?{}:o}catch(e){return{}}},set:function(k,o){try{localStorage.setItem("try_"+k,JSON.stringify(o))}catch(e){}},
 bad:function(k){var o=this.get(k),n=(o.n||0)+1,w=n%5?0:n<10?3e4:n<15?3e5:18e5;this.set(k,{n:n,at:Date.now(),u:w?Date.now()+w:0});return w},until:function(k){var u=this.get(k).u||0;return u-Date.now()>18e5?0:u},ok:function(k){try{localStorage.removeItem("try_"+k)}catch(e){}},txt:function(w){return w<6e4?Math.ceil(w/1000)+" secondes":Math.ceil(w/6e4)+" minutes"}};
var lock=0;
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
/* code de secours : 20 caractères au hasard (sans 0, O, 1, I, L, qui se confondent) */
var RA="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
window.__rec={gen:function(){var o="";while(o.length<20){var x=rnd(1)[0];if(x<248)o+=RA[x%31]}return o.match(/.{4}/g).join("-")},norm:function(t){return String(t||"").toUpperCase().replace(/[^A-Z0-9]/g,"")},hash:function(t){return sha("rec:"+window.__rec.norm(t))}};
function showRec(c){return new Promise(function(res){show('<h2>Ton code de secours</h2><p>Il te servira si tu oublies tes 4 chiffres.</p><p id="rkc" style="font:700 19px/1.6 ui-monospace,Consolas,monospace;letter-spacing:1px;user-select:text"></p><p><b>✍ Écris-le sur papier</b> et range-le. Il ne sera plus affiché.</p><p><label style="display:inline-flex;gap:8px;align-items:center"><input id="rk" type="checkbox" style="width:20px;height:20px"> Je l’ai écrit sur papier</label></p><p id="m" role="alert"></p><button id="ok" '+BP+'>CONTINUER</button><button id="rkn" '+BS+' style="font-size:13px;font-weight:500">J’en ai déjà un, d’un autre appareil</button>');q("rkn").onclick=function(){res(false)};q("rkc").textContent=c;q("ok").onclick=function(){q("rk").checked?res(true):msg("Écris-le d’abord, puis coche la case.")}})}
function askRec(){return new Promise(function(res){show('<h2>Code oublié</h2><p>Tape ton code de secours, celui que tu as écrit sur papier.</p><input id="rc" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" aria-label="Code de secours" style="width:100%;box-sizing:border-box;font-size:16px;min-height:46px;padding:8px;border-radius:9px;border:1px solid #8fb3cc;text-transform:uppercase;text-align:center"><p id="m" role="alert"></p><button id="ok" '+BP+'>Valider</button><button id="no" '+BS+'>Retour</button>');q("rc").focus();var go=function(){window.__rec.norm(q("rc").value).length==20?res(q("rc").value):msg("Il y a 20 lettres et chiffres.")};q("ok").onclick=go;ov.onkeydown=function(e){if(e.key=="Enter"&&e.target.tagName!="BUTTON")go()};q("no").onclick=function(){res(null)}})}
/* opts : create = nouveau code (tapé une seule fois, chiffres visibles) ; date = question de secours ; err = message ; forgot = bouton « Code oublié ? » (après une erreur) */
function ask(title,opts){return new Promise(function(res){opts=opts||{};var f=!opts.create&&FP.has(),act=!opts.create&&FP.ok&&!f;
 show('<h2>'+title+'</h2>'+(f?'<button id="fp" '+BP+'>👆 Ouvrir avec mon empreinte</button><p>ou tape ton code</p>':"<p>"+(opts.create?"Choisis 4 chiffres faciles à retenir":"Saisis ton code d’accès")+"</p>")+pad()+(opts.date?'<p style="font-size:13px">Pour retrouver ton code si tu l’oublies : date de naissance de ton fils (ou une autre date que tu retiendras)</p><input id="d" type="date" aria-label="Date de secours">':"")+'<button id="ok" '+BP+'>VALIDER</button>'+(f?'<button id="fx" '+BS+' style="font-size:13px;font-weight:500">On me demande un code PIN : retirer l’empreinte ici</button>':"")+(act?'<p><label style="display:inline-flex;gap:8px;align-items:center"><input id="fa" type="checkbox" style="width:20px;height:20px"> 👆 Activer mon empreinte (à cocher avant le code)</label></p>':"")+(opts.forgot?'<button id="fg" '+BS+'>Code oublié ?</button>':""));padOn(opts.create,opts.create?null:function(){q("ok").click()});
  if(opts.err)msg(opts.err);
  var go=function(){var a=q("a").value;if(!/^\d{4}$/.test(a)){msg("Le code comporte 4 chiffres.");return}if(opts.date&&!q("d").value){msg("Indique la date de naissance.");return}res({p:a,d:opts.date?q("d").value:"",f:!!(q("fa")&&q("fa").checked)})};
  q("ok").onclick=go;ov.onkeydown=function(e){if(e.key=="Enter"&&e.target.tagName!="BUTTON")go()};var fg=q("fg");if(fg)fg.onclick=function(){res("forgot")};
  var fx=q("fx");if(fx)fx.onclick=function(){FP.del();["fp","fx"].forEach(function(i){q(i).remove()});msg("Empreinte retirée de cet appareil. Tape ton code.");q("a").focus()};var b=q("fp");if(b)b.onclick=function(){b.disabled=true;msg("");FP.check().then(function(k){if(k)res("fp");else{b.disabled=false;if(!FP.has()){["fp","fx"].forEach(function(i){var e=q(i);if(e)e.remove()})}msg(FP.why||"Empreinte non reconnue. Réessaie, ou tape ton code.")}})}})}
/* après un bon code : proposer l'empreinte (une fois), ou l'activer si la case est cochée */
function offerFp(want){return new Promise(function(res){var no;try{no=localStorage.getItem("fpNo")=="1"}catch(e){}if(!FP.ok||FP.has()||(no&&!want)){res();return}
 show('<h2>👆 Ton empreinte</h2><p>La prochaine fois, veux-tu ouvrir l’appli avec l’empreinte déjà enregistrée sur cet appareil ?</p><p style="font-size:13px">⚠ Si l’appareil te demande un <b>code PIN</b> au lieu du doigt, il n’a pas d’empreinte : annule et touche « Non ».</p><p style="font-size:13px">Ton code marchera toujours.</p><p id="m"></p><button id="ok" '+BP+'>Oui, activer</button><button id="no" '+BS+'>Non</button>');
 q("ok").onclick=function(){q("ok").disabled=true;msg("");FP.add().then(function(){res()},function(){q("ok").disabled=false;msg("L’empreinte n’a pas été activée. Réessaie, ou touche Non.")})};
 q("no").onclick=function(){try{localStorage.setItem("fpNo","1")}catch(e){}res()}})}
function askSec(t){return new Promise(function(res){show('<h2>Code oublié</h2><p id="qt"></p>'+pad()+'<button id="ok" '+BP+'>VALIDER</button><button id="no" '+BS+'>Retour</button>');padOn(0,function(){q("ok").click()});q("qt").textContent=t;ov.onkeydown=function(e){if(e.key=="Enter"&&e.target.tagName!="BUTTON")q("ok").click()};q("ok").onclick=function(){/^\d{4}$/.test(q("a").value)?res(q("a").value):msg("La réponse comporte 4 chiffres.")};q("no").onclick=function(){res(null)}})}
function askDate(){return new Promise(function(res){show('<h2>Code oublié</h2><p>Date de naissance de ton fils (ou la date que tu avais choisie)</p><input id="d" type="date" '+DS+'><p id="m"></p><button id="ok" '+BP+'>Valider</button><button id="no" '+BS+'>Retour</button>');q("ok").onclick=function(){q("d").value?res(q("d").value):msg("Choisis une date.")};q("no").onclick=function(){res(null)}})}
/* appareil neuf : d'abord le compte Google, pour retrouver fiches et réglages. Rien n'est téléchargé avant que le code de l'appareil soit créé */
function neuf(){return new Promise(function(res){show('<h2>Bienvenue</h2><p>Tu utilises déjà Ostéo 360 sur un autre appareil ?</p><button id="gg" '+BP+'>☁ Me connecter avec mon compte Google (Gmail)</button><p style="font-size:13px">Tes fiches, ton planning et tes réglages reviennent tout seuls. Choisis le même compte que sur tes autres appareils.</p><p id="m" role="alert"></p><button id="neuf" '+BS+'>C’est ma première installation</button>');
 try{window.__driveLogin&&navigator.onLine&&window.__driveLogin.pret().catch(function(){})}catch(e){}
 q("neuf").onclick=function(){res(false)};var b=q("gg");b.onclick=function(){if(!navigator.onLine){msg("Il faut internet pour retrouver tes fiches. Connecte cet appareil au wifi, puis recommence.");return}if(!window.__driveLogin){msg("Google n’est pas disponible ici.");return}
  b.disabled=true;msg("Choisis ton compte dans la fenêtre de Google…");window.__driveLogin().then(function(){res(true)},function(e){b.disabled=false;var t=String(e&&e.message||e);msg(/popup_closed|access_denied|annul/.test(t)?"La fenêtre de Google a été fermée. Touche encore le bouton.":/popup_failed/.test(t)?"Le navigateur a bloqué la fenêtre de Google. Touche encore le bouton et autorise-la.":"Connexion non faite : "+t)})}})}
async function gate(){
 await FP.init();
 var cur=await db.doc("cfg/applock").get(),dat=cur.exists?cur.data():null,err="";
 if(!dat&&await neuf()){window.__neufG=1;var r0=await ask("Crée le code de cet appareil",{create:1});await db.doc("cfg/applock").set({h:await sha(r0.p)});await offerFp();return}
 if(!dat){var r=await ask("Crée ton code à 4 chiffres",{create:1}),rc=window.__rec.gen(),kr=await showRec(rc),al={h:await sha(r.p)};if(kr)al.rh=await window.__rec.hash(rc);await db.doc("cfg/applock").set(al);await offerFp();return}
 for(;;){
  lock=window.__try.until("e");if(Date.now()<lock){show('<p>Trop d’essais. Réessaie dans <b id="gw"></b>.</p>');await new Promise(function(r){var f=function(){var d=lock-Date.now(),e=q("gw");if(d<=0)return r();if(e)e.textContent=window.__try.txt(d);setTimeout(f,Math.min(1000,d))};f()});err="";continue}
  var r=await ask("Code d’entrée",{forgot:!!err,err:err});
  if(r=="fp")return;
  if(r=="forgot"){var P=null;try{var ps=await db.doc("prats/p0").get();P=ps.exists?ps.data():null}catch(e){}
   /* code de secours : celui de cet appareil ou du titulaire ; sur l'appareil d'un collègue, le sien aussi. La date de naissance ne sert que si aucun n'existe encore */
   var RH=[dat.rh,P&&P.rh];if(window.__devCol())try{(await allRaw()).forEach(function(x){if(x.c=="prats"&&x.d&&!x.del)RH.push(x.d.rh)})}catch(e){}RH=RH.filter(Boolean);
   if(RH.length){var z=await askRec();if(!z)continue;if(RH.indexOf(await window.__rec.hash(z))<0){err="Ce n’est pas le bon code de secours.";window.__try.bad("e");continue}var n2=await ask("Nouveau code à 4 chiffres",{create:1});dat.h=await sha(n2.p);await db.doc("cfg/applock").set(dat);return}
   if(!(P&&P.sh)&&!dat.q){err="Pas de code de secours sur cet appareil. Réessaie ton code.";continue}
   var d=P&&P.sh?await askSec(P.sq):await askDate();if(!d)continue;if(P&&P.sh?await sha("sq:p0:"+d)!==P.sh:await sha("dn:"+d)!==dat.q){err="Ce n’est pas la bonne réponse.";window.__try.bad("e");continue}
   var n=await ask("Nouveau code à 4 chiffres",{create:1});dat.h=await sha(n.p);await db.doc("cfg/applock").set(dat);return}
  if(await sha(r.p)===dat.h){await offerFp(r.f);return}
  err="Code incorrect.";window.__try.bad("e");window.__jr&&window.__jr("c")}}
var released=false;
window.__appReady=new Promise(function(ok){window.__appReadyOk=ok});
var gating=false;
function start(){if(gating)return;gating=true;ov=null;
 var st=document.createElement("style");st.id="gatecss";st.textContent="body>*:not(#gatecover):not(#gateov):not(#ouvre){visibility:hidden}";document.head.appendChild(st);
 var cv=document.createElement("div");cv.id="gatecover";cv.style.cssText="position:fixed;inset:0;background:#fff;z-index:9998";document.body.appendChild(cv);
 gate().then(function(){window.__try.ok("e");released=true;gating=false;if(ov)ov.remove();cv.remove();st.remove();window.__appReadyOk();
 /* demande au navigateur de ne pas effacer les fiches tout seul quand la mémoire manque */
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persisted().then(function(k){return k||navigator.storage.persist()}).catch(function(){})}catch(e){}}).catch(function(e){show('<p>Stockage local indisponible sur ce navigateur.</p>')})}
/* bandeau « nouvelle version » : compare le numéro en ligne à celui de l'appli ouverte */
function verCheck(){if(!navigator.onLine||document.getElementById("newver"))return;fetch("sw.js?v="+Date.now(),{cache:"no-store"}).then(function(r){return r.ok?r.text():""}).then(function(t){var m=t.match(/osteo-v(\d+)/);if(!m||+m[1]<=+VER||document.getElementById("newver"))return;
 var b=document.createElement("button");b.id="newver";b.type="button";b.textContent="🔄 Nouvelle version "+m[1]+" : touche ici pour mettre à jour";b.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:9000;width:max-content;max-width:calc(100vw - 24px);background:#1d4d3c;color:#fff;border:0;border-radius:12px;padding:10px 14px;font-size:14px;font-weight:600;box-shadow:0 3px 12px rgba(0,0,0,.35)";
 b.onclick=function(){b.disabled=true;b.textContent="Mise à jour…";try{document.activeElement&&document.activeElement.blur()}catch(e){}var go=function(){location.reload()},W=navigator.serviceWorker;if(!W||!W.controller||window.__majLa){go();return}
  window.__majOk=1;W.getRegistration().then(function(r){if(r)return r.update().then(function(){if(!r.installing&&!r.waiting)go()})}).catch(function(){});setTimeout(function(){b.disabled=false;b.textContent="Le réseau est trop faible pour la mise à jour. L’appli continue de marcher. Touche pour réessayer."},60000)};
 document.body.appendChild(b)}).catch(function(){})}
setTimeout(verCheck,8000);setInterval(verCheck,3e5);document.addEventListener("visibilitychange",function(){if(document.visibilityState=="visible")setTimeout(verCheck,1500)});
/* nouvelle version arrivée en entier : on l'ouvre tout de suite si le code n'est pas encore tapé, ou si on l'a demandée */
if("serviceWorker"in navigator&&navigator.serviceWorker.controller){var rch=0;navigator.serviceWorker.addEventListener("controllerchange",function(){window.__majLa=1;if(!rch&&(window.__majOk||!released)){rch=1;location.reload()}})}
if("serviceWorker"in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
/* appli laissée de côté plus de 2 minutes : on redemande le code au retour (rien de ce qui est saisi n'est perdu) */
window.__lock=function(){if(!released||gating)return;try{window.__relock&&window.__relock()}catch(e){}start()};
var away=0;document.addEventListener("visibilitychange",function(){if(document.visibilityState=="hidden"){away=Date.now();return}if(away&&released&&!gating&&Date.now()-away>12e4){try{window.__relock&&window.__relock()}catch(e){}start()}away=0});
if(document.readyState=="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
