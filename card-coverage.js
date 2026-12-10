// Bench coordinates in mm, X horizontal in the plane of incidence and Y up.
// The fixed-centre, 24° card rotation maps a perpendicular card to the chip
// plane by (X,Y) -> (X/cos(24°),Y). Model only the selected brightness contour.
(() => {
  'use strict';
  const cosine=Math.cos(24*Math.PI/180), sizes=[4,7,13];
  const side=count=>(count-1)*.50+.30;
  const corners=(count,roll)=>{
    const r=roll*Math.PI/180,c=Math.cos(r),s=Math.sin(r),half=side(count)/2;
    return [[-half,half],[half,half],[half,-half],[-half,-half]].map(([x,y])=>[x*c-y*s,x*s+y*c]);
  };
  const requiredCircle=(points,x=0,y=0)=>2*Math.max(...points.map(([a,b])=>Math.hypot(a*cosine-x,b-y)));
  function cornerMargins(points,w,h,x,y){
    const a=w/(2*cosine),b=h/2,cx=x/cosine;
    return points.map(([u,v])=>{
      const dx=u-cx,dy=v-y,distance=Math.hypot(dx,dy);
      if(distance===0)return Math.min(a,b);
      return distance/Math.hypot(dx/a,dy/b)-distance;
    });
  }
  window.cardCoverage={side,corners,requiredCircle,cornerMargins};

  const el=id=>document.getElementById('coverage-'+id);
  const panel=document.getElementById('card-coverage');
  if(!panel)return;
  const home=el('home'),canvas=el('image'),ctx=canvas.getContext('2d');
  const inputs=['w','h','x','y'].map(el);
  let turned=true,onPose=null;
  const fmt=v=>v.toFixed(2),sign=v=>(v<0?'−':'+')+fmt(Math.abs(v));
  const epsilon=1e-9;
  for(const n of sizes){
    const row=el('table-rows').insertRow(),label=document.createElement('th');
    label.scope='row';label.textContent=n+'×'+n;row.append(label);
    for(const value of [side(n),requiredCircle(corners(n,0)),side(n)*Math.SQRT2])row.insertCell().textContent=fmt(value);
  }

  function draw(points,spot,margins){
    const xs=points.map(p=>Math.abs(p[0])),ys=points.map(p=>Math.abs(p[1]));
    if(spot){xs.push(Math.abs(spot.x)+spot.w/2);ys.push(Math.abs(spot.y)+spot.h/2);}
    const scale=Math.min(174/Math.max(1,...xs),101/Math.max(1,...ys));
    const cx=canvas.width/2,cy=canvas.height/2;
    const at=([x,y])=>[cx+x*scale,cy-y*scale];
    ctx.fillStyle='#15313a';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle='#6b8a8d';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(18,cy);ctx.lineTo(canvas.width-18,cy);ctx.moveTo(cx,18);ctx.lineTo(cx,canvas.height-18);ctx.stroke();
    if(spot){
      const [x,y]=at([spot.x,spot.y]);
      ctx.fillStyle='#32718b';ctx.strokeStyle='#acdafa';ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(x,y,spot.w*scale/2,spot.h*scale/2,0,0,2*Math.PI);ctx.fill();ctx.stroke();
      ctx.fillStyle='white';ctx.beginPath();ctx.arc(x,y,3,0,2*Math.PI);ctx.fill();
    }
    ctx.beginPath();ctx.moveTo(...at(points[0]));
    points.slice(1).forEach(p=>ctx.lineTo(...at(p)));
    ctx.closePath();ctx.strokeStyle='#ffda95';ctx.lineWidth=2;ctx.stroke();
    points.forEach((p,i)=>{
      const [x,y]=at(p);
      ctx.fillStyle=margins[i]<-epsilon?'#ffaf93':'#ffda95';
      ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fill();
      ctx.font='bold 18px sans-serif';ctx.fillText(String(i+1),x+8,y-8);
    });
  }

  function render(){
    const count=Number(el('count').value),points=corners(count,Number(el('roll').value));
    const [w,h,x,y]=inputs.map((field,i)=>field.value===''&&i>1?0:field.valueAsNumber);
    const usable=inputs.every(field=>field.validity.valid)&&[w,h,x,y].every(Number.isFinite)&&w>0&&h>0&&Number.isFinite(w/cosine)&&Number.isFinite(x/cosine);
    const margins=usable?cornerMargins(points,w,h,x,y):[];
    const stretch=turned?1/cosine:1;
    draw(turned?points:points.map(([a,b])=>[a*cosine,b]),usable?{w:w*stretch,h,x:x*stretch,y}:null,margins);
    el('normal').setAttribute('aria-pressed',String(!turned));
    el('turned').setAttribute('aria-pressed',String(turned));
    const plane=turned?'轉後｜晶片面的足跡':'轉前｜把方框投回正對卡';
    el('caption').textContent=plane+(usable?' · 亮區 '+fmt(w*stretch)+' × '+fmt(h)+' mm':' · 金框與編號是預定圖樣區');
    canvas.setAttribute('aria-label',el('caption').textContent);
    el('corners').replaceChildren(...margins.map((margin,i)=>{
      const chip=document.createElement('span');
      chip.textContent=(i+1)+' 號角 '+sign(margin)+' mm'+(Math.abs(margin)<=epsilon?'（貼邊）':margin<0?'（角在外）':'');
      chip.classList.toggle('outside',margin<-epsilon);
      return chip;
    }));
    let result='選定方框角度的置中圓斑下限為 '+fmt(requiredCircle(points))+' mm。';
    if(!usable){el('result').textContent=result+'填入正的 W、H 後看四角。斑心留空以 0 試算。';return;}
    if(inputs.slice(2).some(field=>field.value===''))result+='未填的偏移暫取 0。';
    if(margins.every(m=>m>=-epsilon)){
      result+=margins.some(m=>Math.abs(m)<=epsilon)?'有角貼邊。請用轉後白卡重查對心和角落亮度。':
        '四角在亮區內。用轉後白卡確認角落亮度，再看 ON／OFF 入口及霧面靶條紋。三項可用就先維持 ACL。';
    }else if(cornerMargins(points,w,h,0,0).every(m=>m>=-epsilon)){
      result+='有角在外。同樣尺寸置中即可包角，先重對心。';
    }else{
      result+='有角在外，現有寬高即使置中仍不足。先查遮擋和 ACL 鏡距並重測；仍因束徑不足缺角，再試 L1／L2。';
    }
    el('result').textContent=result;
  }
  for(const id of ['normal','turned'])el(id).onclick=()=>{
    turned=id==='turned';render();onPose?.(turned);
  };
  for(const field of inputs)field.oninput=render;
  el('count').onchange=el('roll').onchange=render;
  el('import').onclick=()=>{
    const values=window.manualSpot.directFar();
    if(!values?.[0]||!values?.[1]){
      el('import-note').textContent='第 2 步的直照 110 mm 正對卡尚缺 W 或 H。';return;
    }
    inputs.forEach((field,i)=>{field.value=values[i]??'';});
    el('import-note').textContent='已帶入第 2 步的 110 mm 正對卡資料。';render();
  };
  Object.assign(window.cardCoverage,{
    place(destination,poseChange){
      if(panel.parentElement!==destination)destination.append(panel);
      onPose=poseChange;
    },
    home(visible,poseChange=null){
      home.hidden=!visible;window.cardCoverage.place(home,poseChange);
    },
    pose(value){turned=value;render();}
  });
  render();
})();
