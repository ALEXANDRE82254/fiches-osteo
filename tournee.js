/* Tournées : déplacer une écurie d'un glissé, comme dans Gustave. L'ordre change, puis chaque arrivée est recalculée : fin des soins de la précédente + temps de route, arrondi au quart d'heure suivant (mêmes règles que agCalc).
   « Heure fixe » (x.fix) : l'heure de cette écurie ne bouge pas. */
(function(){
"use strict";
const SC=1.15,h2=m=>agHm(m).replace(":","h").replace(/^0/,""),nom=x=>x.pause?"Pause":((x.ec&&byId("ecurie",x.ec)||{}).nom||x.who||"sans nom"),mn=t=>agMin(t);
const av=(L,i)=>{for(let j=i-1;j>=0;j--)if(!L[j].pause)return L[j].id;return"maison"};
/* ordre voulu -> nouvelles heures. debut = arrivée de la première étape ; sx/sa = étape déplacée et heure choisie (attente voulue) */
function plan(day,ids,debut,sx,sa,garde){const L=agList(day),V=ids.map(i=>L.find(x=>x.id==i)).filter(Boolean);
 return V.map((x,i)=>{const c=Object.assign({},x),o=L.indexOf(x);c.ord=i+1;if(!x.pause&&av(L,o)!=av(V,i)){c.wz="";c.legOk=false}
  if(x.fix&&mn(x.start)!=null&&x.id!=sx)return c;if(i==0)c.start=debut!=null?agHm(debut):"";else if(x.id==sx&&sa!=null)c.start=agHm(sa);else if(!garde)c.start="";return c})}
const rows=V=>agCalc(V).rows;
/* une heure posée trop tôt pour la route est avancée au plus juste */
function juste(V){for(let k=0;k<V.length;k++){const r=rows(V)[k];if(k&&!V[k].fix&&mn(V[k].start)!=null&&r&&!r.pause&&r.over)V[k].start="";else if(k&&V[k].pause&&!V[k].fix&&mn(V[k].start)!=null){const p=rows(V)[k-1];if(p&&p.end!=null&&mn(V[k].start)<p.end)V[k].start=""}}return V}
/* glissé sur la frise : na = heure sous le doigt */
function viser(day,id,na){const L=agList(day),R=rows(L),i=R.findIndex(r=>r.x.id==id);if(i<0||R[i].arr==null)return null;const me=R[i],bas=na>me.arr,bord=bas?na+me.dur:na,O=R.filter(r=>r!==me);let j=O.findIndex(r=>r.arr==null||bord<=r.arr+r.dur/2);if(j<0)j=O.length;
 const ids=O.map(r=>r.x.id);ids.splice(j,0,id);const old=R.map(r=>r.x.id),pareil=ids.join()==old.join(),d0=R[0].arr;
 let V;if(pareil)V=i==0?plan(day,ids,Math.max(300,na),null,null,true):plan(day,ids,mn(R[0].x.start)!=null?d0:d0,id,na,true);
 else V=plan(day,ids,j==0?Math.max(300,Math.min(na,d0)):d0,null,null,false);
 V=juste(V);V.forEach(x=>{x.cal=0});const av0=new Set(R.filter(r=>r.over).map(r=>r.x.id)),n=rows(V).find(r=>r.over&&r.x.fix&&!av0.has(r.x.id));return{V,pareil,non:n?nom(n.x):""}}
/* heure fixe plus tard dans la journée : les étapes d'avant sont calées juste avant elle, sans attente (cal = départ calculé, suivi tout seul si la route ou le nombre de chevaux change) */
function caler(V){V.forEach(x=>{x.cal=0});const k=V.findIndex(x=>x.fix&&mn(x.start)!=null&&!x.pause);if(k<1)return V;const but=mn(V[k].start),garde=V[0].start;for(let t=Math.floor(but/15)*15;t>=360;t-=15){V[0].start=agHm(t);const r=rows(V)[k];if(r&&!r.over&&r.arr==but){V[0].cal=1;return V}}V[0].start=garde&&mn(garde)<but?garde:"08:00";return V}
/* appelé à chaque affichage de la journée : ne change rien tant que le calcul est juste */
function suivre(day){try{if(window._agDragOn||day<agToday())return;const L=agList(day);if(!L.length||!L[0].cal||L[0].fix)return;const V=caler(L.map(x=>Object.assign({},x)));if(!V[0].cal||V[0].start==L[0].start)return;const a=rows(L),b=rows(V);L[0].start=V[0].start;agSave(L[0]);L.forEach((x,i)=>{if(i&&a[i].arr!=b[i].arr&&(x.doneC||x.doneC2)){x.doneC=0;x.doneC2=0;agSave(x)}});if(a[0].arr!=b[0].arr&&(L[0].doneC||L[0].doneC2)){L[0].doneC=0;L[0].doneC2=0;agSave(L[0])}}catch(e){}}
function enregistrer(day,V){const L=agList(day),R0=rows(L),avant=L.map(x=>Object.assign({},x)),R1=rows(V),re=[];
 V.forEach((c,k)=>{const x=AG.find(y=>y.id==c.id),a=R0.find(r=>r.x.id==c.id),b=R1[k];if(!x)return;let ch=x.ord!==c.ord||(x.start||"")!=(c.start||"")||(x.wz||"")!=(c.wz||"")||(x.cal||0)!=(c.cal||0);x.ord=c.ord;if(c.cal)x.cal=1;else delete x.cal;x.start=c.start;x.wz=c.wz;x.legOk=c.legOk;
  if(a&&b&&a.arr!=b.arr)["doneC","doneC2"].forEach(q=>{if(x[q]){if(!x.pv&&a.arr!=null)x.pv={m:a.arr,d:day,at:+x[q]||0};x[q]=0;ch=true;if(!re.includes(nom(x)))re.push(nom(x))}});if(ch)agSave(x)});
 renderMain();try{renderList()}catch(e){}
 const T=agCalc(agList(day)),S=T.rows.filter(r=>!r.pause&&r.arr!=null),pb=S.filter(r=>r.over).map(r=>nom(r.x));
 bulle(S.map(r=>h2(r.arr)+" "+nom(r.x)).join(" → ")+(T.fin!=null&&T.back!=null?" → retour "+h2(T.fin+T.back):"")+(re.length?". 🔔 Heure changée, à prévenir de nouveau : "+re.join(", "):"")+(pb.length?". ⚠ Heure fixe trop juste : "+pb.join(", ")+". Essaie « ✨ Meilleur ordre »":""),()=>{avant.forEach(o=>{const x=AG.find(y=>y.id==o.id);if(!x)return;Object.keys(x).forEach(k=>{if(!(k in o))delete x[k]});Object.assign(x,o);agSave(x)});renderMain();try{renderList()}catch(e){}},day>=agToday()&&window.__att?()=>window.__att.pvJour(day):null)}
let TB=0;function bulle(t,annuler,prev){const o=document.getElementById("agbul");if(o)o.remove();clearTimeout(TB);const d=document.createElement("div");d.id="agbul";d.setAttribute("role","status");const s=document.createElement("span");s.textContent=t;d.append(s);[["📱 Prévenir",prev],["↩ Annuler",annuler],["✕",()=>{}]].filter(a=>a[1]).forEach(a=>{const b=document.createElement("button");b.type="button";b.textContent=a[0];b.onclick=()=>{d.remove();a[1]()};d.append(b)});document.body.append(d);TB=setTimeout(()=>d.remove(),12000)}
/* ordre changé depuis les fiches (poignée ☰ ou flèches) */
function ordre(day,ids){const R=rows(agList(day));if(!R.length)return;const f=R.find(r=>r.arr!=null);enregistrer(day,caler(juste(plan(day,ids,f?f.arr:null,null,null,false))))}
/* --- le geste --- */
let G=null;
const jourDe=id=>(AG.find(x=>x.id==id)||{}).date||agDay;
function prendre(){if(!G||G.on)return;G.on=1;window._agDragOn=1;const b=G.b;b.style.zIndex=6;b.style.boxShadow="0 4px 14px rgba(0,0,0,.35)";b.style.opacity=".92";const t=document.createElement("div");t.className="agtip";b.style.overflow="visible";b.append(t);G.t=t;try{navigator.vibrate&&navigator.vibrate(25)}catch(e){}bouger()}
function bouger(){const dm=(ici()-G.s0)/SC,na=Math.round((G.arr+dm)/15)*15;if(na===G.na)return;G.na=na;const v=viser(G.day,G.id,na);if(!v)return;G.v=v;const a0=G.arr-G.top/SC,box=G.b.parentElement;
 rows(v.V).forEach(r=>{if(r.arr==null)return;const y=(r.arr-a0)*SC,id=r.x.id,l=box.querySelector('[data-agleg="'+id+'"]');if(l&&r.leg){const de=r.prevEnd!=null?r.prevEnd:r.arr-r.leg;l.style.top=(de-a0)*SC+1+"px";l.style.height=Math.max(4,(r.arr-de)*SC-2)+"px";l.textContent=agRt(r)}
  const e=box.querySelector('[data-agblk="'+id+'"]');if(e){e.style.top=y+"px";const h=e.querySelector(".agh");if(h)h.textContent=agHeures(r)}if(id==G.id)G.t.textContent=v.non?"⛔ "+v.non+" est à heure fixe":r.leg?"🚗 "+agDur(r.leg)+" de route":h2(r.arr)});
 const C=agCalc(v.V),f=C.rows.find(r=>!r.pause&&r.arr!=null),q=(n,t)=>{const z=box.parentElement.querySelector(n);if(z)z.textContent=t},rt=C.fin!=null?C.fin+(C.back||0):null;if(f)q("[data-agdep]",h2(f.arr-(f.leg||0)));if(window.__km)q("[data-agkm]",__km.jour(C));if(rt!=null){q("[data-agret]",h2(rt));q("[data-agretl]","🏠 "+h2(rt));const z=box.querySelector("[data-agretl]");if(z)z.style.top=(rt-a0)*SC-20+"px"}}
/* position du doigt mesurée sur la frise elle-même : un défilement ou un encart qui apparaît ne la fausse pas */
const zones=()=>[document.querySelector("aside"),document.getElementById("main"),document.querySelector("main")].filter((z,i,a)=>z&&a.indexOf(z)==i),ici=()=>G.y-G.b.parentElement.getBoundingClientRect().top;
function fin_(ok){const g=G;G=null;if(!g)return;clearTimeout(g.w);clearInterval(g.i);if(!g.on)return;window._agDragOn=0;window._agDragT=Date.now();if(ok&&g.v&&!g.v.non&&g.na!==g.arr)enregistrer(g.day,g.v.V);else{if(ok&&g.v&&g.v.non)bulle("Pas possible : "+g.v.non+" est à heure fixe 🔒 et tu n’aurais pas le temps d’y être. Rien n’a changé.",null);renderMain();try{renderList()}catch(e){}}}
document.addEventListener("pointerdown",e=>{if(fin!="agenda"||e.button||!e.isPrimary||!e.target.closest)return;const b=e.target.closest("[data-agblk]");if(!b||e.target.closest("button,a"))return;const g=e.target.closest("[data-aggrip]"),id=b.dataset.agblk;
 G={b,id,day:jourDe(id),arr:+b.dataset.agarr,top:parseFloat(b.style.top)||0,x0:e.clientX,y0:e.clientY,y:e.clientY,ms:e.pointerType=="mouse",na:null};G.s0=ici();
 if(g){e.preventDefault();prendre()}else if(!G.ms)G.w=setTimeout(prendre,350);
 G.i=setInterval(()=>{if(!G||!G.on)return;const d=G.y<90&&G.y<G.y0-12?-8:G.y>innerHeight-60&&G.y>G.y0+12?8:0;if(!d)return;window.scrollBy(0,d);zones().forEach(z=>{if(z.contains(G.b))z.scrollTop+=d});bouger()},30)},true);
document.addEventListener("pointermove",e=>{if(!G)return;G.y=e.clientY;if(!G.on){if(Math.hypot(e.clientX-G.x0,e.clientY-G.y0)>8){if(G.ms)prendre();else{clearTimeout(G.w);clearInterval(G.i);G=null}}return}e.preventDefault();bouger()},{capture:true,passive:false});
document.addEventListener("pointerup",()=>fin_(true),true);document.addEventListener("pointercancel",()=>fin_(false),true);
document.addEventListener("touchmove",e=>{if(G&&G.on&&e.cancelable)e.preventDefault()},{passive:false});
document.addEventListener("touchend",e=>{if(window._agDragT&&Date.now()-window._agDragT<300)e.stopPropagation()},true);
document.addEventListener("contextmenu",e=>{if(fin=="agenda"&&e.target.closest&&e.target.closest("[data-agblk]"))e.preventDefault()});
document.addEventListener("click",e=>{if(window._agDragT&&Date.now()-window._agDragT<450&&!(e.target.closest&&e.target.closest("#agbul"))){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener("change",e=>{const t=e.target;if(!t.dataset||t.dataset.agFix===undefined)return;const x=AG.find(y=>y.id==t.dataset.agFix);if(!x)return;if(t.checked){x.fix=1;if(!x.start){const r=rows(agList(x.date)).find(q=>q.x===x);if(r&&r.arr!=null)x.start=agHm(r.arr)}}else delete x.fix;agSave(x);autour(x)});
/* heure fixe posée ou changée : le reste de la journée se range autour */
function autour(x){const L=agList(x.date);if(x.fix&&mn(x.start)!=null&&L.length>1&&x.date>=agToday())ordre(x.date,L.map(y=>y.id));else renderMain()}
const s=document.createElement("style");s.textContent="[data-agblk]{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}body:has(.agtip) [data-agblk],body:has(.agtip) [data-agleg]{transition:top .12s}.agh{display:inline-block;font-size:16px;line-height:1.3;color:#0f3d57;white-space:nowrap}.agn{display:block;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.agno{color:#c0392b;font-weight:700;margin-left:6px}.aghome{display:flex;gap:8px;margin:6px 0 8px}.aghome span{flex:1;border:2px solid var(--ac,#1a759f);border-radius:10px;padding:5px 10px;font-size:13px;text-align:center}.aghome b{display:block;font-size:21px;line-height:1.2;color:var(--ac,#1a759f)}.agretl{position:absolute;right:4px;font-size:13px;font-weight:700;color:var(--ac,#1a759f)}html[data-theme=dark] .agh{color:#bfe3f5}.agtip{position:absolute;right:26px;top:-24px;background:#1f2f4d;color:#fff;border-radius:8px;padding:2px 9px;font-size:14px;font-weight:700;white-space:nowrap;z-index:7}#agbul{position:fixed;left:50%;transform:translateX(-50%);bottom:max(18px,env(safe-area-inset-bottom));z-index:93;width:max-content;max-width:min(560px,calc(100vw - 24px));display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#1f2f4d;color:#fff;border-radius:12px;padding:10px;box-shadow:0 4px 16px rgba(0,0,0,.35);font-size:15px}#agbul span{flex:1 1 220px}#agbul button{min-height:42px;min-width:42px;background:#fff!important;color:#1f2f4d!important;border:0;border-radius:8px;margin:0}body:has(#agbul) #fab{display:none!important}";document.head.append(s);
window.__tour={viser,ordre,plan,suivre,autour};
})();
