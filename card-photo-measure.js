// 白卡 v1.0 計量定義。輸入為同尺寸 H×W 原始 DN，像素中心 (0,0) 在左上，y 向下。
// S=(L−B)/divisor，帶符號。不在量測支撐內混入飽和像素或外插資料。
(() => {
  'use strict';
  const error = text => { throw new Error(text); };
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const cross = (a,b,c) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  function map(m,x,y) {
    const z=m[6]*x+m[7]*y+m[8];
    return {x:(m[0]*x+m[1]*y+m[2])/z,y:(m[3]*x+m[4]*y+m[5])/z};
  }
  function calibration(s) {
    const p=s.marks;
    if(s.mode!=='quad') {
      if(p.length!==2 || !(s.length>0) || distance(p[0],p[1])<1) error('請點尺上的兩個不同刻線，並填入實際間距。');
      const k=s.length/distance(p[0],p[1]);
      return {toCard:(x,y)=>({x:x*k,y:y*k}),toPixel:(x,y)=>({x:x/k,y:y/k}),inside:()=>true,pitch:()=>k};
    }
    if(p.length!==4 || !(s.length>0 && s.height>0)) error('依左上、右上、右下、左下點四角，再填矩形實際寬高。');
    if(p.some((a,i)=>cross(a,p[(i+1)%4],p[(i+2)%4])<=1)) error('四角順序或面積無效，請重新點選矩形。');
    const [a,b,c,d]=p, dx1=b.x-c.x,dx2=d.x-c.x,dy1=b.y-c.y,dy2=d.y-c.y;
    const dx3=a.x-b.x+c.x-d.x,dy3=a.y-b.y+c.y-d.y,denom=dx1*dy2-dx2*dy1;
    const g=(dx3*dy2-dx2*dy3)/denom, h=(dx1*dy3-dx3*dy1)/denom;
    // 單位矩形到像素的平面單應；逆矩陣以伴隨矩陣表示，齊次比例在 map 內消去。
    const m=[b.x-a.x+g*b.x,d.x-a.x+h*d.x,a.x,b.y-a.y+g*b.y,d.y-a.y+h*d.y,a.y,g,h,1];
    const [A,B,C,D,E,F,G,H]=m, inv=[E-F*H,C*H-B,B*F-C*E,F*G-D,A-C*G,C*D-A*F,D*H-E*G,B*G-A*H,A*E-B*D];
    return {
      toCard(x,y){const t=map(inv,x,y);return {x:t.x*s.length,y:t.y*s.height};},
      toPixel:(x,y)=>map(m,x/s.length,y/s.height),
      pitch(c,dx,dy){
        const u=c.x/s.length,v=c.y/s.height,du=dx/s.length,dv=dy/s.height;
        const p=map(m,u,v),z=G*u+H*v+1,dz=G*du+H*dv;
        return z/Math.hypot(A*du+B*dv-p.x*dz,D*du+E*dv-p.y*dz);
      },
      inside:(x,y)=>p.every((a,i)=>cross(a,p[(i+1)%4],{x,y})>=-1e-7)
    };
  }
  function rectangle(points,w,h) {
    if(points?.length!==2) return null;
    const [a,b]=points;
    return {x0:Math.max(0,Math.ceil(Math.min(a.x,b.x))), x1:Math.min(w-1,Math.floor(Math.max(a.x,b.x))),
      y0:Math.max(0,Math.ceil(Math.min(a.y,b.y))), y1:Math.min(h-1,Math.floor(Math.max(a.y,b.y)))};
  }
  function encoding(img,mode) {
    if(img.bits===8) return {max:255,div:1};
    if(mode==='12r') return {max:4095,div:1};
    if(mode==='12l') return {max:4095,div:16};
    if(mode==='16') return {max:65535,div:1};
    error('請依相機匯出設定選擇 16 位容器的有效碼值與對齊方式。');
  }
  function pair(light,dark,s) {
    if(!light?.data || !dark?.data) error('請放入本站的線性灰階亮圖與關燈背景。');
    if(light.w!==dark.w || light.h!==dark.h || light.bits!==dark.bits) error('兩張圖的尺寸或位深不同，請匯出相同視野與格式。');
    if(!s.linear) error('請確認相機設定一致且灰階讀值與曝光呈線性。');
    const {max,div}=encoding(light,s.encoding);
    if(!Number.isInteger(s.guard) || s.guard<0 || s.guard>=max) error('飽和保護需為小於有效上限的非負整數 DN。');
    for(const img of [light,dark]) {
      if(img.orBits===undefined){let mask=0;for(const v of img.data) mask|=v;img.orBits=mask;}
      if(img.orBits>max*div || img.orBits%div!==0) error('原始碼值與所選有效位深／對齊方式不符。');
    }
    const cut=(max-s.guard)*div;
    return {w:light.w,h:light.h,signal:i=>(light.data[i]-dark.data[i])/div,valid:i=>light.data[i]<cut && dark.data[i]<cut};
  }
  function noiseFloor(image,r) {
    if(!r) error('請在光斑外同材質卡面框一塊背景區。');
    // 負 DN 也參與排序。取 nearest-rank P99，再和 0 比較。
    const hist=new Uint32Array(131071);let n=0;
    for(let y=r.y0;y<=r.y1;y++) for(let x=r.x0;x<=r.x1;x++) {
      const i=y*image.w+x;
      if(image.valid(i)){hist[65535+image.signal(i)]++; n++;}
    }
    if(n<100) error('斑外區需至少 100 個未飽和像素，請擴大或重選。');
    let total=0;
    for(let i=0;i<hist.length;i++){total+=hist[i];if(total>=Math.ceil(.99*n)) return Math.max(0,i-65535);}
  }
  function peak(image,r,cal) {
    let best=-Infinity,position;
    // 滑動三列的欄和，再取相鄰三欄；結果等同 3×3 平均。
    for(let y=r.y0+1;y<r.y1;y++) {
      let last=0,prior=0;
      for(let x=r.x0;x<=r.x1;x++) {
        const i=y*image.w+x,col=image.signal(i-image.w)+image.signal(i)+image.signal(i+image.w),v=col+last+prior;
        if(x>=r.x0+2 && v>best && cal.inside(x-1,y)){best=v;position={x:x-1,y};}
        prior=last;last=col;
      }
    }
    if(!position) error('請讓主斑選區涵蓋校正面內至少 3 × 3 個像素。');
    return position;
  }
  function interpolate(im,x,y) {
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    let v=0;
    for(let j=0;j<2;j++) for(let k=0;k<2;k++) {
      const weight=(j?fy:1-fy)*(k?fx:1-fx);
      if(weight<1e-12) continue;
      const i=(iy+j)*im.w+ix+k;
      if(!im.valid(i)) return NaN;
      v+=weight*im.signal(i);
    }
    return v;
  }
  function section(im,r,cal,origin,angle) {
    const c=cal.toCard(origin.x,origin.y),dx=Math.cos(angle),dy=Math.sin(angle);
    const pos=(t,u)=>cal.toPixel(c.x+t*dx-u*dy,c.y+t*dy+u*dx);
    function pitch(x,y) {
      // 單應矩陣的方向微分，換算中心位置一個原像素的卡面步距（mm）。
      const k=cal.pitch(c,x,y);
      if(!(k>0 && Number.isFinite(k))) error('局部尺度無效，請重點尺標。');
      return k;
    }
    const step=pitch(dx,dy),band=pitch(-dy,dx);
    const inside=p=>p.x>=r.x0 && p.x<=r.x1 && p.y>=r.y0 && p.y<=r.y1 && cal.inside(p.x,p.y);
    function sample(k) {
      const t=k*step, p=pos(t,0);let v=0;
      for(const u of [-band,0,band]) {
        const q=pos(t,u);if(!inside(q)) return null;
        v+=interpolate(im,q.x,q.y);
      }
      return {t,v:v/3,p};
    }
    const left=[],right=[],mid=sample(0);
    for(const [sign,list] of [[-1,left],[1,right]]) {
      for(let k=1;k<=65536;k++){
        const sampleAt=sample(sign*k);if(!sampleAt)break;
        list.push(sampleAt);
        if(k===65536) error('校正矩形透視過大，請重拍正對卡面。');
      }
    }
    return {points:mid?[...left.reverse(),mid,...right]:[],pos,step,band};
  }
  function crossings(line,fraction,floor,peakClipped) {
    const a=line.points;
    if(peakClipped || a.some(q=>!Number.isFinite(q.v))) return {reason:'剖線或峰頂達飽和保護值，請降低曝光。'};
    let ix=0;for(let i=1;i<a.length;i++) if(a[i].v>a[ix].v) ix=i;
    const top=a[ix]?.v;
    if(!(top>0)) return {reason:'缺少可判讀的正峰值。'};
    const threshold=top*fraction;
    if(threshold<=floor) return {top,threshold,reason:'門檻落入斑外背景波動。'};
    // Ignore only floating-point roundoff when an interpolated sample lies on the threshold.
    const equal=v=>Math.abs(v-threshold)<=1e-10*Math.max(1,top);
    const above=v=>v>threshold || equal(v);
    let lo=ix,hi=ix;
    while(lo>0 && above(a[lo-1].v))lo--;
    while(hi+1<a.length && above(a[hi+1].v))hi++;
    if(!lo || hi===a.length-1) return {top,threshold,reason:'缺少一側交點，請檢查裁切與選區邊緣。'};
    if(a.some((q,i)=>(i<lo || i>hi) && above(q.v))) return {top,threshold,reason:'同一門檻有分離亮區，請檢查主斑選區。'};
    const t=(u,v)=>equal(u.v)?u.t:equal(v.v)?v.t:u.t+(threshold-u.v)*(v.t-u.t)/(v.v-u.v);
    const left=t(a[lo-1],a[lo]),right=t(a[hi],a[hi+1]);
    return {top,threshold,left,right,width:right-left,ends:[line.pos(left,0),line.pos(right,0)]};
  }
  function measure(light,dark,s) {
    const im=pair(light,dark,s),cal=calibration(s),r=rectangle(s.roi,im.w,im.h);
    if(!r || r.x1-r.x0<2 || r.y1-r.y0<2) error('請點兩個對角，框住主斑並保留兩側暗邊。');
    const floor=noiseFloor(im,rectangle(s.noise,im.w,im.h)),bright=peak(im,r,cal),origin=s.center||bright;
    if(origin.x<r.x0 || origin.x>r.x1 || origin.y<r.y0 || origin.y>r.y1 || !cal.inside(origin.x,origin.y)) error('剖線中心應在主斑與校正範圍內。');
    let clipped=false;
    for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++) if(!im.valid((bright.y+y)*im.w+bright.x+x)) clipped=true;
    const lines={},values={};
    for(const [axis,offset] of [['W',0],['H',90]]) {
      const line=section(im,r,cal,origin,(s.angle+offset)*Math.PI/180);lines[axis]=line;
      for(const pct of [50,10]) values[axis+pct]=crossings(line,pct/100,floor,clipped);
    }
    return {floor,bright,origin,lines,values};
  }
  window.cardPhotoMeasure={measure,calibration};
})();
