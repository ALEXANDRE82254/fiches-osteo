/* Corriger un nom après coup : propriétaire, contact du planning, écurie, patient du cabinet.
   Le nom repris du téléphone (« Prénom chez Untel ») se corrige sans créer de doublon ; le numéro, les chevaux et les rendez-vous restent reliés. */
(function(){
"use strict";
const t9=t=>String(t||"").replace(/\D/g,"").slice(-9),mt=s=>nz(String(s||"")).split(/[^a-z0-9]+/).filter(w=>w.length>2),VID=new Set(["chez","les","des","mme","mlle","monsieur","madame"]),
 commun=(a,b)=>{const B=mt(b).filter(w=>!VID.has(w));return mt(a).some(w=>B.includes(w))},cle=s=>nz(String(s||"")).split(/[^a-z0-9]+/).filter(Boolean).sort().join(" "),meme=(a,b)=>!!cle(a)&&cle(a)==cle(b);
/* « NOM Prénom », « Nom Prénom » ou « Prénom Nom » : l'ancienne fiche aide à reconnaître le prénom */
const PREN="adele adeline adrien agathe aglae agnes alain alban alexandra alexandre alexia alexis alice alicia aline alix amandine amelie anais andre andrea angelique anna anne annick annie anthony antoine apolline ariane arnaud arthur astrid aude audrey aurelie aurelien aurore axel axelle baptiste barbara bastien beatrice benedicte benjamin benoit bernadette bernard bertrand brigitte bruno camille capucine carine carla carole caroline catherine cecile cedric celia celine chantal charlene charles charlotte chloe christelle christian christiane christine christophe claire clara claude claudia claudine clea clemence clement clementine clotilde coline constance coralie corinne cyril cyrille damien daniel danielle david deborah delphine denis denise diane didier dominique dorian dorothee edith edouard elea eleonore eliane elisa elisabeth elise ella elodie eloise elsa emeline emilie emma emmanuel emmanuelle enzo eric erika estelle esther etienne eva eve fabien fabienne fabrice fanny felix flavie flora florence florent florian floriane francis franck francois francoise frederic frederique gabriel gabrielle gael gaelle gaetan genevieve georges gerald geraldine gerard gilbert gilles ginette gisele guillaume guy gwenaelle helena helene henri herve hugo ines ingrid irene iris isabelle jacqueline jacques jade jean jeanne jennifer jeremie jeremy jerome jessica joel joelle johanna jonathan josephine josette josiane jules julia julie julien juliette justine karine katia kevin laetitia lara laura laure laurence laurent laurie lea leila lena leo leon leonie leslie lila lilou lina lisa lise loic lola lou louis louise luc lucas lucie lucile ludivine ludovic lydia lydie maelle maeva magali manon marc marcel margaux margot marguerite maria marianne marie marina marine marion marjorie martial martine maryline maryse mateo mathieu mathilde mathis matthieu maud maxime melanie melissa melodie michel michele mickael mireille monique morgane muriel myriam nadege nadia nadine nadou nancy natacha nathalie nathan nicolas nicole nina noa noemie norbert oceane odile olivia olivier ophelie oriane pascal pascale patrice patricia patrick paul pauline perrine philippe pierre priscilla quentin rachel raphael raphaelle raymond regine regis remi remy renaud rene robert robin roger roland romain romane rose sabine sabrina salome samantha samuel sandra sandrine sandy sarah sebastien serge severine simon simone solene solenne sonia sophie stephane stephanie suzanne sylvain sylvette sylvie tanguy tania theo therese thibault thierry thomas tiffany tom valentin valentine valerie vanessa veronique victoire victor victoria vincent violette virginie viviane xavier yann yannick yasmine yoann yves yvette yvonne zoe".split(" ");
let ZF=null;/* nom et prénom déjà séparés dans les cases */
function coupe(v,c,tel){if(ZF)return ZF;const w=String(v||"").trim().split(/\s+/).filter(Boolean),maj=x=>x.length>1&&x==x.toUpperCase()&&/[A-ZÀ-Ý]/.test(x);if(w.length<2)return w.length&&maj(w[0])?{nom:w[0],pp:""}:{nom:"",pp:w[0]||""};
 let n=0;while(n<w.length&&maj(w[n]))n++;if(n)return n==w.length?{nom:w[0],pp:w.slice(1).join(" ")}:{nom:w.slice(0,n).join(" "),pp:w.slice(n).join(" ")};
 /* prénoms connus : courants, plus ceux de l'appli (sauf celui de cette fiche, qui peut être faux) */
 const PR=new Set(PREN),T=t9(c&&c.tel),ad=x=>{const p=nz(String(x||"")).trim();if(p)PR.add(p)};D.client.forEach(x=>x!==c&&ad(x.pp));D.human.forEach(x=>ad(x.pre));D.ped.forEach(x=>ad(x.pre));D.dog.forEach(x=>ad(x.pp));
 const f=nz(w[0]),l=nz(w[w.length-1]),con=x=>PR.has(x)||PR.has(x.split("-")[0]),A={pp:w[0],nom:w.slice(1).join(" ")},B={nom:w.slice(0,-1).join(" "),pp:w[w.length-1]};
 if(con(l)&&!con(f))return B;if(con(f)&&!con(l))return A;
 const M=mt(c&&c.pp);if(M.includes(l))return B;if(M.includes(f))return A;
 return tel?A:B}
/* petite question à l'écran */
function boite(t,B,champs){const o=document.createElement("div");o.id="nombox";o.setAttribute("role","dialog");o.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:100000;display:flex;align-items:center;justify-content:center;padding:14px";
 const c=document.createElement("div");c.className="card";c.style.cssText="max-width:420px;width:100%;max-height:90vh;overflow:auto;display:flex;flex-direction:column;gap:8px";const p=document.createElement("b");p.textContent=t;c.append(p);const I={};
 (champs||[]).forEach(f=>{const l=document.createElement("label"),i=document.createElement("input");l.className="sm2";l.textContent=f[1];i.value=f[2]||"";i.dataset.nomf=f[0];i.autocapitalize="words";i.autocomplete="off";i.style.cssText="width:100%;font-size:16px";l.append(i);c.append(l);I[f[0]]=i});
 B.concat([["Annuler",null]]).forEach((x,k)=>{const b=document.createElement("button");b.type="button";b.textContent=x[0];b.dataset.nomb=x[1]?k:"no";if(!k)b.className="pri";b.style.cssText="min-height:46px;font-size:15px;text-align:left";b.onclick=()=>{const v={};for(const q in I)v[q]=I[q].value.trim();o.remove();if(x[1])x[1](v);else if(boite.non)boite.non()};c.append(b)});
 const old=document.getElementById("nombox");if(old)old.remove();boite.non=null;o.append(c);document.body.append(o);const f=c.querySelector("input");if(f)f.focus();return o}
/* message avec un bouton, en bas de l'écran */
let TB=0;function bulle(t,lab,f){const a=document.getElementById("nombul");if(a)a.remove();clearTimeout(TB);const d=document.createElement("div");d.id="nombul";d.setAttribute("role","status");d.style.cssText="position:fixed;left:10px;right:10px;bottom:14px;margin:auto;max-width:520px;z-index:99980;background:#fff;color:#111;border:2px solid var(--ac,#2d7a5f);box-shadow:0 4px 16px rgba(0,0,0,.25);border-radius:12px;padding:10px 12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:14px";const s=document.createElement("span");s.style.flex="1 1 180px";s.textContent=t;d.append(s);
 [[lab,f],["✕",()=>{}]].forEach(x=>{const b=document.createElement("button");b.type="button";b.textContent=x[0];b.onclick=()=>{d.remove();x[1]()};d.append(b)});document.body.append(d);TB=setTimeout(()=>d.remove(),12000)}
const chx=c=>D.horse.filter(h=>h.cl==c.id),dessine=()=>{try{keepScroll(renderMain)}catch(e){}try{renderList()}catch(e){}};
/* l'ancien nom est remplacé dans les tournées, les contacts d'écurie et les contacts importés, seulement pour le même numéro */
function suite(old,neuf,tel,contact){const T=t9(tel),ok=(n,t)=>meme(n,old)&&(!t9(t)||!T||t9(t)==T);
 AG.forEach(x=>{let ch=0;[["contact","tel"],["contact2","tel2"]].forEach(([n,t])=>{if(x[n]&&ok(x[n],x[t])){x[n]=neuf;ch=1}});if(!x.ec&&x.who&&meme(x.who,old)){x.who=neuf;ch=1}if(x.owner&&meme(x.owner,old))x.owner=neuf;if(ch)agSave(x)});
 D.ecurie.forEach(e=>{const L=e.ctc||[],i=L.findIndex(c=>ok(c.n,c.t));if(i<0)return;const j=L.findIndex((c,k)=>k!=i&&meme(c.n,neuf));if(j>=0){if(!L[j].t)L[j].t=L[i].t;L.splice(i,1)}else L[i].n=neuf;touch("ecurie",e)});
 if(T&&contact&&typeof db!="undefined"&&db){let ch=0;const L=CONT.map(x=>t9(x.t)==T&&meme(cn(x),old)?(ch=1,Object.assign({},x,{n:contact.nom||"",p:contact.pp||""})):x);if(ch){CONT=L;for(let i=0;i*100<L.length;i++)db.doc("contacts/k"+i).set({l:L.slice(i*100,(i+1)*100)}).catch(()=>{});try{updOwn()}catch(e){}}}}
function renomme(c,z){const old=cname(c);c.nom=z.nom||"";c.pp=z.pp||"";touch("client",c);if(old)suite(old,cname(c),c.tel,z);return old}
/* fiche cheval : on a retapé le nom du propriétaire. true = c'est réglé ici */
let AUTRE=0;
function corrige(d,v,zz){if(AUTRE)return false;const c=byId("client",d.cl);if(!c)return false;const old=cname(c),ct=CONT.find(x=>meme(cn(x),v)&&!(c.tel&&t9(x.t)==t9(c.tel)));if(old&&ct&&ct.t&&c.tel&&t9(ct.t)!=t9(c.tel))return false;
 const z=zz||coupe(v,c),av={nom:c.nom||"",pp:c.pp||""},n=chx(c).length,autre=()=>{AUTRE=1;ZF=z;try{ownChange({value:v})}finally{AUTRE=0;ZF=null}},fait=()=>{renomme(c,z);dessine();st("Nom corrigé : "+cname(c)+(c.tel?" (téléphone gardé)":""))};
 if(!old){fait();return true}
 if(n<2&&commun(old,v)){fait();bulle("Nom corrigé : "+old+" → "+cname(c)+(c.tel?". Le téléphone est gardé.":"."),"C’est une autre personne",()=>{renomme(c,av);autre()});return true}
 boite("« "+old+" » devient « "+cname(z)+" » ?",[["✏ Corriger le nom"+(c.tel?", garder le téléphone":"")+(n>1?" (ses "+n+" chevaux suivent)":""),fait],["👤 C’est un autre propriétaire",autre]]);boite.non=dessine;return true}
/* deux cases, nom et prénom : on peut n'en remplir qu'une et compléter plus tard */
const joli=z=>cname(z),memeZ=(c,z)=>nz(c.nom||"").trim()==nz(z.nom)&&nz(c.pp||"").trim()==nz(z.pp);
function prop(el){const d=obj();if(!d||kind()!="horse"||el&&!el.isConnected)return;const g=f=>{const e=document.querySelector('#main [data-f="'+f+'"]:not([data-c])');return e?e.value.trim().replace(/\s+/g," "):""};let n=g("own"),p=g("ownp");const c=byId("client",d.cl);
 if(!n&&!p){d.cl="";touch("horse",d);dessine();return}
 /* nom complet écrit dans la case du nom */
 const w=n.split(" ");if(p&&w.length>1&&nz(n).endsWith(" "+nz(p)))n=n.slice(0,-(p.length+1)).trim();else if(p&&w.length>1&&nz(n).startsWith(nz(p)+" "))n=n.slice(p.length+1).trim();else if((!p||c&&p==(c.pp||""))&&w.length>1&&(window._ownFull||PREN.includes(nz(w[w.length-1]).split("-")[0]))){const z=coupe(n,null);n=z.nom;p=z.pp}
 const z={nom:n,pp:p},v=joli(z);if(c&&(c.nom||"")==n&&(c.pp||"")==p)return;
 const X=D.client.filter(x=>x!==c&&n&&p&&memeZ(x,z)),e=X.find(x=>d.ec&&x.ec==d.ec)||X[0];
 if(e){const seul=c&&chx(c).length<2&&!(c.notes||c.adr);if(c&&seul&&c.tel&&!e.tel){e.tel=c.tel;touch("client",e)}d.cl=e.id;touch("horse",d);
  if(c&&seul&&(!c.nom||!c.pp)&&(!c.tel||t9(c.tel)==t9(e.tel))){D.client=D.client.filter(x=>x!==c);clearTimeout(timers["client"+c.id]);pend.delete("client"+c.id);try{db.doc("clients/"+c.id).delete()}catch(er){}}dessine();st("Propriétaire déjà connu : "+cname(e));return}
 if(!c){ZF=z;AUTRE=1;try{ownChange({value:v})}finally{ZF=null;AUTRE=0}const k=byId("client",d.cl);if(k&&!k.nom&&!k.pp){k.nom=n;k.pp=p;touch("client",k)}return}
 /* on complète la partie qui manquait */
 if((!c.nom&&(c.pp||"")==p)||(!c.pp&&(c.nom||"")==n)||nz(cname(c))==nz(v)){renomme(c,z);dessine();
  if(!c.tel){const L=CONT.filter(x=>x.t&&meme(cn(x),v));if(L.length==1){c.tel=L[0].t;if(L[0].em&&!c.mail)c.mail=L[0].em;touch("client",c);dessine();st("Téléphone de « "+cn(L[0])+" » repris : "+c.tel);return}}st("Propriétaire : "+cname(c));return}
 if(!corrige(d,v,z)){ZF=z;AUTRE=1;try{ownChange({value:v})}finally{ZF=null;AUTRE=0}}}
/* contact choisi dans le téléphone : si ce numéro est déjà celui d'un propriétaire au nom proche, on garde sa fiche et le nom corrigé */
function memeTel(x){const T=t9(x&&x.t);if(T.length<9)return null;const L=D.client.filter(c=>t9(c.tel)==T&&(!cname(c)||commun(cname(c),cn(x))));return L.length==1?L[0]:null}
/* planning des tournées : contact retapé */
function contact(x,f,old){const t=f=="contact"?"tel":"tel2",neuf=(x[f]||"").trim();if(!old||!neuf||old==neuf||!t9(x[t]))return false;
 const fait=()=>{const T=t9(x[t]),L=D.client.filter(c=>meme(cname(c),old)&&(!t9(c.tel)||t9(c.tel)==T));if(L.length==1){const z=coupe(neuf,L[0]);x[f]=cname(z);renomme(L[0],z)}else suite(old,neuf,x[t],coupe(neuf,null));agSave(x);dessine();st("Nom corrigé : "+x[f]+" (téléphone gardé)")};
 if(commun(old,neuf)){fait();return true}
 x[f]=old;boite("« "+old+" » devient « "+neuf+" » ?",[["✏ Corriger le nom, garder le téléphone",()=>{x[f]=neuf;fait()}],["👤 C’est une autre personne (autre numéro)",()=>{x[f]=neuf;x[t]="";x.telAuto=false;agSave(x);dessine();setTimeout(()=>{const i=document.querySelector('[data-ag="'+t+'"][data-id="'+x.id+'"]');if(i)i.focus()},60)}]]);boite.non=dessine;return true}
/* écurie : corriger son nom partout. L'ancien nom reste reconnu quand on le tape */
const alias=v=>{v=nz(v).trim();return v?D.ecurie.find(e=>(e.alias||[]).some(a=>nz(a)==v)):null};
function renEc(e,v){const old=e.nom||"";e.alias=[...new Set((e.alias||[]).concat(old).filter(a=>a&&nz(a)!=nz(v)))].slice(-6);e.nom=v;touch("ecurie",e);AG.forEach(x=>{if(x.ec==e.id&&x.who!=v){x.who=v;agSave(x)}});dessine();st("Écurie renommée : "+v+". « "+old+" » reste reconnu.")}
function ecurie(e,v,autre){const n=D.horse.filter(h=>(h.ec||(byId("client",h.cl)||{}).ec)==e.id).length;boite("Écurie « "+e.nom+" » : que veux-tu faire avec « "+v+" » ?",[["✏ C’est la même écurie : corriger son nom"+(n?" ("+n+(n>1?" chevaux suivent)":" cheval suit)"):""),()=>renEc(e,v)],["🏠 C’est une autre écurie",autre]]);boite.non=dessine}
/* mêmes mots que la fiche, mais écrits dans l'autre ordre : on suit ce qui est écrit */
function ordre(c,v){if(!meme(cname(c),v)||cname(c)==String(v).trim())return false;const z=coupe(v,c);if(z.nom.toLowerCase()==(c.nom||"").toLowerCase()&&z.pp==(c.pp||""))return false;renomme(c,z);dessine();st("Nom corrigé : "+cname(c));return true}
/* on a touché une proposition : les lettres tapées pour chercher ne sont pas un nom à enregistrer */
document.addEventListener("focusin",e=>{const t=e.target;if(t.dataset&&(t.dataset.f=="own"||t.dataset.f=="ownp"))t._f0=t.value});
const oublie=t=>{if(t&&t._f0!=null)t.value=t._f0};
window.__noms={oublie,prop,coupe,ordre,corrige,memeTel,contact,alias,ecurie,boite,renomme,suite};
})();
