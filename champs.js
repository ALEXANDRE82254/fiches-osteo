/* « Ce que je vois » : chaque praticien choisit ses types de fiches et les champs utiles. Rangé dans sa fiche praticien (p.voir = {clé:0}), donc le même sur tous ses appareils.
   Rien n'est effacé. Un champ masqué reste visible sur un patient chez qui il est déjà rempli. */
(function(){
"use strict";
const $=i=>document.getElementById(i),e2=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const L=[["Mes fiches",[["humain","👤 Adultes"],["ped","👶 Enfants"],["chien","🐕 Chiens et chats"],["cheval","🐴 Chevaux, écuries, tournées"]]],
["Dans la consultation",[["acu","🪡 Acupuncture (pouls, langue, docteur Thin, points)"],["dj","🦵 Test de Dejarnette"],["corps","🤲 Méthode C.O.R.P.S."],["mon","🤲 Méthode Moneyron"],["tors","🌀 Torsion crânienne (enfants)"],["photo","📷 Photos posture et podologie"]]],
["Dans les antécédents (adultes)",[["pg","Pathologie générale"],["fr","Fractures"],["ch","Chirurgie"],["dg","Digestif"],["rev","Réveil nocturne"],["gu","Génito-urinaire"],["orl","O.R.L."],["md","Médicaments"],["trv","Travail"],["sp","Sport"]]],
["Ailleurs",[["math","🐎 Ventes MATH®"],["gus","🗓 Gustave (agenda)"]]]];
/* Gustave : dans l'appli de base pour tous les praticiens. Aucun modèle ne le retire ; l'ancienne clé « gustave » est ignorée */
const ALL=L.flatMap(g=>g[1].map(z=>z[0])),ANIM=["chien","cheval","math"],TIT=id=>id=="p0";
const PRE=[["hum","👤 Humains seulement",()=>Object.fromEntries(ANIM.map(k=>[k,0]))],["simple","👤 Humains, version simple",()=>Object.fromEntries(ANIM.concat("acu","dj","corps","mon","rev","gu").map(k=>[k,0]))],["tout","☑ Tout voir",()=>({})]];
const base=()=>{try{return window.__optAct?window.__optAct():{}}catch(e){return{}}};
/* réglage commun d'avant, tant que le praticien n'a rien choisi */
const eff=p=>p&&p.voir?p.voir:Object.fromEntries(Object.entries(base()).filter(z=>z[1]===0));
const cur1=()=>{try{return eff(prCur())}catch(e){return{}}},off=k=>cur1()[k]===0;
/* le même bloc dans la fiche du praticien, le pas à pas et les réglages */
function mount(el,p,save){let v=Object.assign({},eff(p));const draw=()=>{const same=o=>ALL.every(k=>(o[k]===0)==(v[k]===0)||k=="gus"||(k=="cheval"||k=="math")&&!TIT(p.id));
 el.innerHTML='<div class="vrp">'+PRE.map(z=>'<button type="button" data-vp="'+z[0]+'" aria-pressed="'+same(z[2]())+'">'+z[1]+"</button>").join("")+"</div>"+L.map((g,i)=>{const I=g[1].filter(z=>TIT(p.id)||!/^(cheval|math)$/.test(z[0]));return I.length?(i?"<details"+(el._o&&el._o[i]?" open":"")+' data-vi="'+i+'"><summary>'+g[0]+" <small>("+I.filter(z=>v[z[0]]!==0).length+" / "+I.length+")</small></summary>":"<h4>"+g[0]+"</h4>")+I.map(z=>'<label class="vrl"><input type="checkbox" data-vk="'+z[0]+'"'+(v[z[0]]!==0?" checked":"")+"> "+z[1]+"</label>").join("")+(i?"</details>":""):""}).join("")+'<p class="vrm" role="status"></p>'};draw();
 const put=()=>{if(v.humain===0&&v.ped===0&&v.chien===0&&(v.cheval===0||!TIT(p.id))){v.humain=1;delete v.humain;draw();el.querySelector(".vrm").textContent="Il faut garder au moins un type de fiche.";return}save(Object.assign({},v))};
 el.onclick=e=>{const b=e.target.closest("[data-vp]");if(!b)return;e.stopPropagation();const g=v.gus;v=PRE.find(z=>z[0]==b.dataset.vp)[2]();if(g===0&&b.dataset.vp!="tout")v.gus=0;draw();put()};
 el.onchange=e=>{const k=e.target.dataset.vk;if(!k)return;e.stopPropagation();if(e.target.checked)delete v[k];else v[k]=0;el._o={};el.querySelectorAll("[data-vi]").forEach(d=>el._o[d.dataset.vi]=d.open);draw();put();const n=el.querySelector('[data-vk="'+k+'"]');n&&n.focus()}}
const live=el=>mount(el,prCur(),async v=>{const m=t=>{const e=el.querySelector(".vrm");if(e)e.textContent=t};try{await prSave(Object.assign({},prCur(),{voir:v}));m("✓ Enregistré, pour toi seulement.");try{window.__applyAct();renderMain()}catch(e){}}catch(e){m("Pas enregistré : "+(e&&e.message||e))}});
/* --- masquer dans la fiche ouverte --- */
const M=()=>$("main"),row=e=>e&&(e.closest(".hrow")||e.closest(".inl")),nx=(e,s)=>{const n=e&&e.nextElementSibling;return n&&n.matches(s)?n:null};
const B={acu:m=>m.querySelectorAll('details[data-mtc="ac"]'),dj:m=>[...m.querySelectorAll('[data-f="dj_k"]')].flatMap(e=>{const r=row(e);return[r,nx(r,"[data-djs]")]}),
 corps:m=>[...m.querySelectorAll('[data-f="corps"],[data-f="corps_ck"],[data-f="corps_t"]')].map(e=>e.type=="checkbox"?e.closest("label"):e),mon:m=>m.querySelectorAll('[data-f="moneron"]'),
 tors:m=>[...m.querySelectorAll('[data-f="tors"]')].flatMap(e=>{const r=row(e);return[r,nx(r,"[data-tors]")]}),photo:m=>[...m.querySelectorAll('input[data-ph="post"]')].map(row),
 pg:m=>m.querySelectorAll("[data-pgw]"),md:m=>m.querySelectorAll(".kmed"),sp:m=>m.querySelectorAll(".kspo"),rev:m=>[...m.querySelectorAll('[data-f="rev_h"]')].flatMap(e=>{const r=row(e);return[r,r.previousElementSibling]}),trv:m=>[...m.querySelectorAll('[data-f="travail"]')].flatMap(e=>{const r=row(e);return[r,r.previousElementSibling]})};
["fr","ch","dg","gu","orl"].forEach(k=>B[k]=m=>[...m.querySelectorAll('[data-hplus="'+k+'"]')].map(e=>e.closest(".kz")));
const REP={acu:/^(ac_|lg|pl|sg|thin)/,dj:/^dj_/,corps:/^corps/,mon:/^moneron$/,tors:/^tors/,photo:/^ph_/,pg:/^pg\d/,fr:/^fr\d/,ch:/^ch\d/,dg:/^dg\d/,gu:/^gu\d/,orl:/^orl\d/,md:/^md\d/,sp:/^sp\d/,rev:/^rev_/,trv:/^travail$/};
const plein=(o,k)=>!!o&&Object.keys(o).some(f=>REP[k].test(f)&&o[f]&&o[f]!=="0"&&!(Array.isArray(o[f])&&!o[f].length));
function cache(){const m=M();if(!m)return;m.querySelectorAll(".chx").forEach(e=>e.classList.remove("chx"));let d=null;try{if(fin)return;const k=kind();if(!/^(human|ped|dog|horse)$/.test(k))return;d=obj()}catch(e){}if(!d)return;const V=cur1();
 for(const k in B){if(V[k]!==0)continue;for(const e of B[k](m)){if(!e)continue;const a=e.closest("article"),c=a&&(d.consults||[]).find(x=>x.id==a.id);if(!plein(a?c:d,k))e.classList.add("chx")}}
 /* ligne « Traitement ostéopathique » vide : son titre part aussi */
 if(V.corps===0&&V.mon===0)m.querySelectorAll('[data-f="moneron"]').forEach(e=>{const r=row(e);if(r&&[...r.querySelectorAll("select,input")].every(x=>x.closest(".chx")))r.classList.add("chx")})}
const RM=window.renderMain;window.renderMain=function(){const r=RM.apply(this,arguments);try{cache()}catch(e){}return r};
const AA=window.__applyAct;window.__applyAct=function(){const r=AA&&AA.apply(this,arguments);try{const b=document.body.classList;b.toggle("no-math",off("math"));b.toggle("no-gustave",off("gus"));
 if(!fin&&((sec=="chien"&&off("chien"))||(sec=="cheval"&&off("cheval")))&&!cur){sec=off("humain")&&off("ped")?sec=="chien"?"cheval":"chien":"humain"}if(sec=="humain"&&off("humain")&&!off("ped"))hsub="ped";else if(sec=="humain"&&off("ped")&&!cur)hsub="adulte"}catch(e){}return r};
/* la fiche praticien peut arriver d'un autre appareil : les menus suivent */
let LAST="";const PC=window.prChip;window.prChip=function(){const r=PC.apply(this,arguments);try{const s=PR+JSON.stringify(cur1());if(s!=LAST){LAST=s;window.__applyAct();try{window.__homeDraw&&window.__homeDraw()}catch(e){}}}catch(e){}return r};
const st=document.createElement("style");st.textContent="#main .chx{display:none!important}body.no-math [data-fin=math]{display:none!important}.vrp{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}.vrp button{min-height:46px;font-size:15px!important;padding:8px 14px}.vrp button[aria-pressed=true]{background:#17769c!important;color:#fff!important;font-weight:700}.vrl{display:flex!important;gap:12px;align-items:center;min-height:44px;font-size:16px;margin:0}.vrl input{width:22px!important;height:22px;min-height:0!important;flex:none}.vrz h4{margin:10px 0 2px}.vrz details{border-top:1px solid var(--bd);padding:2px 0}.vrz summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:6px;font-weight:600;font-size:16px}.vrm{font-weight:600;min-height:20px;margin:6px 0}";document.head.append(st);
window.__voir={off,eff:cur1,
 html:()=>{setTimeout(()=>{const e=$("vrs");if(e)live(e)},0);return'<p>Décoche ce qui ne te sert pas. <b>Rien n’est effacé</b> : tu peux le remettre quand tu veux. Ce choix vaut pour <b>'+e2(prP(prCur()))+'</b>, pas pour les autres praticiens.</p><div id="vrs" class="vrz"></div><p class="sm2">Si un champ masqué est déjà rempli chez un patient, il reste visible sur sa fiche.</p>'},
 wiz:live,form:(el,P)=>mount(el,P,v=>{P.voir=v})};
})();
