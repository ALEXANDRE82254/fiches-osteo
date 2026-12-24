/* Photo du praticien : au choix, la photo, la photo en personnage à facettes, en portrait peint, ou un personnage à composer.
   Tout est calculé sur l'appareil : la photo n'est envoyée nulle part. p.photo = image affichée partout ; p.photo0 = photo d'origine ; p.phst = style ; p.av = réglages du personnage */
(function(){
"use strict";
const S=360,q=i=>document.getElementById(i),clamp=x=>x<0?0:x>255?255:x;
const load=u=>new Promise((ok,ko)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>ko(new Error("image illisible"));im.src=u});
const cv=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h||w;return c};
function rnd(n){return()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296}}
/* image adoucie, contours */
function prep(im,n,bl){const c=cv(n),x=c.getContext("2d",{willReadFrequently:true});x.imageSmoothingQuality="high";x.drawImage(im,0,0,n,n);let d=x.getImageData(0,0,n,n);const a=new Float32Array(n*n*3);
 let mn=255,mx=0;const L=[];for(let i=0;i<n*n;i++){const l=.3*d.data[i*4]+.59*d.data[i*4+1]+.11*d.data[i*4+2];L.push(l)}const s=L.slice().sort((a,b)=>a-b);mn=s[Math.floor(s.length*.01)];mx=s[Math.floor(s.length*.99)];const k=Math.min(1.6,235/Math.max(40,mx-mn));
 for(let i=0;i<n*n;i++)for(let j=0;j<3;j++)a[i*3+j]=clamp((d.data[i*4+j]-mn)*k+10);
 for(let t=0;t<bl;t++)bilat(a,n);const g=new Float32Array(n*n),lum=i=>.3*a[i*3]+.59*a[i*3+1]+.11*a[i*3+2];
 for(let y=1;y<n-1;y++)for(let X=1;X<n-1;X++){const i=y*n+X,gx=lum(i+1)*2+lum(i+1-n)+lum(i+1+n)-lum(i-1)*2-lum(i-1-n)-lum(i-1+n),gy=lum(i+n)*2+lum(i+n-1)+lum(i+n+1)-lum(i-n)*2-lum(i-n-1)-lum(i-n+1);g[i]=Math.hypot(gx,gy)}
 return{a,g,n}}
/* lissage qui garde les contours */
function bilat(a,n){const o=a.slice(),R=2;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*3;let w=0,r=0,g=0,b=0;for(let v=-R;v<=R;v++)for(let u=-R;u<=R;u++){const X=x+u,Y=y+v;if(X<0||Y<0||X>=n||Y>=n)continue;const j=(Y*n+X)*3,d=Math.abs(o[j]-o[i])+Math.abs(o[j+1]-o[i+1])+Math.abs(o[j+2]-o[i+2]),k=Math.exp(-d*d/3200-(u*u+v*v)/8);w+=k;r+=k*o[j];g+=k*o[j+1];b+=k*o[j+2]}a[i]=r/w;a[i+1]=g/w;a[i+2]=b/w}}
/* triangulation de Delaunay (Bowyer-Watson) */
function delaunay(P){const n=P.length,B=1e4;P=P.concat([[-B,-B],[B,-B],[0,B]]);const cc=(a,b,c)=>{const[ax,ay]=P[a],[bx,by]=P[b],[cx,cy]=P[c],d=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by));if(!d)return null;const A=ax*ax+ay*ay,Q=bx*bx+by*by,C=cx*cx+cy*cy,x=(A*(by-cy)+Q*(cy-ay)+C*(ay-by))/d,y=(A*(cx-bx)+Q*(ax-cx)+C*(bx-ax))/d;return{a,b,c,x,y,r:(ax-x)**2+(ay-y)**2}};
 let T=[cc(n,n+1,n+2)];const done=[],ord=[...Array(n).keys()].sort((i,j)=>P[i][0]-P[j][0]);
 for(const i of ord){const[x,y]=P[i],E=new Map(),K=[];for(const t of T){const dx=x-t.x;if(dx>0&&dx*dx>t.r){done.push(t);continue}if(dx*dx+(y-t.y)**2<t.r){[[t.a,t.b],[t.b,t.c],[t.c,t.a]].forEach(([u,v])=>{const k=u<v?u*1e5+v:v*1e5+u;E.has(k)?E.set(k,null):E.set(k,[u,v])})}else K.push(t)}E.forEach(e=>{if(e){const t=cc(e[0],e[1],i);if(t)K.push(t)}});T=K}
 return done.concat(T).filter(t=>t.a<n&&t.b<n&&t.c<n).map(t=>[t.a,t.b,t.c])}
/* photo → personnage à facettes */
function facettes(im){const n=240,{a,g}=prep(im,n,2),R=rnd(7),P=[],K=S/n,used=new Uint8Array(n*n);
 const cen=(x,y)=>Math.max(0,1-Math.hypot((x-n/2)/(n*.36),(y-n*.44)/(n*.42)));/* plus de détail au milieu, là où est le visage */
 const add=(x,y,r)=>{x|=0;y|=0;for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){const X=x+u,Y=y+v;if(X>=0&&Y>=0&&X<n&&Y<n&&used[Y*n+X])return false}used[y*n+x]=1;P.push([x+R()*.01,y+R()*.01]);return true};
 for(let i=0;i<=10;i++){const t=Math.round(i*(n-1)/10);add(t,0,0);add(t,n-1,0);add(0,t,0);add(n-1,t,0)}
 const C=[];for(let y=2;y<n-2;y++)for(let x=2;x<n-2;x++){const c=cen(x,y),w=Math.min(g[y*n+x],260)*(.35+1.5*c);if(w>26)C.push([w*(.75+.5*R()),x,y,c])}C.sort((p,q)=>q[0]-p[0]);
 for(const[,x,y,c]of C){if(P.length>1300)break;add(x,y,c>.55?3:c>.2?6:11)}
 for(let i=0;i<900;i++){const x=2+R()*(n-4),y=2+R()*(n-4);add(x,y,cen(x,y)>.3?11:18)}
 const c=cv(S),x=c.getContext("2d");x.fillStyle="#ddd";x.fillRect(0,0,S,S);
 delaunay(P).forEach(t=>{const p=t.map(i=>P[i]),x0=Math.floor(Math.min(p[0][0],p[1][0],p[2][0])),x1=Math.ceil(Math.max(p[0][0],p[1][0],p[2][0])),y0=Math.floor(Math.min(p[0][1],p[1][1],p[2][1])),y1=Math.ceil(Math.max(p[0][1],p[1][1],p[2][1]));let r=0,G=0,b=0,k=0;const s=(u,v,X,Y)=>(v[0]-u[0])*(Y-u[1])-(v[1]-u[1])*(X-u[0]);
  for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const e=s(p[0],p[1],X,Y),f=s(p[1],p[2],X,Y),h=s(p[2],p[0],X,Y);if((e>=0&&f>=0&&h>=0)||(e<=0&&f<=0&&h<=0)){const i=(Math.min(n-1,Y)*n+Math.min(n-1,X))*3;r+=a[i];G+=a[i+1];b+=a[i+2];k++}}
  if(!k){const i=(Math.round((p[0][1]+p[1][1]+p[2][1])/3)*n+Math.round((p[0][0]+p[1][0]+p[2][0])/3))*3;r=a[i];G=a[i+1];b=a[i+2];k=1}
  r/=k;G/=k;b/=k;/* couleurs un peu plus vives, et une lumière différente par facette */const m=(r+G+b)/3,sa=1.4,mx=(p[0][0]+p[1][0]+p[2][0])/3,my=(p[0][1]+p[1][1]+p[2][1])/3,li=1+.13*Math.sin(Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0])*2+1)*(1-.45*cen(mx,my))+.04;
  let C3=[r,G,b].map(v=>clamp((m+(v-m)*sa)*li));/* les bords se fondent dans les couleurs des dessins de l'appli */const f=Math.min(.62,Math.max(0,Math.hypot((mx-n/2)/(n*.5),Math.min(0,my-n*.5)/(n*.5))-.78)*1.9);if(f>0){const T=my<n*.5?(mx<n/2?[232,120,105]:[240,176,104]):(mx<n/2?[47,94,168]:[60,150,140]);C3=C3.map((v,i)=>v*(1-f)+T[i]*(.85+.3*((li-.9)*3))*f)}
  const F="rgb("+C3.map(v=>Math.round(clamp(v))).join(",")+")";x.fillStyle=F;x.strokeStyle=F;x.lineWidth=.8;x.beginPath();x.moveTo(p[0][0]*S/(n-1),p[0][1]*S/(n-1));x.lineTo(p[1][0]*S/(n-1),p[1][1]*S/(n-1));x.lineTo(p[2][0]*S/(n-1),p[2][1]*S/(n-1));x.closePath();x.fill();x.stroke()});
 return c.toDataURL("image/jpeg",.86)}
/* photo → portrait peint : aplats de couleur, sans traits noirs */
function dessin(im){const n=S,{a}=prep(im,n,9),c=cv(n),x=c.getContext("2d"),d=x.createImageData(n,n),l=new Float32Array(n*n);for(let i=0;i<n*n;i++)l[i]=.3*a[i*3]+.59*a[i*3+1]+.11*a[i*3+2];
 const bx=(s,r)=>{const t=new Float32Array(n*n),o=new Float32Array(n*n);for(let y=0;y<n;y++){let k=0;for(let X=-r;X<n;X++){if(X+r<n)k+=s[y*n+Math.min(n-1,X+r)];if(X-r-1>=0)k-=s[y*n+X-r-1];if(X>=0)t[y*n+X]=k/(Math.min(n-1,X+r)-Math.max(0,X-r)+1)}}for(let X=0;X<n;X++){let k=0;for(let y=-r;y<n;y++){if(y+r<n)k+=t[(y+r)*n+X];if(y-r-1>=0)k-=t[(y-r-1)*n+X];if(y>=0)o[y*n+X]=k/(Math.min(n-1,y+r)-Math.max(0,y-r)+1)}}return o};
 const b1=bx(bx(l,1),1),b2=bx(bx(l,3),3);for(let i=0;i<n*n;i++){const L=l[i],st=256/6,f=L/st,k=Math.floor(f),u=f-k,Q=(k+.5+(u<.5?-.5*Math.pow(1-2*u,3):.5*Math.pow(2*u-1,3)))*st,z=Math.max(-3,Math.min(0,(b1[i]-b2[i]*.985)))/-3,t=1-.38*z*z;for(let j=0;j<3;j++){const v=a[i*3+j];d.data[i*4+j]=clamp(((v-L)*1.7+Q*1.03+4)*t+(j==2?26:14)*(1-t))}d.data[i*4+3]=255}x.putImageData(d,0,0);return c.toDataURL("image/jpeg",.86)}
/* --- personnage à composer --- */
const PEAU=["#fbe0cc","#f3c9a5","#e0a878","#c08457","#8d5a3a","#5d3a26"],CHEV=["#2a211d","#5a3a28","#8a5a34","#c99a55","#e3c98a","#b5502d","#9a9a9c","#e4e4e6"],YEUX=["#4a3020","#3f6fa8","#4c7a4a","#7d8a93"],TEN=["#2f5ea8","#2f6f5e","#d9604f","#7a2a9a","#3a4654","#f2f4f6"];
const OPT={co:["Cheveux",[["court","Courts"],["ras","Très courts"],["deg","Dégarni"],["chauve","Chauve"],["meche","Mèche"],["boucle","Bouclés"],["mi","Mi-longs"],["long","Longs"],["chignon","Chignon"]]],ba:["Barbe",[["non","Sans"],["jours","3 jours"],["courte","Barbe"],["bouc","Bouc"],["moust","Moustache"]]],lu:["Lunettes",[["non","Sans"],["ronde","Rondes"],["rect","Rectangulaires"]]],vi:["Visage",[["ovale","Ovale"],["rond","Rond"],["carre","Carré"]]]};
const COL={pe:["Peau",PEAU],cc:["Couleur des cheveux",CHEV],ye:["Yeux",YEUX],te:["Tenue",TEN]};
const DEF={co:"court",ba:"non",lu:"non",vi:"ovale",pe:PEAU[1],cc:CHEV[1],ye:YEUX[0],te:TEN[0]};
const mix=(h,k)=>{const v=[1,3,5].map(i=>parseInt(h.substr(i,2),16));return"rgb("+v.map(x=>Math.round(k<0?x*(1+k):x+(255-x)*k)).join(",")+")"};
const pg=(p,f)=>'<polygon points="'+p+'" fill="'+f+'" stroke="'+f+'" stroke-width=".5" stroke-linejoin="round"/>';
const mir=p=>p.split(" ").map(z=>{const[a,b]=z.split(",");return(200-a)+","+b}).join(" ");
function svg(o){o=Object.assign({},DEF,o);const p=o.pe,h=o.cc,t=o.te,W={ovale:0,rond:4,carre:3}[o.vi]||0,sq=o.vi=="carre",ch=o.vi=="rond"?134:138,L=x=>x-W,Rr=x=>x+W;let s="";
 /* fond : le losange à facettes des dessins de l'appli */
 s+='<rect width="200" height="200" fill="#eaf1fb"/>'+pg("100,2 2,100 100,60","#ea8a7d")+pg("100,2 198,100 100,60","#f3bd74")+pg("2,100 100,198 100,60","#4f7fc4")+pg("198,100 100,198 100,60","#5fb3a4")+pg("100,2 60,70 100,60","#f2a48f")+pg("100,2 140,70 100,60","#f7cf94")+pg("2,100 45,110 60,70","#dd6f72")+pg("198,100 155,110 140,70","#8fc6a4");
 const long=o.co=="long",mi=o.co=="mi";
 if(long||mi){const y=long?172:138;s+=pg("100,28 58,48 50,96 48,"+(y-12)+" 66,"+y+" 100,120",mix(h,-.22))+pg(mir("100,28 58,48 50,96 48,"+(y-12)+" 66,"+y+" 100,120"),mix(h,-.34))+pg("50,96 48,"+(y-12)+" 58,"+(y-4)+" 62,100",mix(h,-.05))+pg(mir("50,96 48,"+(y-12)+" 58,"+(y-4)+" 62,100"),mix(h,-.18))}
 if(o.co=="chignon")s+=pg("100,4 84,12 82,28 100,36",mix(h,.1))+pg("100,4 116,12 118,28 100,36",mix(h,-.18));
 /* cou, buste */
 s+=pg("84,126 116,126 120,160 100,172 80,160",mix(p,-.24))+pg("84,126 100,150 80,160",mix(p,-.14));
 s+=pg("80,152 100,174 100,200 30,200 38,172",mix(t,0))+pg("120,152 100,174 100,200 170,200 162,172",mix(t,-.16))+pg("80,152 38,172 62,186",mix(t,.16))+pg("120,152 162,172 138,186",mix(t,-.02))+pg("38,172 30,200 62,186",mix(t,-.1))+pg("162,172 170,200 138,186",mix(t,-.28))+pg("62,186 100,174 80,152",mix(t,.07))+pg("80,152 74,158 92,178 100,170",mix(t,.32))+pg("120,152 126,158 108,178 100,170",mix(t,.2));
 /* oreilles, visage */
 const ex=62-W;s+=pg(ex+",88 "+(ex-6)+",92 "+(ex-3)+",106 "+(ex+4)+",110",mix(p,-.12))+pg((200-ex)+",88 "+(206-ex)+",92 "+(203-ex)+",106 "+(196-ex)+",110",mix(p,-.24));
 const j=sq?6:0,A="100,48 72,54 "+L(63)+",78 "+L(64)+",104 "+(L(72)-j)+","+(124+(sq?3:0))+" "+(90-j)+","+ch+" 100,"+(ch+2);s+=pg(A,p)+pg(mir(A),mix(p,-.08));
 s+=pg("72,54 "+L(63)+",78 84,76 100,48",mix(p,.14))+pg(mir("72,54 "+L(63)+",78 84,76 100,48"),mix(p,.04))+pg(L(63)+",78 "+L(64)+",104 80,98",mix(p,.05))+pg(mir(L(63)+",78 "+L(64)+",104 80,98"),mix(p,-.17))+pg(L(64)+",104 "+(L(72)-j)+",124 82,112",mix(p,-.05))+pg(mir(L(64)+",104 "+(L(72)-j)+",124 82,112"),mix(p,-.22))+pg("90,"+ch+" 100,"+(ch+2)+" 110,"+ch+" 100,128",mix(p,.06));
 /* barbe */
 const bf=o.co=="chauve"||h;if(o.ba=="courte"||o.ba=="jours"){const B=L(63.5)+",96 "+L(64)+",106 "+(L(72)-j)+","+(126+(sq?3:0))+" "+(90-j)+","+(ch+3)+" 100,"+(ch+6)+" 100,125 88,120 84,110 76,108",op=o.ba=="jours"?.34:1;s+='<g opacity="'+op+'">'+pg(B,mix(h,0))+pg(mir(B),mix(h,-.18))+pg((L(72)-j)+",126 88,120 90,"+(ch+3),mix(h,.12))+pg("84,110 100,107 116,110 113,114 100,111 87,114",mix(h,-.08))+pg("88,120 84,110 87,113 91,121",mix(h,0))+pg(mir("88,120 84,110 87,113 91,121"),mix(h,-.15))+'</g>'}
 if(o.ba=="bouc")s+=pg("86,110 100,107 114,110 114,124 108,"+(ch+4)+" 100,"+(ch+7)+" 92,"+(ch+4)+" 86,124",mix(h,0))+pg("100,107 114,110 114,124 108,"+(ch+4)+" 100,"+(ch+7),mix(h,-.18))+pg("89,113 100,111 111,113 109,122 91,122",p);
 if(o.ba=="moust")s+=pg("100,107 86,110 82,115 92,114 100,112",mix(h,0))+pg("100,107 114,110 118,115 108,114 100,112",mix(h,-.18));
 /* bouche, nez, yeux, sourcils */
 s+=pg("88,115.6 95,116 100,116.6 105,116 112,115.6 105,121.4 95,121.4","#b8574f")+pg("88,115.6 100,118 112,115.6 100,119.2","#8f3b38")+pg("100,84 94,103 100,106.5",mix(p,.12))+pg("100,84 106,103 100,106.5",mix(p,-.26));
 [82,118].forEach((x,i)=>{s+=pg((x-8)+",89 "+(x-3)+",85.5 "+(x+4)+",85.5 "+(x+8)+",89 "+(x+3)+",92 "+(x-4)+",92","#fff")+'<circle cx="'+x+'" cy="88.8" r="3.5" fill="'+o.ye+'"/><circle cx="'+x+'" cy="88.8" r="1.7" fill="#111"/><circle cx="'+(x+1.2)+'" cy="87.5" r=".8" fill="#fff"/><path d="M'+(x-8)+' 89L'+(x-3)+' 85.5L'+(x+4)+' 85.5L'+(x+8)+' 89" fill="none" stroke="'+mix(p,-.6)+'" stroke-width="1.3"/>';const b=mix(h,-.3);s+=i?pg((x-9)+",78.6 "+(x+2)+",76.4 "+(x+10)+",81 "+(x+2)+",79 "+(x-9)+",81",b):pg((x+9)+",78.6 "+(x-2)+",76.4 "+(x-10)+",81 "+(x-2)+",79 "+(x+9)+",81",b)});
 /* cheveux */
 const H=(q,k)=>s+=pg(q,mix(h,k)),a=L(60),b=Rr(140);
 if(o.co=="court"||o.co=="meche"){H("100,24 70,32 "+a+",56 "+a+",84 "+(a+6)+",82 68,64 100,56",0);H("100,24 130,32 "+b+",56 "+b+",84 "+(b-6)+",82 132,64 100,56",-.18);H("70,32 "+a+",56 68,64 84,46",.16);H("100,24 70,32 84,46",.26);H("100,24 84,46 100,56 112,42",.08);H("130,32 112,42 132,64 "+b+",56",-.06);if(o.co=="meche"){H("76,60 100,38 134,46 128,66 104,60 84,72",.12);H("100,38 134,46 128,66",-.04);H("76,60 100,38 104,60 84,72",.22)}}
 if(o.co=="ras"){H("100,36 74,41 "+(a+2)+",60 "+(a+2)+",80 "+(a+5)+",80 70,62 100,53",.05);H("100,36 126,41 "+(b-2)+",60 "+(b-2)+",80 "+(b-5)+",80 130,62 100,53",-.12);H("100,36 74,41 86,56 100,53",.2)}
 if(o.co=="deg"){H((a+1)+",58 "+(a-1)+",70 "+(a+1)+",88 "+(a+6)+",84 68,62",0);H((b-1)+",58 "+(b+1)+",70 "+(b-1)+",88 "+(b-6)+",84 132,62",-.18);H("70,46 "+(a+1)+",58 68,62 77,52",.16);H("130,46 "+(b-1)+",58 132,62 123,52",-.08);s+=pg("100,38 76,44 70,54 100,54",mix(p,.2))+pg("100,38 124,44 130,54 100,54",mix(p,.02))}
 if(o.co=="chauve")s+=pg("100,36 78,40 "+(a+5)+",56 "+(a+3)+",76 74,60 100,54",mix(p,.2))+pg("100,36 122,40 "+(b-5)+",56 "+(b-3)+",76 126,60 100,54",mix(p,-.02))+pg("100,36 78,40 86,50",mix(p,.42));
 if(o.co=="boucle")[[66,58,13,0],[64,74,10,-.1],[74,42,14,.14],[90,33,14,.22],[108,32,14,.08],[125,41,14,-.06],[134,57,13,-.2],[136,74,10,-.26],[84,50,12,.05],[101,47,12,.12],[118,51,11,-.1]].forEach(([x,y,r,k])=>{let q=[];for(let i=0;i<7;i++)q.push((x+r*Math.cos(i*.898+.3)).toFixed(1)+","+(y+r*Math.sin(i*.898+.3)).toFixed(1));H(q.join(" "),k);H(q.slice(3,6).join(" ")+" "+x+","+y,k+.14>.9?.9:k+.14)});
 if(mi||long||o.co=="chignon"){H("100,26 68,36 "+(a-2)+",64 "+(a-1)+(o.co=="chignon"?",82 ":",112 ")+(a+7)+",84 76,64 104,46",0);H("100,26 132,36 "+(b+2)+",64 "+(b+1)+(o.co=="chignon"?",82 ":",112 ")+(b-7)+",84 126,66 104,46",-.18);H("100,26 68,36 76,64 104,46",.2);H("68,36 "+(a-2)+",64 "+(a+5)+",78 76,64",.08);H("132,36 "+(b+2)+",64 126,66 104,46",-.08)}
 /* lunettes */
 if(o.lu!="non"){const g='fill="#ffffff" fill-opacity=".18" stroke="#23282f" stroke-width="2.4"';s+=(o.lu=="ronde"?'<circle cx="82" cy="89" r="12" '+g+'/><circle cx="118" cy="89" r="12" '+g+'/>':'<rect x="69" y="80" width="26" height="18" rx="3" '+g+'/><rect x="105" y="80" width="26" height="18" rx="3" '+g+'/>')+'<path d="M94 88Q100 84 106 88M70 87L'+(ex+1)+' 86M130 87L'+(199-ex)+' 86" fill="none" stroke="#23282f" stroke-width="2.4"/>'}
 return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="22 14 156 156" width="'+S+'" height="'+S+'">'+s+'</svg>'}
async function perso(o){const im=await load("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg(o))),c=cv(S);c.getContext("2d").drawImage(im,0,0,S,S);return c.toDataURL("image/jpeg",.9)}
/* --- choix dans la fiche du praticien --- */
let C={src:"",f:"",d:""},open=false,tok=0;
const src=p=>p.photo0||((!p.phst||p.phst=="photo")?p.photo:"")||"";
async function calc(p){const u=src(p);if(!u||C.src===u)return;const k=++tok;const im=await load(u);const f=facettes(im);await new Promise(r=>setTimeout(r,20));const d=dessin(im);if(k==tok)C={src:u,f,d}}
function ui(){const w=q("pricos");if(!w||!PE)return;const p=PE.p;let b=q("prstyle");if(!b){b=document.createElement("div");b.id="prstyle";w.closest(".prph").after(b)}
 const u=src(p),st=p.photo?p.phst||"photo":"",bt=(s,l,i)=>'<button type="button" data-prst="'+s+'" aria-pressed="'+(st==s)+'">'+(i?'<img src="'+i+'" alt="">':'<span class="pw">…</span>')+'<span>'+l+'</span></button>';
 b.innerHTML='<b>Choisis ton image</b><div class="pst">'+(u?bt("photo","Ma photo",u)+bt("facettes","Personnage à facettes",C.src===u&&C.f)+bt("dessin","Portrait peint",C.src===u&&C.d):"")+bt("perso","Personnage à composer","data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg(p.av||{})))+'</div>'+(u?"":'<p class="sub">Prends une photo ou choisis un fichier : l’appli te proposera aussi deux versions en personnage.</p>')+'<div id="prcomp"></div>';
 if(open)comp();if(u&&C.src!==u)setTimeout(()=>calc(p).then(()=>{if(PE&&PE.p===p&&C.src===src(p))ui()}).catch(()=>{}),60)}
function comp(){const p=PE.p,o=Object.assign({},DEF,p.av),h=q("prcomp");if(!h)return;h.innerHTML='<div class="pcm">'+Object.keys(OPT).map(k=>'<div><b>'+OPT[k][0]+'</b><div class="prc">'+OPT[k][1].map(x=>'<button type="button" data-pav="'+k+':'+x[0]+'" aria-pressed="'+(o[k]==x[0])+'">'+x[1]+'</button>').join("")+'</div></div>').join("")+Object.keys(COL).map(k=>'<div><b>'+COL[k][0]+'</b><div class="prc">'+COL[k][1].map((x,i)=>'<button type="button" class="pcl" data-pav="'+k+':'+x+'" aria-label="'+COL[k][0]+' '+(i+1)+'" aria-pressed="'+(o[k]==x)+'" style="background:'+x+'!important"></button>').join("")+'</div></div>').join("")+'</div>'}
async function pick(s){const p=PE.p,u=src(p);if(s=="perso"){open=true;if(u)p.photo0=u;p.av=Object.assign({},DEF,p.av);const i=await perso(p.av);if(!PE||PE.p!==p)return;p.photo=i;p.phst="perso"}
 else{open=false;if(!u)return;if(s!="photo"){await calc(p);if(!PE||PE.p!==p)return}p.photo0=u;p.photo=s=="photo"?u:s=="facettes"?C.f:C.d;p.phst=s}delete p.noph;prIcos()}
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-prst],[data-pav]");if(!b||!PE)return;try{if(b.dataset.prst)await pick(b.dataset.prst);else{const[k,...v]=b.dataset.pav.split(":");PE.p.av=Object.assign({},DEF,PE.p.av,{[k]:v.join(":")});await pick("perso")}}catch(er){prSay("L’image n’a pas pu être transformée. Essaie une autre photo.")}});
/* nouvelle photo, « Sans photo » ou icône : on repart de zéro (l'image affichée n'est plus celle que l'on a fabriquée) */
let last=null;const P0=window.prIcos;window.prIcos=function(){const p=PE.p;if(last&&last.p===p&&p.photo!==last.i&&p.phst===last.s&&p.phst&&p.phst!="photo"&&p.av===last.a){delete p.photo0;delete p.phst;open=false}else if(last&&last.p===p&&p.photo!==last.i&&p.phst=="photo"&&last.s=="photo"){delete p.photo0;delete p.phst}else if(!p.photo){delete p.photo0;delete p.phst;open=false}
 if(!last||last.p!==p)open=p.phst=="perso";last={p,i:p.photo,s:p.phst,a:p.av};P0();try{ui()}catch(e){}};
const st=document.createElement("style");st.textContent="#prav{flex:none}#prstyle{margin:4px 0 14px}.pst{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-top:8px}.pst button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;font-size:14px;white-space:normal;line-height:1.25}.pst button[aria-pressed=true]{outline:3px solid var(--ac);background:var(--ac2)}.pst img,.pst .pw{width:96px;height:96px;border-radius:50%;object-fit:cover}.pst .pw{display:flex;align-items:center;justify-content:center;background:var(--ac2);font-size:26px}.pcm{margin-top:12px;border:1px solid var(--bd);border-radius:12px;padding:10px 12px}.pcm>div{margin-bottom:10px}.pcm .prc{margin-top:4px}.pcm .pcl{width:40px;border:1px solid #8a8a8a}";document.head.append(st);

})();
