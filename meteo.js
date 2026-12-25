/* Météo des tournées, sur une ligne : ciel, pluie et ses heures, température à 9 h et à 15 h. Prévisions MET Norway (CC BY 4.0), 9 jours au plus.
   Seule la position de l'écurie, arrondie à 1 km environ, est envoyée : ni nom, ni cheval, ni client. Une demande par lieu et par heure au plus. */
(function(){
"use strict";
let C={};try{C=JSON.parse(localStorage.getItem("metC")||"{}")||{}}catch(e){}
const BUSY={},KO={},e2=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),r1=n=>Math.round(n);
/* premier lieu connu de la journée, sinon la maison */
function lieu(d){const L=agList(d).filter(x=>!x.pause);for(const x of L){const e=x.ec?byId("ecurie",x.ec):null,p=(e?ecPos(e):null)||x.pos||agAddrPos(x.addr);if(p&&isFinite(p[0])&&isFinite(p[1]))return{p,n:(e&&e.ville)||((/\b\d{5}\s+([^,\n]+)/.exec(x.addr||"")||[])[1])||""}}return{p:MONTB,n:"Montbartier"}}
const cle=p=>(+p[0]).toFixed(2)+","+(+p[1]).toFixed(2);
async function prendre(k){if(BUSY[k]||(KO[k]&&Date.now()-KO[k]<6e5))return;BUSY[k]=1;try{const q=k.split(","),r=await fetch("https://api.met.no/weatherapi/locationforecast/2.0/compact?lat="+q[0]+"&lon="+q[1]);if(!r.ok)throw 0;const j=await r.json();
  const S=j.properties.timeseries.map(z=>{const D=z.data,i=D.instant.details,h=D.next_1_hours,s=D.next_6_hours,n=h||s;return[Date.parse(z.time),i.air_temperature,i.wind_speed||0,n?String(n.summary.symbol_code).slice(0,30):"",n&&n.details&&n.details.precipitation_amount||0,h?1:s?6:0]}).filter(z=>isFinite(z[0])&&isFinite(z[1]));
  C[k]={t:Date.now(),S};const K=Object.keys(C).sort((a,b)=>C[b].t-C[a].t);K.slice(14).forEach(x=>delete C[x]);try{localStorage.setItem("metC",JSON.stringify(C))}catch(e){}delete KO[k];BUSY[k]=0;remplir()}catch(e){KO[k]=Date.now();BUSY[k]=0;remplir()}}
/* température à une heure donnée, entre deux prévisions */
function temp(S,t){let a=null,b=null;for(const z of S){if(z[0]<=t)a=z;else{b=z;break}}if(!a||!b)return a&&t-a[0]<36e5?a[1]:b&&b[0]-t<36e5?b[1]:null;return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])}
function jour(d,k){const o=C[k];if(!o)return null;const h=n=>new Date(d+"T"+String(n).padStart(2,"0")+":00:00").getTime(),S=o.S,t9=temp(S,h(9)),t15=temp(S,h(15));if(t15==null)return null;
 const J=S.filter(z=>z[5]&&z[0]+z[5]*36e5>h(8)&&z[0]<h(19));let mm=0,V=0,sy="",dm=1e15;const P=[],nuit=/snow|sleet/,W=J.map(z=>z[3]).join(" ");
 J.forEach(z=>{const a=Math.max(z[0],h(8)),b=Math.min(z[0]+z[5]*36e5,h(19)),q=z[4]*(b-a)/(z[5]*36e5);mm+=q;V=Math.max(V,z[2]*3.6);if(z[4]/z[5]>=.15){const x=P[P.length-1];x&&x[1]>=a?x[1]=b:P.push([a,b])}const m=Math.abs(z[0]+z[5]*18e5-h(13));if(m<dm){dm=m;sy=z[3]}});
 const pl=mm>=.5&&P.length,hh=t=>new Date(t).getHours()+"h",neige=pl&&nuit.test(W),or=/thunder/.test(W);
 const ic=or?"⛈":neige?"🌨":pl?(mm<2&&/clear|fair|partly/.test(sy+W)?"🌦":"🌧"):/clearsky/.test(sy)?"☀️":/fair/.test(sy)?"🌤":/partly/.test(sy)?"⛅":/fog/.test(sy)?"🌫":"☁️";
 const mot=or?"orages":neige?"neige":pl?"pluie":/clearsky|fair/.test(sy)?"soleil":/partly/.test(sy)?"éclaircies":/fog/.test(sy)?"brouillard":"nuageux",loin=J.some(z=>z[5]==6);
 return{ic,mot,pl:!!pl||or,q:pl?(P.length>2?"par moments":P.map(x=>hh(x[0])+"-"+hh(x[1])).join(" et ")):"",mm,t9,t15,V,loin}}
const deg=t=>t==null?"":r1(t)+"°"+(t<=3?" 🥶":t>=30?" 🥵":"");
function remplir(){try{if(fin!="agenda"||PR!="p0")return;const auj=agToday(),max=agShift(auj,9);
 document.querySelectorAll("[data-metd]").forEach(b=>{const d=b.dataset.metd;if(!agList(d).some(x=>!x.pause)){b.textContent="";return}if(d<auj||d>max){b.textContent="";if(b.dataset.metl!==undefined&&d>max)b.innerHTML='<span class="sm2">🌡 Météo : elle s’affichera 9 jours avant.</span>';return}
  const L=lieu(d),k=cle(L.p),o=C[k];if(!o||Date.now()-o.t>36e5)prendre(k);const x=jour(d,k);if(b.dataset.metl===undefined){b.textContent=x?" "+x.ic+" "+r1(x.t15)+"°":"";return}
  if(!x){b.innerHTML='<span class="sm2">'+(KO[k]?"🌡 Météo indisponible (réseau).":BUSY[k]?"🌡 Météo…":"")+"</span>";return}
  b.innerHTML='<a class="metl'+(x.pl?" metp":"")+'" target="_blank" rel="noopener" href="https://www.google.com/search?q='+encodeURIComponent("météo "+(L.n||"Montbartier"))+'"><span class="meti">'+x.ic+"</span> <b>"+x.mot+(x.q?" "+x.q:"")+"</b>"+(x.pl&&x.mm>=.5?" ("+(x.mm<1?"<1":r1(x.mm))+" mm)":"")+(x.t9!=null?" · 9h <b>"+deg(x.t9)+"</b>":"")+" · 15h <b>"+deg(x.t15)+"</b>"+(x.V>=36?" · 💨 "+r1(x.V)+" km/h":"")+" ›</a><small>"+(L.n?e2(L.n)+" · ":"")+(x.loin?"tendance, à confirmer · ":"")+"mis à jour à "+new Date(o.t).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})+" · MET Norway</small>"})}catch(e){}}
["renderMain","renderList"].forEach(n=>{const f=window[n];if(typeof f=="function")window[n]=function(){const r=f.apply(this,arguments);remplir();return r}});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState=="visible")remplir()});setInterval(()=>{if(document.visibilityState=="visible")remplir()},6e5);
const s=document.createElement("style");s.textContent=".metl{display:inline-block;text-decoration:none;color:inherit;background:var(--card);border:1px solid var(--bd,#cbd5da);border-radius:10px;padding:8px 12px;font-size:15px;line-height:1.5}.metp{border:2px solid #2f7fc1;background:#eaf4fc;color:#123a5c}.meti{font-size:22px;vertical-align:-3px}[data-metl]{margin:6px 0}[data-metl] small{display:block;opacity:.7;margin-top:3px}[data-metd]:not([data-metl]){font-weight:600;white-space:nowrap}";document.head.append(s);
window.__meteo={remplir,jour,lieu};
})();
