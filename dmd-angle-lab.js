// Signed angles in the horizontal incidence plane (positive on the original LED side).
// Central DMD point, nominal 450 nm and ideal circular aperture in the x = 200 mm plane.
(() => {
  'use strict';
  const rad=Math.PI/180, distance=200, orderStep=Math.SQRT2*450/7560, tilt=12;
  const exactPeak=tilt+Math.acos(4*orderStep/(2*Math.sin(tilt*rad)))/rad;
  const choices=[[24,'24°'],[12,'12°'],[47.9,'47.9°']];
  function evaluate(angle,diameter){
    const incidence=angle===47.9?exactPeak:angle;
    const output=2*tilt-incidence;
    const q=(Math.sin(incidence*rad)+Math.sin(output*rad))/orderStep;
    const order=Math.round(q), mu=1-2*Math.abs(q-order);
    const orderAngle=Math.asin(order*orderStep-Math.sin(incidence*rad))/rad;
    const centre=distance*Math.tan(output*rad), orderCentre=distance*Math.tan(orderAngle*rad);
    return {incidence,output,order,mu,orderAngle,centre,orderCentre,diameter,
      centreInside:Math.abs(centre)<=diameter/2,orderInside:Math.abs(orderCentre)<=diameter/2};
  }
  window.dmdAngleLab={choices,evaluate};
  const el=id=>document.getElementById('incidence-'+id);
  const canvas=el('image');
  if(!canvas)return;
  const ctx=canvas.getContext('2d'), options=el('options'), aperture=el('aperture');
  let active=24;
  const current=()=>evaluate(active,Number(aperture.value));
  const fixed=v=>Math.abs(v)<.05?'0.0':(v>0?'+':'−')+Math.abs(v).toFixed(1);

  function line(start,end,color,width=2,arrow=false,dash=[]){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);
    ctx.beginPath();ctx.moveTo(...start);ctx.lineTo(...end);ctx.stroke();ctx.setLineDash([]);
    if(!arrow)return;
    const theta=Math.atan2(end[1]-start[1],end[0]-start[0]);
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...end);
    for(const sign of [-1,1])ctx.lineTo(end[0]-12*Math.cos(theta+sign*.34),end[1]-12*Math.sin(theta+sign*.34));
    ctx.closePath();ctx.fill();
  }
  function text(s,x,y,color='#dfeee8',size=16){
    ctx.fillStyle=color;ctx.font=size+'px sans-serif';ctx.fillText(s,x,y);
  }

  function render(){
    const d=current(), ctxWidth=canvas.width, ctxHeight=canvas.height;
    const scale=1.76, x0=58, y0=134, xCard=x0+scale*distance, origin=[x0,y0];
    const green='#8be9bf', blue='#7dcaff', gold='#ffd38a', neutral='#98b6b7';
    const mark=[xCard,y0-scale*d.centre], orderMark=[xCard,y0-scale*d.orderCentre];
    const source=[x0+scale*55*Math.cos(d.incidence*rad),y0-scale*55*Math.sin(d.incidence*rad)];
    ctx.fillStyle='#16313a';ctx.fillRect(0,0,ctxWidth,ctxHeight);
    text('綠線：LED 入射 α',18,25,green,18);text('藍線：ON 主光 β',209,25,blue,18);
    text('原鏡軸 0°',278,y0-9,neutral);
    line(origin,[xCard,y0],neutral,1,false,[5,4]);
    line([x0,y0-21],[x0,y0+21],neutral,4);
    text('DMD',x0-25,y0+44);
    line([xCard,39],[xCard,ctxHeight-24],neutral,2);
    line([xCard,y0-scale*d.diameter/2],[xCard,y0+scale*d.diameter/2],gold,6);
    text('白卡／入口平面',xCard+11,56);
    text('原開口 Ø'+d.diameter+' mm',xCard+11,y0+35,gold);
    line(source,origin,green,3,true);
    const returnsToSource=Math.abs(d.incidence-d.output)<.01;
    line(origin,mark,blue,2.8,true,returnsToSource?[8,4]:[]);
    for(const [deg,radius,color] of [[d.incidence,31,green],[d.output,46,blue]]){
      if(Math.abs(deg)<.05)continue;
      ctx.strokeStyle=color;ctx.lineWidth=1.3;ctx.beginPath();
      ctx.arc(x0,y0,radius,0,-deg*rad,deg>0);ctx.stroke();
    }
    ctx.fillStyle=blue;ctx.beginPath();ctx.arc(...mark,4,0,2*Math.PI);ctx.fill();
    ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.beginPath();ctx.arc(...orderMark,8,0,2*Math.PI);ctx.stroke();
    const labelY=d.centre>20?orderMark[1]+25:orderMark[1]-15;
    text('級次 ('+d.order+','+d.order+')',xCard+12,labelY,gold);
    text('DMD 下游 200 mm',xCard-23,ctxHeight-8,neutral,15);

    for(const b of options.querySelectorAll('button')){
      b.setAttribute('aria-pressed',String(Number(b.dataset.incidence)===active));
    }
    const result=el('result');
    const headline=document.createElement('strong');
    headline.textContent=d.orderInside?'級次中心落在開口內':'級次中心偏出原開口';
    result.dataset.inside=String(d.orderInside);
    result.replaceChildren(headline);
    const order='('+d.order+','+d.order+')';
    const rows=[
      ['入射 → ON 出射',d.incidence.toFixed(1)+'° → '+fixed(d.output)+'°'],
      ['ON 包絡中心',fixed(d.centre)+' mm · '+(d.centreInside?'開口內':'開口外')],
      [order+' 階的落點',fixed(d.orderCentre)+' mm'],
      ['該階出射角',fixed(d.orderAngle)+'°'],
      ['閃耀指標 μ',d.mu.toFixed(2)]
    ];
    for(const [name,value] of rows){
      const line=document.createElement('span'),number=document.createElement('b');
      number.textContent=value;
      line.append(name,number);
      result.append(line);
    }
    const note=document.createElement('small');
    note.textContent=returnsToSource?'ON 主光沿入射路徑折返。':d.orderInside?
      '先確認全 ON 時，白卡亮區能進入鏡孔。':'若要接這一階，需重新對準鏡頭及樣品。';
    result.append(note);
    canvas.setAttribute('aria-label',[headline.textContent,...rows.map(row=>row.join(' ')),note.textContent].join('。'));
  }

  function select(value,notify=true){
    active=value;render();
    if(notify)window.dispatchEvent(new Event('dmd-angle-change'));
  }
  options.addEventListener('click',event=>{
    const b=event.target.closest('button[data-incidence]');
    if(b)select(Number(b.dataset.incidence));
  });
  aperture.onchange=()=>select(active);
  Object.assign(window.dmdAngleLab,{select,current,active:()=>active});
  render();
})();
