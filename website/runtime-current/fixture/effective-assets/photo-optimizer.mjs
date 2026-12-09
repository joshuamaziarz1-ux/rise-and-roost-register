// Only browser-local copies are read. Originals are never rewritten.
export const studioPhotoAccept='image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif';
const MAX_INPUT=64000000, MAX_PIXELS=60000000, MAX_EDGE=20000, MAX_OUTPUT=2000000;
const fail=message=>{throw new Error(message)};
function bounded(width,height){if(!width||!height||width*height>MAX_PIXELS||Math.max(width,height)>MAX_EDGE)fail('This photo exceeds the safe 60-megapixel browser limit.');return {width,height};}
export async function photoHeader(file){
  if(!file || !file.size)fail('Choose a photo to upload.');
  if(file.size>MAX_INPUT)fail('This original photo exceeds the safe 64 MB browser limit.');
  const b=new Uint8Array(await file.slice(0,2097152).arrayBuffer()),v=new DataView(b.buffer),text=(i,n)=>String.fromCharCode(...b.subarray(i,i+n));
  if(b[0]===255&&b[1]===216){
    let i=2,orientation=1;
    const exif=(at,n)=>{try{if(text(at,6)!=='Exif\0\0')return 1;const t=at+6,little=text(t,2)==='II',offset=v.getUint32(t+4,little),count=v.getUint16(t+offset,little);if(count>128)return 1;for(let j=0;j<count;j++){const entry=t+offset+2+j*12;if(entry+12>at+n)break;if(v.getUint16(entry,little)===274){const o=v.getUint16(entry+8,little);return o>=1&&o<=8?o:1;}}}catch{}return 1;};
    while(i+8<b.length){if(b[i++]!==255)continue;let marker=b[i++];while(marker===255)marker=b[i++];if(marker===0xda||marker===0xd9)break;if(marker===0x01||(marker>=0xd0&&marker<=0xd8))continue;const n=v.getUint16(i);if(n<2||i+n>b.length)break;if(marker===0xe1)orientation=exif(i+2,n-2);if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker))return {type:'image/jpeg',orientation,...bounded(v.getUint16(i+5),v.getUint16(i+3))};i+=n;}
    fail('The JPEG header could not be read safely. Choose another original photo.');
  }
  if(b.length>=24&&text(1,3)==='PNG'&&b[0]===137)return {type:'image/png',...bounded(v.getUint32(16),v.getUint32(20))};
  if(b.length>=30&&text(0,4)==='RIFF'&&text(8,4)==='WEBP'){
    let width,height;
    if(text(12,4)==='VP8X'){width=1+b[24]+(b[25]<<8)+(b[26]<<16);height=1+b[27]+(b[28]<<8)+(b[29]<<16);}
    else if(text(12,4)==='VP8 '&&b[23]===157&&b[24]===1&&b[25]===42){width=v.getUint16(26,true)&16383;height=v.getUint16(28,true)&16383;}
    else if(text(12,4)==='VP8L'&&b[20]===47){width=1+b[21]+((b[22]&63)<<8);height=1+(b[22]>>6)+(b[23]<<2)+((b[24]&15)<<10);}
    return {type:'image/webp',...bounded(width,height)};
  }
  if(b.length>=16&&text(4,4)==='ftyp'){
    const brands=text(8,Math.min(v.getUint32(0)-8,b.length-8,256));
    if(/heic|heix|hevc|hevx|heim|heis|mif1|msf1/.test(brands)){
      // ispe records allow a bounded native decode; use the largest property so
      // tiled images cannot sneak past the limit through a small tile size.
      let pixels=0,width=0,height=0;
      const properties=(start,end,depth=0)=>{if(depth>4)return;for(let at=start;at+8<=end;){const n=v.getUint32(at),kind=text(at+4,4);if(n<8||at+n>end)break;if(kind==='ispe'&&n>=20){const w=v.getUint32(at+12),h=v.getUint32(at+16);bounded(w,h);if(w*h>pixels){width=w;height=h;pixels=w*h;}}else if(kind==='meta')properties(at+12,at+n,depth+1);else if(kind==='iprp'||kind==='ipco')properties(at+8,at+n,depth+1);at+=n;}};
      properties(0,b.length);
      return {type:'image/heic',width,height};
    }
  }
  fail('Choose a JPG, PNG, WebP, HEIC, or HEIF photo.');
}
async function decodeNative(file,header){
  const scale=header.width?Math.min(1,1600/Math.max(header.width,header.height)):1;
  // EXIF orientation is applied by the browser; resizing after decode below
  // uses the oriented bitmap dimensions, preserving portrait/landscape shape.
  if(typeof createImageBitmap==='function')return await createImageBitmap(file,{imageOrientation:'from-image',...(header.type==='image/heic'?{}:{resizeWidth:Math.max(1,Math.round((header.orientation>=5?header.height:header.width)*scale)),resizeHeight:Math.max(1,Math.round((header.orientation>=5?header.width:header.height)*scale)),resizeQuality:'high'})});
  const url=URL.createObjectURL(file),image=new Image();
  try {image.src=url;await image.decode();return image;}catch(e){image.src='';throw e;}finally{URL.revokeObjectURL(url);}
}
async function decodeHeic(file){
  if(file.size>32000000)fail('This HEIC original exceeds the safe 32 MB local conversion limit. Try this original in Safari.');
  const worker=new Worker(new URL('./vendor/heic-decoder.worker.js',import.meta.url));
  try{return await new Promise(async(resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('This HEIC photo took too long to process. Your existing photo is unchanged.')),60000);
    worker.onmessage=({data})=>{clearTimeout(timer);data.error?reject(Error(data.error)):resolve(data)};
    worker.onerror=()=>{clearTimeout(timer);reject(Error('The local HEIC decoder could not process this photo. Your existing photo is unchanged.'))};
    try{const buffer=await file.arrayBuffer();worker.postMessage({buffer},[buffer]);}catch(e){clearTimeout(timer);reject(e);}
  });}finally{worker.terminate();}
}
async function encode(canvas){
  for(const type of ['image/webp','image/jpeg'])for(const quality of [.84,.76,.66]){
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,quality));
    if(blob && ['image/webp','image/jpeg'].includes(blob.type)&&blob.size<=MAX_OUTPUT){
      const encoded=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('The optimized photo could not be read.'));r.readAsDataURL(blob);});
      const data=encoded.slice(encoded.indexOf(',')+1),payload={mime:blob.type,data};
      if(new TextEncoder().encode(JSON.stringify(payload)).length+256>=3000000)fail('The optimized photo is still too large to upload.');
      return {...payload,width:canvas.width,height:canvas.height,bytes:blob.size};
    }
  }
  fail('The optimized photo is still too large. Your existing photo is unchanged.');
}
export async function optimizeStudioPhoto(file){
  const header=await photoHeader(file),canvas=document.createElement('canvas');let image;
  try{
    if(header.type==='image/heic'&&!header.width){const decoded=await decodeHeic(file);canvas.width=decoded.width;canvas.height=decoded.height;canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(decoded.rgba),decoded.width,decoded.height),0,0);}
    else {
      try{image=await decodeNative(file,header);}catch(e){if(header.type!=='image/heic')throw Error('This photo could not be decoded. Your existing photo is unchanged.');const decoded=await decodeHeic(file);canvas.width=decoded.width;canvas.height=decoded.height;canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(decoded.rgba),decoded.width,decoded.height),0,0);}
      if(image){const w=image.width||image.naturalWidth,h=image.height||image.naturalHeight;bounded(w,h);const scale=Math.min(1,1600/Math.max(w,h));canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,canvas.width,canvas.height);}
    }
    return await encode(canvas);
  }finally{image?.close?.();if(image instanceof HTMLImageElement)image.src='';canvas.width=canvas.height=1;}
}
