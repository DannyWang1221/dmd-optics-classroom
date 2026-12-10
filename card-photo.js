(() => {
  'use strict';
  const el=id=>document.getElementById('photo-'+id);
  const stations=window.assemblyGuide.directStations, table=window.whiteCardLab;
  const fields=['W50','H50','W10','H10'], gold='#ffd180', cyan='#7ce9ea';
  const names=stations.map(s=>s.z+' mm · '+s.name+(s.tilted?'（晶片姿態）':'（正對）'));
  const stationMenu=el('station');
  stationMenu.add(new Option('選擇照片站位','-1'));
  names.forEach((name,i)=>stationMenu.add(new Option(name,String(i))));
  const fresh=()=>({mode:'ruler',marks:[],roi:[],noise:[],center:null,length:null,height:null,
    angle:0,linear:false,encoding:'',guard:0,version:'',values:{},blocked:{}});
  const cache=stations.map(()=>({s:fresh(),files:{},pending:{},loaded:false,storage:true}));
  let index=-2, scene=0, images={}, choice='marks', restarting=false, layer='light', zoom=1;
  let analysis=null, rendered=null, viewWidth=640,viewHeight=180;
  let decodes={},sequence=0;
  const current=()=>cache[index], state=()=>current().s;
  const db=new Promise((resolve,reject)=>{
    try{
      const req=indexedDB.open('dmdClassroom.whiteCardPhotos.v1',1);
      req.onupgradeneeded=()=>{req.result.createObjectStore('settings');req.result.createObjectStore('files');};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(new Error('另一頁正在使用照片庫'));
    }catch(e){reject(e);}
  }).catch(()=>null);
  function read(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
  async function restore(i){
    const entry=cache[i],database=await db;
    if(entry.loaded)return;
    if(!database){entry.storage=false;entry.loaded=true;return;}
    try{
      const tx=database.transaction(['settings','files']);
      const [saved,light,dark]=await Promise.all([read(tx.objectStore('settings').get(i)),
        ...['light','dark'].map(k=>read(tx.objectStore('files').get(i+'/'+k)))]);
      entry.s=Object.assign(fresh(),saved);entry.files={light,dark};
      table.retract(i,saved?.version);
    }catch{entry.storage=false;}
    entry.loaded=true;
  }
  function storageNote(){
    el('store').textContent=index<0?'請選上列四個實測站位之一。':current().storage?
      '照片與點位保存在這台裝置的此瀏覽器。':'瀏覽器無法保存完整照片紀錄。這一頁仍可量測，請另存原圖、點位與讀值。';
  }
  async function save(i,kind){
    const entry=cache[i],settings=structuredClone(entry.s);
    if(kind)entry.pending[kind]=entry.files[kind];
    // Retry unsaved images together with their settings after a capacity/write failure.
    const files=Object.entries(entry.pending);
    const database=await db;
    if(!database)return;
    let tx;
    try{
      tx=database.transaction(files.length?['settings','files']:['settings'],'readwrite');
      tx.objectStore('settings').put(settings,i);
      for(const [key,file] of files)tx.objectStore('files').put(file,i+'/'+key);
      tx.oncomplete=()=>{
        for(const [key,file] of files)if(entry.pending[key]===file)delete entry.pending[key];
        entry.storage=true;if(index===i)storageNote();
      };
      tx.onabort=tx.onerror=()=>{entry.storage=false;if(index===i)storageNote();};
    }catch{tx?.abort();entry.storage=false;if(index===i)storageNote();}
  }
  function invalidate(){
    const s=state();s.version=crypto.randomUUID();s.values={};
    table.retract(index);el('applied').textContent='';
  }
  function changed(){
    invalidate();calculate();save(index);
  }
  function format(n){return Number.isFinite(n)?Number(n.toFixed(3)).toString():'—';}
  function labelFiles(){
    for(const kind of ['light','dark']){
      const file=current().files[kind],img=images[kind];
      el(kind+'-name').textContent=!file?'待選照片':file.name+' · '+(!img?'讀取中…':img.data?
        img.w+' × '+img.h+' px · '+img.bits+' 位元':(img.preview?'僅預覽 · ':'無法定量 · ')+img.problem);
    }
    el('code-label').hidden=!Object.values(images).some(img=>img?.bits===16);
  }
  async function decode(kind,file,token){
    const id=++sequence;decodes[kind]=id;
    let img;
    try{img=await window.cardPhotoFormat.decode(file);}
    catch(e){
      img={problem:e.message};
      try{img.preview=await createImageBitmap(file);img.w=img.preview.width;img.h=img.preview.height;}catch{}
    }
    if(scene!==token || decodes[kind]!==id){img.preview?.close();return;}
    images[kind]=img;labelFiles();rendered=null;calculate();
  }
  async function selectStation(i){
    if(i===index)return;
    index=i;const token=++scene;
    for(const img of Object.values(images))img?.preview?.close();
    images={};decodes={};analysis=null;rendered=null;layer='light';zoom=1;
    el('layer').value=layer;el('zoom').value='1';
    for(const kind of ['light','dark']){el(kind).value='';el(kind+'-name').textContent='';}
    el('controls').disabled=el('work').disabled=true;
    el('readout').hidden=true;el('applied').textContent=el('help').textContent='';
    stationMenu.value=String(i);el('status').textContent=i<0?'':'正在讀取本站紀錄…';
    storageNote();paint();
    if(i<0)return;
    const entry=cache[i];
    if(!entry.loaded){entry.loading??=restore(i);await entry.loading;}
    if(scene!==token)return;
    el('controls').disabled=el('work').disabled=false;
    syncSettings();labelFiles();storageNote();nextTool();calculate();
    for(const kind of ['light','dark'])if(entry.files[kind])decode(kind,entry.files[kind],token);
  }
  stationMenu.onchange=()=>{
    const i=Number(stationMenu.value);
    if(i>=0)document.querySelectorAll('#direct-card-stations tr')[i].querySelector('button').click();
    else stationMenu.value=String(index);
  };
  for(const kind of ['light','dark'])el(kind).onchange=()=>{
    const file=el(kind).files[0];if(!file || index<0)return;
    const entry=current();
    entry.files[kind]=file;images[kind]?.preview?.close();delete images[kind];rendered=null;
    if(kind==='light'){Object.assign(entry.s,{marks:[],roi:[],noise:[],center:null,blocked:{}});layer='light';el('layer').value=layer;}
    entry.s.linear=false;invalidate();syncSettings();nextTool();labelFiles();calculate();save(index,kind);
    decode(kind,file,scene);el(kind).value='';
  };
  function syncSettings(){
    const s=state();
    for(const k of ['mode','length','height','guard','angle','encoding'])el(k).value=s[k]??'';
    el('linear').checked=s.linear;const quad=s.mode==='quad';
    el('height-label').hidden=!quad;el('length-label').textContent=quad?'矩形寬':'尺標間距';
    el('pick').querySelector('[data-pick=marks]').textContent=quad?'點矩形四角':'點尺標';
  }
  for(const key of ['mode','length','height','guard','angle','linear','encoding']){
    el(key).onchange=()=>{
      const s=state(),input=el(key);
      if(input.type==='number'){
        s[key]=Number.isFinite(input.valueAsNumber)?input.valueAsNumber:null;
      }else s[key]=key==='linear'?input.checked:input.value;
      if(key==='mode'){s.marks=[];s.length=s.height=null;syncSettings();nextTool();}
      changed();
    };
  }
  function nextTool(){
    const s=state();restarting=false;
    choice=s.marks.length<(s.mode==='quad'?4:2)?'marks':s.roi.length<2?'roi':s.noise.length<2?'noise':'inspect';
    toolHelp();
  }
  function toolHelp(){
    const s=state(),n=restarting?0:(s[choice]?.length||0);
    const hints={
      marks:s.mode==='quad'?'點同面已知矩形的'+['左上','右上','右下','左下'][n%4]+'角。':'點同面尺的第 '+(n%2+1)+' 個刻線中心，在上方填入兩刻線間距（mm）。',
      roi:n%2?'點對面一角，框內兩側都要留暗邊。':'點主光斑選區的一角，避開尺、文字和其他亮斑。',
      noise:n%2?'點對面一角，至少框入 100 個未飽和像素。':'在光斑外、同材質且無刻字的暗卡面點第一角。',
      center:'點希望橫、直剖線相交的位置。',inspect:'點上方工具可重選範圍。放大後可捲動照片，核對刻線與交點。'
    };
    el('help').textContent=hints[choice];
    for(const b of el('pick').children)b.setAttribute('aria-pressed',String(b.dataset.pick===choice));
  }
  el('pick').onclick=e=>{
    const k=e.target.closest('[data-pick]')?.dataset.pick;if(!k)return;
    if(!images.light?.w){el('help').textContent='請先放入亮圖。';return;}
    choice=k;restarting=true;toolHelp();
  };
  el('auto').onclick=()=>{state().center=null;nextTool();changed();};
  function mark(p){
    if(index<0 || !images.light?.w || !rendered || choice==='inspect')return;
    if(rendered.w!==images.light.w || rendered.h!==images.light.h){el('help').textContent='請切回亮圖再標示。';return;}
    const s=state();
    if(choice==='center'){s.center=p;nextTool();}
    else{
      if(restarting){s[choice]=[];restarting=false;}
      s[choice].push(p);
      const count=choice==='marks' && s.mode==='quad'?4:2;
      if(s[choice].length===count)nextTool();else toolHelp();
    }
    changed();
  }
  const canvas=el('image');
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect();
    const limit=(v,max)=>Math.min(max-1,Math.max(0,v));
    mark({x:limit((e.clientX-r.left)*viewWidth/r.width-.5,viewWidth),y:limit((e.clientY-r.top)*viewHeight/r.height-.5,viewHeight)});
  };
  el('zoom').onchange=()=>{zoom=Number(el('zoom').value);paint();};
  el('layer').onchange=()=>{layer=el('layer').value;rendered=null;paint();};
  function makeRaster(){
    const img=images[layer==='dark'?'dark':'light'], dark=images.dark;
    if(!img?.w || (layer==='signal' && (!img.data || !dark?.data || img.w!==dark.w || img.h!==dark.h || img.bits!==dark.bits)))return null;
    const surface=document.createElement('canvas'),scale=Math.min(1,4096/Math.max(img.w,img.h));
    surface.width=Math.max(1,Math.round(img.w*scale));surface.height=Math.max(1,Math.round(img.h*scale));
    const g=surface.getContext('2d');
    if(img.preview)g.drawImage(img.preview,0,0,surface.width,surface.height);
    else{
      const pixels=g.createImageData(surface.width,surface.height),signal=layer==='signal';
      let high=1;
      for(let i=0;i<img.data.length;i++){const v=img.data[i]-(signal?dark.data[i]:0);if(v>high)high=v;}
      for(let y=0;y<surface.height;y++){
        const row=Math.floor((y+.5)*img.h/surface.height)*img.w;
        for(let x=0;x<surface.width;x++){
          const i=row+Math.floor((x+.5)*img.w/surface.width),j=4*(y*surface.width+x);
          const v=255*(img.data[i]-(signal?dark.data[i]:0))/high;
          pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=v;pixels.data[j+3]=255;
        }
      }
      g.putImageData(pixels,0,0);
    }
    return {surface,w:img.w,h:img.h};
  }
  function paint(){
    rendered??=makeRaster();
    const bg=rendered?.surface,w=bg?.width||640,h=bg?.height||180;
    viewWidth=rendered?.w||w;viewHeight=rendered?.h||h;
    if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
    canvas.style.width=(100*zoom)+'%';
    const g=canvas.getContext('2d');g.setTransform(1,0,0,1,0,0);
    if(!bg){
      g.fillStyle='#142c34';g.fillRect(0,0,w,h);g.fillStyle='#deebe7';g.font='18px sans-serif';g.textAlign='center';
      g.fillText(layer==='signal'?'選好同尺寸的灰階圖對後可看扣背景圖':'選好照片後，在這裡點刻線與選區',w/2,h/2);return;
    }
    g.drawImage(bg,0,0);const s=state();
    if(images.light?.w!==viewWidth || images.light?.h!==viewHeight)return;
    const unit=viewWidth/(canvas.clientWidth || 640),scaleX=w/viewWidth,scaleY=h/viewHeight;
    g.setTransform(scaleX,0,0,scaleY,.5*scaleX,.5*scaleY);
    g.lineWidth=1.6*unit;g.font='bold '+(13*unit)+'px sans-serif';g.textAlign='left';
    function path(points,color,close=false){
      if(!points.length)return;
      g.beginPath();g.moveTo(points[0].x,points[0].y);
      for(const p of points.slice(1))g.lineTo(p.x,p.y);
      if(close)g.closePath();g.strokeStyle=color;g.stroke();
    }
    function dot(p,color,square=false){
      const r=3.7*unit;g.beginPath();if(square)g.rect(p.x-r,p.y-r,2*r,2*r);else g.arc(p.x,p.y,r,0,2*Math.PI);
      g.fillStyle=color;g.fill();g.strokeStyle='#15282e';g.stroke();
    }
    path(s.marks,'#ffb6d9',s.marks.length===4);s.marks.forEach((p,n)=>{dot(p,'#ffb6d9');g.fillStyle='white';g.fillText(String(n+1),p.x+5*unit,p.y-4*unit);});
    for(const [key,color,label] of [['roi','#fff','主斑'],['noise','#b2f48a','斑外']]){
      const [a,b]=s[key];if(!a)continue;
      if(b){g.strokeStyle=color;g.setLineDash([5*unit,3*unit]);g.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);g.setLineDash([]);}
      dot(a,color);g.fillStyle=color;g.fillText(label,a.x+5*unit,a.y+14*unit);
    }
    if(!analysis){if(s.center)dot(s.center,'white');return;}
    for(const axis of ['W','H']){
      const line=analysis.lines[axis],a=line.points;if(!a.length)continue;
      const first=a[0].t,last=a[a.length-1].t;
      for(const u of [-line.band,line.band])path([line.pos(first,u),line.pos(last,u)],'rgba(180,222,255,.55)');
      path([a[0].p,a[a.length-1].p],'#8dc9ff');
      for(const pct of [50,10])for(const p of analysis.values[axis+pct].ends||[])dot(p,pct===50?gold:cyan,pct===10);
    }
    dot(analysis.bright,'#fff');if(s.center)dot(s.center,'#ffb6d9');
  }
  function chart(axis){
    const cv=el(axis),g=cv.getContext('2d'),w=cv.width,h=cv.height,left=47,right=w-18,bottom=h-31,top=18;
    g.fillStyle='#142c34';g.fillRect(0,0,w,h);g.font='13px sans-serif';g.fillStyle='#e1eeea';
    const a=analysis.lines[axis].points;
    if(a.length<2){g.fillText('選區內沒有完整剖線',left,h/2);return;}
    let min=0,max=1;for(const q of a)if(Number.isFinite(q.v)){min=Math.min(min,q.v);max=Math.max(max,q.v);}
    const lo=a[0].t,hi=a[a.length-1].t, X=t=>left+(right-left)*(t-lo)/(hi-lo),Y=v=>bottom-(bottom-top)*(v-min)/(max-min);
    g.strokeStyle='#81999d';g.beginPath();g.moveTo(left,top);g.lineTo(left,bottom);g.lineTo(right,bottom);g.stroke();
    g.textAlign='left';g.fillText('DN',4,14);g.fillText(format(max),2,top+14);g.fillText(format(min),2,bottom);
    g.fillText(format(lo),left,bottom+19);g.textAlign='right';g.fillText(format(hi)+' mm',right,bottom+19);
    if(X(0)>left+40 && X(0)<right-50){g.textAlign='center';g.fillText('0',X(0),bottom+19);}
    let start=true;g.beginPath();
    for(const q of a){if(!Number.isFinite(q.v)){start=true;continue;}if(start)g.moveTo(X(q.t),Y(q.v));else g.lineTo(X(q.t),Y(q.v));start=false;}
    g.strokeStyle='#e7f2ff';g.lineWidth=2;g.stroke();g.lineWidth=1;
    for(const pct of [50,10]){
      const v=analysis.values[axis+pct];if(!Number.isFinite(v.threshold))continue;
      const y=Y(v.threshold);g.strokeStyle=g.fillStyle=pct===50?gold:cyan;
      g.setLineDash([3,4]);g.beginPath();g.moveTo(left,y);g.lineTo(right,y);g.stroke();g.setLineDash([]);
      for(const t of [v.left,v.right])if(Number.isFinite(t)){
        g.beginPath();if(pct===50)g.arc(X(t),y,4,0,2*Math.PI);else g.rect(X(t)-4,y-4,8,8);g.fill();
      }
    }
    cv.setAttribute('aria-label',axis+' 軸位置（mm）與扣背景亮度（DN）；交點列於下方。');
  }
  function results(){
    const box=el('results');box.replaceChildren();let usable=0;
    if(!analysis)return;
    for(const field of fields){
      const v=analysis.values[field],p=document.createElement('p');
      const threshold=Number.isFinite(v.threshold)?'門檻 '+format(v.threshold)+' DN，':'';
      p.textContent=field+'　'+(v.reason?'不可辨 · '+threshold+v.reason:
        (v.width>=.005?v.width.toFixed(2):v.width.toPrecision(2))+' mm　（'+threshold+format(v.left)+' 至 '+format(v.right)+' mm）');
      box.append(p);if(v.reason)continue;
      usable++;
      const old=table.manual(index,field);
      if(old){
        const label=document.createElement('label'),check=document.createElement('input');
        check.type='checkbox';check.value=field;
        label.append(check,' 用照片值取代手填 '+field+' '+old+' mm');box.append(label);
      }
    }
    el('apply').disabled=!usable;
  }
  for(const f of fields){
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.value=f;
    label.append(input,' '+f+' 遮擋');el('blocked').append(label);
    input.onchange=()=>{
      state().blocked[f]=input.checked;
      if(input.checked)table.retract(index,undefined,[f]);
      el('applied').textContent='';calculate();save(index);
    };
  }
  function calculate(){
    analysis=null;
    try{
      const s=state();
      if(s.angle===null || !Number.isFinite(s.angle))throw new Error('請填入剖線方向（度）。');
      analysis=window.cardPhotoMeasure.measure(images.light,images.dark,s);
      for(const input of el('blocked').querySelectorAll('input')){
        const f=input.value;input.checked=Boolean(s.blocked[f]);
        if(input.checked)analysis.values[f]={threshold:analysis.values[f].threshold,reason:'使用者在原圖標記交點受遮擋。'};
      }
      s.values=analysis.values;
      const pitch=axis=>format(analysis.lines[axis].step);
      el('status').textContent='斑外背景上界 '+format(analysis.floor)+' DN。W／H 每步 '+pitch('W')+'／'+pitch('H')+' mm，白點為 3 × 3 平均峰頂。照片顯示亮度已拉伸，讀值採原始碼值。';
      chart('W');chart('H');results();
    }catch(e){el('status').textContent=e.message;}
    el('readout').hidden=!analysis;paint();
  }
  el('apply').onclick=()=>{
    if(!analysis || index<0)return;
    const replace=new Set([...el('results').querySelectorAll('input:checked')].map(c=>c.value));
    const applied=table.fill(index,analysis.values,state().version,replace);
    el('applied').textContent=applied.length?'已填回 '+names[index]+' 的 '+applied.join('、')+'。':'已保留本站手填值。';
    results();save(index);
  };
  window.cardPhoto={selectStation,manualChanged(i){if(i===index && analysis)results();}};
})();
