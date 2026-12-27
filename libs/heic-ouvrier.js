/* conversion HEIC -> pixels, hors de l’écran pour ne pas bloquer l’appli (libheif, licence LGPL : libheif-LICENSE.txt) */
importScripts("libheif.js");
onmessage=async e=>{try{
 const L=await libheif({}),im=new L.HeifDecoder().decode(new Uint8Array(e.data));if(!im||!im.length)throw 0;
 const p=im.find(x=>x.is_primary&&x.is_primary())||im[0],w=p.get_width(),h=p.get_height(),d=new Uint8ClampedArray(w*h*4);
 await new Promise((ok,ko)=>p.display({data:d,width:w,height:h},r=>r?ok():ko()));
 /* très grande photo : réduite en faisant la moyenne des points, pour garder l’écriture nette */
 const k=Math.max(1,Math.floor(Math.max(w,h)/2000)),W=Math.floor(w/k),H=Math.floor(h/k);let o=d;
 if(k>1){o=new Uint8ClampedArray(W*H*4);const n=k*k;for(let y=0;y<H;y++)for(let x=0;x<W;x++){let a=0,b=0,c=0;for(let j=0;j<k;j++){let q=((y*k+j)*w+x*k)*4;for(let i=0;i<k;i++,q+=4){a+=d[q];b+=d[q+1];c+=d[q+2]}}const z=(y*W+x)*4;o[z]=a/n;o[z+1]=b/n;o[z+2]=c/n;o[z+3]=255}}
 postMessage({w:W,h:H,d:o.buffer},[o.buffer])}catch(x){postMessage({err:String(x&&x.message||x||"erreur")})}};
