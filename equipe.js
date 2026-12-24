/* Recettes : récapitulatif des séances de toute l'équipe, pour les rétrocessions. Visible seulement par le titulaire (p0), derrière son code.
   Une séance compte dès qu'elle est dans une fiche au nom du praticien, même si son règlement n'a pas été noté. */
(function(){
"use strict";
const TYP={horse:"Équin",dog:"Canin",human:"Humain",ped:"Pédiatrie"},SN="?";
const fd=d=>d.slice(8,10)+"/"+d.slice(5,7)+"/"+d.slice(0,4),jr=d=>["dim.","lun.","mar.","mer.","jeu.","ven.","sam."][new Date(d+"T12:00:00").getDay()];
const pay=(k,c)=>k=="human"||k=="ped"?c.pay===true||c.pay=="Payé"||c.pay==="true"||c.pay==="on":c.pay=="Payé";
function rows(){const r=[],now=today();Object.keys(TYP).forEach(k=>(D[k]||[]).forEach(d=>(d.consults||[]).forEach(c=>{const dt=typeof c.date=="string"?c.date:"";if(!/^\d{4}-\d\d-\d\d/.test(dt)||dt>now)return;
 let a=amt(c.tarif||"");if(isNaN(a))a=k=="dog"?+dogDef(d):k=="horse"?0:+hDef(k,dt,d);
 const nm=k=="horse"?(d.nom||"")+" · "+cname(byId("client",d.cl)):k=="dog"?[d.nom,[d.pn,d.pp].filter(Boolean).join(" ")].filter(Boolean).join(" · "):fnm(d);
 r.push({d:dt.slice(0,10),pr:c.prat||SN,pn:c.pratn||"",k,id:k+d.id,nm,a:a||0,ok:pay(k,c),st:c.pay===true?"Payé":String(c.pay||"")})})));return r.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0)}
function who(R){const L=prAct().map(p=>p.id);R.forEach(x=>{if(x.pr!=SN&&!L.includes(x.pr))L.push(x.pr)});if(R.some(x=>x.pr==SN))L.push(SN);
 return L.map(id=>{const p=prAll().find(z=>z.id==id),y=!p&&R.find(x=>x.pr==id&&x.pn);return{id,n:id==SN?"Sans nom":p?prName(p):y?y.pn:"Ancien praticien"}})}
const days=l=>new Set(l.map(x=>x.d)).size,sum=l=>Math.round(l.reduce((s,x)=>s+x.a,0)*100)/100,yr=R=>R.filter(x=>x.d.slice(0,4)==String(RY)),per=()=>(RM?MN[+RM-1]+" ":"")+RY;
function html(){const Y=yr(rows()),W=who(Y),F=Y.filter(x=>!RM||x.d.slice(5,7)==RM),c=l=>l.length?'<b>'+l.length+'</b> <span class="sub" style="white-space:nowrap">('+days(l)+' j)</span>':"";
 return'<div class="card" id="equipe"><h3>👥 Séances de l’équipe en '+RY+'</h3><p class="sub">Nombre de séances notées au nom de chacun, même si le règlement n’a pas été validé. Entre parenthèses : les jours où il est venu. Toi seul vois ce tableau.</p>'
 +'<div style="overflow:auto"><table class="ft"><tr><th></th>'+W.map(w=>'<th>'+eh(w.n)+'</th>').join("")+'<th>Total</th></tr>'
 +MN.map((n,i)=>{const mm=String(i+1).padStart(2,"0"),l=Y.filter(x=>x.d.slice(5,7)==mm);return'<tr'+(RM==mm?' style="outline:2px solid var(--ac)"':"")+'><td>'+n+'</td>'+W.map(w=>'<td>'+c(l.filter(x=>x.pr==w.id))+'</td>').join("")+'<td>'+(l.length?'<b>'+l.length+'</b>':"")+'</td></tr>'}).join("")
 +'<tr><td><b>Année</b></td>'+W.map(w=>'<td>'+c(Y.filter(x=>x.pr==w.id))+'</td>').join("")+'<td><b>'+Y.length+'</b></td></tr></table></div>'
 +'<h3 style="margin-top:16px">Pour les rétrocessions : '+per()+'</h3><p class="sub">Choisis le mois en haut de la page.</p>'
 +W.map(w=>{const l=F.filter(x=>x.pr==w.id),no=l.filter(x=>!x.ok),by={};l.forEach(x=>(by[x.d]=by[x.d]||[]).push(x));
  return'<details style="border-top:1px solid var(--bd);padding:8px 0"><summary><b>'+eh(w.n)+'</b> : '+l.length+' séance'+(l.length>1?"s":"")+' · '+eur(sum(l))+'</summary>'+(l.length?'<p style="margin:6px 0">'+days(l)+' jour(s) de présence · '+new Set(l.map(x=>x.id)).size+' patient(s)<br>'+Object.keys(TYP).filter(k=>l.some(x=>x.k==k)).map(k=>TYP[k]+" : "+l.filter(x=>x.k==k).length).join(" · ")+'<br>Règlement noté : '+(l.length-no.length)+' ('+eur(sum(l.filter(x=>x.ok)))+')'+(no.length?'<br><b style="color:#c0392b">Règlement non noté : '+no.length+' ('+eur(sum(no))+')</b>':"")+'</p><table class="ft">'+Object.keys(by).map(d=>'<tr><td style="white-space:nowrap">'+jr(d)+" "+fd(d)+'</td><td>'+by[d].length+'</td><td>'+by[d].map(x=>eh(x.nm||"Sans nom")).join(", ")+'</td></tr>').join("")+'</table>':'<p class="sub">Aucune séance sur cette période.</p>')+'</details>'}).join("")
 +(W.some(w=>w.id==SN)?'<p class="sub">« Sans nom » : séance sans praticien. Ouvre la fiche et touche « Choisir » à côté de « Praticien non précisé ».</p>':"")
 +'<p><button type="button" data-eqx="m">⬇ Nombre par mois (Excel)</button> <button type="button" data-eqx="d">⬇ Liste des séances (Excel)</button></p></div>'}
const f0=finView;finView=function(){const h=f0.apply(this,arguments);if(fin!="rec")return h;
 try{if(PR!="p0")return h.replace('<div class="card"','<p class="sub">'+eh(prName(prGet("p0")))+' voit aussi le nombre de tes séances et leur montant, pour les rétrocessions.</p><div class="card"');
  if(prAct().length<2&&!rows().some(x=>x.pr!=SN&&x.pr!="p0"))return h;return h.replace('<div class="card"',()=>html()+'<div class="card"')}catch(e){console.error(e);return h}};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-eqx]");if(!b||PR!="p0"||finLocked("rec"))return;const Y=yr(rows()),W=who(Y);
 if(b.dataset.eqx=="m")saveCsv("Séances équipe par mois "+RY+".csv",[["Mois"].concat(...W.map(w=>[w.n+" : séances",w.n+" : jours",w.n+" : montant (€)"]))].concat(MN.map((n,i)=>[n].concat(...W.map(w=>{const l=Y.filter(x=>x.pr==w.id&&+x.d.slice(5,7)==i+1);return[l.length,days(l),cm(sum(l))]})))));
 else saveCsv("Séances équipe "+RY+(RM?" "+RM:"")+".csv",[["Date","Praticien","Type","Patient","Tarif (€)","Règlement noté"]].concat(Y.filter(x=>!RM||x.d.slice(5,7)==RM).map(x=>[x.d,W.find(w=>w.id==x.pr).n,TYP[x.k],x.nm,cm(x.a),x.ok?"Oui":x.st||"Non"])))});
})();
