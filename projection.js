// z in mm along the ON arm, measured from the micromirror plane.
// Single-group principal planes are collapsed. C6 vertex intervals use the
// ACT508-250-A catalog thicknesses (9.3 + 6.0), 2 mm air gaps and x23 C6 spacings.
(() => {
  'use strict';
  const layouts = {
    none: {glass:[], geometry:'DMD 在 0 mm，前方留空。可先貼近晶片看十字輪廓，再把卡移到 400 mm 和有鏡時比較。'},
    single: {glass:[[200,200]], f:100, orders:300, image:400,
      geometry:'100 mm 正鏡的等效主面在 200 mm。鏡後再走 100 mm 看方向，再走 100 mm 到 1× 像面。'},
    relay: {glass:[[100,100],[300,300]], groups:[100,300], f:100, orders:200, image:400,
      geometry:'理想 4f 用兩顆 100 mm 正鏡，DMD 在 0，鏡一在 100，光闌在 200，鏡二在 300，樣品在 400 mm。和 100 mm 單鏡的總長、倍率相同。'},
    ttl: {glass:[[360,360]], f:180, orders:540, image:720,
      geometry:'第二顆 TTL180-A 作投影鏡。180 mm 焦距、1× 有限共軛的薄鏡初估，等效主面在 360 mm；方向面在 540 mm，像面在 720 mm。鏡身 WD 133.5 mm 用於平行入光。實物主面、收光與最佳焦點待量。'},
    // Angular scale near axis from nominal stop radius / object NA (530 nm).
    c6: {glass:[[115.24,130.54],[132.54,147.84],[378.32,393.62],[395.62,410.92]], groups:[131.54,394.62], f:5.3479/.0426, orders:263, image:526,
      geometry:'C6 在 115–148 與 378–411 mm 各放一組 Plössl，每組兩顆 ACT508-250-A，曲面相對、間隔 2 mm。中央光闌在約 263 mm，名目直徑 10.7 mm，像面在約 526 mm。方向尺度依 530 nm 處方近軸估算。用 450 nm LED 時要重找焦面。'}
  };
  const panel=document.getElementById('projection-panel');
  const canvas=document.getElementById('projection-card');
  const ctx=canvas.getContext('2d');
  const slider=document.getElementById('projection-z');
  const iris=document.getElementById('projection-iris');
  const sample=document.getElementById('projection-sample').getContext('2d');
  const pupil=document.getElementById('projection-pupil').getContext('2d');
  // Five directions in the vertical meridian shared by both object points.
  // For either geometry, pupil height is f1 * tan(theta), in mm.
  const slopes=[-.05,-.025,0,.025,.05];
  function admitted(layout,slope,diameter){
    return !layout.f || (diameter>0 && Math.abs(layout.f*slope)<=diameter/2);
  }

  function planeAt(layout,z){
    if(layout.glass.some(([front,back])=>z>=Math.floor(front)&&z<=Math.ceil(back)))return 'glass';
    if(z===layout.orders)return 'orders';
    if(z===layout.image)return 'image';
    if(z<=10)return 'near';
    if(!layout.image)return 'free';
    if(z<layout.glass[0][0])return 'entrance';
    return 'between';
  }

  // Qualitative card illustrations only. Blur, display scale and spot brightness
  // are visual cues; no measured LED angular distribution or measured PSF is available.
  function cross(blur,opacity,g=ctx){
    g.save();
    g.filter=blur?'blur('+blur+'px)':'none';
    g.fillStyle='rgba(170,226,255,'+opacity+')';
    g.beginPath();g.rect(-46,-6,92,12);g.rect(-6,-46,12,92);g.fill();
    g.restore();
  }
  function sampleStyle(layout,diameter){
    // Qualitative diffraction-dominated example with uniform pupil illumination.
    // Fixed display exposure; compress the area trend for screen visibility.
    const slope=diameter/(2*layout.f);
    const fill=Math.min(1,slope/.06);
    return {alpha:Math.pow(fill,2/2.2),softness:Math.min(16,.027/Math.max(.001,slope))};
  }
  function drawAperture(cfg,layout){
    const r=cfg.diameter/2, scale=6.6;
    pupil.save();pupil.fillStyle='#203741';pupil.fillRect(0,0,256,144);pupil.translate(128,72);
    pupil.fillStyle='#101f26';pupil.fillRect(-125,-70,250,140);
    if(r>0){
      pupil.beginPath();pupil.arc(0,0,r*scale,0,2*Math.PI);
      pupil.fillStyle='#354f55';pupil.fill();pupil.strokeStyle='#c7dabb';pupil.stroke();
    }
    for(const slope of slopes){
      const y=-layout.f*slope*scale;
      if(admitted(layout,slope,cfg.diameter)){
        pupil.beginPath();pupil.arc(0,y,3.1,0,2*Math.PI);pupil.fillStyle='#9aebcc';pupil.fill();
      }else{
        pupil.strokeStyle='#ffae76';pupil.lineWidth=2;pupil.beginPath();
        pupil.moveTo(-3.5,y-3.5);pupil.lineTo(3.5,y+3.5);pupil.moveTo(-3.5,y+3.5);pupil.lineTo(3.5,y-3.5);pupil.stroke();
      }
    }
    pupil.restore();
    const passed=slopes.filter(s=>admitted(layout,s,cfg.diameter)).length;
    const degrees=Math.atan(r/layout.f)*180/Math.PI;
    const note='五條示例方向中有 '+passed+' 條通過。近軸接收半角約 '+degrees.toFixed(2)+'°。';
    document.getElementById('projection-pupil-note').textContent=note+
      '藍線來自 A，紫線來自 B，橘點是截光處。這裡只計可調光闌，實物鏡孔也可能擋光。樣品亮度與邊緣是均勻填瞳、固定曝光及繞射主導的趨勢示意。';
    pupil.canvas.setAttribute('aria-label',note);
    sample.fillStyle='#203741';sample.fillRect(0,0,256,144);sample.save();sample.translate(128,72);
    const style=sampleStyle(layout,cfg.diameter);
    if(cfg.diameter>0)cross(style.softness,style.alpha,sample);
    sample.restore();
  }
  function glow(x,y,r,opacity){
    const light=ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,'rgba(192,232,255,'+opacity+')');
    light.addColorStop(1,'rgba(112,185,242,0)');
    ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function paintCard(cfg,layout,plane){
    const z=cfg.z;
    ctx.save();ctx.fillStyle='#203741';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.translate(canvas.width/2,canvas.height/2);
    if(plane==='glass'){
      ctx.strokeStyle='#91a2a5';ctx.lineWidth=2;
      for(let x=-155;x<148;x+=14){ctx.beginPath();ctx.moveTo(x,-58);ctx.lineTo(x+50,58);ctx.stroke()}
    }else if(plane==='image'){
      ctx.drawImage(sample.canvas,-128,-72);
    }else if(plane==='near'){
      cross(2,1);
    }else{
      // Smooth transitions as the card approaches/leaves a diagnostic plane.
      const nearSource=Math.max(0,1-z/110);
      const nearImage=layout.image?Math.max(0,1-Math.abs(z-layout.image)/(layout.image*.2)):0;
      const nearOrders=layout.orders?Math.max(0,1-Math.abs(z-layout.orders)/(layout.orders*.15)):0;
      const downstream=layout.f&&z>=layout.orders;
      const style=downstream?sampleStyle(layout,cfg.diameter):{alpha:1,softness:0};
      ctx.globalAlpha=style.alpha;
      const detail=Math.max(nearSource,nearImage);
      glow(0,0,78,.74*(1-detail)*(1-nearOrders));
      if(detail>0)cross(Math.hypot(19*(1-detail),style.softness),.25+.75*detail);
      if(nearOrders>0){
        // DLP6500, ideal collimated diagonal incidence at 24°. C6 uses its design wavelength.
        // Direction cosines in the chip axes; illustrative spot widths/weights.
        const s=Math.sin(24*Math.PI/180)/Math.SQRT2,pitch=(cfg.layout==='c6'?.530:.450)/7.56,scale=6.6;
        const order=Math.round(s/pitch);
        ctx.save();
        if(downstream){
          const radius=cfg.diameter*scale/2;
          ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);ctx.clip();
        }
        for(const [dm,dn] of [[0,0],[-1,0],[0,-1],[1,0],[0,1]]){
          const m=order+dm,n=order+dn;
          const u=m*pitch-s,v=s-n*pitch,w=Math.sqrt(1-u*u-v*v);
          glow(scale*layout.f*u/w,scale*layout.f*v/w,8+24*(1-nearOrders),nearOrders*(dm===0&&dn===0?1:.68));
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function render(cfg){
    const layout=layouts[cfg.layout],plane=planeAt(layout,cfg.z);
    const notes={
      near:'卡靠近晶片時，有機會看出原十字的粗輪廓。移遠觀察邊緣如何變寬。',
      free:'光在空間傳播，各亮區的光逐漸重疊。這段沒有投影鏡建立的像面或後焦面；裸束是否能分辨遠場級次取決於照明與觀察距離。',
      entrance:'卡在第一組鏡前，先看 ON 光落在哪裡、鏡座能否接光。取走卡，光才會進鏡。',
      glass:'白卡位置與鏡片或等效鏡面重合。實台請移到鏡前或鏡後的空位。',
      orders:'同一出射方向的光聚在方向面同一處。移動滑桿縮小光闌，可以看到邊緣的繞射亮斑被開口裁掉。實台可在光闌出光側暫接白卡。',
      image:'卡在名目 1× 像面。來自同一微鏡位置的光在此重新相聚，十字線緣最清楚。台上在附近前後掃焦，再用有刻度的霧面靶驗倍率。',
      between:cfg.z>layout.image?'白卡已越過名目像面，十字重新散焦。把卡往 DMD 移回去找最清楚處。':'卡在傳播途中。移向方向面可看光往哪裡走，移向像面可看十字逐漸成形。'
    };
    panel.dataset.plane=plane;
    const hasIris=Boolean(layout.f);
    document.getElementById('projection-iris-controls').hidden=!hasIris;
    document.getElementById('projection-iris-views').hidden=!hasIris;
    iris.value=cfg.diameter;
    document.getElementById('projection-iris-reading').textContent=cfg.diameter.toFixed(1)+' mm';
    if(hasIris)drawAperture(cfg,layout);
    slider.value=cfg.z;
    document.getElementById('projection-reading').textContent=cfg.z+' mm';
    document.getElementById('projection-geometry').textContent=layout.geometry;
    const pupilNote=plane==='orders'?' 卡在光闌出光側。圖示 '+(cfg.layout==='c6'?'530':'450')+' nm 準直入射的鄰近級次。LED 角展寬與實際鏡孔會改變亮斑。':'';
    if(hasIris&&cfg.z>=layout.orders&&cfg.diameter===0&&plane!=='glass')notes[plane]='光闌已關閉，下游白卡收不到這組投影光。';
    document.getElementById('projection-observation').textContent=notes[plane]+pupilNote;
    panel.querySelectorAll('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layout===cfg.layout)));
    panel.querySelectorAll('[data-trace]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.trace===cfg.trace)));
    panel.querySelectorAll('[data-stop]').forEach(b=>{
      const id=b.dataset.stop;
      b.disabled=id!=='near'&&layout[id]===undefined;
      b.setAttribute('aria-pressed',String(id===plane));
    });
    paintCard(cfg,layout,plane);
    canvas.setAttribute('aria-label','白卡在 '+cfg.z+' mm。'+notes[plane]+pupilNote);
    return plane;
  }
  function bind(cfg,refresh){
    panel.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(!b)return;
      if(b.dataset.layout)cfg.layout=b.dataset.layout;
      if(b.dataset.trace)cfg.trace=b.dataset.trace;
      if(b.dataset.stop)cfg.z=b.dataset.stop==='near'?3:layouts[cfg.layout][b.dataset.stop];
      refresh();
    });
    slider.addEventListener('input',()=>{cfg.z=Number(slider.value);refresh()});
    iris.addEventListener('input',()=>{cfg.diameter=Number(iris.value);refresh()});
  }
  window.benchProjection={layouts,canvas,slopes,admitted,render,bind};
})();
