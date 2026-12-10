// Decode original unsigned DN, without browser colour conversion or 8-bit canvas readback.
(() => {
  'use strict';
  const fail = message => { throw new Error(message); };
  function dimensions(w, h) {
    if (!w || !h || w * h > 32e6 || Math.max(w, h) > 32768) fail('請裁出含光斑與尺標的區域，單張上限為 3200 萬像素、單邊 32768 px。');
  }
  function paeth(a, b, c) {
    const p = a + b - c, da = Math.abs(p-a), db = Math.abs(p-b), dc = Math.abs(p-c);
    return da <= db && da <= dc ? a : db <= dc ? b : c;
  }
  const crcTable = Uint32Array.from({length:256}, (_, i) => {
    let c=i;
    for (let j=0;j<8;j++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    return c >>> 0;
  });
  async function png(bytes, view) {
    let w, h, bits, ended=false, nonlinear=false;
    const chunks=[];
    for (let pos=8; pos+12<=bytes.length;) {
      const n=view.getUint32(pos), start=pos+8, end=start+n;
      if (end+4>bytes.length) fail('PNG 資料不完整。');
      const type=String.fromCharCode(...bytes.subarray(pos+4,start));
      let crc=0xffffffff;
      for(let i=pos+4;i<end;i++) crc=crcTable[(crc^bytes[i])&255]^(crc>>>8);
      if(((crc^0xffffffff)>>>0)!==view.getUint32(end)) fail('PNG 檢查碼不符，請重新匯出。');
      if(type==='IHDR') {
        if(pos!==8 || n!==13) fail('PNG 表頭無效。');
        w=view.getUint32(start); h=view.getUint32(start+4); bits=bytes[start+8]; dimensions(w,h);
        if(![8,16].includes(bits) || bytes[start+9]!==0 || bytes[start+10] || bytes[start+11] || bytes[start+12])
          fail('定量請匯出非交錯、單通道 8 或 16 位元灰階 PNG。');
      } else if(type==='IDAT') chunks.push(bytes.subarray(start,end));
      else if(type==='sRGB' || type==='iCCP' || type==='tRNS' || type==='acTL' || (type==='gAMA' && view.getUint32(start)!==100000)) nonlinear=true;
      else if(type==='IEND') { ended=true; break; }
      pos=end+4;
    }
    if(!w || !chunks.length || !ended) fail('PNG 缺少完整像素資料。');
    if(nonlinear) fail('檔案含色調、透明或動畫設定，請從相機重新匯出線性單張灰階。');
    const stride=w*(bits/8), length=(stride+1)*h, raw=new Uint8Array(length);
    const reader=new Blob(chunks).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
    let offset=0;
    while(true) {
      const {value,done}=await reader.read(); if(done) break;
      if(offset+value.length>length) { await reader.cancel(); fail('PNG 解壓長度不符。'); }
      raw.set(value,offset); offset+=value.length;
    }
    if(offset!==length) fail('PNG 列資料不完整。');
    const data=bits===8?new Uint8Array(w*h):new Uint16Array(w*h);
    for(let y=0;y<h;y++) {
      const row=y*(stride+1)+1, filter=raw[row-1], step=bits/8;
      if(filter>4) fail('未知的 PNG 列濾波。');
      for(let x=0;x<stride;x++) {
        const i=row+x, a=x>=step?raw[i-step]:0, b=y?raw[i-stride-1]:0, c=y&&x>=step?raw[i-stride-1-step]:0;
        if(filter===1) raw[i]+=a;
        else if(filter===2) raw[i]+=b;
        else if(filter===3) raw[i]+=(a+b)>>>1;
        else if(filter===4) raw[i]+=paeth(a,b,c);
      }
      if(bits===8) data.set(raw.subarray(row,row+stride),y*w);
      else for(let x=0;x<w;x++) data[y*w+x]=raw[row+2*x]*256+raw[row+2*x+1];
    }
    return {w,h,bits,data};
  }
  function tiff(bytes, view) {
    const le=bytes[0]===73, u16=i=>view.getUint16(i,le), u32=i=>view.getUint32(i,le);
    if(u16(2)!==42) fail('請匯出標準單頁 TIFF。');
    const ifd=u32(4), count=u16(ifd), tags=new Map();
    if(ifd+2+count*12+4>bytes.length || u32(ifd+2+count*12)!==0) fail('請選單頁、完整的 TIFF。');
    for(let j=0;j<count;j++) {
      const i=ifd+2+12*j, tag=u16(i), type=u16(i+2), n=u32(i+4);
      if(![3,4].includes(type)) continue;
      const size=type===3?2:4, ptr=n*size<=4?i+8:u32(i+8);
      if(ptr+n*size>bytes.length) fail('TIFF 標籤超出檔案範圍。');
      if([256,257,258,259,262,273,274,277,278,279,284,317,339].includes(tag)) {
        if(n>32768) fail('TIFF 標籤過長。');
        tags.set(tag,Array.from({length:n},(_,k)=>size===2?u16(ptr+2*k):u32(ptr+4*k)));
      }
      if([301,320].includes(tag)) fail('請匯出未套色調曲線的灰階 TIFF。');
    }
    const val=(tag,d)=>tags.get(tag)?.[0]??d;
    const w=val(256),h=val(257),bits=val(258); dimensions(w,h);
    if(![8,16].includes(bits)||val(259,1)!==1||val(262)!==1||val(277,1)!==1||val(339,1)!==1||val(274,1)!==1||val(317,1)!==1)
      fail('請匯出正向、黑為零、未壓縮的 8／16 位元無號灰階 TIFF。');
    const starts=tags.get(273),sizes=tags.get(279),rows=val(278,h);
    if(!rows || starts?.length!==Math.ceil(h/rows) || starts.length!==sizes?.length) fail('缺少有效的 TIFF 分條資料。');
    const data=bits===8?new Uint8Array(w*h):new Uint16Array(w*h);
    starts.forEach((start,s)=>{
      const at=s*rows*w,n=Math.min(rows,h-s*rows)*w;
      if(sizes[s]<n*(bits/8) || start+sizes[s]>bytes.length) fail('TIFF 分條長度不符。');
      if(bits===8) data.set(bytes.subarray(start,start+n),at);
      else for(let i=0;i<n;i++) data[at+i]=u16(start+2*i);
    });
    return {w,h,bits,data};
  }
  async function decode(file) {
    if(file.size>160e6) fail('單張檔案上限 160 MB，請匯出未縮放的相同裁切區。');
    const buf=await file.arrayBuffer(), a=new Uint8Array(buf), view=new DataView(buf);
    if(a.length>=8 && view.getUint32(0)===0x89504e47 && view.getUint32(4)===0x0d0a1a0a) return png(a,view);
    if(a.length>=8 && (view.getUint16(0)===0x4949 || view.getUint16(0)===0x4d4d)) return tiff(a,view);
    fail('定量請用相機原始碼值匯出的線性灰階 PNG 或單頁未壓縮灰階 TIFF。');
  }
  window.cardPhotoFormat={decode};
})();
