/* Tournées chevaux : une couleur par écurie, placer une écurie avant ou après une autre, et trouver l'ordre qui fait le moins de route.
   Les heures sont toujours recalculées par tournee.js (__tour), mêmes règles que le glissé. */
(function(){
"use strict";
const PAL=[["#fbd3de","#d6336c"],["#cfe2fb","#2563c9"],["#d3efd6","#2e8b3d"],["#e5d6f8","#7b3fc0"],["#fddcc0","#d9670f"],["#c8eef0","#0b8a94"],["#e6ebb8","#7d8a12"],["#e8dace","#8a5a3c"]],N=PAL.length;
const ecu=x=>x.ec?byId("ecurie",x.ec):null,cle=x=>x.ec||nz(x.who||"")||x.id,nom=x=>(ecu(x)||{}).nom||x.who||"sans nom";
const hach=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h%N},choisi=x=>{const e=ecu(x),v=e?e.col:x.col;return v===0||v>0?v%N:null};
/* même couleur d'un jour à l'autre pour une écurie ; deux écuries du même jour n'ont pas la même (tant qu'il y en a 8 ou moins) */
function carte(L){const M={},pris=new Set(),S=L.filter(x=>!x.pause).slice().sort((a,b)=>a.id<b.id?-1:1),par={};
 S.forEach(x=>{const c=choisi(x);if(c!=null){par[cle(x)]=c;pris.add(c)}});
 S.forEach(x=>{const k=cle(x);if(par[k]==null){let c=hach(k),n=0;while(pris.has(c)&&n++<N)c=(c+1)%N;par[k]=c;pris.add(c)}M[x.id]=par[k]});return M}
let C0="",CM={};const coul=x=>{if(x.prov)return["#ffd3d6","#d6303f"];const L=agList(x.date),s=L.map(y=>y.id+cle(y)+choisi(y)).join("|");if(s!=C0){C0=s;CM=carte(L)}return PAL[CM[x.id]||0]};
const pos=x=>{const e=ecu(x);return(e?ecPos(e):null)||x.pos||agAddrPos(x.addr)||null};
const route=(a,b)=>{const r=ROUTES[rKey(a,b)];return r?r.m:Math.round(km(a,b)*1.3*60/55)};
/* minutes de route (retour compris) + attentes devant une heure fixe */
function outil(day){const L=agList(day),R=agCalc(L).rows,I={};let av=null;R.forEach(r=>{if(r.pause)return;I[r.x.id]={x:r.x,p:pos(r.x),dur:r.dur,fx:r.x.fix?agMin(r.x.start):null,av,wz:parseInt(r.x.wz)||0};av=r.x.id});const f=R.find(r=>!r.pause&&r.arr!=null),d0=f?f.arr:540;
 const fixe=Object.values(I).some(o=>o.fx!=null);
 /* première arrivée possible au plus tard pour être à l'heure à la première heure fixe */
 const debut=S=>{const k=S.findIndex(i=>I[i].fx!=null);if(k<1)return d0;let t=I[S[k]].fx;for(let i=k-1;i>=0;i--){const o=I[S[i+1]],g=o.wz&&o.av===S[i]?o.wz:route(I[S[i]].p,o.p);t=Math.floor((t-g-I[S[i]].dur)/15)*15}return t};
 const cout=S=>{const d1=debut(S);let t=null,q=MONTB,qi=null,c=0;for(const id of S){const o=I[id],g=o.wz&&o.av===qi?o.wz:route(q,o.p);c+=g;let a=t==null?(o.fx!=null?o.fx:d1):Math.ceil((t+g)/15)*15;if(t!=null&&o.fx!=null){if(o.fx<t+g)c+=1000;else c+=(o.fx-t-g)*.5;a=Math.max(o.fx,t+g)}t=a+o.dur;q=o.p;qi=id}if(fixe)c+=Math.max(0,480-d1)*5+Math.max(0,t-1140)*2;return c+route(q,MONTB)};
 const trajet=S=>{let q=MONTB,qi=null,c=0;for(const id of S){const o=I[id];c+=o.wz&&o.av===qi?o.wz:route(q,o.p);q=o.p;qi=id}return c+route(q,MONTB)};
 return{L,I,S:R.filter(r=>!r.pause).map(r=>r.x.id),cout,trajet,sans:Object.values(I).filter(o=>!o.p).map(o=>nom(o.x))}}
/* les pauses restent après le même nombre d'écuries */
function avecPauses(L,S){const o=[];let k=0;L.forEach(x=>{if(x.pause)o.push(x.id);else o.push(S[k++])});return o}
function meilleur(T){const S=T.S,n=S.length;let best=S,bc=T.cout(S);const voir=P=>{const c=T.cout(P);if(c<bc-1){bc=c;best=P.slice()}};
 if(n<=8){const P=S.slice(),go=k=>{if(k==n){voir(P);return}for(let i=k;i<n;i++){[P[k],P[i]]=[P[i],P[k]];go(k+1);[P[k],P[i]]=[P[i],P[k]]}};go(0)}
 else for(let tour=0;tour<30;tour++){const b0=bc,B=best;for(let i=0;i<n;i++)for(let j=0;j<n;j++){if(i==j)continue;const P=B.slice(),[m]=P.splice(i,1);P.splice(j,0,m);voir(P);if(i<j)voir(B.slice(0,i).concat(B.slice(i,j+1).reverse(),B.slice(j+1)))}if(bc>=b0)break}
 return best}
/* lieu inconnu : ville écrite comme nom, sinon recherche de l'adresse sur internet (une seule fois par adresse) */
const VU={};async function situer(day){let n=0;for(const x of agList(day)){if(x.pause||pos(x))continue;const e=ecu(x),q=(x.addr||(e?[e.adr,e.ville].filter(Boolean).join(", "):"")).trim();let p=TOWNS[tk(e&&e.ville||"")]||TOWNS[tk(q)]||(q?null:TOWNS[tk(nom(x))]);
  if(!p&&q&&!VU[q]){VU[q]=1;try{const j=await Promise.race([fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=fr,it&q="+encodeURIComponent(q)).then(z=>z.json()),new Promise((_,k)=>setTimeout(k,6000))]);if(j&&j[0])p=[+(+j[0].lat).toFixed(4),+(+j[0].lon).toFixed(4)]}catch(er){delete VU[q]}}
  if(p){x.pos=p;agSave(x);n++}}return n}
async function optimise(day){let T=outil(day);if(T.sans.length){dis("Je cherche où se trouve "+T.sans.join(", ")+"…");await situer(day);T=outil(day)}if(T.S.length<2){st("Il faut au moins 2 écuries.");return}
 if(T.sans.length){dis("Je ne sais pas où se trouve : "+T.sans.join(", ")+". Indique la ville ou l’adresse, puis recommence.");return}
 dis("Je cherche le meilleur ordre…");try{await Promise.race([agTable(),new Promise(r=>setTimeout(r,6000))])}catch(e){}T=outil(day);if(T.sans.length||T.S.length<2)return;
 const B=meilleur(T),a=T.trajet(T.S),b=T.trajet(B);if(B.join()==T.S.join()){dis("✔ Ton ordre est déjà le meilleur : "+agDur(a)+" de route, retour compris.");return}
 dis(b<a?"✨ "+agDur(a-b)+" de route en moins : "+agDur(b)+" au lieu de "+agDur(a)+", retour compris.":"✨ Ordre changé pour respecter tes heures fixes et moins attendre : "+agDur(b)+" de route, retour compris.");window.__tour.ordre(day,avecPauses(T.L,B))}
const dis=t=>{window._agord=t;const m=document.getElementById("agordm");if(m)m.textContent=t};
/* nouvelle écurie : place = "fin", "mieux", "av:id" ou "ap:id" */
function placer(x,place,deja){const day=x.date,L=agList(day),ids=L.map(y=>y.id).filter(i=>i!=x.id);dis("");
 if(!deja&&outil(day).sans.length){situer(day).then(()=>{if(AG.includes(x))placer(x,place,1)});return}
 if(place=="mieux"){const T=outil(day);if(T.sans.length){dis("Écurie mise à la fin : je ne sais pas où se trouve "+T.sans.join(", ")+". Indique la ville, puis touche « Meilleur ordre ».");if(L.length>1)window.__tour.ordre(day,ids.concat(x.id));return}
  const S=T.S.filter(i=>i!=x.id);let bi=S.length,bc=Infinity;for(let i=S.length;i>=0;i--){const P=S.slice();P.splice(i,0,x.id);const c=T.cout(P);if(c<bc){bc=c;bi=i}}
  if(bi==S.length)ids.push(x.id);else ids.splice(ids.indexOf(S[bi]),0,x.id)}
 else if(place=="fin")ids.push(x.id);else{const m=/^(av|ap):(.+)$/.exec(place||"");if(!m)return;const j=ids.indexOf(m[2]);if(j<0)return;ids.splice(m[1]=="av"?j:j+1,0,x.id)}
 if(L.length>1&&(ids.join()!=L.map(y=>y.id).join()||L.some(y=>y.fix)))window.__tour.ordre(day,ids)}
function choix(v){const L=agList(agDay).filter(x=>!x.pause);if(!L.length)return"";const e=esc,o=(k,t)=>'<option value="'+e(k)+'"'+(v==k?" selected":"")+">"+e(t)+"</option>";
 return'<label style="display:block;margin-top:8px;font-weight:700">Où la placer dans la tournée ?<select data-agn="place" style="width:100%;font-size:16px;min-height:46px">'+o("mieux","✨ Au meilleur endroit (le moins de route)")+L.map((x,i)=>o("av:"+x.id,(i?"Entre "+nom(L[i-1])+" et ":"Avant ")+nom(x))).join("")+o("fin","Après "+nom(L[L.length-1])+" (à la fin)")+"</select></label>"}
const barre=n=>n<2?"":'<div class="card agopt"><button type="button" class="pri" data-ag-opt>✨ Meilleur ordre</button><p id="agordm" role="status" class="sm2">'+esc(window._agord||"")+"</p></div>";
let JR="";const jour=()=>{if(JR!=agDay){JR=agDay;window._agord=""}};
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-ag-opt],[data-ag-ins],[data-ag-col]");if(!t||fin!="agenda")return;
 if(t.hasAttribute("data-ag-opt")){t.disabled=true;optimise(agDay).finally(()=>{if(t.isConnected)t.disabled=false});return}
 if(t.dataset.agCol){const x=AG.find(y=>y.id==t.dataset.agCol);if(!x)return;const c=PAL.indexOf(coul(x)),e0=ecu(x),v=(c+1)%N;if(e0){e0.col=v;touch("ecurie",e0)}else{x.col=v;agSave(x)}C0="";renderMain();try{renderList()}catch(q){}return}
 window._agNew=true;window._agNv={save:true,place:t.dataset.agIns};renderMain();setTimeout(()=>{const b=document.getElementById("agnew");if(b){b.scrollIntoView({block:"center"});const f=b.querySelector("input");if(f)f.focus()}},80)});
window.__ordre={pal:x=>{const c=choisi(x);return PAL[c!=null?c:hach(cle(x))]},coul,placer,choix,barre,jour,optimise,_o:outil,_m:meilleur};
const s=document.createElement("style");s.textContent=".agw .agn{white-space:normal;line-height:1.25}.agcol{background:var(--tb)!important;border:2px solid var(--td)!important;border-left-width:12px!important}html[data-theme=dark] .agcol{background:var(--card)!important}.agnum{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:34px;border-radius:17px;background:var(--td);color:#fff;font-size:18px;font-weight:700}.agmv{display:flex;gap:6px;align-items:center;margin:6px 0 2px}.agmv i{flex:1}.agmv button{min-width:38px;height:34px;min-height:0;padding:0 7px;font-size:15px;line-height:1;font-weight:700}.agmv button:disabled{opacity:.35}.agopt button{min-height:38px;font-size:15px}.agopt p{margin:6px 0 0;font-weight:600}.agopt p:empty{display:none}.agfl{display:flex;gap:6px}.agfl button{min-width:36px;height:30px;min-height:0;padding:0;font-size:15px;line-height:1;background:#fff;color:#1f2f86;border:1px solid var(--td);border-radius:8px}.agw .agfl{margin-top:4px}.agw .agn{overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.agc .agfl{position:absolute;bottom:1px;right:3px;gap:4px}.agc .agfl button{min-width:30px;height:22px;font-size:12px}.agc .agn{padding-right:52px}.agfl button:disabled{opacity:.3}";document.head.append(s);
})();
