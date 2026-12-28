/* Appareil neuf relié à Google dès le premier écran : on montre les fiches et les réglages arriver, puis on ouvre l'appli. */
(function(){
"use strict";
const e2=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),N=n=>(+n||0).toLocaleString("fr-FR"),pl=(n,a,b)=>"<b>"+N(n)+"</b> "+(n>1?b:a);
const mail=()=>{try{return localStorage.getItem("gd_hint")||""}catch(e){return""}};
function aller(){const o=document.createElement("div");o.id="retour";o.innerHTML='<div class="card"><img src="icon-512.png" alt="Ostéo 360" width="100" height="100" style="border-radius:22px"><h2>Je récupère tes fiches</h2><div id="rtb" role="status"></div></div>';document.body.append(o);let H="",t0=Date.now(),fini=false;
 const fin=()=>{fini=true;clearInterval(T);o.remove();try{window.__homeDraw&&window.__homeDraw()}catch(e){}};
 const B=()=>o.querySelector("#rtb"),ligne=(k,t)=>'<p class="rtl">'+(k==1?"✅":k==0?"⏳":"⚪")+" <span>"+t+"</span></p>";
 const dessine=()=>{if(fini)return;const s=window.__gdst?window.__gdst():{},cl=window.__cof&&window.__cof.locked(),p=typeof prGet=="function"&&prGet("p0").ok,done=s.at>=t0&&!s.busy&&!s.er;let h=ligne(1,"Compte Google relié"+(mail()?" : <b>"+e2(mail())+"</b>":""));
  if(s.er&&!s.busy&&!cl)h+='<p class="rta">⚠ '+e2(s.er)+'</p><button type="button" class="pri" data-rt="re">🔄 Réessayer</button> <button type="button" data-rt="go">Continuer sans attendre</button>';
  else if(cl){h+=ligne(0,"Mot de passe du cabinet")+'<p>Tes fiches sont chiffrées. Tape le mot de passe que tu as écrit sur papier, <b>une seule fois</b> sur cet appareil.</p><button type="button" class="pri" data-cof="in">🔑 Taper le mot de passe</button>'}
  else if(done&&!p)h+='<p class="rta"><b>Ce compte Google ne contient pas de fiches.</b> Tu en as peut-être un autre : regarde sur ton autre appareil, dans Réglages, « Mes appareils ».</p><button type="button" class="pri" data-rt="autre">☁ Choisir un autre compte</button> <button type="button" data-rt="go">Commencer avec une fiche neuve</button>';
  else if(done){const L=[pl(D.human.length+D.ped.length,"patient","patients"),pl(D.dog.length,"chien ou chat","chiens et chats"),pl(D.horse.length,"cheval","chevaux")];let ia="";try{ia=localStorage.getItem("aiKey")}catch(e){}
   h+=ligne(1,"Fiches : "+L.join(", "))+ligne(1,"Praticiens, planning, tarifs, textes et signature")+(ia||(window.__devCol&&window.__devCol())?"":'<p class="sm2">Reste à faire sur cet appareil si tu veux l’aide de Claude : Réglages, « Clé API ». Elle ne passe jamais par Google.</p>')+'<button type="button" class="pri" data-rt="go">✔ Ouvrir l’appli</button>'}
  else h+=ligne(0,s.tot?"Fiches et réglages : <b>"+N(s.done)+" / "+N(s.tot)+"</b>":"Je cherche tes fiches…")+(s.tot?'<div class="rtp"><i style="width:'+Math.round(100*s.done/s.tot)+'%"></i></div>':"")+'<p class="sm2">Laisse l’écran allumé.</p>'+(p?'<button type="button" data-rt="go">Commencer pendant que le reste arrive</button>':"");
  if(h!=H){H=h;B().innerHTML=h}};
 o.addEventListener("click",async e=>{const b=e.target.closest("[data-rt]");if(!b)return;const a=b.dataset.rt;if(a=="go")return fin();b.disabled=true;t0=Date.now();try{if(a=="autre")await window.__driveLogin(true);await window.__driveConnect()}catch(x){}H="";dessine()});
 const T=setInterval(dessine,400);dessine()}
window.__appReady.then(()=>{if(window.__neufG){window.__neufG=0;aller()}});
const c=document.createElement("style");c.textContent="#retour{position:fixed;inset:0;z-index:9500;background:var(--bg,#fff);overflow:auto;padding:16px;display:flex}#retour .card{margin:auto;width:100%;max-width:480px;text-align:center}#retour h2{margin:8px 0 12px}#rtb{text-align:left;font-size:16px}#rtb button{width:100%;min-height:50px;font-size:17px;margin:6px 0}.rtl{display:flex;gap:10px;margin:10px 0}.rtl span{min-width:0;overflow-wrap:anywhere}.rta{background:#fff3cd;color:#664d03;border-radius:10px;padding:10px}.rtp{height:12px;border-radius:6px;background:#dfe6ea;overflow:hidden}.rtp i{display:block;height:100%;background:#1f2f86}";document.head.append(c);
})();
