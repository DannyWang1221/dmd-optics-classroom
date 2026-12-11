(() => {
  'use strict';
  const el=id=>document.getElementById(id), lessons=window.benchLessons, control=el('instruments');
  const stages=window.benchAssembly;
  const {directCard,directStations,directDistance,externalAclStations}=window.assemblyGuide;
  const configs=[{route:'bench',assembly:'led',roi:4,external:false,cardIndex:0,on:true}, {value:60,naMode:'tube',sourceDistance:20.1},{value:30,cardTilt:false},{on:true},{layout:'single',z:400,diameter:10.7,trace:'both'},{roi:4,tilt:false},{value:0},{phase:0}];
  const names=['光學台全景','局部剖開 · 光源與集光鏡','白卡沿照明軸移動','微鏡反射方向','投影倍率與對焦','斜收像與焦面','放大觀看 · 點像與焦平面','四步相移 · 霧面靶'];
  let measuringCard=false,cardPlaying=false;
  let step=0, bench, activeView='iso',playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let walk,priorDims=false;
  try{bench=window.makeBench(el('stage'))}catch(error){el('error').hidden=false;console.warn('3D initialization',error)}
  function btn(text,fn,parent){const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b);return b}
  function options(label,choices,val,update){
    const group=document.createElement('span');group.setAttribute('role','group');group.setAttribute('aria-label',label);
    const caption=document.createElement('b');caption.textContent=label;control.append(caption,group);
    choices.forEach(([v,t])=>{
      const b=btn(t,()=>{
        update(v);
        for(const option of group.children)option.setAttribute('aria-pressed',String(option===b));
        refresh(false);
      },group);
      b.setAttribute('aria-pressed',String(v===val));
    });
  }
  function range(label,min,max,value,update,format,stepSize=1){
    const span=document.createElement('label');span.textContent=label;span.htmlFor='setting';
    const input=document.createElement('input');input.id='setting';input.type='range';input.min=min;input.max=max;input.step=stepSize;input.value=value;
    const out=document.createElement('output');out.htmlFor='setting';out.textContent=format(value);
    input.oninput=()=>{const val=Number(input.value);update(val);out.textContent=format(val);updateSlider()};
    control.append(span,input,out);
  }
  function assemblySequence(){
    if(configs[0].route==='research')return window.assemblyGuide.research;
    return configs[0].external?stages:stages.filter(item=>item.id!=='l1'&&item.id!=='l2');
  }
  function assemblyPosition(){
    return assemblySequence().findIndex(item=>item.id===configs[0].assembly);
  }
  function setAssembly(id){
    const c=configs[0];
    c.assembly=id;c.cardIndex=id==='projection'?1:0;c.on=true;
    if(activeView==='orders'||activeView==='chip')setView('iso');
    toolsForStep();showCopy();refresh(false);
  }
  function setExternal(external){
    const c=configs[0];
    c.external=external;c.cardIndex=0;
    if(!external&&(c.assembly==='l1'||c.assembly==='l2'))setAssembly('acl');
    else{toolsForStep();refresh(false)}
  }
  function diffractionAvailable(){
    return step===3||step===0&&configs[0].route==='bench'&&(!configs[0].assembly||assemblyPosition()>=assemblySequence().findIndex(item=>item.id==='dmd'));
  }
  function toolsForStep(){
    const c=configs[step];control.replaceChildren();
    el('projection-panel').hidden=step!==4;
    control.hidden=el('hint').hidden=step===4;
    el('assembly-controls').hidden=step!==0;
    el('route-picker').hidden=step!==0;
    el('assembly-observe').hidden=true;
    el('route-description').textContent=step===0
      ?(c.route==='research'?'C6 正投影 · K3_N2 斜收 · 名目設計':'LED 直照 · 100 mm 單鏡 · TTL180-A 斜收')
      :'';
    el('views').querySelector('[data-view="orders"]').hidden=!diffractionAvailable();
    el('diffraction-view-link').hidden=!(diffractionAvailable()||step===4);
    el('views').querySelector('[data-view="chip"]').hidden=step!==0||Boolean(c.route==='research'?c.assembly==='source':c.assembly&&!diffractionAvailable());
    if(step===0){
      const pos=assemblyPosition(),sequence=assemblySequence(),count=sequence.length;
      const research=c.route==='research';
      const menu=el('assembly-step');menu.replaceChildren();
      for(const [n,s] of sequence.entries())menu.add(new Option((n+1)+' / '+count+'　'+s.title,s.id));
      menu.add(new Option('完整光路','overview'));menu.value=c.assembly||'overview';
      for(const b of el('route-picker').children)b.setAttribute('aria-pressed',String(b.dataset.route===c.route));
      el('sceneTitle').textContent=pos<0?'完整光路':sequence[pos].title;
      el('assembly-start').hidden=pos>=0;
      el('assembly-prev').hidden=el('assembly-next').hidden=el('assembly-overview').hidden=pos<0;
      el('assembly-prev').disabled=pos<=0;el('assembly-next').disabled=pos>=count-1;
      el('assembly-next').textContent=pos>=count-1?'已裝到感測面':'加裝下一件 →';
      el('assembly-stage').textContent=pos<0?'':(pos+1)+'／'+count+' · '+sequence[pos].title;
      if(!research&&(pos<0||['acl','l1','l2'].includes(c.assembly)))options('ACL 後方',[[false,'直接到 DMD'],[true,'加 L1、L2']],c.external,setExternal);
      if(!research&&pos<0)options('樣品區域',[[4,'4×4'],[7,'7×7']],c.roi,v=>c.roi=v);
      const stations={led:['近','中','遠'],acl:externalAclStations.map(z=>'出口後 '+z+' mm'),l1:['B 近','B 中','B 遠'],l2:['C1','C 中','C2'],projection:['像面前','名目像面','像面後']}[c.assembly];
      if(stations&&(c.assembly!=='acl'||c.external))range('白卡站位',0,2,c.cardIndex,v=>c.cardIndex=v,v=>stations[v]);
      if(c.assembly&&(diffractionAvailable()||c.assembly==='chip')&&activeView!=='orders')options('DMD',[[true,['chip','dmd'].includes(c.assembly)?'全 ON':'顯示十字'],[false,'全 OFF']],c.on,v=>c.on=v);
      if(['first','stop','second','object'].includes(c.assembly))btn('在 C6 移白卡與光闌',()=>{Object.assign(configs[4],{layout:'c6',z:['first','stop'].includes(c.assembly)?263:526,diameter:10.7});goLesson(4)},control);
      if(c.assembly==='projection'||c.assembly==='target')btn('比較投影光路與光闌',()=>goLesson(4),control);
    }
    if(step===1){
      options('比較調整方式',[['tube','SM1V05 調鏡距'],['iris','假想光闌調開口']],c.naMode,v=>{
        c.naMode=v;toolsForStep();
        control.querySelector('button[aria-pressed=true]')?.focus();
      });
      if(c.naMode==='tube'){
        range('發光點到 ACL 前主面（模型）',18.1,22.1,c.sourceDistance,v=>c.sourceDistance=v,v=>v.toFixed(1)+' mm',.1);
      }else{
        range('固定距離下的有效 NA',15,60,c.value,v=>c.value=v,v=>(v/100).toFixed(2)+' · 半角 '+(Math.asin(v/100)*180/Math.PI).toFixed(1)+'°');
      }
    }
    if(step===2)range('出口至白卡中心',10,150,c.value,v=>{c.value=v;c.cardTilt=false},v=>v+' mm');
    if(step===3&&activeView!=='orders'){
      options('LED 入射角 α',window.dmdAngleLab.choices,window.dmdAngleLab.active(),v=>window.dmdAngleLab.select(v,false));
      options('微鏡狀態',[[true,'全 ON'],[false,'全 OFF']],c.on,v=>c.on=v);
    }
    if(step===5){options('區域',[[4,'4×4'],[7,'7×7']],c.roi,v=>c.roi=v);options('感測面',[[false,'方正'],[true,'理想傾斜']],c.tilt,v=>c.tilt=v)}
    if(step===6)range('觀察屏離焦',-35,35,c.value,v=>c.value=v,v=>(v>0?'+':'')+v+' 示意單位');
    if(step===7)options('固定一相',[[0,'0°'],[1,'90°'],[2,'180°'],[3,'270°']],c.phase,v=>c.phase=v);
  }
  // Coalesce slider input so each animation frame builds at most one new scene.
  let pendingUpdate=0;
  function updateSlider(){
    if(pendingUpdate)return;
    pendingUpdate=requestAnimationFrame(()=>{
      pendingUpdate=0;
      if(!walk?.active&&!workspace.hidden)refresh(false);
    });
  }
  function refresh(reset){
    if(pendingUpdate){cancelAnimationFrame(pendingUpdate);pendingUpdate=0;}
    const c=configs[step];
    const legend=document.querySelector('.legend'),keys=legend.querySelectorAll('span');
    const colors=['#079975','#2675e4','#cc7415'];
    const captions=['照明','投影','收像'];
    if(step===4){
      colors.splice(0,3,'#70c6ff','#e4b7fa','#ff9561');
      captions.splice(0,3,'A · 十字中心','B · 十字上端','光線被光闌截住');
    }
    const sequence=step===0?assemblySequence():null;
    for(const [k,key] of keys.entries()){
      key.firstElementChild.style.background=colors[k];key.lastChild.textContent=captions[k];
      let visible=true;
      if(step===0&&c.assembly){
        const id=c.route==='research'?['source','chip','k3'][k]:['led','dmd','receiver'][k];
        visible=assemblyPosition()>=sequence.findIndex(item=>item.id===id)&&(k===0||c.on);
      }
      if(step===1||step===2)visible=k===0;
      if(step===3)visible=k===0||(k===1&&c.on);
      if(step===6)visible=k===1;
      if(activeView==='orders')visible=false;
      key.hidden=!visible;
    }
    legend.querySelector('small').textContent=step===4?'光線高度放大。沿軸距離以 DMD 為零點。':activeView==='orders'?'級斑標號沿晶片兩軸排列。':'亮點依傳播順序移動。鏡座與光斑示意放大，實際寬度待量。';
    const measure=step===2||step===0&&c.route==='bench'&&c.assembly==='acl'&&!c.external;
    const externalAcl=step===0&&c.route==='bench'&&c.assembly==='acl'&&c.external;
    window.manualSpot.home(externalAcl?'external':'direct',measure||externalAcl);
    window.cardCoverage.home(measure,turned=>{
      if(step===2){c.value=directDistance;c.cardTilt=turned;toolsForStep();}
      else c.cardIndex=turned?3:2;
      refresh(false);
    });
    const angle=step===3?window.dmdAngleLab.current():null;
    const sceneConfig=step===2?{assembly:'acl',route:'bench',on:true,external:false,cardDistance:c.value,cardTilt:c.cardTilt}:angle?{...c,angleComparison:angle}:c;
    el('spot-reader').hidden=el('direct-card-guide').hidden=!measure;
    el('measure-links').hidden=!measure;
    if(measure!==measuringCard){measuringCard=measure;motion()}
    if(step===0||step===2)window.assemblyGuide.observe(sceneConfig);
    if(measure){
      const current=directCard(sceneConfig);
      if(!control.contains(stationPicker))control.append(stationPicker);
      if(current.z===directDistance)window.cardCoverage.pose(current.tilted);
      window.cardPhoto.selectStation(directStations.findIndex(s=>current.z===s.z && current.tilted===Boolean(s.tilted)));
      for(const [i,row] of Array.from(el('direct-card-stations').rows).entries()){
        const s=directStations[i],active=current.z===s.z&&current.tilted===Boolean(s.tilted);
        stationPicker.querySelectorAll('button')[i].setAttribute('aria-pressed',String(active));
        row.classList.toggle('active',active);row.querySelector('button').setAttribute('aria-pressed',String(active));
      }
    }
    if(step===4){
      const plane=window.benchProjection.render(c);
      bench?.configure(4,{...c,plane},false);
      if(reset)bench?.preset(activeView);
      return;
    }
    bench?.configure(activeView==='orders'?8:step,{value:0,roi:4,phase:0,on:true,...sceneConfig},false);
    if(reset)bench?.preset(activeView);
    if(measure){
      const current=directCard(sceneConfig);
      el('hint').textContent='黑筒出口 → 卡心 '+current.z+' mm。'+current.plane+'，估計包絡 '+current.size+'。'+(current.z>directDistance?'已超過 110 mm 晶片預定位置，移開晶片後才能掃這一段。':'每次移卡保持中心落在同一條照明軸上。');
      return;
    }
    if(activeView==='orders'){
      el('assembly-observe').hidden=true;
      el('hint').textContent='固定 24° 的後焦面示意 · 全 ON、理想 450 nm 單色準直光。十字是晶片法線，金色 (5,5) 在 100 mm 鏡後焦面離中心約 1.42 mm。開啟下方圖解可比較不同入射角，以及 LED 的級斑怎麼展寬。';
      return;
    }
    if(step===0&&c.assembly){
      if(c.route==='research'){el('hint').textContent='沿線亮點依傳播順序移動。觀察圖只示意這一站的光分布。';return}
      const clues={
        led:'DC40 供電給 LED。用與晶片同高的卡心滑測：這站示範裸 LED 即使光軸水平，光斑仍會隨距離擴大。',
        acl:'A 段是 ACL 出口到預留 L1 的位置。三站都在第一片外鏡之前，照樣要量斑心和寬高。短段的寬高相近，只表示在這段看不出擴縮。',
        l1:'把白卡放到 B 中看束腰，再移到 B 遠看光束展開。這裡示範一種已準直入射的正鏡配置。',
        l2:'在 C 段移白卡。這組理想配置讓輸出束比 A 段寬，兩片外鏡的實際規格待確認。',
        dmd:'「晶片正面」看指定對角轉到水平，「俯視」看 24°。在預定投影入口用同一白卡比較全 ON／OFF。',
        projection:'把白卡放在像面前、名目像面、像面後。圖樣最清楚的一站才是要找的樣品位置。',
        target:'看靶面上的 DMD 十字。先核對中心與尺度，接著加收像臂。',
        receiver:'金線從靶面中心沿 −30° 進 TTL180-A。接上相機後才判讀感測面影像。',
        camera:'投影圖樣經靶面散射，進接收鏡再到感測面。首拍用霧面靶確認取景、對比與曝光。',
      };
      el('hint').textContent=c.on?clues[c.assembly]:'全 OFF · 主反射偏離投影鏡。切回亮圖樣以繼續觀察。';
      return;
    }
    if(step===0&&c.route==='research'){el('hint').textContent='綠線到 DMD，藍線經 C6 到樣品，金線由樣品進 K3_N2 到傾斜感測面。量尺標示處方的軸向位置。';return}
    const hints=[
      '晶片在自身平面內轉約 45°，從「晶片正面」看指定入射對角變水平。「側視」核對 LED 與晶片中心同高，「俯視」核對水平入射軸與晶片法線夾 24°。',
      c.naMode==='tube'?'LED 固定、ACL 孔徑固定。'+(c.sourceDistance<20.1?'鏡片靠近 LED，點光源位於一個焦距以內，出光向外展開。':c.sourceDistance>20.1?'鏡片移遠，點光源超過一個焦距，出光先向內收。':'發光點在名目前焦點，近軸光線平行。')+' 兩圈標出近、遠截面。只畫中心發光點的部分近軸光線；18.1–22.1 mm 是教學掃描範圍，實際鏡筒刻度、出射角和光斑待量。':'保持點光源與孔面距離 d 不變，改變假想光闌的通光半徑 R。空氣中 θ＝arctan(R/d)，有效 NA＝sin θ。這用來示範開口如何選角；ACL 本體的型錄 NA 固定為 0.60。',
      '',
      '全 ON 時比較入射、出射與原鏡孔。全 OFF 時看主反射改走哪一側。實際弱級斑或漏光待量。',
      '',
      '相機觀察角維持 −30°。'+(c.tilt?'透明面示意理想感測面方向；薄鏡初估 20.6°，需獨立機構與重新校準。':'鏡頭和相機保持方正。')+' '+(c.roi===7?'7×7 平面近、遠側各差約 0.825 mm。':'4×4 平面近、遠側各差約 0.45 mm。'),
      c.value===0?'屏在理想像點。真實 PSF 在最佳焦點仍有寬度，受繞射與像差影響。':'屏截到一個有限光圈，離焦斑隨偏移擴大。這是幾何示意，真實 PSF 要用點靶測。',
      '顯示第 '+(c.phase+1)+' 相。保持同一張到相機最後一列曝光完畢才換下一相。下方為教學條紋，非台架資料。'
    ];el('hint').textContent=hints[step];
    const preview=el('preview');if(preview){
      const ctx=preview.getContext('2d'),w=preview.width,h=preview.height;
      for(let x=0;x<w;x++){const intensity=.37*Math.cos(x/w*2*Math.PI*8+(c.phase||0)*Math.PI/2)+.50;
        const u=Math.round(intensity*220);ctx.fillStyle='rgb('+u+','+(u+7)+','+(u+22)+')';ctx.fillRect(x,0,1,h)}
    }
  }
  function setView(v){
    const changeScene=activeView!==v&&(v==='orders'||activeView==='orders');
    activeView=v;
    if(changeScene&&!walk?.active){toolsForStep();refresh(false)}
    bench?.preset(v);
    el('views').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));
  }
  function showCopy(){
    const activeStage=step===0?assemblySequence().find(item=>item.id===configs[0].assembly):undefined;
    const l=activeStage||lessons[step];
    el('heading').textContent=activeStage?l.title:l.heading;el('intro').textContent=l.intro;
    el('instructions').replaceChildren();
    if(step===0&&!activeStage&&configs[0].route==='research'){
      el('heading').textContent='研究光路全景';el('intro').textContent='樣品 A 顯示 BGA169 球陣。切俯視，沿藍線看 C6 正投影，再順金線找 −30° 的 K3_N2。逐件架設時用霧面靶代替球陣，先確認焦點與尺度。';return;
    }
    for(const [title,copy,fold] of [['動手做',l.action,false],['怎麼判讀',l.check,false],['為什麼這樣擺',l.why,true],['結果不同時怎麼查',l.fix,true]]){
      const row=document.createElement(fold?'details':'section'),h=document.createElement(fold?'summary':'h3'),p=document.createElement('p');
      h.textContent=title;p.textContent=copy;row.append(h,p);el('instructions').append(row);
    }
  }
  function goLesson(i){
    const hash='#lesson-'+(i+1);
    if(location.hash===hash)openLinkedLesson(hash);
    else location.hash=hash;
  }
  function lesson(i){
    if(walk?.active){
      walk.close();document.body.classList.remove('walk-active');
      el('dims').checked=priorDims;layers();
      if(/^#walk-[1-7]$/.test(location.hash))history.replaceState(null,'',location.href.split('#')[0]);
    }
    step=i;activeView='iso';el('sceneTitle').textContent=names[i];el('count').textContent='第 '+(i+1)+' 堂 / 8';
    el('lesson-menu').value=String(i);
    showCopy();
    [...el('dots').children].forEach((d,k)=>d.classList.toggle('on',k<=i));
    [...el('chapters').children].forEach((b,k)=>{b.classList.toggle('active',k===step);if(k===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
    el('prev').disabled=i===0;el('next').textContent=i===7?'回到第一課 ↺':'下一課 →';
    el('preview')?.remove();if(i===7){const p=document.createElement('canvas');p.id='preview';p.width=480;p.height=20;p.style.cssText='display:block;width:calc(100% - 32px);height:20px;margin:0 16px 12px;border-radius:4px';p.setAttribute('aria-label','正弦條紋示意');el('hint').after(p)}
    toolsForStep();refresh(true);setView('iso');
  }
  function motion(){
    const active=measuringCard?cardPlaying:playing;
    el('motion').textContent=active?'暫停光線':'播放光線';
    el('motion').setAttribute('aria-pressed',String(active));bench?.setMoving(active);
  }
  lessons.forEach((l,k)=>{const b=btn('',()=>goLesson(k),el('chapters'));const n=document.createElement('span');n.textContent=String(k+1).padStart(2,'0');b.append(n,l.title);el('dots').append(document.createElement('i'))});
  el('prev').onclick=()=>goLesson(Math.max(0,step-1));el('next').onclick=()=>goLesson((step+1)%8);
  lessons.forEach((l,i)=>el('lesson-menu').add(new Option((i+1)+'　'+l.title,i)));
  el('lesson-menu').add(new Option('七步 3D 架設導覽','walk'));
  el('lesson-menu').onchange=e=>{if(e.target.value==='walk')location.hash='walk-1';else goLesson(Number(e.target.value));};
  el('assembly-step').onchange=e=>setAssembly(e.target.value==='overview'?undefined:e.target.value);
  el('route-picker').onclick=e=>{
    const route=e.target.dataset.route;if(!route||configs[0].route===route)return;
    location.hash=route==='research'?'research-assembly':'bench-assembly';
  };
  el('assembly-start').onclick=()=>setAssembly(assemblySequence()[0].id);
  el('assembly-overview').onclick=()=>setAssembly(undefined);
  el('assembly-prev').onclick=()=>setAssembly(assemblySequence()[assemblyPosition()-1].id);
  el('assembly-next').onclick=()=>setAssembly(assemblySequence()[assemblyPosition()+1].id);
  el('motion').onclick=()=>{if(measuringCard)cardPlaying=!cardPlaying;else playing=!playing;motion()};el('views').onclick=e=>{if(e.target.dataset.view)setView(e.target.dataset.view)};
  el('reset').onclick=()=>setView('iso');el('plus').onclick=()=>bench?.scale(1.18);el('minus').onclick=()=>bench?.scale(1/1.18);
  function layers(){bench?.layers(el('labels').checked,el('dims').checked)}el('labels').onchange=layers;el('dims').onchange=layers;
  window.benchProjection.bind(configs[4],updateSlider);
  const stationPicker=document.createElement('div');
  stationPicker.className='station-picker';
  const stationTitle=document.createElement('b');
  stationTitle.textContent='移到站位';
  stationPicker.append(stationTitle);
  for(const [i,s] of directStations.entries()){
    const row=el('direct-card-stations').insertRow();
    const cell=row.insertCell();
    const b=btn(s.name+' '+s.z,()=>{
      if(step===2){configs[2].value=s.z;configs[2].cardTilt=Boolean(s.tilted);toolsForStep()}
      else configs[0].cardIndex=i;
      refresh(false);
    },cell);
    btn(s.z+' mm'+(s.tilted?' · 轉 24°':''),()=>b.click(),stationPicker);
    b.setAttribute('aria-label',s.name+'，出口後 '+s.z+' mm，'+directCard({cardIndex:i}).plane);
    const estimate=document.createElement('small');estimate.textContent=directCard({cardIndex:i}).size;cell.append(estimate);
    window.whiteCardLab.addRow(row,i);
  }
  window.whiteCardLab.update();
  const workspace=el('projection-lab');
  const menus=document.querySelectorAll('.dropdown');
  const expandButton=el('expand-model');
  function expandModel(expanded){
    document.body.classList.toggle('expanded',expanded);
    const title=expanded?'還原檢視':'放大檢視';
    expandButton.setAttribute('aria-pressed',String(expanded));
    expandButton.title=title;
    expandButton.setAttribute('aria-label',title);
    for(const sibling of document.querySelectorAll('.site-head, main > :not(.workspace), .workspace > aside')){
      sibling.inert=expanded;
    }
    expandButton.focus({preventScroll:true});
  }
  expandButton.onclick=()=>expandModel(!document.body.classList.contains('expanded'));
  function closeMenus(except){
    for(const menu of menus)if(menu!==except)menu.open=false;
  }
  document.addEventListener('click',event=>{
    const item=event.target.closest('a,button');
    const menu=event.target.closest('.dropdown');
    closeMenus(item?null:menu);
    if(menu&&item)menu.querySelector('summary').focus({preventScroll:true});
    if(item?.hash && item.hash===location.hash && item.pathname===location.pathname){
      event.preventDefault();
      openLinkedLesson(item.hash);
    }
  });
  document.addEventListener('focusin',event=>closeMenus(event.target.closest('.dropdown')));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'){
      document.querySelector('.dropdown[open] summary')?.focus();
      closeMenus();
      if(document.body.classList.contains('expanded'))expandModel(false);
      return;
    }
    if(workspace.hidden||!walk.active||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||
      event.target.closest('input,select,textarea,summary,[contenteditable],#stage,.dropdown'))return;
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
      event.preventDefault();
      el(event.key==='ArrowRight'?'walk-next':'walk-prev').click();
    }
  });
  walk=window.mountWalkLab((cfg,title,reset,index)=>{
    el('sceneTitle').textContent=title;
    const keys=document.querySelectorAll('.legend span');
    const colors=['#079975','#2675e4','#cc7415'];
    keys.forEach((key,i)=>{
      const firstStep=[0,3,5][i];
      key.hidden=(index!==0&&index<firstStep)||(index===3&&!cfg.on&&i===1);
      key.firstElementChild.style.background=colors[i];
      key.lastChild.textContent=['照明','投影','收像'][i];
    });
    el('motion').hidden=!!(cfg.walkAxes||cfg.walkCard);
    el('dims').parentElement.hidden=!!cfg.walkAxes;
    bench?.configure(0,cfg,false);
    if(reset)setView(cfg.walkAxes?'top':'iso');
  });
  const linkedLessons={'#projection-lab':4,'#illumination-lab':1,'#direct-card':2,'#manual-spot':2,'#card-coverage':2,'#card-photo':2,'#bench-assembly':0,'#research-assembly':0,'#dmd-orders':3,'#dmd-angle-3d':3};
  const toolSections={
    '#horizontal-layout':'horizontal-layout',
    '#dmd-diffraction':'dmd-diffraction','#dmd-a1':'dmd-diffraction','#dmd-angle-comparison':'dmd-diffraction',
    '#inspection':'inspection','#projection-compare':'inspection','#projection-guide':'inspection'
  };
  function showPage(mode,section){
    if(document.body.classList.contains('expanded'))expandModel(false);
    document.body.dataset.mode=mode;
    for(const link of document.querySelectorAll('[data-mode]')){
      const active=link.dataset.mode===mode;
      (link.querySelector('summary')||link).toggleAttribute('data-active',active);
    }
    workspace.hidden=!!section;
    for(const id of new Set(Object.values(toolSections)))el(id).hidden=id!==section;
    el('guide-progress').hidden=mode!=='walk';
    document.querySelector('.course-bar').hidden=!!section||mode==='walk';
    if(mode!=='walk'){
      el('motion').hidden=false;
      el('dims').parentElement.hidden=false;
    }
  }
  function resetPosition(hash){
    const target=['#manual-spot','#card-coverage','#card-photo','#dmd-a1','#projection-compare','#projection-guide'].includes(hash)?el(hash.slice(1)):null;
    if(hash.startsWith('#projection-'))el('projection-compare').open=!!target;
    if(target)target.scrollIntoView({block:'start'});
    else window.scrollTo({top:0,behavior:'instant'});
    const active=el('guide-progress').querySelector('[aria-current]');
    if(active&&!el('guide-progress').hidden){
      const rail=el('guide-progress');
      rail.scrollTo({left:active.offsetLeft-rail.offsetLeft-(rail.clientWidth-active.offsetWidth)/2,behavior:'instant'});
    }
  }
  function openLinkedLesson(hash){
    const section=toolSections[hash];
    if(section){
      showPage('tools',section);
      resetPosition(hash);
      return;
    }
    const selected=/^#lesson-([1-8])$/.exec(hash);
    const match=/^#walk-([1-7])$/.exec(hash);
    if(match||(!selected&&linkedLessons[hash]===undefined)){
      const fromPlan=!el('horizontal-layout').hidden;
      showPage('walk');
      if(!walk.active){
        priorDims=el('dims').checked;el('dims').checked=false;layers();
        measuringCard=false;motion();el('lesson-menu').value='walk';document.body.classList.add('walk-active');
      }
      const guideStep=Number(match?.[1]||1);
      walk.open(guideStep-1);
      if(fromPlan&&(guideStep===2||guideStep===3))setView('top');
      resetPosition(hash);
      return;
    }
    const assembly=hash==='#research-assembly'||hash==='#bench-assembly';
    if(assembly){
      configs[0].route=hash==='#research-assembly'?'research':'bench';
      configs[0].assembly=assemblySequence()[0].id;configs[0].on=true;configs[0].cardIndex=0;
    }else if(selected?.[1]==='1'){
      configs[0].route='bench';configs[0].assembly=undefined;
    }
    showPage(assembly?'assembly':selected?'lessons':'tools');
    lesson(selected?Number(selected[1])-1:linkedLessons[hash]);
    if(hash==='#dmd-orders'||hash==='#dmd-angle-3d')setView(hash==='#dmd-orders'?'orders':'top');
    resetPosition(hash);
  }
  window.addEventListener('dmd-angle-change',()=>{
    if(step===3&&!walk.active){toolsForStep();refresh(false);}
  });
  window.addEventListener('hashchange',()=>openLinkedLesson(location.hash));

  const mobile=matchMedia('(max-width:900px)');
  function placeObservation(){
    const fig=el('assembly-observe');
    if(mobile.matches)el('hint').before(fig);else el('instructions').before(fig);
    el('measurements').append(el('manual-spot-home'),el('coverage-home'),el('direct-card-guide'));
  }
  placeObservation();
  openLinkedLesson(location.hash);
  motion();layers();
  mobile.addEventListener('change',placeObservation);
  window.mountBenchInspection((id,settings)=>{
    const inLesson=id==='dmd'||id==='camera';
    const dest=inLesson?(id==='dmd'?'#lesson-3':'#lesson-6'):'#bench-assembly';
    history.pushState(null,'',dest);
    showPage(inLesson?'lessons':'assembly');
    if(id==='dmd'){
      configs[2].value=directDistance;configs[2].cardTilt=true;lesson(2);setView('side');
    }else if(id==='camera'){
      configs[5].tilt=settings.tilt;
      lesson(5);setView('top');
    }else{
      configs[0].route='bench';lesson(0);
      if(id==='l1'||id==='l2')configs[0].external=true;
      const stage={on:'dmd',orders:'projection',sample:'target',ttl:'receiver'}[id]||id;
      setAssembly(stage);
      if(id==='on')configs[0].on=settings.on;
      if(id==='l1')configs[0].cardIndex=settings.waist;
      toolsForStep();refresh(false);setView(id==='orders'?'orders':id==='dmd'?'chip':'side');
    }
    resetPosition(dest);
  });
})();
