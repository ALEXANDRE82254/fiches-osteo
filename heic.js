/* Photos de la galerie au format HEIC (Samsung, iPhone) : le navigateur ne sait pas les ouvrir, on les convertit en JPEG sur l’appareil. */
window.__jpg=async f=>{
 if(!f||!f.slice)return f;let h;
 try{h=new Uint8Array(await f.slice(0,16).arrayBuffer())}catch(e){throw new Error("ce fichier n’est pas sur l’appareil (il est peut-être seulement en ligne). Ouvre-le d’abord dans ta galerie, puis recommence.")}
 const t=String.fromCharCode(...h);
 if(t.startsWith("%PDF"))throw new Error("c’est un PDF : choisis plutôt une photo (JPG).");
 if(t.slice(4,8)!="ftyp"||!/^(hei|hev|mif1|msf1)/.test(t.slice(8)))return f;
 const m=document.getElementById("oldm"),dit=m&&/^Enregistrement/.test(m.textContent)?m.textContent:"";if(dit)m.textContent="Conversion de la photo…";
 const buf=await f.arrayBuffer(),w=new Worker("libs/heic-ouvrier.js");
 try{const r=await new Promise((ok,ko)=>{const to=setTimeout(()=>ko(new Error("la conversion de la photo est trop longue. Reprends-la avec le bouton 📷 Photo.")),90000);
   w.onmessage=e=>{clearTimeout(to);e.data.err?ko(new Error("photo HEIC impossible à convertir. Reprends-la avec le bouton 📷 Photo.")):ok(e.data)};
   w.onerror=()=>{clearTimeout(to);ko(new Error("la photo est au format HEIC et il faut internet pour la convertir la première fois. Réessaie avec du réseau, ou reprends-la avec le bouton 📷 Photo."))};
   w.postMessage(buf,[buf])});
  const c=document.createElement("canvas");c.width=r.w;c.height=r.h;c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(r.d),r.w,r.h),0,0);
  const b=await new Promise(ok=>c.toBlob(ok,"image/jpeg",.93));if(!b)throw new Error("photo impossible à convertir");
  if(dit)m.textContent=dit;return new File([b],"photo.jpg",{type:"image/jpeg"})
 }finally{w.terminate()}};
