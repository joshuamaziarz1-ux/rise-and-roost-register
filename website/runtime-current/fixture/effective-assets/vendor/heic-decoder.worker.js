// Local-only pinned libheif-js 1.23.5, pure JavaScript (no eval/Wasm/CSP changes).
importScripts('./libheif-1.23.5.js');
self.onmessage = ({data}) => {
  try {
    const h = libheif(), decoder = new h.HeifDecoder();
    const images = decoder.decode(new Uint8Array(data.buffer));
    const image = images.find(i => i.is_primary()) || images[0];
    if (!image) throw Error('This HEIC photo could not be decoded.');
    const width = image.get_width(), height = image.get_height();
    if (!width || !height || width * height > 50000000 || Math.max(width,height) > 20000) throw Error('This HEIC photo exceeds the safe 50-megapixel browser limit.');
    const scale = Math.min(1,1600 / Math.max(width,height)), w=Math.max(1,Math.round(width*scale)), z=Math.max(1,Math.round(height*scale));
    // The pinned Emscripten binding holds the native handle in $$.ptr. Scaling
    // stays in its heap, avoiding a second full-resolution JavaScript RGBA copy.
    const pointer=image.handle?.$$?.ptr;
    if (!Number.isInteger(pointer) || pointer<=0) throw Error('HEIC decoder initialization failed.');
    const err=h._malloc(12), full=h._malloc(4), small=h._malloc(4), stridePtr=h._malloc(4);
    h._heif_decode_image(err,pointer,full,h.heif_colorspace_RGB.value,h.heif_chroma_interleaved_RGBA.value,0);
    if(h.HEAP32[err>>2]) throw Error('This HEIC photo could not be decoded.');
    const fullImage=h.HEAPU32[full>>2];
    h._heif_image_scale_image(err,fullImage,small,w,z,0);
    if(h.HEAP32[err>>2]) throw Error('This HEIC photo could not be resized.');
    h._heif_image_release(fullImage);
    const smallImage=h.HEAPU32[small>>2], pixels=h._heif_image_get_plane_readonly(smallImage,h.heif_channel_interleaved.value,stridePtr), stride=h.HEAP32[stridePtr>>2];
    if(!pixels || stride<w*4 || h.HEAPU8.byteLength>512*1024*1024) throw Error('This HEIC photo exceeds safe browser memory limits.');
    const rgba=new Uint8ClampedArray(w*z*4);
    for(let y=0;y<z;y++)rgba.set(h.HEAPU8.subarray(pixels+y*stride,pixels+y*stride+w*4),y*w*4);
    h._heif_image_release(smallImage);images.forEach(i=>i.free());h.heif_context_free(decoder.decoder);
    self.postMessage({width:w,height:z,rgba:rgba.buffer,sourceWidth:width,sourceHeight:height},[rgba.buffer]);
  } catch(e) { self.postMessage({error:e.message || 'This HEIC photo could not be processed.'}); }
};
