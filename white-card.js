// The teaching drawing and the measured table are independent; each photo-derived
// field retains its station, version and any manual value that it temporarily replaces.
(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const fields=['W50','H50','W10','H10'];
  const stations=window.assemblyGuide.directStations;
  const names=stations.map(s=>s.z+' mm '+(s.tilted?'晶片姿態':'正對'));
  const key='dmdClassroom.directWhiteCard.v1';
  let saved={},storageOK=true;
  try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{storageOK=false}
  const rows=[],conditions={},note=el('card-record-note'),review=el('card-rechecked');
  const sources=stations.map((_,i)=>({...saved.photoSources?.[i]}));
  note.value=typeof saved.note==='string'?saved.note:'';
  review.checked=saved.review===true;
  let axis='W',lastCard;
  const stops=[[0,1],[.26,.89],[.55,.5],[.84,.1],[1,0]];
  const levels=[{suffix:'50',fraction:.55,level:.5,color:'#ffd180'},{suffix:'10',fraction:.84,level:.1,color:'#7ce9ea'}];
  function line(g,x,y,u,v,color,width=1){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  function point(g,x,y,color){
    g.beginPath();g.arc(x,y,3.5,0,2*Math.PI);g.fillStyle=color;g.fill();g.strokeStyle='#16303e';g.lineWidth=1;g.stroke();
  }
  function draw(card){
    lastCard=card;
    const cv=el('assembly-image'),g=cv.getContext('2d'),cx=cv.width/2,cy=cv.height/2;
    const rx=card.major*1.9,ry=card.width*1.9,horizontal=axis==='W',r=horizontal?rx:ry;
    g.save();g.fillStyle='#132b33';g.fillRect(0,0,cv.width,cv.height);g.translate(cx,cy);
    g.save();g.scale(rx,ry);
    const fill=g.createRadialGradient(0,0,0,0,0,1);
    for(const [ratio,I] of stops){
      const rgb=[19+145*I,43+165*I,51+200*I].map(Math.round);
      fill.addColorStop(ratio,'rgb('+rgb.join(',')+')');
    }
    g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore();
    if(card.tilted){
      g.save();g.rotate(Math.PI/4);g.strokeStyle='white';g.lineWidth=1;g.strokeRect(-7.6,-7.6,15.2,15.2);g.restore();
    }
    line(g,horizontal?-96:0,horizontal?0:-70,horizontal?96:0,horizontal?0:70,'#b7cdd6');
    point(g,0,0,'white');g.font='bold 14px sans-serif';
    for(const lv of levels){
      const b=lv.fraction*r,offset=lv.suffix==='50'?-43:53;
      for(const sign of [-1,1]){
        const q=sign*b;
        if(horizontal)line(g,q,0,q,offset,lv.color);else line(g,0,q,offset,q,lv.color);
        point(g,horizontal?q:0,horizontal?0:q,lv.color);
      }
      if(horizontal)line(g,-b,offset,b,offset,lv.color,2);else line(g,offset,-b,offset,b,lv.color,2);
      g.fillStyle=lv.color;
      g.fillText(axis+lv.suffix,horizontal?b+8:offset+(offset<0?-38:6),horizontal?offset+4:4);
    }
    g.restore();cv.setAttribute('aria-label',card.z+' mm 白卡教學圖。白點為峰頂，金色兩點量 '+axis+'50，青色兩點量 '+axis+'10。');
    const profile=el('spot-profile'),p=profile.getContext('2d'),half=(horizontal?card.major:card.width)/2;
    const x=mm=>233+8*mm,y=I=>105-80*I;
    p.fillStyle='#132b33';p.fillRect(0,0,profile.width,profile.height);p.font='13px sans-serif';
    line(p,x(-23),y(0),x(23),y(0),'#849fa6');
    for(const mm of [-20,-10,0,10,20]){
      line(p,x(mm),105,x(mm),109,'#849fa6');p.fillStyle='#d3e3de';p.textAlign='center';p.fillText(String(mm),x(mm),124);
    }
    p.textAlign='left';p.fillText('mm',411,125);p.fillText('峰值 100',x(0)+9,20);
    for(const lv of levels){
      line(p,x(-23),y(lv.level),x(23),y(lv.level),'#47636b');
      p.fillStyle=lv.color;p.fillText(lv.suffix+'%',8,y(lv.level)+4);
    }
    p.beginPath();p.moveTo(x(-23),y(0));
    for(const [ratio,I] of [...stops].reverse())p.lineTo(x(-ratio*half),y(I));
    for(const [ratio,I] of stops)p.lineTo(x(ratio*half),y(I));
    p.lineTo(x(23),y(0));p.strokeStyle='#d6e9ff';p.lineWidth=2;p.stroke();point(p,x(0),y(1),'white');
    for(const lv of levels){
      const b=lv.fraction*half,h=y(lv.level);line(p,x(-b),h,x(b),h,lv.color,2);
      point(p,x(-b),h,lv.color);point(p,x(b),h,lv.color);
    }
    const text=levels.map(lv=>{
      const b=lv.fraction*half;
      return axis+lv.suffix+' 從 −'+b.toFixed(2)+' 到 +'+b.toFixed(2)+' mm，約 '+(2*b).toFixed(1)+' mm';
    }).join('。');
    el('spot-example').textContent='橫軸是卡上位置，最亮處記作 0 mm。縱軸是扣背景亮度，本例最高為 100。'+text+'。實測欄請填自己的讀值。';
    profile.setAttribute('aria-label','所選剖線的扣背景相對亮度，峰值設為 100。'+text);
  }
  el('spot-axis').onclick=e=>{
    const b=e.target.closest('[data-axis]');if(!b)return;
    axis=b.dataset.axis;
    for(const item of el('spot-axis').children)item.setAttribute('aria-pressed',String(item===b));
    if(lastCard)draw(lastCard);
  };
  el('assembly-observe').append(el('spot-reader'));

  function addRow(row,i){
    const inputs={};rows.push(inputs);
    row.addEventListener('focusin',e=>{
      if(e.target.tagName==='INPUT'&&!row.classList.contains('active'))row.querySelector('button').click();
    });
    for(const f of fields){
      const input=document.createElement('input');
      input.type='number';input.step='any';input.min='0';input.inputMode='decimal';input.placeholder='—';
      input.setAttribute('aria-label',names[i]+' '+f+'（mm）');
      const previous=saved.stations?.[i]?.[f];if(typeof previous==='string')input.value=previous;
      input.dataset.field=f;inputs[f]=input;row.insertCell().append(input);
      input.addEventListener('input',()=>{
        delete sources[i][f];changed();
        window.cardPhoto?.manualChanged(i);
      });
    }
  }
  function select(parent,id,label,choices){
    const wrap=document.createElement('label'),input=document.createElement('select');
    input.id='card-'+id;wrap.textContent=label;input.add(new Option('未檢查',''));
    choices.forEach(([v,t])=>input.add(new Option(t,v)));
    if(choices.some(([v])=>v===saved.conditions?.[id]))input.value=saved.conditions[id];
    wrap.append(input);el(parent).append(wrap);conditions[id]=input;input.onchange=changed;
  }
  const corners=['左上','右上','左下','右下'];
  corners.forEach((t,i)=>select('corner-fields','corner'+i,t,[['ok','照到'],['dim','偏暗／缺光']]));
  select('card-quality-fields','quality','白卡照片品質',[['ok','已扣背景，單峰未飽和'],['saturated','峰頂飽和'],['background','缺背景或曝光不一致'],['split','分離多峰／中央暗洞']]);
  select('card-quality-fields','shape','移卡時的斑心與外形',[['ok','居中，無明顯截邊'],['drift','斑心一路偏移'],['clip','一側截平或有陰影']]);
  select('path-fields','on','全 ON · 投影入口',[['ok','亮區落在開口內'],['offset','亮區偏向一側'],['wide','已置中，光束溢出開口'],['dark','入口很暗']]);
  select('path-fields','off','全 OFF · 同一入口',[['ok','比全 ON 明顯暗'],['leak','與全 ON 一樣亮'],['bothDark','兩態都暗']]);
  select('path-fields','fringe','霧面靶的粗條紋',[['ok','中央、四角均穩定可辨'],['weak','偏暗或角落對比不足'],['blur','線緣失焦']]);
  function advice(errors,waist){
    if(errors.length)return errors[0]+'。請先核對原剖面，再比較兩套照明。';
    const {quality,shape,on,off,fringe}=Object.fromEntries(Object.entries(conditions).map(([k,v])=>[k,v.value]));
    const cv=corners.map((_,i)=>conditions['corner'+i].value),dark=cv.includes('dim'),covered=cv.every(v=>v==='ok');
    if(quality==='saturated')return '先降低曝光，重拍四站的亮圖與同設定背景。峰頂被削平時，50% 和 10% 的基準都會偏。';
    if(quality==='background')return '先固定電流、曝光與增益，重拍亮圖及關燈背景。完成扣背景後再讀交點。';
    if(quality==='split')return '先在備註標出多峰或暗洞，分別記各亮區輪廓並查看圖樣區四角。跨過中間黑區的總寬無法代表有效照明。';
    if(shape==='drift'||shape==='clip')return shape==='drift'?'先對心。沿近、中、遠卡標斑心，調光源座方向再量三站。':'先查截光。沿光路找出首先出現平邊或陰影的鏡框，置中後重測。';
    if(on==='offset'||on==='dark'||off==='bothDark')return '先查光是否照到晶片、DMD 指定入射對角、24° 與投影鏡入口位置。用全 ON 找到主反射，再在同一卡位比較全 OFF。';
    if(off==='leak')return '先分辨窗片反光、漏光和主反射。保持卡與曝光固定，確認控制器確實在全 ON／全 OFF 間切換。';
    if(fringe==='blur')return '先在霧面靶前後掃投影焦點，再比較中心與四角的條紋對比。';
    if(covered&&(on==='ok'||on==='wide')&&off==='ok'&&fringe==='ok')return '目前紀錄支持先沿用 ACL 直照。圖樣區照足、ON／OFF 可分，中央和四角條紋也能穩定辨認。'+(on==='wide'?'可另記入口有溢光，供往後評估光量效率。':'');
    if(dark||on==='wide'||fringe==='weak'){
      if(!review.checked)return (waist?'正對卡的核心在中站較窄。若重放後仍如此，這段可能跨過束腰。':'')+'先記下 ACL 原位，查對心、遮擋與入射方位，小調 SM1V05 鏡距，再量三站並重看晶片四角及 ON 入口。';
      if(shape==='ok'&&(dark||on==='wide')&&cv.every(Boolean)&&on&&off==='ok'&&fringe==='weak')
        return '值得做 L1、L2 對照。保留直照原位與本次紀錄，固定電流、曝光、圖樣及靶位。比較外鏡能否同時改善入口收光和中央、四角的條紋，重放後仍改善才保留。';
      return '已複查。再核對四角、斑心、ON／OFF 與粗條紋；若只有條紋弱，先複核對焦和曝光。以直照與外鏡的同條件實拍決定。';
    }
    return '先用正對卡三站看斑寬和斑心，再填晶片四角、ON／OFF 與粗條紋。單一斑徑無法判定是否需要 L1、L2。';
  }
  function update(){
    const errors=[];
    const number=(i,f)=>sources[i][f]?.width??rows[i][f].valueAsNumber;
    rows.forEach((row,i)=>{
      for(const f of fields){
        const box=row[f],bad=box.validity.badInput||(box.value!==''&&!(box.valueAsNumber>0));
        box.setAttribute('aria-invalid',String(bad));
        if(bad)errors.push(names[i]+' 的 '+f+' 請填大於零的 mm，未量可留空');
      }
      for(const dir of ['W','H']){
        const low=row[dir+'10'];
        if(number(i,dir+'10')>0&&number(i,dir+'50')>number(i,dir+'10')){
          low.setAttribute('aria-invalid','true');errors.push(names[i]+' 的 '+dir+'10 小於 '+dir+'50，同一單峰剖面應先核對兩側交點');
        }
      }
    });
    const normal=rows.slice(0,3);
    const series=f=>normal.map(row=>row[f].value||'—').join(' → ');
    let waist=false;
    const trends=[];
    for(const f of ['W50','H50']){
      const [a,b,c]=normal.map((row,i)=>number(i,f));
      if(!(a>0&&b>0&&c>0))continue;
      let shape='有起伏';
      if(a===b&&b===c)shape='三站讀值相同';
      else if(a<=b&&b<=c)shape='沿路變寬';
      else if(a>=b&&b>=c)shape='沿路變窄';
      else if(b<a&&b<c){shape='先縮後展';waist=true}
      trends.push(f+' '+shape);
    }
    const trend=trends.length?'。'+trends.join('，')+'。請用同站重放差確認變化可分辨。':'。晶片姿態另看覆蓋。';
    el('card-trend').textContent='30 → 70 → 110 mm 正對卡的實測核心寬高：W50 '+series('W50')+' mm，H50 '+series('H50')+' mm'+trend;
    el('card-verdict').textContent=advice(errors,waist);
    el('card-save-status').textContent=storageOK?'紀錄保存在此瀏覽器的此頁，重新整理可續填。':'目前無法儲存到瀏覽器。離頁前請另行抄錄。';
  }
  function changed(){
    const values=obj=>Object.fromEntries(Object.entries(obj).map(([k,input])=>[k,input.value]));
    try{localStorage.setItem(key,JSON.stringify({stations:rows.map(values),photoSources:sources,conditions:values(conditions),note:note.value,review:review.checked}));storageOK=true}catch{storageOK=false}
    update();
  }
  note.oninput=review.onchange=changed;
  function retract(i,keep,keys=fields){
    let dirty=false;
    for(const f of keys){
      const old=sources[i][f];if(!old || old.version===keep)continue;
      rows[i][f].value=old.manual||'';delete sources[i][f];dirty=true;
    }
    if(dirty)changed();
  }
  function manual(i,f){return sources[i][f]?'':rows[i][f].value;}
  function fill(i,values,version,replace){
    const applied=[];
    for(const f of fields){
      const w=values[f]?.width,box=rows[i][f];
      if(!(w>0) || (manual(i,f) && !replace.has(f)))continue;
      sources[i][f]={version,width:w,manual:sources[i][f]?.manual??box.value};
      box.value=w>=.005?w.toFixed(2):w.toPrecision(2);applied.push(f);
    }
    changed();return applied;
  }
  window.whiteCardLab={draw,addRow,update,retract,manual,fill};
})();
