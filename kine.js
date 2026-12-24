/* Anciens patients et bilans Kiné 4000 : import sur l'appareil (PATIENTS.TXT + TRAITEMENT.TXT, et DSMDOC.FIC + DSMDOC.MMO pour les bilans), recherche, ouverture en fiche.
   Aucune donnée de patient dans ce fichier : il est public. Rangement : collection « kine », par paquets de 400.
   Une ligne = [n°, nom, prénom, naissance, tél, tél 2, adresse, CP, ville, note, type (h/dog/client/ecurie), [[date, séances, n° traitement]…], homonyme]
   Bilans : collection « kineb », mêmes paquets, {n° patient : [{t:"a"|"e", d, h:[[titre, texte]…], c:[[date, motif, traitement, suite, test de Dejarnette]…], p:{champs à préremplir}}…]} */
(function(){
"use strict";
const N=400,MAX=40;let KA=[],IDX=null,on=false;
const key=s=>nz(s).replace(/[^a-z0-9]+/g," ").trim(),digs=s=>String(s||"").replace(/\D/g,"");
const fr=d=>d?d.slice(8,10)+"/"+d.slice(5,7)+"/"+d.slice(0,4):"";
const isoD=s=>{const m=/^((?:19|20)\d\d)(\d\d)(\d\d)$/.exec((s||"").trim());if(!m)return"";const t=new Date(m[1]+"-"+m[2]+"-"+m[3]+"T12:00:00Z");return isNaN(t)||t.getUTCDate()!=+m[3]||t>Date.now()?"":m[1]+"-"+m[2]+"-"+m[3]};
const tel=s=>{const v=(s||"").trim(),g=digs(v);return g.length==10?g.replace(/(..)(?=.)/g,"$1 "):g.length<6?"":v};
const cap=s=>(s||"").toLowerCase().replace(/(^|[\s'’-])([a-zà-ÿ])/g,(m,a,b)=>a+b.toUpperCase());
const clean=s=>(s||"").replace(/[\x00-\x1f]+/g," ").replace(/\s+/g," ").trim();
function typ(n,p){const w=(key(n)+" "+key(p)).split(" "),h=x=>w.includes(x);if(/^a (chevaux|ecurie)\b/.test(key(n))||h("ecurie"))return"ecurie";if(h("chien")||h("chat"))return"dog";if(h("cheval")||h("chevaux"))return"client";return"h"}
function parseP(t){const out=[];let c=null,bad=0;t.split(/\r?\n/).forEach(l=>{const n=l.split(";").length-1;
  if(n>=9&&/^\d{1,6};[^;]+;[^;]*;(Monsieur|Madame|Enfant|Mademoiselle|)(;|$)/.test(l)){c=l.split(";");out.push(c)}
  else if(l.trim()){if(c&&c.length<13){const x=l.split(";");c[c.length-1]+="\n"+x[0];c.push(...x.slice(1))}else bad++}});return{out,bad}}
function parseT(t){const out=[],re=/^(\d{1,6});([^;\r\n]*);([^;\r\n]*);(\d{0,8});[^;\r\n]*;(\d*);\d*;[^;\r\n]*;/gm;let m;while((m=re.exec(t)))out.push({id:+m[1],k:key(m[2])+"|"+key(m[3]),d:isoD(m[4]),n:+m[5]||0});return out}
function build(P,T){const by=new Map(),rows=[];let dup=0;
 P.forEach(p=>{const a=clean(p[4]),b=clean(p[5]),r=[p[0],clean(p[1]),clean(p[2]),isoD(p[8]),tel(p[10]),tel(p[11]),[a,b].filter(Boolean).join(", "),/^\d{5}$/.test(p[6].trim())?p[6].trim():"",clean(p[7]),[p[9],p[12]].map(clean).filter(Boolean).join(" · "),typ(p[1],p[2]),[],0];
  const k=key(r[1])+"|"+key(r[2]),L=by.get(k)||[],s=r[3]&&L.find(x=>x[3]==r[3]);
  if(s){dup++;if(r[4]&&digs(r[4])!=digs(s[4])){if(!s[4])s[4]=r[4];else if(!s[5])s[5]=r[4];else if(digs(s[5])!=digs(r[4]))s[9]=[s[9],"Autre tél : "+r[4]].filter(Boolean).join(" · ")}
   if(!s[7]&&!s[8]&&!s[6]){s[6]=r[6];s[7]=r[7];s[8]=r[8]}if(!s[5])s[5]=r[5];if(r[9]&&!s[9].includes(r[9]))s[9]=[s[9],r[9]].filter(Boolean).join(" · ");return}
  L.push(r);by.set(k,L);rows.push(r)});
 let tr=0;by.forEach(L=>{if(L.length>1)L.forEach(r=>r[12]=1)});
 T.forEach(t=>{const L=by.get(t.k);if(!L||L.length!=1||!t.d)return;L[0][11].push([t.d,t.n,t.id]);tr++});
 rows.forEach(r=>r[11].sort((a,b)=>a[0]<b[0]?-1:1));return{rows,dup,tr}}
/* --- bilans : base « DSMDOC » de Kiné 4000 (lecture seule) --- */
const DEC=new TextDecoder("windows-1252"),ENT={amp:"&",lt:"<",gt:">",quot:'"',apos:"'"};
const unx=t=>t.replace(/&(?:#(\d+)|(\w+));/g,(m,n,w)=>n?(+n<32&&n!=10&&n!=13&&n!=9?" ":String.fromCharCode(n)):ENT[w]||m).replace(/\r\n?/g,"\n").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
function memo(M,V,o){const L=[];let n=0;while(o>0&&o+21<=M.length&&n++<60){const u=Math.min(V.getUint32(o+6,true),9000);L.push(M.subarray(o+21,o+21+u));const lo=V.getUint32(o+11,true),hi=V.getUint32(o+15,true);if(hi||!lo)break;o=lo}
 let z=0;L.forEach(x=>z+=x.length);const B=new Uint8Array(z);z=0;L.forEach(x=>{B.set(x,z);z+=x.length});return DEC.decode(B.subarray(19))}
function docs(fb,mb){const F=new Uint8Array(fb),M=new Uint8Array(mb),V=new DataView(mb),VF=new DataView(fb),R=161,out=[],dg=(p,n)=>{for(let i=0;i<n;i++){const c=F[p+i];if(c<48||c>57)return false}return true},ok=p=>F[p]===0&&dg(p+1,8)&&F[p+9]===0&&F[p+10]===50&&F[p+11]===48&&dg(p+12,6);
 let p=0;for(p=2000;p<F.length-R;p++)if(ok(p)&&(p+R+18>F.length||ok(p+R)))break;
 for(;p+101<=F.length;p+=R){if(!ok(p))continue;const o=VF.getUint32(p-47,true);if(o===0xffffffff)continue;const s=(a,b)=>DEC.decode(F.subarray(p+a,p+b)).replace(/\0/g,"");
  const x=memo(M,V,o),e=x.indexOf("</VALEURS>"),h=/^([^\r\n\0]{3,80}\.rmf)\r?\n/.exec(x);if(!h||e<0)continue;const v={},re=/<(\w+)>([^<]+)<\//g,t=x.slice(0,e);let m;while((m=re.exec(t))){const w=unx(m[2]);if(w)v[m[1]]=w}
  out.push({f:h[1],d:s(10,18),/* table et n° sont écrits au début de l'enregistrement, avant le texte */tab:s(-77,-70),id:+s(-70,-60).replace(/\D/g,"")||0,v})}return out}
const jn=(a,s)=>a.filter(Boolean).join(s||" "),uq=a=>a.filter((x,i)=>x&&a.indexOf(x)==i);
function form(g){const v=g.v,ped=/diatrique/.test(g.f),hum=/HUMAINE/.test(g.f),H=[],h=(t,...a)=>{const x=jn(uq(a)," · ");if(x&&x!="0")H.push([t,x])},on=n=>v["COCHE_"+n]=="1",S=n=>v["SAISIE_"+n],B=n=>v["COMBO_"+n],N=(a,...k)=>k.map(i=>v[a+i]),P={};
 if(!ped&&!hum){Object.keys(v).forEach(k=>{if(v[k]!="0"&&v[k]!="-1"&&!/^ALIB/.test(k))H.push([k.replace(/_/g," ").toLowerCase(),v[k]])});return{t:"x",d:isoD(g.d),h:H,c:[],p:{}}}
 h("Antécédents ostéo",v.C1_COCHE_1=="1"&&"Jamais",v.C1_ATD);h("Envoyé par",v.C1_ENVO);
 if(ped){const lieu=jn([B(7),S(1)]),acc=jn(uq([S(9),S(12)])," · ");
  h("Grossesse",B(5)&&"n° "+B(5),S(2));h("Travail de la maman",S(3),on(1)&&"en arrêt",S(4));h("Accouchement",isoD(S(5))?"le "+fr(isoD(S(5))):S(5),(B(6)||S(6))&&"terme J"+(B(6)||" ")+(S(6)||""),S(7));h("Lieu",lieu);h("Obstétricien",S(8));h("Déroulement",acc);h("Temps de travail",S(10)&&S(10)+" h",on(2)&&"déclenchement",S(11));h("Instrumental",B(1));
  h("Poids et taille",S(13)&&S(13)+(/\d$/.test(S(13))?" kg":""),S(14)&&S(14)+(/\d$/.test(S(14))?" cm":""));h("Reprise de la maman",S(15));
  h("Médecin",jn([B(3)&&B(3).toLowerCase(),S(27)]));h("Vaccins",S(28));h("Divers",S(29));
  Object.assign(P,{gr_d:S(2),trm:S(3),acc_d:isoD(S(5)),lieu,obst:S(8),acc_n:jn(uq([acc,B(1),S(11)])," · "),ped_m:S(27),vacc:S(28),divers:S(29)})}
 else{const gen=jn(uq(N("GENE",1,2,3,4,5,6,7,8,9))," · "),chr=jn(uq(N("CHR",1,2,3,4,5,6,7,8,9,10,11,12,13).map(x=>x&&x.replace(/^CESARIENNEFRACTURES$/,"CESARIENNE")))," · "),med=jn(uq([17,18,20,21,22].map(B).concat(S(23)).filter(x=>x!="D"&&x!="G"))," · "),dig=jn(uq([B(13),B(25),B(26),S(20)])," · "),gu=jn(uq([B(14),B(27),B(28),S(22)])," · "),mus=jn(uq([B(15),B(29),S(19)])," · "),orl=jn(uq([B(16),B(23),B(24),S(21)])," · "),sp=jn(uq([B(8),S(32),B(56),S(33),B(30),S(41),S(25)].filter(x=>x!="0"))," · ");
  h("Médecin traitant",v.MED_TRAIT);h("Général",gen);h("Fractures",v.FRACTURES);h("Chirurgie",chr);h("Digestif",dig);h("Génito-urinaire",gu);h("Musculo-squelettique",mus);h("O.R.L.",orl);h("Médicaments",med);h("Travail",S(24));h("Sport",sp);
  Object.assign(P,{mt:v.MED_TRAIT,pg1:gen?"Autre":"",pg1_n:gen,dg1_n:dig,gu1_n:gu,orl1_n:orl,md1_n:med,travail:S(24),sp1_n:sp,autre:jn([v.FRACTURES&&"Fractures : "+v.FRACTURES,chr&&"Chirurgie : "+chr,mus&&"Musculo-squelettique : "+mus],"\n")})}
 const C=[];for(let n=1;n<=10;n++){const q=r=>Object.keys(v).filter(k=>r.test(k)).map(k=>v[k]),c="C"+n+"_",t="T"+n+"_",M=[];
  if(ped&&n==1){const m=(i,l,j,x)=>{if(on(i)||S(j))M.push(jn([l+(x?" "+x:""),S(j)]," : "))};m(3,"Rotation cervicale privilégiée",16,B(2));m(4,"Hoquet",17,on(5)&&"(in utero)");if(on(5)&&!on(4)&&!S(17))M.push("Hoquet in utero");m(6,"Régurgitations",18);if(on(7))M.push("Colites");m(8,"Allaitement",19);m(9,"Constipation",20);m(10,"Otites",21,jn([on(11)&&"G",on(12)&&"D"]));m(13,"Rhinopharyngite",22);m(14,"Conjonctivite",23);m(15,"Hyperactif",24);m(16,"Problèmes de sommeil",25);if(S(26))M.push(S(26))}
  if(v[c+"POURC"]||v[c+"TEXTEPOURC"])M.push("Douleur restante : "+jn([v[c+"POURC"]&&v[c+"POURC"]+" %",v[c+"TEXTEPOURC"]]));
  for(let j=1;j<=3;j++){const a=c+j+"_",niv=j==1?q(new RegExp("^C"+n+"_\\d+$")):[],cot=j==1?q(new RegExp("^C"+n+"_COMBO(_\\d+)?$")):[];
   const l=jn([v[a+"DOU"]||v[a+"DOU1"],v[a+"CER"],jn(niv),jn(cot)||jn([v[a+"D"]=="1"&&"D",v[a+"G"]=="1"&&"G"]),v[a+"ILIA"]&&"· irradiation "+jn([v[a+"ILIA"],v[a+"POST"]]),!v[a+"ILIA"]&&v[a+"POST"],(v[a+"DEPUIS_JOUR"]||v[a+"DEPUIS_MOIS"]||v[a+"DEPUIS_MOIS1"])&&"· depuis "+jn([v[a+"DEPUIS_JOUR"],(v[a+"DEPUIS_MOIS"]||v[a+"DEPUIS_MOIS1"]||"").toLowerCase()])]);if(l)M.push(l.replace(/^· /,""));
   if(v[a+"TEXTE"])M.push(v[a+"TEXTE"]);["TEXTEA","TEXTEB"].forEach(x=>v[a+x]&&M.push(v[a+x]));const g2=jn([v[a+"COMB_AGG"],v[a+"TEXTEC"]]," · ");if(g2)M.push("Aggravants : "+g2)}
  const dj=jn([(v[t+"OSTE_COM"]||v[t+"OSTE1_COM"])&&"Dejarnette "+jn([v[t+"OSTE_COM"]&&"K"+v[t+"OSTE_COM"],v[t+"OSTE1_COM"]]),jn(q(new RegExp("^T"+n+"_COMBO_\\d+$"))),v[t+"OSTE_TEXTE"]]," · "),tr=jn([dj,v[t+"TRAIT"],v[t+"TRAIT1"]],"\n"),su=jn([(v[t+"REVOIR"]||v[t+"REVOIR_2COMB"]||v[t+"REVOIR_TEXTE"])&&"À revoir : "+jn([v[t+"REVOIR"],(v[t+"REVOIR_2COMB"]||"").toLowerCase(),v[t+"REVOIR_TEXTE"]]),v[t+"FAIRE"]&&"Prochaine séance : "+v[t+"FAIRE"]],"\n");
  const da=isoD(v[c+"DATE"]);if(da||M.length||tr||su)C.push([da,M.join("\n"),tr,su,dj])}
 Object.keys(P).forEach(k=>P[k]||delete P[k]);return{t:ped?"e":"a",d:isoD(g.d),h:H,c:C,p:P}}
async function impB(fb,mb,rows,say){say("Lecture des bilans…");await new Promise(r=>setTimeout(r,30));const G=docs(fb,mb),byT=new Map(),byP=new Map();rows.forEach((r,i)=>{byP.set(+r[0],i);r[11].forEach(t=>t[2]&&byT.set(t[2],i))});
 const n=Math.ceil(rows.length/N),out=Array.from({length:n},()=>({}));let ok=0,no=0,sc=0;
 G.forEach(g=>{const i=g.tab=="OKINE"?byT.get(g.id):g.tab=="PATIENT"?byP.get(g.id):null;if(i==null){no++;return}const x=form(g);sc+=x.c.length;const o=out[Math.floor(i/N)],k=rows[i][0];(o[k]=o[k]||[]).push(x);ok++});
 out.forEach(o=>Object.keys(o).forEach(k=>o[k].sort((a,b)=>((a.c[0]||[])[0]||a.d)<((b.c[0]||[])[0]||b.d)?1:-1)));
 for(let i=0;i<n;i++){await db.doc("kineb/b"+i).set({b:out[i],n:i});say("Bilans… "+Math.round(100*(i+1)/n)+" %")}
 (await db.collection("kineb").get()).docs.forEach(x=>{if(!(+x.id.slice(1)<n))db.doc("kineb/"+x.id).delete()});BC={};return{lus:G.length,ok,no,sc}}
let BC={};async function bilans(id){const i=KA.findIndex(r=>r[0]===id);if(i<0)return[];const c=Math.floor(i/N);if(!BC[c]){try{const s=await db.doc("kineb/b"+c).get();BC[c]=s.exists?s.data().b||{}:{}}catch(e){return[]}}return BC[c][id]||[]}
/* cases vides de la fiche complétées une seule fois, avec le bilan le plus récent ; rien n'est remplacé */
function prefill(k,d,L){if(d.k4a||!L.length)return false;const w=k=="ped"?"e":k=="human"?"a":"";if(!w)return false;const M=L.filter(x=>x.t==w);if(!M.length)return false;d.k4a=1;const pg=[1,2,3,4,5,6].some(i=>d["pg"+i]||d["pg"+i+"_n"]);
 M.forEach(x=>Object.keys(x.p).forEach(f=>{if(/^pg/.test(f)&&pg)return;if(!d[f])d[f]=x.p[f]}));const ds=[].concat(...L.map(x=>x.c.map(c=>c[0]))).filter(Boolean).sort();if(ds[0]&&(!d.d0||ds[0]<d.d0))d.d0=ds[0];return true}
async function imp(files){const S=document.getElementById("k4st"),say=t=>{if(S)S.textContent=t;st(t)};
 try{let P=null,T=null,bad=0,fb=null,mb=null;for(const f of files){if(/\.fic$/i.test(f.name)){if(/^dsmdoc/i.test(f.name))fb=await f.arrayBuffer();continue}if(/\.mmo$/i.test(f.name)){if(/^dsmdoc/i.test(f.name))mb=await f.arrayBuffer();continue}const t=new TextDecoder("windows-1252").decode(await f.arrayBuffer());
   if(/^\d{1,6};[^;\r\n]+;[^;\r\n]*;(Monsieur|Madame|Enfant|Mademoiselle);/m.test(t)){const r=parseP(t);P=r.out;bad=r.bad}
   else if(/^\d{1,6};[^;\r\n]*;[^;\r\n]*;\d{8};\d*;\d*;\d*;/m.test(t))T=parseT(t)}
  if(!P&&fb&&mb&&db&&KA.length&&KA.some(r=>r[11].some(t=>t[2]))){const b=await impB(fb,mb,KA,say);window.__k4rep={bilans:b};say("✓ "+b.ok+" bilans importés ("+b.sc+" consultations).");return}
  if(!P&&(fb||mb)){say(fb&&mb?"Importe d’abord les patients (PATIENTS.TXT et TRAITEMENT.TXT), puis les bilans.":"Il faut les deux fichiers ensemble : DSMDOC.FIC et DSMDOC.MMO.");return}
  if(!P||!P.length){say("Il me faut le fichier PATIENTS.TXT.");return}
  if(!db){say("Appli pas encore prête : réessaie dans quelques secondes.");return}
  if(!T){say("Il me faut aussi TRAITEMENT.TXT : choisis les deux fichiers ensemble.");return}
  const r=build(P,T),n=Math.ceil(r.rows.length/N),old=await db.collection("kine").get();
  for(let i=0;i<n;i++){await db.doc("kine/k"+i).set({l:r.rows.slice(i*N,(i+1)*N),n:i});say("Import… "+Math.round(100*(i+1)/n)+" %")}
  for(const x of old.docs)if(!(+x.id.slice(1)<n))await db.doc("kine/"+x.id).delete();
  let b=null;if(fb&&mb)b=await impB(fb,mb,r.rows,say);
  window.__k4rep={bilans:b,lus:P.length,ranges:r.rows.length,doublons:r.dup,traitements:T.length,rattaches:r.tr,illisibles:bad};
  say("✓ "+r.rows.length+" anciens patients importés ("+r.dup+" doublons regroupés, "+r.tr+" traitements rattachés)"+(b?" et "+b.ok+" bilans, soit "+b.sc+" consultations":". Étape 2 : touche encore le bouton et choisis DSMDOC.FIC et DSMDOC.MMO dans C:\\X4\\DONNEE pour les bilans")+". Cherche un nom pour les retrouver.")
 }catch(e){say("Échec de l’import : "+(e&&e.message||e))}}
/* --- recherche --- */
function idx(){if(!IDX)IDX=KA.map(r=>key([r[1],r[2],r[8]].join(" "))+" "+digs(r[4])+" "+digs(r[5]));return IDX}
const same=(k,d,r)=>key(d.nom)==key(r[1])&&key(d.pre)==key(r[2])&&((d.naiss&&d.naiss==r[3])||(digs(d.tel).length>5&&[digs(r[4]),digs(r[5])].includes(digs(d.tel))));
const KS=["human","ped","dog","client","ecurie"];
function linked(r){for(const k of KS){const d=D[k].find(x=>x.k4===r[0]);if(d)return[k,d]}return null}
function search(){const q=document.getElementById("q"),L=document.getElementById("list");if(!q||!L||!KA.length||!kind())return;const raw=key(q.value);if(raw.length<2)return;
 const num=digs(q.value),w=num.length>=6&&!/[a-z]/.test(raw)?[num]:raw.split(" "),I=idx(),done=new Set();KS.forEach(k=>D[k].forEach(d=>d.k4&&done.add(d.k4)));
 const hit=[];for(let i=0;i<KA.length;i++)if(w.every(x=>I[i].includes(x))&&!done.has(KA[i][0]))hit.push(KA[i]);
 if(!hit.length)return;if(!L.children.length)L.textContent="";
 const f=w[0];hit.sort((a,b)=>(key(b[1]).startsWith(f)-key(a[1]).startsWith(f))||(a[1]+" "+a[2]).localeCompare(b[1]+" "+b[2],"fr"));
 const h=document.createElement("div");h.className="sm2";h.style.cssText="margin:8px 0 2px;font-weight:700";h.textContent="📁 Anciens patients Kiné 4000 ("+hit.length+")";L.append(h);
 hit.slice(0,MAX).forEach(r=>{const b=document.createElement("button");b.className="it";b.dataset.k4=r[0];b.textContent=({dog:"🐾 ",client:"👤 ",ecurie:"🏠 "}[r[10]]||"📁 ")+r[1].toUpperCase()+" "+cap(r[2]);const s=document.createElement("small");s.textContent=[r[3]&&"né(e) le "+fr(r[3]),r[8]&&cap(r[8]),r[4]].filter(Boolean).join(" · ");b.append(s);b.onclick=()=>openK(r);L.append(b)});
 if(hit.length>MAX){const p=document.createElement("div");p.className="sm2";p.textContent="… et "+(hit.length-MAX)+" autres : ajoute le prénom.";L.append(p)}}
function openK(r,quiet){const l=linked(r);if(l){if(quiet)return l;go(l[0],l[1].id);return}
 const strip=s=>clean(s.replace(/^A\s+(?=CHEVAUX|ECURIE)/i,"").replace(/\b(CHIEN|CHAT|CHEVAUX|CHEVAL|ECURIE)\b/gi," "));
 let k=r[10],d=null;if(k=="h"){const y=r[3]?(Date.now()-new Date(r[3]))/31557600000:99;k=y<15?"ped":"human";for(const x of["human","ped"]){const e=D[x].find(o=>!o.k4&&same(x,o,r));if(e){d=e;k=x;break}}}
 const put=(f,v)=>{if(v&&!d[f])d[f]=v},neu=!d;if(neu)d={id:k[0]+"k4"+r[0],nom:"",consults:[]};
 if(k=="human"||k=="ped"){put("nom",cap(r[1]));put("pre",cap(r[2]));put("naiss",r[3])}
 else if(k=="dog"){put("pn",cap(strip(r[1])));put("pp",cap(strip(r[2])));if(/\bchat\b/.test(key(r[1]+" "+r[2])))put("esp","Chat")}
 else if(k=="client"){put("nom",cap(strip(r[1])));put("pp",cap(strip(r[2])))}
 else put("nom",cap(strip([r[1],r[2]].join(" ")))||cap(r[1]));
 put("tel",r[4]||r[5]);put("adr",r[6]);if(!d.cp&&!d.ville&&(r[7]||r[8])){d.cp=r[7];d.vil=cap(r[8]);d.ville=(d.cp+" "+d.vil).trim()}
 if(k!="client"&&k!="ecurie"&&r[11].length&&(neu||!d.d0))d.d0=r[11][0][0];
 d.k4=r[0];d.k4h={t:r[11],n:r[9],t2:r[4]&&r[5]&&digs(r[4])!=digs(r[5])?r[5]:"",hom:r[12]||0};
 if(neu)D[k].push(d);touch(k,d);if(quiet)return[k,d];go(k,d.id);st("Fiche ouverte depuis Kiné 4000 ✓")}
/* pour le planning du cabinet : retrouver un ancien patient et créer sa fiche sans quitter le planning */
window.__k4find=(q,max)=>{const w=key(q).split(" ").filter(Boolean);if(!w.length||w.join("").length<2)return[];const I=idx(),o=[];for(let i=0;i<KA.length&&o.length<(max||6);i++)if((KA[i][10]=="h"||KA[i][10]=="dog")&&w.every(x=>(" "+I[i]).includes(" "+x))&&!linked(KA[i]))o.push({id:KA[i][0],l:KA[i][1].toUpperCase()+" "+cap(KA[i][2]),tel:KA[i][4]||KA[i][5],n:fr(KA[i][3])});return o};
window.__k4fiche=id=>{const r=KA.find(x=>x[0]===id);return r?openK(r,true):null};
/* --- dossier : ce qui a été noté dans tous les bilans, réuni en tête --- */
const POS=/^(Aligné|Décalage des appuis|Vrille-Bassin|Penché à [DG]|Bassin basculé à [DG])( · |$)/,POT=/^(PENCH|ALIGN|BASCUL|DECALAGE|DÉCALAGE)/i;
/* test de Dejarnette d'une séance : [test, traitement sans la ligne du test] ; les bilans importés avant la v234 l'ont en 1re ligne du traitement */
function djOf(y){const t=y[2]||"",i=t.indexOf("\n"),l=i<0?t:t.slice(0,i),rest=i<0?"":t.slice(i+1);if(y[4]!==undefined)return y[4]&&t.startsWith(y[4])?[y[4],t.slice(y[4].length).replace(/^\n/,"")]:["",t];
 return /^Dejarnette /.test(l)||POS.test(l)||POT.test(l)?[l,rest]:["",t]}
const djH=s=>'<div class="k4dj"><b>Dejarnette</b>'+s.replace(/^Dejarnette /,"").replace(/^(K\d) ([DG]+)(?= · |$)/,"$1 · $2").split(" · ").map(x=>'<span'+(/^K\d$/.test(x)?' class="kk"':'')+'>'+esc(x=="D"?"Droite":x=="G"?"Gauche":x)+'</span>').join("")+'</div>';
const RIEN=/^(aucune?s?|non|rien|ras|neant|0|pas|jamais)$/;
const DOS=[["🔪 Chirurgies et opérations",/^Chirurgie$/,"kchi"],["🚑 Fractures et accidents",/^Fractures$/,"kacc"],["💊 Médicaments",/^Médicaments$/,"kmed"],["❤️ Santé générale",/^Général$/,"kgn"],["Digestif",/^Digestif$/],["Génito-urinaire",/^Génito/],["Dos et articulations",/^Musculo/],["O.R.L.",/^O\.R\.L/],["Travail",/^Travail$/],["Sport",/^Sport$/,"kspo"],["Médecin",/^Médecin/],["Antécédents ostéo",/^Antécédents ostéo$/,"kvi"],["Envoyé par",/^Envoyé par$/,"kvi"]];
const MOTS=[[/\b(oper(e|ee|es|er|ation|ations)|chir|chirurg\w*|cesa|cesar\w*|app?endi[cs]\w*|prothese\w*|ptg|pth|arthrodese|arthroscop\w*|ligamentoplast\w*|men?isc?ect\w*|hysterect\w*|thyroidect\w*|dents? de sagesses?)\b/],
 [/\b(avp|accidents?|chutes?|tombee?s?|chocs?|fractur\w*|entorses?|luxations?|traumat\w*|ruptures?|dechirures?|glissades?|coup du lapin)\b/],
 [/\b(ains|anti ?inflam\w*|doliprane|paracetamol|dafalgan|efferalgan|ibuprofene|advil|voltarene|(bi ?)?profenid|tramadol|ixprim|lamaline|codeine|morphine|cortisone|corticoide\w*|infiltrations?|solupred|antibio\w*|levothyrox|anti ?depress\w*|anxiolyt?i\w*|lexomil|xanax|seroplex|kardegic|aspirine|inexium|omeprazole|acupan|laroxyl|lyrica|pill?ule|medicaments?|medocs?|xarelto|eliquis|previscan|metformine|ventoline|anticoagul\w*|hypotenseurs?|myorelax\w*)\b/],
 [/\b(diabet\w*|cancer\w*|tumeurs?|avc|infarctus|stents?|pace ?maker|phlebites?|embolie|epilep\w*|allerg\w*|asthm\w*|hernies?|polyarthrite|fibromyalgie|spondyl\w*|osteoporose|sclerose|parkinson|enceinte)\b/]];
function dossier(L){if(!L.length)return"";const G=DOS.map(()=>new Map()),NA=new Map(),DJ=[],V=[[],[],[],[]],put=(M,t,d)=>{const k=key(t);if(!k)return;const o=M.get(k);if(!o)M.set(k,{t,a:d,z:d});else if(d){if(!o.a||d<o.a)o.a=d;if(!o.z||d>o.z)o.z=d}};
 L.forEach(x=>{const d=x.d||(x.c[0]||[])[0]||"";x.h.forEach(y=>{const i=DOS.findIndex(z=>z[1].test(y[0]));if(i<0){put(NA,y[0]+" : "+y[1],"");return}/* chaque élément noté, une seule fois */String(y[1]).split(" · ").forEach(t=>put(G[i],t.trim(),d))});
  x.c.forEach(y=>{const j=djOf(y);if(j[0])DJ.push([y[0],j[0]]);const vu=MOTS.map(()=>new Set());[y[1],j[1],y[3]].forEach(b=>String(b||"").split("\n").forEach(l=>{l=l.trim();if(!l)return;const n=nz(l).replace(/[^a-z0-9]+/g," ");MOTS.forEach((m,i)=>{if(m[0].test(n)&&!vu[i].has(n)){vu[i].add(n);V[i].push([y[0],l])}})}))})});
 const sd=(a,b)=>(a[0]||"")<(b[0]||"")?1:-1,dt=o=>o.a?' <small>('+(o.a==o.z?'noté le '+fr(o.a):'noté du '+fr(o.a)+' au '+fr(o.z))+')</small>':"";
 const li=G.map((M,i)=>{let a=[...M.values()];const p=a.filter(o=>!RIEN.test(key(o.t)));const rien=!p.length&&a.length;a=(rien?a.slice(0,1):p).sort((x,y)=>x.z<y.z?1:-1);const v=(V[i<4?i:9]||[]).sort(sd);if(!a.length&&!v.length)return i<3?'<div class="'+DOS[i][2]+'"><dt>'+DOS[i][0]+'</dt><dd class="k4no">Rien de noté</dd></div>':"";
  const lg=y=>'<li><b>'+(fr(y[0])||"Sans date")+'</b> '+esc(y[1].length>180?y[1].slice(0,180)+"…":y[1])+'</li>';
  return'<div class="'+(DOS[i][2]||"")+'"><dt>'+DOS[i][0]+'</dt><dd>'+(a.length?'<ul>'+a.map(o=>'<li>'+esc(o.t)+dt(o)+'</li>').join("")+'</ul>':"")+(v.length?'<div class="k4vu">Dans les séances :</div><ul>'+v.slice(0,6).map(lg).join("")+'</ul>'+(v.length>6?'<details><summary>… '+(v.length-6)+' de plus</summary><ul>'+v.slice(6).map(lg).join("")+'</ul></details>':""):"")+'</dd></div>'}).join("");
 DJ.sort(sd);
 return'<details class="k4b" id="k4dos"'+(dossier.o===false?"":" open")+'><summary>📋 Dossier : l’essentiel de tous les bilans</summary><dl class="k4h">'+li+(NA.size?'<div class="kvi"><dt>👶 Naissance</dt><dd><ul>'+[...NA.values()].map(o=>'<li>'+esc(o.t)+'</li>').join("")+'</ul></dd></div>':"")
  +(DJ.length?'<div><dt>⚖️ Dejarnette</dt><dd>'+djH(DJ[0][1]).replace("<b>Dejarnette</b>",'<b>'+(fr(DJ[0][0])||"Sans date")+'</b>')+(DJ.length>1?'<details><summary>Voir les '+(DJ.length-1)+' tests précédents</summary>'+DJ.slice(1).map(y=>djH(y[1]).replace("<b>Dejarnette</b>",'<b>'+(fr(y[0])||"Sans date")+'</b>')).join("")+'</details>':"")+'</dd></div>':"")
  +'</dl><p class="sub" style="margin:6px 10px">« Dans les séances » : lignes repérées automatiquement par mots-clés, à vérifier.</p></details>'}
/* --- résumé : toutes les séances (anciennes et nouvelles) et ce qui ressort le plus --- */
const COTE="(?: (?:a|au|bassin|ant|cote|complet|legerement|bien|tres|vers|la))* ?(?:a ?)?(dt|dte|d|droite?|g|gche|gauche)\\b";
/* positions notées dans la case ou dans l'annotation libre de la même ligne */
function posOf(t){const n=" "+key(t).replace(/bascule(dt|g)\b/g,"bascule $1")+" ",o=new Set(),neg=i=>/\b(pas|non|sans|plus)( de| du tout)? $/.test(n.slice(0,i));let m;
 [["penche","Penché"],["bascul\\w*","Bassin basculé"]].forEach(([w,l])=>{const re=new RegExp("\\b"+w+(w=="penche"?"\\w*":"")+"(?:"+COTE+")?","g");while((m=re.exec(n)))if(!neg(m.index))o.add(l+(m[1]?(/^d/.test(m[1])?" à droite":" à gauche"):" (côté non noté)"))});
 [["decal\\w*","Décalage des appuis ou du bassin"],["vrille\\w*","Vrille"],["align\\w*","Aligné ou presque"]].forEach(([w,l])=>{const re=new RegExp("\\b"+w,"g");while((m=re.exec(n)))if(!neg(m.index))o.add(l)});
 ["Penché","Bassin basculé"].forEach(l=>{if(o.has(l+" à droite")||o.has(l+" à gauche"))o.delete(l+" (côté non noté)")});return[...o]}
function djLu(s){const m=/^Dejarnette(?: K(\d))?(?: ([DG])(?= · |$))?/.exec(s)||[],x=s.replace(/^Dejarnette (K\d ?)?([DG](?= · |$))?/,""),k=/\bk ?([123])\b/i.exec(x);/* « EN K2 » écrit à côté corrige la case */return{k:k&&!/\bpas (de |en )?k ?[123]/i.test(x)?k[1]:m[1]||"",c:m[2]||"",p:posOf(x)}}
function seances(d,L){const R=[];L.forEach(x=>x.c.forEach(y=>{const j=djOf(y);R.push({d:y[0]||"",m:y[1]||"",dj:j[0],t:j[1],s:y[3]||""})}));
 (d.consults||[]).forEach(c=>{if(c.date&&c.date>today())return;const a=[c.dj_k&&"K"+c.dj_k,c.dj_c=="Droite"?"D":c.dj_c=="Gauche"?"G":""].filter(Boolean).join(" "),l=(c.dj_list||[]).map(z=>z.t+(z.g?" "+z.g:"")),x=[a&&"Dejarnette "+a,...(l.length?l:[c.dj_p,c.dj_b]),c.dj_r,c.dj_n].filter(Boolean).join(" · "),t=[c.corps_ck&&"Méthode C.O.R.P.S.",c.moneron,c.trait].filter(Boolean).join("\n");if(c.motif||t||x)R.push({d:c.date||"",m:c.motif||"",dj:x,t,s:"",n:1})});
 return R.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0)}
const ZON=[["Lombaires",/\blomb\w*|\blumbago/],["Cervicales",/\bcervic\w*|\btorticolis/],["Dorsales",/\bdors(al\w*|o)\b/],["Sacro-iliaque, bassin",/\bsacro\w*|\bbassin/],["Sciatique",/\bsciat\w*/],["Épaule",/\bepaules?/],["Coude",/\bcoudes?/],["Poignet, main",/\bpoignets?|\bmains?\b|\bpouces?/],["Hanche",/\bhanches?/],["Genou",/\bgenoux?|\bgx\b/],["Cheville, pied",/\bchevilles?|\bpieds?\b/],["Côtes",/\bcotes\b/],["Tête, migraines",/\bmigrain\w*|\bcephal\w*|\bmx de tete|\bmaux de tete|\bmal de tete/],["Mâchoire (ATM)",/\batm\w?\b|\bmachoire/],["Digestif",/\bdigest\w*|\bventre|\babdo\w*|\bestomac|\bconstip\w*/],["Sommeil",/\bsommeil/]];
const pc=(a,b)=>Math.round(100*a/b)+" %",bar=(l,a,b,x)=>'<div class="k4ba"><span>'+l+'</span><i><u style="width:'+Math.round(100*a/b)+'%"></u></i><b>'+pc(a,b)+'</b><small>'+a+' sur '+b+(x?' · '+x:'')+'</small></div>';
function resume(d,L){const R=seances(d,L);if(!R.length)return"";const J=R.filter(x=>x.dj).map(x=>djLu(x.dj)),K=J.filter(x=>x.k),C=J.filter(x=>x.c),P=J.filter(x=>x.p.length),D=C.filter(x=>x.c=="D").length,G=C.length-D,np={},nz2={},top=[];
 P.forEach(x=>x.p.forEach(y=>np[y]=(np[y]||0)+1));R.forEach(x=>{const n=key(x.m);ZON.forEach(z=>{if(z[1].test(n))nz2[z[0]]=(nz2[z[0]]||0)+1})});
 const pl=Object.entries(np).sort((a,b)=>b[1]-a[1]),zl=Object.entries(nz2).sort((a,b)=>b[1]-a[1]).slice(0,5),kl=["1","2","3"].map(k=>[k,K.filter(x=>x.k==k)]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length);
 if(C.length)top.push(D==G?"jambe courte autant à droite qu’à gauche":"jambe courte à "+(D>G?"droite":"gauche")+" ("+pc(Math.max(D,G),C.length)+")");if(kl.length)top.push("K"+kl[0][0]+" ("+pc(kl[0][1].length,K.length)+")");if(pl.length)top.push(pl.filter(x=>x[1]==pl[0][1]).slice(0,3).map(x=>x[0].charAt(0).toLowerCase()+x[0].slice(1)).join(", ")+" ("+pc(pl[0][1],P.length)+(pl[1]&&pl[1][1]==pl[0][1]?" chacun":"")+")");
 const g=(t,h)=>h?'<div><dt>'+t+'</dt><dd>'+h+'</dd></div>':"",cd=A=>{const a=A.filter(x=>x.c=="D").length,b=A.filter(x=>x.c=="G").length;return[a&&"droite "+a,b&&"gauche "+b].filter(Boolean).join(", ")};
 const st=J.length?(top.length?'<p class="k4top">'+top.join(" · ")+'</p>':"")+'<dl class="k4h">'+g("🦵 Jambe courte",C.length?bar("Droite",D,C.length)+bar("Gauche",G,C.length):"")+g("⚖️ Dejarnette",kl.map(x=>bar("K"+x[0],x[1].length,K.length,cd(x[1]))).join(""))+g("🧍 Position",pl.map(x=>bar(x[0],x[1],P.length)).join(""))+g("📍 Motifs fréquents",zl.map(x=>bar(x[0],x[1],R.length)).join(""))+'</dl><p class="sub" style="margin:6px 10px">Test de Dejarnette noté à '+J.length+' séance'+(J.length>1?"s":"")+' sur '+R.length+'. Chaque pourcentage porte sur les séances où l’information est notée. Une séance peut compter dans plusieurs positions ou motifs.</p>'
  :'<dl class="k4h">'+g("📍 Motifs fréquents",zl.map(x=>bar(x[0],x[1],R.length)).join(""))+'</dl><p class="sub" style="margin:6px 10px">Aucun test de Dejarnette noté sur '+R.length+' séance'+(R.length>1?"s":"")+'.</p>';
 const li=x=>'<div class="k4r2"><b class="k4d">'+(fr(x.d)||"Sans date")+(x.n?' <small>nouvelle fiche</small>':"")+'</b><div class="k4m">'+(x.m?esc(x.m):'<span class="k4no">Motif non noté</span>')+'</div><div><div class="k4t">'+(x.t?esc(x.t):'<span class="k4no">Traitement non noté</span>')+'</div>'+(x.dj?djH(x.dj):"")+'</div></div>',N1=15;
 return'<details class="k4b" id="k4res"'+(resume.o===false?"":" open")+'><summary>📊 Ce qui ressort le plus</summary>'+st+'</details><details class="k4b" id="k4sea"'+(resume.s===false?"":" open")+'><summary>🗓 Résumé des '+R.length+' séance'+(R.length>1?"s":"")+' : motif et traitement</summary>'+R.slice(0,N1).map(li).join("")+(R.length>N1?'<details class="k4pl"><summary>Voir les '+(R.length-N1)+' séances plus anciennes</summary>'+R.slice(N1).map(li).join("")+'</details>':"")+'</details>'}
/* --- œil : ouvrir ou fermer toute la partie Kiné 4000 ; le choix est gardé d'un patient à l'autre --- */
const EYE='<svg class="eo" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><svg class="ef" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5c2 2.8 5.100 4.500 9 4.500s7-1.700 9-4.500M12 15v3.500M6.800 14l-2 2.800M17.200 14l2 2.800"/></svg>';
try{card.o=localStorage.getItem("k4eye")!=="0"}catch(e){}
function oeil(c){const o=c.open,b=document.getElementById("k4eye");card.o=o;try{localStorage.setItem("k4eye",o?"1":"0")}catch(e){}c.classList.toggle("k4on",o);if(b){b.classList.toggle("k4on",o);b.setAttribute("aria-pressed",o);b.title=b.ariaLabel=o?"Fermer la partie Kiné 4000":"Ouvrir la partie Kiné 4000"}}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-k4eye]");if(!b)return;const c=document.getElementById("k4card");if(!c)return;e.preventDefault();c.open=!c.open;oeil(c);const t=document.getElementById("k4tabs");c.style.scrollMarginTop=((t?t.offsetHeight:0)+28)+"px";c.scrollIntoView({behavior:"smooth",block:c.open||b.id!="k4eye"?"start":"nearest"})});
/* --- ancien dossier et bilans dans la fiche --- */
function card(){const m=document.getElementById("main");if(!m||fin)return;const o=m.querySelector("#k4card");if(o)o.remove();const d=obj(),k=kind();if(!d||!m.children.length)return;const K4=!!d.k4h;if(!K4&&(k!="human"&&k!="ped"||!seances(d,[]).length))return;const H=d.k4h||{},T=H.t||[],n=T.reduce((a,x)=>a+(x[1]||0),0);
 const c=document.createElement("details");c.id="k4card";c.className="card np";c.open=card.o!==false;c.classList.toggle("k4on",c.open);c.addEventListener("toggle",()=>oeil(c));
 const at=[...m.querySelectorAll("h3")].find(x=>/^consultations/i.test(x.textContent.trim()));at&&at.parentNode==m?m.insertBefore(c,at):m.append(c);
 const SE='<span class="k4ey">'+EYE+'<i class="t1">Fermer</i><i class="t0">Ouvrir</i></span>',FE='<button type="button" class="k4ey k4fe" data-k4eye>'+EYE+'<i class="t1">Fermer</i></button>';const draw=L=>{const nb=L.reduce((a,x)=>a+x.c.length,0);const rs=k=="human"||k=="ped"?resume(d,L):"";c.innerHTML=!K4?'<summary>📊 Résumé des séances'+SE+'</summary>'+rs+FE:'<summary>📁 Kiné 4000'+(nb?" : "+nb+" consultation"+(nb>1?"s":"")+" dans "+L.length+" bilan"+(L.length>1?"s":""):T.length?" : "+n+" séance"+(n>1?"s":""):"")+SE+'</summary>'
  +(H.t2?'<p>Autre téléphone : '+esc(H.t2)+'</p>':"")+(H.n?'<p>Note : '+esc(H.n)+'</p>':"")
  +rs+dossier(L)+L.map((x,i)=>{const cs=x.c.slice().sort((a,b)=>a[0]<b[0]?1:-1),ds=cs.map(y=>y[0]).filter(Boolean);return'<details class="k4b"'+(i==0&&!rs?" open":"")+'><summary>'+(x.t=="e"?"👶 Bilan enfant":x.t=="a"?"🧑 Bilan adulte":"📄 Bilan")+(ds.length?" · "+fr(ds[ds.length-1])+(ds.length>1?" → "+fr(ds[0]):""):x.d?" · "+fr(x.d):"")+'</summary>'
   +(x.h.length?'<dl class="k4h">'+x.h.map(y=>'<div class="'+(/^(Médicaments|Aggr)/.test(y[0])?"kmed":/^Sport/.test(y[0])?"kspo":/^(Général|Médecin)/.test(y[0])?"kgn":/^(Antécédents ostéo|Envoyé)/.test(y[0])?"kvi":"")+'"><dt>'+esc(y[0])+'</dt><dd>'+esc(y[1])+'</dd></div>').join("")+'</dl>':"")
   +cs.map(y=>{const dj=djOf(y);return'<div class="k4c"><b class="k4d">'+(fr(y[0])||"Sans date")+'</b>'+(y[1]?'<div class="k4m">'+esc(y[1])+'</div>':"")+(dj[0]?djH(dj[0]):"")+(dj[1]?'<div class="k4t"><b>Traitement</b>\n'+esc(dj[1])+'</div>':"")+(y[3]?'<div class="k4s">'+esc(y[3])+'</div>':"")+'</div>'}).join("")+'</details>'}).join("")
  +(T.length?'<details class="k4b"'+(L.length?"":" open")+'><summary>🗓 Traitements ('+n+' séance'+(n>1?"s":"")+')</summary><ul style="margin:6px 0;padding-left:20px">'+T.slice().reverse().map(x=>'<li>Traitement commencé le '+fr(x[0])+(x[1]?' : '+x[1]+' séance'+(x[1]>1?'s':''):'')+'</li>').join("")+'</ul></details>':'<p class="sub">'+(H.hom?"Plusieurs patients portent ce nom : séances et bilans à vérifier dans Kiné 4000.":"Aucun traitement daté.")+'</p>')+FE;[["k4dos",dossier,"o"],["k4res",resume,"o"],["k4sea",resume,"s"]].forEach(z=>{const q=c.querySelector("#"+z[0]);if(q)q.addEventListener("toggle",()=>{z[1][z[2]]=q.open})})};
 draw([]);if(!K4)return;bilans(d.k4).then(L=>{if(obj()!==d||!c.isConnected)return;if(prefill(k,d,L)){touch(k,d);renderMain();return}draw(L);try{tabs()}catch(e){}}).catch(()=>{})}
/* --- onglets façon Kiné 4000 : raccourcis vers les parties de la fiche --- */
const SHORT=[[/coordonn|^fiche|^cheval\b|^client|^[ée]curie/i,"👤 Fiche"],[/kin[ée] 4000/i,"📁 Kiné 4000"],[/ant[ée]c[ée]dent|habitus|anamn/i,"🩺 Antécédents"],[/^consultation|^suivi et soins/i,"🗓 Séances"],[/v[ée]t[ée]rinaire/i,"🏥 Véto"],[/chevaux|chiens/i,"🐾 Animaux"]];
function tabs(){const m=document.getElementById("main");if(!m)return;const o=m.querySelector("#k4tabs");if(o)o.remove();if(fin||!obj()||!m.children.length)return;const seen=new Set(),L=[];
 [...m.children].forEach(x=>{const h=x.matches("h3")?x:x.matches(".card,details,article")?x.querySelector("summary,h3"):null;if(!h||x.id=="olddocs"||x.id=="histo"||x.matches("article"))return;const t=h.textContent.trim(),s=SHORT.find(y=>y[0].test(t));if(!s||seen.has(s[1]))return;seen.add(s[1]);L.push([s[1],x])});
 const ad=[["📊 Résumé","#k4res"],["📋 Dossier","#k4dos"]].map(x=>[x[0],m.querySelector(x[1])]).filter(x=>x[1]);if(ad.length){const i=L.findIndex(x=>/Kin|Séances/.test(x[0]));L.splice(i<0?L.length:i,0,...ad)}
 if(L.length<2)return;const b=document.createElement("div");b.id="k4tabs";b.className="np";b.setAttribute("role","navigation");b.setAttribute("aria-label","Parties de la fiche");
 L.forEach(([t,x])=>{const q=document.createElement("button");q.type="button";q.textContent=t;q.onclick=()=>{const dt=x.matches("details")?x:x.querySelector(":scope>details");if(dt)dt.open=true;const pk=x.closest("#k4card");if(pk)pk.open=true;b.querySelectorAll("button:not(#k4eye)").forEach(z=>z.classList.toggle("on",z==q));x.style.scrollMarginTop=(b.offsetHeight+28)+"px";x.scrollIntoView({behavior:"smooth",block:"start"})};b.append(q)});
 const kc=m.querySelector("#k4card");if(kc){const y=document.createElement("button");y.type="button";y.id="k4eye";y.dataset.k4eye="";y.innerHTML=EYE;b.append(y)}
 L[0][1].before(b);if(kc)oeil(kc)}
/* --- liste façon Kiné 4000 : nombre de séances et dernière séance à droite --- */
function deco(){const L=document.getElementById("list");if(!L)return;let i=0;const k0=kind();L.classList.toggle("k4l",!!k0);if(!k0)return;
 L.querySelectorAll(".it").forEach(b=>{b.classList.toggle("alt",i++%2==1);if(b.querySelector(".k4r"))return;let n=0,dt="";if(b.dataset.did&&D[b.dataset.kk]){const d=D[b.dataset.kk].find(x=>x.id==b.dataset.did);if(!d)return;const cs=(d.consults||[]).map(c=>c.date).filter(x=>x&&x<=today()).sort();n=cs.length;dt=cs[n-1]||""}if(!n)return;const s=document.createElement("span");s.className="k4r";s.innerHTML='<b>'+n+'</b> séance'+(n>1?'s':'')+'<br>'+fr(dt);b.prepend(s)})}
const RL=window.renderList0;window.renderList0=function(){RL();try{search()}catch(e){}try{deco()}catch(e){}};
const RM=window.renderMain;window.renderMain=function(){RM();try{card()}catch(e){}try{tabs()}catch(e){}};
/* --- bouton dans Réglages --- */
function ui(){const g=document.querySelector("#tools .tgD .tgb2");if(!g||document.getElementById("k4f"))return;const l=document.createElement("label");l.className="btn";l.style.cssText="text-align:center;font-size:13px;grid-column:1/-1";l.innerHTML='📁 Importer Kiné 4000 (1 : patients, 2 : bilans)<input type="file" id="k4f" accept=".txt,.TXT,.fic,.FIC,.mmo,.MMO,text/plain" multiple hidden>';const s=document.createElement("div");s.id="k4st";s.className="sm2";s.style.gridColumn="1/-1";s.setAttribute("role","status");g.append(l,s);
 l.querySelector("input").onchange=e=>{const f=[...e.target.files];e.target.value="";if(f.length)imp(f)}}
try{["kine","kineb"].forEach(x=>BKC.includes(x)||BKC.push(x))}catch(e){}
function start(){if(on)return;if(!db){setTimeout(start,400);return}on=true;db.collection("kine").onSnapshot(s=>{KA=[].concat(...s.docs.map(x=>x.data()).filter(Boolean).sort((a,b)=>a.n-b.n).map(x=>x.l||[]));IDX=null;const e=document.getElementById("k4st");if(e&&KA.length&&!/Import…|✓|Échec/.test(e.textContent))e.textContent=KA.length+" anciens patients Kiné 4000 disponibles";clearTimeout(start.t);start.t=setTimeout(()=>{try{renderList()}catch(x){}},300)},()=>{})}
{const s=document.createElement("style");s.textContent='#main{min-width:0}.k4ey svg,#k4eye svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}.ef,.k4ey .t0{display:none}#k4card:not(.k4on) .k4ey .t0{display:inline}#k4card:not(.k4on) .k4ey .t1,#k4card:not(.k4on) .k4ey .eo,#k4eye:not(.k4on) .eo{display:none}#k4card:not(.k4on) .k4ey .ef,#k4eye:not(.k4on) .ef{display:block}.k4ey{display:inline-flex;align-items:center;gap:7px;border:1px solid var(--k-lbd);border-radius:20px;padding:5px 13px;background:var(--k-l2);color:var(--k-ltx);font-size:14px;font-weight:600}.k4ey i{font-style:normal}#k4card>summary{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}#k4card>summary .k4ey{margin-left:auto}.k4fe{margin-top:6px}#k4tabs #k4eye{flex:0 0 auto;position:sticky;right:0;display:flex;align-items:center;justify-content:center;padding:6px 13px;background:#1d3f78!important;color:#fff!important;border-left:2px solid var(--k-bar)}.k4top{margin:0;padding:10px 12px;font-size:16px;font-weight:700;color:var(--k-nav)}.k4top::first-letter{text-transform:uppercase}.k4ba{display:grid;grid-template-columns:minmax(110px,190px) minmax(50px,220px) 48px 1fr;gap:4px 10px;align-items:center;margin:3px 0;white-space:normal}.k4ba>i{height:10px;border-radius:5px;background:var(--k-l2);overflow:hidden;display:block}.k4ba u{display:block;height:100%;background:var(--k-bar)}.k4ba>b{text-align:right}.k4r2{display:grid;grid-template-columns:100px 1fr 1.2fr;gap:4px 12px;padding:8px 10px;border-top:1px solid var(--k-lbd);align-items:start}.k4r2:nth-child(odd){background:color-mix(in srgb,var(--k-l2) 35%,transparent)}.k4r2 .k4m,.k4r2 .k4t{margin-top:0}.k4r2 small{display:block;font-weight:400;opacity:.75}.k4pl>summary{padding:10px;font-weight:700;color:var(--k-nav);cursor:pointer}@media(max-width:760px){.k4r2{grid-template-columns:1fr}.k4ba{grid-template-columns:1fr 46px}.k4ba>i{grid-column:1/-1;grid-row:2}.k4ba>small{grid-column:1/-1}}#k4tabs{max-width:100%}.k4h dd ul{margin:0;padding-left:18px}.k4h dd li{margin:2px 0}.k4h dd small{opacity:.75}.k4h .kchi dt,.k4h .kacc dt{color:var(--k-red)}.k4no{opacity:.65}.k4vu{font-size:12.5px;font-weight:700;opacity:.8;margin-top:4px}.k4h dd details>summary{cursor:pointer;font-size:13px;padding:4px 0}.k4dj{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:5px;font-size:13.5px}.k4dj>b{color:var(--k-nav);margin-right:3px}.k4dj>span{border:1px solid var(--k-lbd);border-radius:12px;padding:1px 9px;overflow-wrap:anywhere}.k4dj>.kk{background:var(--k-bar);color:#fff;font-weight:700}';document.head.append(s)}
ui();start();
})();
