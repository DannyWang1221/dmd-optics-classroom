// Local array axes. Pitch and wavelengths in nm; focal-plane positions in mm.
// The incoming tangential direction cosines are both -sin(24°)/sqrt(2).
// For an ideal thin lens, the direction (u,v,w) reaches (f*u/w,f*v/w).
(() => {
  'use strict';
  const nominal=450, bandwidth=18, pitch=7560, focalLength=100;
  const inc=Math.sin(24*Math.PI/180)/Math.sqrt(2);
  const orders=[4,5,6].flatMap(m=>[4,5,6].map(n=>[m,n]));
  function orderPosition(m,n,wavelength=nominal){
    const u=m*wavelength/pitch-inc,v=n*wavelength/pitch-inc;
    const w=Math.sqrt(1-u*u-v*v);
    return [focalLength*u/w,focalLength*v/w];
  }
  function spotWidths(m,n,angle){
    const [a,b]=orderPosition(m,n,nominal-bandwidth/2);
    const [c,d]=orderPosition(m,n,nominal+bandwidth/2);
    // Illustrative Gaussian bandwidths. This is not a measured DMD irradiance map.
    const angular=2*focalLength*Math.tan(angle*Math.PI/360);
    return {major:Math.hypot(c-a,d-b,angular),minor:angular,tilt:Math.atan2(d-b,c-a)};
  }
  window.dmdDiffraction={orderPosition,spotWidths};

  const el=id=>document.getElementById(id);
  const canvas=el('diff-map');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  const source=el('diff-source'), angleControl=el('diff-angle-control'),angleInput=el('diff-angle');
  const caption=el('diff-caption'), cx=canvas.width/2,cy=181,scale=13;
  const map=(u,v)=>[cx+u*scale,cy-v*scale];
  function line(x,y,u,v,color,width=1){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function text(s,x,y,color='#e5f2ec',size=17,align='left'){
    ctx.textAlign=align;ctx.font=size+'px sans-serif';ctx.fillStyle=color;ctx.fillText(s,x,y);
  }
  function glow(x,y,major,minor,angle,color){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.scale(Math.max(major*scale/2,2),Math.max(minor*scale/2,2));
    const gradient=ctx.createRadialGradient(0,0,0,0,0,3);
    for(let i=0;i<=24;i++){
      const r=i/8;
      gradient.addColorStop(r/3,'rgba('+color+','+(i===24?0:.88*Math.pow(.5,r*r))+')');
    }
    ctx.fillStyle=gradient;ctx.fillRect(-3,-3,6,6);ctx.restore();
  }
  function render(){
    const mode=source.value, led=mode==='led', single=mode==='single', angle=Number(angleInput.value);
    angleControl.hidden=!led;
    el('diff-illumination').dataset.mode=mode;
    el('diff-lit-note').textContent=single?'DMD 晶片面｜只照一片微鏡':'DMD 晶片面｜光照到許多微鏡';
    ctx.fillStyle='#152d37';ctx.fillRect(0,0,canvas.width,canvas.height);
    for(const tick of [-12,-6,6,12]){
      const [x,y]=map(tick,tick);
      line(x,23,x,340,'#314955');line(36,y,523,y,'#314955');
    }
    line(36,cy,524,cy,'#91acae',1.2);line(cx,23,cx,340,'#91acae',1.2);
    if(single){
      glow(cx,cy,6.5,6.5,0,'144,202,255');
      text('單一微鏡的寬包絡示意',cx,300,'#d9eaff',20,'center');
    }else{
      ctx.globalCompositeOperation='screen';
      for(const [m,n] of orders){
        const [x,y]=map(...orderPosition(m,n));
        const {major,minor,tilt}=led?spotWidths(m,n,angle):{major:.65,minor:.65,tilt:0};
        glow(x,y,major,minor,-tilt,'117,178,250');
      }
      ctx.globalCompositeOperation='source-over';
      for(const [m,n] of orders){
        const [x,y]=map(...orderPosition(m,n)), central=m===5&&n===5;
        text('('+m+','+n+')',x+8,y-10,central?'#ffd493':'#e4f0fa',central?19:16);
        if(central){
          ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.strokeStyle='#ffd493';ctx.lineWidth=1.5;ctx.stroke();
        }
      }
    }
    text('晶片法線',cx-12,cy+22,'#eff6f1',15,'right');
    text('陣列軸 m →',524,cy+21,'#b7d1d2',15,'right');
    text('↑ 陣列軸 n',cx+8,42,'#b7d1d2',15);
    const left=38,right=left+6*scale,y=357;
    line(left,y,right,y,'#e5f2ec',2);line(left,y-4,left,y+4,'#e5f2ec',2);line(right,y-4,right,y+4,'#e5f2ec',2);
    text('6 mm',left,y+24,'#e5f2ec',16);
    text('100 mm 鏡 · 後焦面',526,y+24,'#c4d9d8',16,'right');
    caption.textContent=single?'只照一片微鏡時，有限的反射面把光散到一段角度，呈寬包絡。切到「照到許多微鏡」，就會看到陣列排列出亮點。':
      led?'藍光 LED 示意。以 18 nm 光譜半高寬與所選角展寬畫級斑足跡。標籤指名目中心。斑越寬越容易重疊，實物各級亮度與口徑待量。':
        '450 nm 理想窄角雷射。許多微鏡共同排出離散級斑。點大小及明暗用於辨認，實物各級可能強弱不同。';
    canvas.setAttribute('aria-label',caption.textContent);
  }
  source.onchange=angleInput.onchange=render;
  render();
})();
