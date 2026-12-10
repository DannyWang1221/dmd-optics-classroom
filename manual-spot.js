// Hand readings of the visible spot in mm. Photo-derived threshold widths have their own records.
(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const {directStations,externalAclStations}=window.assemblyGuide;
  const directDistances=directStations.slice(0,3).map(station=>station.z);
  const key='dmdClassroom.manualWhiteCard.v1';
  const names=['站位','橫寬 W','直高 H','左右偏','上下偏'];
  const limits=[el('manual-centre-limit'),el('manual-width-limit')];
  const clipping=el('manual-clipping'), save=el('manual-spot-save');
  const panel=el('manual-spot'), home=el('manual-spot-home'), verdict=el('manual-spot-verdict');
  let records={},mode='';
  try{records=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch{}

  function input(row, index, station){
    const field=document.createElement('input');
    field.type='number';field.step='any';field.inputMode='decimal';
    field.placeholder='—';
    field.setAttribute('aria-label',station+'站 '+names[index]+'（mm）');
    if(index<=2)field.min='0';
    row.insertCell().append(field);
    return field;
  }
  const rows=['近','中','遠'].map(station=>{
    const row=el('manual-spot-rows').insertRow();
    const label=document.createElement('th');label.scope='row';row.append(label);
    const distance=input(row,0,station);
    return {label,distance,cells:names.slice(1).map((_,i)=>input(row,i+1,station))};
  });

  function widthAdvice(values, limit){
    const spread=Math.max(...values)-Math.min(...values);
    if(spread<=limit)return '接近等寬';
    const [near,mid,far]=values;
    if(near-mid>limit&&far-mid>limit)return '先縮後展';
    if(far-near>limit&&mid>=near-limit&&mid<=far+limit)return '變寬';
    if(near-far>limit&&mid<=near+limit&&mid>=far-limit)return '變窄';
    return '有起伏';
  }

  function update(){
    const read=(field,positive)=>{
      const value=field.valueAsNumber;
      const invalid=field.validity.badInput||(field.value!==''&&(!Number.isFinite(value)||(positive&&value<=0)));
      field.setAttribute('aria-invalid',String(invalid));
      return value;
    };
    const readings=rows.map(({cells})=>cells.map((field,i)=>read(field,i<2)));
    const [centreLimit,widthLimit]=limits.map(field=>read(field,true));
    const distances=mode==='external'?rows.map(({distance})=>read(distance,true)):directDistances;
    const invalid=panel.querySelector('input[aria-invalid="true"]');
    if(invalid){
      verdict.textContent='請核對標出的欄位。寬、高、沿軸站距和可分辨差需大於 0。斑心可填 0 或正負值。';
      return;
    }
    if(mode==='external'&&!(distances.every(Number.isFinite)&&distances[0]<distances[1]&&distances[1]<distances[2])){
      verdict.textContent='請填從 ACL 黑筒出口起量的三個實際站距，由近到遠遞增，三站都在 L1 前。';
      return;
    }
    if(clipping.checked){
      verdict.textContent='先查遮擋與斑形。找第一個出現平邊、陰影或分離亮斑的位置，檢查鏡框、對心及反光，處理後重測。';
      return;
    }
    const [w,h,x,y]=readings[0].map((_,i)=>readings.map(row=>row[i]));
    const centres=[...x,...y].every(Number.isFinite),sizes=[...w,...h].every(Number.isFinite);
    if(!centres&&!sizes){verdict.textContent='先填三站的斑心與寬高。斑心放在十字上時，左右、上下都填 0。';return;}
    const mm=v=>v.toLocaleString('zh-TW',{maximumFractionDigits:4});
    const sizeText=sizes?'W '+w.map(mm).join(' → ')+'，H '+h.map(mm).join(' → ')+' mm。':'';
    const spread=values=>Math.max(...values)-Math.min(...values);
    const centreSpan=centres?Math.max(spread(x),spread(y)):NaN;
    const displaced=centres?Math.max(...x.map(Math.abs),...y.map(Math.abs)):NaN;
    const centreText=centres?'斑心最大偏移分量 '+mm(displaced)+' mm，站間最大變動 '+mm(centreSpan)+' mm。':'';
    const summary=centreText+sizeText;
    if(centres&&centreLimit>0&&Math.max(displaced,centreSpan)>centreLimit){
      const nearDisplaced=Math.max(Math.abs(x[0]),Math.abs(y[0]))>centreLimit;
      const instruction=centreSpan<=centreLimit?'近、中、遠大致等量偏同側，先平移光源座。':
        nearDisplaced?'近站也偏，先平移光源座，再用遠站微調指向，回近站複查。':'近站已對上，先微調整組指向讓遠站對上，再回查近站。';
      verdict.textContent='先調對心。'+instruction+summary;
      return;
    }
    if(!(centres&&centreLimit>0&&sizes&&widthLimit>0)){
      verdict.textContent=summary+' 補齊三站和可分辨差後可判讀。若肉眼已看見斑心一路跑，先對心，再判寬高。';
      return;
    }
    const trends=[widthAdvice(w,widthLimit),widthAdvice(h,widthLimit)];
    if(trends.every(t=>t==='接近等寬')){
      const followup=mode==='external'?'這段較短。需要確認擴縮時，可在裝 L1 前留出更長距離加測。':'現在可保持 ACL 原位，到晶片面查四角，再查全 ON／OFF 入口及霧面靶。';
      verdict.textContent='斑心穩定，這段寬高變化在可分辨差內。'+followup+summary;
      return;
    }
    const trendsText='W '+trends[0]+'，H '+trends[1]+'。';
    if(trends.includes('先縮後展')){
      verdict.textContent='斑心穩定。'+trendsText+'可能跨過束腰，先在中站前後加測；若要調平這段寬度，再小調 ACL 並重測。'+summary;
    }else{
      verdict.textContent='斑心穩定。'+trendsText+'先複查截光與讀邊；若重放後仍可重現，記下原位，小調 ACL 鏡距一次再量。'+summary;
    }
  }

  function changed(){
    const values=fields=>fields.map(field=>field.value);
    records[mode]={
      rows:rows.map(({cells})=>values(cells)),
      distances:values(rows.map(row=>row.distance)),
      limits:values(limits),
      clipping:clipping.checked
    };
    try{
      localStorage.setItem(key,JSON.stringify(records));
      save.textContent='手量值保存在此瀏覽器。';
    }catch{save.textContent='瀏覽器無法儲存，離頁前請抄錄。';}
    update();
  }
  panel.addEventListener('input',changed);

  function use(next){
    if(next===mode)return;
    mode=next;
    const external=mode==='external', z=external?externalAclStations:directDistances, previous=records[mode];
    el('manual-spot-plane').textContent=external?
      'ACL 後、L1 前。模型在出口後 '+z.join('、')+' mm 取樣。實台請在 L1 前選三個放得下的站，並填實量距。':
      'ACL 直照。從黑筒出光端量 30、70、110 mm；這三站的卡都正對光束。';
    rows.forEach(({label,distance,cells},i)=>{
      label.hidden=external;distance.closest('td').hidden=!external;
      label.textContent=z[i]+' mm';distance.placeholder=String(z[i]);
      distance.value=external?(previous?.distances?.[i]??''):'';
      distance.removeAttribute('aria-invalid');
      cells.forEach((field,j)=>{field.value=previous?.rows?.[i]?.[j]??'';});
    });
    limits.forEach((field,i)=>{field.value=previous?.limits?.[i]??'';});
    clipping.checked=previous?.clipping===true;
    save.textContent=previous?'已載入此瀏覽器的手量值。':'手量值會記在這一頁，供同一瀏覽器重開時續填。';
    update();
  }

  window.manualSpot={
    directFar(){return records.direct?.rows?.[2];},
    show(destination, next){
      if(panel.parentElement!==destination)destination.append(panel);
      use(next);
    },
    home(next, visible){
      home.hidden=!visible;
      if(panel.parentElement!==home)home.append(panel);
      if(visible)use(next);
    }
  };
  use('direct');
})();
