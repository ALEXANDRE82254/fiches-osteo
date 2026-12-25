/* Avant d'envoyer un texte à Claude : noms, téléphones, e-mails, adresse et date de naissance sont remplacés par des codes (NOM_1…), puis remis dans la réponse.
   Ne change rien aux photos : ce qui est écrit dessus reste visible. */
(function(){
"use strict";
const AI=/^https:\/\/api\.anthropic\.com\/v1\/messages/,nz=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
/* mots courants ou d'anatomie qui sont aussi des noms de famille : jamais remplacés seuls, seulement collés au prénom */
const STOP=new Set("gauche droit droite haut bas dos bras main mains pied pieds jambe tete cou col nez bouche dent dents coeur foie ventre bon bonne petit petite grand grande gros grosse long longue court courte blanc blanche noir noire roux rose brun vert leger fort forte dur mou faible vieux jeune neuf cheval chien chat poulain jument poney mars mai avril juin juillet aout lundi mardi mercredi jeudi vendredi samedi dimanche monsieur madame mademoiselle docteur pere mere fils fille enfant les des une pour avec sans dans sur sous puis est pas plus moins tres bien mal bilan seance douleur sacrum bassin".split(" "));
const rx=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),AC={a:"aàâä",c:"cç",e:"eéèêë",i:"iîï",o:"oôö",u:"uùûü",y:"yÿ"},pat=s=>nz(s).split("").map(c=>AC[c]?"["+AC[c]+"]":/[\s'’-]/.test(c)?"[\\s'’-]+":rx(c)).join(""),L0="(?<![\\p{L}\\p{N}_])",L1="(?![\\p{L}\\p{N}_])";
const MO=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
function who(){const o={n:[],p:[],f:[],a:[],d:[],full:[]};let k="",d=null;try{if(!fin){k=kind();d=obj()}}catch(e){}if(!d)return o;const P=(n,p)=>{n=String(n||"").trim();p=String(p||"").trim();if(n)o.n.push(n);if(p)o.p.push(p);if(n&&p)o.full.push([p,n],[n,p])};
 let c=d;if(k=="human"||k=="ped"){P(d.nom,d.pre);if(d.par)String(d.par).split(/\s+(?:et|&)\s+|[,;/]/).forEach(x=>x.trim()&&o.f.push(x.trim()))}else if(k=="dog")P(d.pn,d.pp);else if(k=="horse"){c=byId("client",d.cl)||{};P(c.nom,c.pp)}else if(k=="client")P(d.nom,d.pp);
 [c.adr,c.cp&&/[a-zà-ÿ]/i.test(c.cp)?c.cp:""].forEach(x=>{x=String(x||"").trim();if(x.length>5)o.a.push(x)});
 const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec((k=="human"||k=="ped")&&d.naiss||"");if(m)o.d=[m[0],m[3]+"/"+m[2]+"/"+m[1],+m[3]+"/"+ +m[2]+"/"+m[1],m[3]+"."+m[2]+"."+m[1],m[3]+"-"+m[2]+"-"+m[1],+m[3]+" "+MO[+m[2]-1]+" "+m[1],(+m[3]==1?"1er":m[3])+" "+MO[+m[2]-1]+" "+m[1]];return o}
/* noms de tous les patients et propriétaires : cachés aussi dans une note libre, s'ils sont écrits avec une majuscule */
function tous(){const S=new Set(),ad=x=>String(x||"").split(/[\s'’-]+/).forEach(w=>{w=nz(w);if(w.length>3&&!STOP.has(w))S.add(w)});try{D.human.concat(D.ped).forEach(d=>ad(d.nom));D.client.forEach(d=>ad(d.nom));D.dog.forEach(d=>ad(d.pn))}catch(e){}return S}
function masker(){const M=[],W=who(),ALL=tous();const code=(t,v)=>{const x=M.find(z=>z.v===v&&z.t==t);if(x)return x.c;const c=t+"_"+(M.length+1);M.push({t,v,c});return c};
 const rep=(s,re,t)=>s.replace(re,v=>code(t,v)),lit=(s,x,t)=>x&&nz(x).length>1?rep(s,new RegExp(L0+pat(x)+L1,"giu"),t):s;
 return{M,run(s){s=String(s);
  W.a.forEach(x=>s=lit(s,x,"ADRESSE"));W.d.forEach(x=>s=lit(s,x,"NAISSANCE"));
  s=rep(s,/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,"MAIL");s=rep(s,/(?<!\d)[12][ .]?\d\d[ .]?(?:0[1-9]|1[0-2])[ .]?\d[\dAB][ .]?\d{3}[ .]?\d{3}(?:[ .]?\d\d)?(?!\d)/g,"NUMERO");s=rep(s,/(?<![\d+])(?:(?:\+|00)33[ .-]?(?:\(0\)[ .-]?)?|0)[1-9](?:[ .-]?\d\d){4}(?!\d)/g,"TEL");
  W.full.forEach(([a,b])=>s=rep(s,new RegExp(L0+pat(a)+"\\s+"+pat(b)+L1,"giu"),"NOM"));W.f.forEach(x=>s=lit(s,x,"NOM"));
  W.n.concat(W.p).forEach(x=>{if(!STOP.has(nz(x)))s=lit(s,x,"NOM")});
  return s.replace(/(?<![\p{L}\p{N}_])\p{Lu}[\p{L}]{3,}(?![\p{L}\p{N}_])/gu,w=>ALL.has(nz(w))?code("NOM",w):w)},
  back(t){return String(t).replace(/\b(NOM|TEL|MAIL|ADRESSE|NAISSANCE|NUMERO)[_ ](\d+)\b/gi,(a,k,n)=>{const x=M[+n-1];return x&&x.t==k.toUpperCase()?x.v.replace(/["\\\r\n]+/g," "):a})}}}
const F0=window.fetch;window.fetch=async function(u,o){if(typeof u!="string"||!AI.test(u)||!o||typeof o.body!="string")return F0.apply(this,arguments);
 const b=JSON.parse(o.body),K=masker();(b.messages||[]).forEach(m=>{if(typeof m.content=="string")m.content=K.run(m.content);else(m.content||[]).forEach(c=>{if(c.type=="text")c.text=K.run(c.text)})});
 if(!K.M.length)return F0.call(this,u,o);
 b.system=(b.system||"")+"\nLes codes comme NOM_1, TEL_2 ou ADRESSE_3 remplacent des données personnelles : recopie-les exactement, sans les expliquer.";
 const r=await F0.call(this,u,Object.assign({},o,{body:JSON.stringify(b)}));if(!r.ok)return r;const j=await r.json();(j.content||[]).forEach(c=>{if(c.text)c.text=K.back(c.text)});return new Response(JSON.stringify(j),{status:r.status,headers:{"content-type":"application/json"}})};
window.__masque=masker;
})();
