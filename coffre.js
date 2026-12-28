/* Mot de passe du cabinet : tout ce que l'appli écrit dans Google Drive (fiches, réglages, photos, sauvegardes) est chiffré avant de partir.
   AES-GCM 256, clé tirée du mot de passe par PBKDF2 (600 000 tours). La clé, non exportable, reste sur l'appareil (base « osteo-coffre »).
   Le Drive ne contient que de quoi vérifier un mot de passe (sel + mot témoin chiffré), jamais le mot de passe. */
(function(){
"use strict";
const $=i=>document.getElementById(i),te=new TextEncoder(),td=new TextDecoder(),TAG="EDC1";
const b64=u=>{u=new Uint8Array(u);let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)},un64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)),rnd=n=>crypto.getRandomValues(new Uint8Array(n));
let S={kid:"",salt:null,key:null,chk:"",old:[]},REM=null,SEEN=false,POP=false,OPEN=null;
let dbp=null;const base=()=>dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open("osteo-coffre",1);r.onupgradeneeded=()=>r.result.createObjectStore("s");r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}));
const io=(m,f)=>base().then(d=>new Promise((ok,ko)=>{const t=d.transaction("s",m),r=f(t.objectStore("s"));t.oncomplete=()=>ok(r.result);t.onerror=()=>ko(t.error)}));
const ready=io("readonly",s=>s.get("cle")).then(v=>{if(v&&v.key)S=v}).catch(()=>{});
/* majuscules, accents et espaces ne comptent pas : le clavier d'un téléphone les change tout seul */
const norm=p=>String(p||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
async function mk(pw,salt){const k=await crypto.subtle.importKey("raw",te.encode(norm(pw)),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:600000},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
const aes=(aad,iv)=>({name:"AES-GCM",iv,additionalData:te.encode(aad||"")});
const enc=async(k,data,aad)=>{const iv=rnd(12);return[iv,new Uint8Array(await crypto.subtle.encrypt(aes(aad,iv),k,data))]};
const keyOf=kid=>kid==S.kid?S.key:((S.old||[]).find(o=>o.kid==kid)||{}).key;
/* une fiche : {e:1,k:clé,i:iv,z:contenu} ; le nom du fichier est lié au contenu, un fichier ne peut pas être mis à la place d'un autre */
async function seal(o,name){const[iv,z]=await enc(S.key,te.encode(JSON.stringify(o)),name);return{e:1,k:S.kid,i:b64(iv),z:b64(z)}}
async function open(o,name){if(!o||!o.e)return o;const k=keyOf(o.k);if(!k)return null;return JSON.parse(td.decode(await crypto.subtle.decrypt(aes(name,un64(o.i)),k,un64(o.z))))}
/* un fichier de sauvegarde : TAG + clé(8) + sel(16) + iv(12) + contenu */
async function sealB(blob){const[iv,z]=await enc(S.key,await blob.arrayBuffer(),TAG);return new Blob([TAG,S.kid,S.salt,iv,z],{type:"application/octet-stream"})}
const isB=u=>u.length>40&&td.decode(u.slice(0,4))==TAG;
async function openB(blob,pw){const u=new Uint8Array(await blob.arrayBuffer());if(!isB(u))return blob;let k=pw?await mk(pw,u.slice(12,28)):keyOf(td.decode(u.slice(4,12)));if(!k)throw new Error("mot de passe du cabinet nécessaire");return new Blob([await crypto.subtle.decrypt(aes(TAG,u.slice(28,40)),k,u.slice(40))])}
/* --- fichier témoin dans le Drive --- */
const props=()=>({cof:"1",kid:S.kid,s:b64(S.salt),c:S.chk}),NAME="Ne pas effacer - clé du cabinet.osteo";
async function good(R,pw){const k=await mk(pw,un64(R.s)),c=un64(R.c);try{return td.decode(await crypto.subtle.decrypt(aes(R.kid,c.slice(0,12)),k,c.slice(12)))=="osteo"?k:null}catch(e){return null}}
async function neu(pw){const salt=rnd(16),kid=Array.from(rnd(4)).map(x=>x.toString(16).padStart(2,"0")).join(""),key=await mk(pw,salt),[iv,z]=await enc(key,te.encode("osteo"),kid),c=new Uint8Array(iv.length+z.length);c.set(iv);c.set(z,12);return{kid,salt,key,chk:b64(c),old:(S.key?[{kid:S.kid,key:S.key}]:[]).concat(S.old||[]).slice(0,5)}}
const keep=async n=>{const o=S.salt;await io("readwrite",s=>s.put(n,"cle"));S=n;window.dispatchEvent(new CustomEvent("coffre",{detail:o}))};
const write=async(n,id)=>{const o=S;S=n;const p=props();S=o;await window.__gd.keyPut(p,NAME,id)};
/* appelé à chaque synchronisation, AVANT tout envoi. R = témoin trouvé dans le Drive ; any = il y a déjà des fiches chiffrées */
async function check(R,any,user){await ready;REM=R;SEEN=true;
 if(R&&R.kid==S.kid&&S.key)return true;
 if(!R&&S.key){await write(S,"");return true}
 if(!R&&!any)return false;
 if(!R)throw new Error("la clé du cabinet a été effacée du Drive : ouvre l’appli sur un appareil déjà réglé");
 if(user||!POP){POP=true;if(await ask("in"))return true}
 throw new Error("mot de passe du cabinet à taper")}
/* --- fenêtre --- */
const MOTS="abeille acajou agneau airelle amande ananas anchois argile arbre armoire atelier aurore avoine balcon balise ballon bambou banane bateau berger biscuit bocal bouleau boussole brioche brouette bruyere buisson cabane cactus caillou calebasse canard cannelle carafe carotte cascade castor cerise chalet chamois chardon chataigne chocolat cigale citron clairiere clocher colline comete compote coquelicot corail cordage coussin crayon crevette cuivre dauphin domino dune eclipse ecureuil epice erable escargot etable etoile falaise fanal farine fauteuil fenouil feuille figue flamant flocon fontaine fougere fraise framboise fregate gazelle genet girafe glacier goudron granit grenier grillon groseille guitare hamac haricot herisson hibou horloge hublot igloo iris jardin jasmin jonquille kayak laitue lanterne lavande lezard libellule lilas limace loutre lucarne lune luzerne mandarine marmite marmotte melon menthe merle meule mimosa miroir moineau moulin mouette muguet murier myrtille navet nectar noisette nuage olive orange orchidee origan ormeau oseille osier paille palmier panier papaye papillon parapluie pastel peluche pepite perdrix pinceau pirogue pivoine platane plume pollen pommier poterie prairie prunier puits radeau radis raisin renard ruche ruisseau sable safran sapin sardine savane sentier silex sirop soleil sorbet source tabouret tambour tartine teck tilleul tisane tomate torrent tortue tournesol trefle tulipe vallon vanille velours verger verveine violon voilier volcan wagon zebre".split(" ");
const propose=()=>{const r=crypto.getRandomValues(new Uint32Array(5));return[0,1,2,3].map(i=>MOTS[r[i]%MOTS.length]).join("-")+"-"+(10+r[4]%90)};
/* mode : "in" = taper celui qui existe ; "new" = le choisir ou le changer. Rend true si c'est fait */
function ask(mode){if(OPEN)return OPEN;OPEN=new Promise(res=>{const inn=mode=="in",chg=!inn&&!!S.key,o=document.createElement("div");o.id="cofbox";
 o.innerHTML='<div class="card"><h3 style="margin-top:0">🔑 Mot de passe du cabinet</h3>'+(inn?"<p>Les fiches rangées dans Google sont chiffrées. Tape le mot de passe <b>une seule fois</b> sur cet appareil.</p>":"<p>"+(chg?"Le nouveau mot de passe sera à taper une fois sur chaque appareil.":"Il chiffre tes fiches avant de les envoyer dans Google. Tu le taperas <b>une seule fois</b> sur chaque appareil.")+'</p><p>Garde celui que je te propose, ou écris le tien (12 caractères au moins). Ne reprends pas un mot de passe déjà utilisé ailleurs, comme celui de Kiné 4000.</p>')
 +'<input id="cofp" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" data-lpignore="true" aria-label="Mot de passe du cabinet">'+(inn?'<label class="cofl"><input type="checkbox" id="cofd"'+(window.__devCol()?" checked":"")+"> Cet appareil est à un collègue ou un remplaçant</label><p class=\"sm2\">Les chevaux, les écuries, les tournées et MATH® n’y seront pas copiés.</p>":'<button type="button" id="cofr">🎲 Un autre</button><p class="cofw">✍ <b>Écris-le sur papier</b>, dans un endroit fermé à clé. Je ne peux pas te le retrouver.</p><label class="cofl"><input type="checkbox" id="cofk"> Je l’ai noté sur papier</label>')
 +'<p id="cofm" role="alert"></p><button type="button" class="pri" id="cofy">'+(inn?"Ouvrir":"✔ Valider")+'</button> <button type="button" id="cofn">Plus tard</button></div>';document.body.append(o);
 const i=$("cofp"),m=$("cofm"),y=$("cofy"),end=v=>{o.remove();OPEN=null;res(v)};if(inn)i.focus();else{i.value=propose();$("cofr").onclick=()=>{i.value=propose()}}
 $("cofn").onclick=()=>end(false);i.onkeydown=e=>{if(e.key=="Enter")y.click()};
 y.onclick=async()=>{const v=i.value;m.textContent="";if(!inn&&norm(v).length<12){m.textContent="Il faut au moins 12 caractères.";return}if(!inn&&!$("cofk").checked){m.textContent="Écris-le d’abord sur papier, puis coche la case.";return}if(!norm(v)){m.textContent="Tape le mot de passe.";return}
  y.disabled=true;y.textContent="Un instant…";try{
   if(inn){let k=await good(REM,v);/* mot de passe changé entre-temps sur un autre appareil : on relit le témoin dans le Drive avant de refuser */if(!k){try{const g0=window.__gdst?window.__gdst():{},R=g0.on&&!g0.need&&await window.__gd.keyGet();if(R&&R.kid!=REM.kid){const k2=await good(R,v);REM=R;k=k2}}catch(z){}}if(!k){m.textContent="Ce n’est pas le bon mot de passe.";return}try{$("cofd").checked?localStorage.setItem("devCol","1"):!window.__devCol()&&localStorage.removeItem("devCol")}catch(z){}await keep({kid:REM.kid,salt:un64(REM.s),key:k,chk:REM.c,old:(S.key?[{kid:S.kid,key:S.key}]:[]).concat(S.old||[]).slice(0,5)});end(true);return}
   const gd=window.__gdst?window.__gdst():{};let id="";
   if(gd.on){if(gd.need)throw new Error("reconnecte d’abord Google Drive (Mes appareils)");const R=await window.__gd.keyGet();if(R&&R.kid!=S.kid){REM=R;end(false);setTimeout(()=>ask("in").then(k=>k&&go()),50);return}id=R?R.id:""}
   const n=await neu(v);if(gd.on)await write(n,id);await keep(n);end(true)}
  catch(e){m.textContent="Pas encore fait : "+(e&&e.message||e)+"."}finally{if(o.isConnected){y.disabled=false;y.textContent=inn?"Ouvrir":"✔ Valider"}}}});return OPEN}
const go=()=>{try{window.__driveConnect&&window.__gdst().on&&window.__driveConnect()}catch(e){}};
const st=document.createElement("style");st.textContent="#cofbox{position:fixed;inset:0;z-index:9990;background:#0009;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:14px}#cofbox .card{width:100%;max-width:440px;margin:auto}#cofbox input[type=text]{width:100%;box-sizing:border-box;font-size:18px;min-height:48px;margin:0 0 8px}#cofbox button{min-height:46px;font-size:16px;padding:8px 16px}#cofbox .cofw{background:#fff3cd;color:#664d03;border-radius:10px;padding:10px}.cofl{display:flex;gap:10px;align-items:center;font-size:16px;min-height:44px}.cofl input{width:22px;height:22px}#cofm{color:#c0392b;font-weight:600;min-height:20px}";document.head.append(st);
document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-cof]");if(!t)return;await ready;if(t.dataset.cof=="in"){if(REM&&await ask("in"))go();return}if(PR!="p0")return;if(S.key&&!await pinGate())return;if(await ask("new"))go()});
/* fiches en clair arrivées malgré le chiffrement */
document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-plain]");if(!t||PR!="p0")return;const L=window.__gdPlain.list(),o=document.createElement("div");o.id="cofbox";
 o.innerHTML='<div class="card"><h3 style="margin-top:0">⚠ '+L.length+" élément"+(L.length>1?"s":"")+' non chiffré'+(L.length>1?"s":"")+'</h3><p>Je ne les ai pas pris. C’est <b>normal</b> si tu viens de choisir le mot de passe du cabinet et que ton autre appareil n’a pas fini (attends « À jour » sur cet appareil), ou si un de tes appareils n’a pas la dernière version.</p><p>Sinon, <b>quelqu’un a peut-être écrit dans ton Google</b> : ne les accepte pas, et change le mot de passe de ton compte Google.</p><p id="cofm" role="status"></p><button type="button" class="pri" data-pn>Attendre</button> <button type="button" data-py>Ce sont les miens : les prendre</button></div>';document.body.append(o);
 o.onclick=async x=>{if(x.target.closest("[data-pn]")){o.remove();return}const y=x.target.closest("[data-py]");if(!y)return;if(!y.dataset.arm){y.dataset.arm=1;y.textContent="⚠ Confirmer";return}if(!await pinGate())return;y.disabled=true;o.querySelector("#cofm").textContent="Récupération…";await window.__gdPlain.ok();o.remove();try{window.__homeDraw()}catch(z){}}});
const locked=()=>SEEN&&!!REM&&REM.kid!=S.kid;
window.__cof={ready,check,seal,open,sealB,openB,isB,mk,ask,on:()=>!!S.key,kid:()=>S.kid,has:keyOf,key:()=>S.key?{key:S.key,salt:S.salt}:null,locked,
 line:()=>{const gd=window.__gdst?window.__gdst():{};if(!gd.on)return"";if(locked())return'<button type="button" class="hrv nx" data-cof="in"><span>🔑 Tape le mot de passe du cabinet pour recevoir tes fiches</span></button>';if(gd.pl&&PR=="p0")return'<button type="button" class="hrv nx" data-plain><span>⚠ '+gd.pl+' élément'+(gd.pl>1?'s':'')+' non chiffré'+(gd.pl>1?'s':'')+' dans Google : touche ici</span></button>';return S.key||PR!="p0"||!SEEN?"":'<button type="button" class="hrv nx" data-cof="new"><span>🔑 Choisis le mot de passe du cabinet : tes fiches seront chiffrées dans Google</span></button>'}};
})();
