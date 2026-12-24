/* Easy Digital App : page d'accueil avec dessins (faits pour l'appli) et bandeau du haut.
   Les anciens boutons restent dans la page, cachés : un dessin touche le bouton d'origine, donc codes et droits ne changent pas. */
(function(){
"use strict";
const $q=s=>document.querySelector(s),svg=k=>'<img class="bz" src="icones/'+k+'.webp" alt="" draggable="false">';
const HOME=[["patients","Patients","v"],["chiens","Chiens et chats",'[data-top="chien"]'],["chevaux","Chevaux","v"],["agenda","Agenda","v"],["compta","Comptabilité","v"],["memo","À faire","#memob"],["reglages","Réglages","#gear"]];
const SUB={patients:["Patients",[["adulte","Ostéo humaine",'[data-top="humain"]','[data-hsub="adulte"]'],["enfant","Pédiatrique",'[data-top="humain"]','[data-hsub="ped"]']]],
 chevaux:["Chevaux",[["chevaux","Chevaux",'[data-top="cheval"]','[data-sub="horse"]'],["clients","Clients",'[data-top="cheval"]','[data-sub="client"]'],["ecuries","Écuries",'[data-top="cheval"]','[data-sub="ecurie"]']]],
 agenda:["Agenda",[["cabinet","Planning du cabinet",'#finnav [data-fin="agenda"]'],["tournees","Tournées chevaux",'#finnav [data-fin="agenda"]'],["gustave","Gustave ↗",""]]],
 compta:["Comptabilité",[["impayes","Impayés",'#finnav [data-fin="pay"]'],["recettes","Recettes",'#finnav [data-fin="rec"]'],["math","MATH®",'#finnav [data-fin="math"]']]]};
const css=document.createElement("style");css.textContent=`
#top,#finnav{display:none!important}
#hb{height:86px;box-sizing:border-box;display:flex;align-items:center;gap:6px 14px;padding:6px 16px;color:#fff;background:linear-gradient(180deg,#3a6dbb,#234a8a)}
#hblogo{display:flex;align-items:center;gap:10px;background:none;border:0;color:#fff;padding:4px 6px;text-align:left;flex:none}#hblogo img{width:58px;height:58px;border-radius:50%;background:#fff;padding:3px;box-sizing:border-box}#hblogo b{display:block;font-size:19px;line-height:1.15}#hblogo small{font-size:12.5px;opacity:.92}
#hbn{display:flex;gap:2px;margin-left:auto;overflow-x:auto;scrollbar-width:none}#hbn::-webkit-scrollbar{display:none}.hbi{background:none;border:0;color:#fff;border-radius:10px;padding:3px 9px;text-align:center;font-size:12.5px;white-space:nowrap;position:relative;flex:none}.hbi svg{display:block;width:50px;height:50px;margin:0 auto;transition:transform .15s}.hbi:hover svg{transform:scale(1.12)}.hbi.on{background:rgba(255,255,255,.2)!important;font-weight:700}
.hbg{position:absolute;top:0;right:8px;background:#d6303f;color:#fff;border-radius:10px;min-width:18px;height:18px;line-height:18px;font-size:11.5px;font-weight:700;padding:0 4px;box-sizing:border-box}
body.hbon>.app{height:calc(100% - 86px)}body.pdfmode #hb,body.focus #hb{display:none}body.focus.hbon>.app{height:100%}
body.home>.app{display:none!important}#home{display:none}body.home #home{display:block;height:calc(100% - 86px);overflow:auto;background:linear-gradient(180deg,#e6effb,var(--bg) 420px);box-sizing:border-box;padding:18px 20px 90px}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) body.home #home{background:linear-gradient(180deg,#22334f,var(--bg) 420px)}}
.hin{max-width:1080px;margin:0 auto}.hhd{display:flex;align-items:center;gap:12px;margin:0 0 6px}#home .hhd h1{margin:0;font-size:24px;color:var(--k-nav)}#home .hhd button{background:var(--k-bar);color:#fff;border:0;min-width:48px;min-height:44px;font-size:17px}
.hgrid{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin:6px 0 18px}.hti{background:none;border:0;padding:6px;width:136px;text-align:center;position:relative;color:var(--tx);font-size:16px;font-weight:600;border-radius:16px}.hti svg{display:block;width:100%;height:auto;transition:transform .16s}.hti:hover svg,.hti:focus-visible svg{transform:translateY(-4px) scale(1.05)}.hti:active svg{transform:scale(.95)}.hti .hbg{top:6px;right:14px;min-width:24px;height:24px;line-height:24px;font-size:14px}
.hsub{min-height:46vh;align-items:center;gap:20px 40px;border-radius:22px;padding:26px 14px;margin-top:12px;background:linear-gradient(180deg,#d3e4fa,#eef5ff)}.hsub .hti{width:min(250px,42vw);font-size:20px;color:#1b2733}
.hcs{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}.hc{background:var(--card);border:1px solid var(--k-lbd);border-radius:14px;overflow:hidden}.hc h2{margin:0;font-size:15.5px;background:var(--k-l2);color:var(--k-ltx);padding:9px 12px}.hc>div,.hc>p{padding:9px 12px;margin:0;border-top:1px solid var(--k-lbd)}.hrv{display:flex;gap:10px;align-items:baseline;width:100%;border:0;border-top:1px solid var(--k-lbd);border-radius:0;background:var(--k-l1);color:var(--k-ltx);text-align:left;padding:9px 12px;min-height:42px}.hrv.alt{background:var(--k-l2)}.hrv.nx{background:var(--k-sel);font-weight:700}.hrv b{flex:none;width:52px}.hrv span{flex:1;min-width:0;overflow-wrap:anywhere}.hrv small{flex:none;opacity:.8}.hal{color:var(--k-red);font-weight:600}
@media(max-width:760px){#hb{height:auto;flex-wrap:nowrap;padding:5px 8px;gap:6px}#hblogo{padding:2px}#hblogo img{width:46px;height:46px}body:not(.home) #hblogo span{display:none}body.home #hbn{display:none}.hbi{padding:2px 6px;font-size:11px}.hbi svg{width:40px;height:40px}#hbn{margin-left:0}
body.ficheopen #hb,body.agedit #hb{display:none}body.hbon>.app{height:auto}body.home #home{height:auto;min-height:calc(100% - 60px);padding:12px 10px 90px}.hti{width:30%;max-width:130px;font-size:14px;padding:4px 2px}.hgrid{gap:4px 6px}.hsub{gap:16px;min-height:0}.hsub .hti{font-size:17px}#home .hhd h1{font-size:20px}}`;css.textContent+=`.hti img.bz{display:block;width:100%;height:auto;aspect-ratio:1;transition:transform .16s;filter:drop-shadow(0 5px 5px rgba(20,35,70,.25))}.hti:hover img.bz,.hti:focus-visible img.bz{transform:translateY(-4px) scale(1.05)}.hti:active img.bz{transform:scale(.95)}.hbi img.bz{display:block;width:50px;height:50px;margin:0 auto;transition:transform .15s}.hbi:hover img.bz{transform:scale(1.12)}@media(max-width:760px){.hbi img.bz{width:40px;height:40px}}#home .hti{padding:12px 8px}.hgrid{align-items:flex-start!important}.hsub{align-content:center}`;document.head.append(css);
let V="",WANT=0;
const wk=d=>{const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));t.setUTCDate(t.getUTCDate()+4-(t.getUTCDay()||7));return Math.ceil(((t-Date.UTC(t.getUTCFullYear(),0,1))/864e5+1)/7)};
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1),dt=()=>cap1(new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}));
/* un dessin n'apparaît que si le bouton d'origine est permis (métiers activés, praticien) */
const allowed=s=>{if(!s||s[0]!="["&&s[0]!="#")return true;const e=$q(s);return!!e&&getComputedStyle(e).display!="none"};
const kids=k=>SUB[k][1].filter(z=>allowed(z[2])&&(!z[3]||allowed(z[3]))&&!(z[0]=="tournees"&&(PR!="p0"||document.body.classList.contains("no-cheval")))&&!(z[0]=="cabinet"&&document.body.classList.contains("no-cab")));
const shown=()=>HOME.filter(z=>z[2]=="v"?kids(z[0]).length:allowed(z[2]));
function cnt(k){try{if(k=="memo")return MEMO.filter(m=>!m.done).length;if(k=="impayes"||k=="compta")return unpaid().length+unpaidOther().length;if(k=="agenda"||k=="cabinet")return window.__cab?window.__cab.tom().length:0;if(k=="reglages"){let s=null;try{s=document.querySelector("#gear .mnd")}catch(e){}return s?"!":0}}catch(e){}return 0}
const badge=k=>{const n=cnt(k);return n?'<span class="hbg">'+n+"</span>":""};
const tile=z=>'<button type="button" class="hti" data-h="'+z[0]+'">'+svg(z[0])+badge(z[0])+esc(z[1])+"</button>";
const B=document.createElement("div");B.id="hb";B.className="np";const H=document.createElement("div");H.id="home";H.className="np";document.body.prepend(B,H);document.body.classList.add("hbon");
function where(){if(document.body.classList.contains("home"))return V;if(fin=="agenda")return"agenda";if(fin)return"compta";return sec=="chien"?"chiens":sec=="cheval"?"chevaux":"patients"}
let BS="";function bar(){const w=where(),k=w+"|"+shown().map(z=>z[0]+cnt(z[0])).join()+dt();if(k==BS)return;BS=k;B.innerHTML='<button type="button" id="hblogo" data-h="home" title="Accueil" aria-label="Accueil Easy Digital App"><img src="icon-192.png" alt=""><span><b>Easy Digital App</b><small>'+dt()+" · semaine "+wk(new Date())+'</small></span></button><div id="hbn">'+shown().map(z=>'<button type="button" class="hbi'+(z[0]==w?" on":"")+'" data-h="'+z[0]+'">'+svg(z[0])+badge(z[0])+esc(z[1])+"</button>").join("")+"</div>"}
function days(){const t=today(),m=t.slice(0,7);let a=0,b=0;Object.keys(D).forEach(k=>D[k].forEach(d=>(d.consults||[]).forEach(c=>{if(!c.date||!mineC(c))return;if(c.date==t)a++;if(c.date.slice(0,7)==m&&c.date<=t)b++})));return[a,b]}
function cards(){const L=window.__cab?window.__cab.day(today()):[],n=new Date(),nm=n.getHours()*60+n.getMinutes(),nx=L.find(x=>x.m+x.dur>nm&&x.st!="absent"&&x.st!="annule"&&x.st!="venu"),T=window.__cab?window.__cab.tom().length:0,P=MEMO.filter(m=>!m.done);let bk=0,gd=false;try{bk=+localStorage.getItem("lastBk")||0;gd=localStorage.getItem("gd_on")=="1"}catch(e){}const ag=bk?Math.floor((Date.now()-bk)/864e5):-1,[a,b]=days();
 return'<div class="hcs"><section class="hc"><h2>🗓 Ma journée au cabinet</h2>'+(L.length?L.map((x,i)=>'<button type="button" class="hrv'+(x==nx?" nx":i%2?" alt":"")+'" data-hap="'+esc(x.id)+'"><b>'+esc(x.h)+"</b><span>"+esc(x.n)+(x==nx?" · prochain":"")+(x.st=="venu"?" ✔":x.st=="absent"?" 🚫 pas venu":x.st=="annule"?" ✖ annulé":"")+"</span><small>"+esc(x.pr)+"</small></button>").join(""):"<p>Aucun rendez-vous aujourd’hui.</p>")+'<button type="button" class="hrv" data-hnew="1"><span>➕ Donner un rendez-vous</span></button></section>'
 +'<section class="hc"><h2>📝 À faire</h2>'+(T?'<button type="button" class="hrv nx" data-h="cabinet"><span>🔔 '+T+" rappel"+(T>1?"s":"")+" SMS à envoyer pour demain</span></button>":"")+(P.length?P.slice(0,6).map((m,i)=>'<button type="button" class="hrv'+(i%2?" alt":"")+'" data-h="memo"><span>'+esc(m.t)+"</span></button>").join(""):T?"":"<p>Rien en attente.</p>")+"</section>"
 +'<section class="hc"><h2>📊 Mon activité</h2><div><b>'+a+"</b> séance"+(a>1?"s":"")+" notée"+(a>1?"s":"")+" aujourd’hui<br><b>"+b+"</b> ce mois-ci</div>"+(gd?"<p>☁ Google Drive est relié.</p>":ag<0||ag>30?'<button type="button" class="hrv" data-hsave="1"><span class="hal">⚠ '+(ag<0?"Aucune sauvegarde faite sur cet appareil":"Dernière sauvegarde il y a "+ag+" jours")+" : touche ici</span></button>":"<p>💾 Sauvegarde faite "+(ag?"il y a "+ag+" jour"+(ag>1?"s":""):"aujourd’hui")+"</p>")+"</section></div>"}
function draw(){if(!document.body.classList.contains("home"))return;if(V&&SUB[V])H.innerHTML='<div class="hin"><div class="hhd"><button type="button" data-h="home" aria-label="Retour à l’accueil">◀</button><h1>'+SUB[V][0]+'</h1></div><div class="hgrid hsub">'+kids(V).map(tile).join("")+'</div><div class="hhd"><button type="button" data-h="home" aria-label="Retour à l’accueil">◀</button></div></div>';
 else{const p=prCur()||{};H.innerHTML='<div class="hin"><div class="hhd"><button type="button" id="hav" title="'+(prAct().length>1?"Changer de praticien":"Ma fiche praticien")+'" aria-label="'+(prAct().length>1?"Changer de praticien":"Ma fiche praticien")+'" style="border:0!important;background:none!important;padding:0!important;border-radius:50%;flex:none;line-height:0;box-shadow:none">'+prAv(p,56)+'</button><h1>Bonjour'+(p.pre?" "+esc(p.pre):"")+'</h1></div><div class="hgrid">'+shown().map(tile).join("")+"</div>"+cards()+"</div>"}}
function open(v){V=v||"";WANT=0;document.body.classList.add("home");try{sgHide()}catch(e){}draw();bar();H.scrollTop=0;window.scrollTo(0,0)}
function close(){WANT=0;if(document.body.classList.contains("home")){document.body.classList.remove("home");window.scrollTo(0,0)}BS="";bar()}
const tap=s=>{const e=$q(s);if(e)e.click()};
function run(z){/* réglages et mémos s'ouvrent par-dessus ; le reste quitte l'accueil quand la page demandée s'affiche (après le code si besoin) */
 if(z[0]=="reglages"){if(document.body.classList.contains("home"))close();window.__menuUser=1;tap("#gear");return}
 if(z[0]=="memo"){tap("#memob");return}
 if(z[0]=="gustave"){/* simple lien : le code se tape sur le site de Gustave, l'appli ne le voit pas */window.open("https://www.gustave.app/","_blank","noopener");return}
 if(z[0]=="cabinet"||z[0]=="tournees"){window.__agTab&&window.__agTab(z[0]=="cabinet"?"c":"h");CW=z[0]=="cabinet"?Date.now():0;if(fin=="agenda"){fin=""}}
 if(/data-fin/.test(z[2])){WANT=Date.now();const was=fin,want=/"(\w+)"\]$/.exec(z[2])[1];tap(z[2]);if(was==want&&fin==want)setTimeout(()=>{if(fin==want)close()},60);return}
 tap(z[2]);if(z[3])tap(z[3]);close()}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-h]:not([data-rz]),[data-hap],[data-hnew],[data-hsave]");if(!t||!(t.closest("#hb")||t.closest("#home")))return;e.preventDefault();
 if(t.dataset.hsave){close();window.__menuUser=1;tap("#gear");window.__menu&&window.__menu("save");return}
 if(t.dataset.hap||t.dataset.hnew){/* le planning s'ouvre sur ce rendez-vous (détails), ou sur un nouveau */if(window.__cab)t.dataset.hap?window.__cab.show(t.dataset.hap):window.__cab.add();run(SUB.agenda[1][0]);return}
 const k=t.dataset.h;if(k=="home"){open("");return}
 const sub=t.closest(".hsub")&&V&&SUB[V][1].find(z=>z[0]==k);if(sub){run(sub);return}
 if(k=="cabinet"){run(SUB.agenda[1][0]);return}const z=HOME.find(x=>x[0]==k);if(!z)return;if(z[2]=="v"){const K=kids(k);K.length==1?run(K[0]):open(k);return}run(z)});
/* CW : sur téléphone, le dessin « Planning du cabinet » montre tout de suite le planning, sans passer par la liste */
let CW=0;
const RM0=window.renderMain;window.renderMain=function(){const r=RM0.apply(this,arguments);try{if(CW&&fin=="agenda"){if(Date.now()-CW<8000&&window.__agTab()=="c"&&window._agToMain)window._agToMain();CW=0}}catch(e){}try{if(WANT&&fin&&Date.now()-WANT<12e4)close();else bar()}catch(e){}return r};
const RL0=window.renderList;window.renderList=function(){const r=RL0.apply(this,arguments);try{clearTimeout(RL0.t);RL0.t=setTimeout(()=>{draw();bar()},120)}catch(e){}return r};
setInterval(()=>{if(document.visibilityState=="visible"){draw();bar()}},6e4);
/* tâches : l'accueil suit tout de suite chaque changement */
const MB0=window.memoBadge;window.memoBadge=function(){const r=MB0.apply(this,arguments);try{draw();BS="";bar()}catch(e){}return r};
/* photo du praticien à côté du bonjour : suit la fiche, et ouvre le choix du praticien (ou la fiche s'il est seul) */
const PC0=window.prChip;window.prChip=function(){const r=PC0.apply(this,arguments);try{draw()}catch(e){}return r};
document.addEventListener("click",e=>{if(!e.target.closest||!e.target.closest("#hav"))return;if(prAct().length>1)prGate(true);else prForm(prCur(),false,false)});
open("");
/* après l'ouverture (code, praticien), les données arrivent : on redessine */
[1500,4000].forEach(t=>setTimeout(()=>{draw();BS="";bar()},t));if(window.__appReady)window.__appReady.then(()=>setTimeout(()=>{draw();BS="";bar()},400));
})();
