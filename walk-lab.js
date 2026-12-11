// Seven-step first-image lesson. All spot examples here are synthetic and independent
// of the photo reader and its persistent station measurements.
window.mountWalkLab = function mountWalkLab(showScene) {
  'use strict';
  const by=id=>document.getElementById('walk-'+id);
  document.querySelector('.workspace').append(by('template').content.cloneNode(true));
  const panel=by('panel'), image=by('image'), cards=by('cards');
  const stations=window.assemblyGuide.directStations;
  const steps=[
    ['定出三條光軸','先關光，立好霧面靶。用膠帶標出靶心和 DMD 中心，再沿圖中的三條線標記方向。',
     '從桌面量到靶心，記為 H。把 LED 出口、DMD 中心與各鏡頭中心調到同一高度。',
     '俯視對照','照明角從晶片法線量。投影與接收角從靶面法線量，兩條軸交在靶心。',
     '切到「只看基準線」核對角度，再用側視檢查高度。依封裝 A1 辨認指定入射側，必要時繞晶片法線轉約 45°，讓入射對角水平。'],
    ['看三站光斑，調整準直','DC40 從低電流開始。固定 LED 和 ACL，讓白卡正對光束，卡心保持在 H。點選下方白卡，比較三站。',
     '從黑筒出口沿照明軸量 30、70、110 mm。每站重放三次。用 SM1V05 微調 LED 與 ACL 的間距，名目焦距 20.1 mm。',
     '三站白卡 · 同尺度示例','',''],
    ['轉動白卡，檢查四角','先量正對光束的亮斑。固定卡心，把直立白卡轉 24°，讓卡面平行於預定晶片面。',
     '出口到卡心固定 110 mm。尺貼卡面量。1× 首拍的中央 4×4 圖樣區約 1.80 × 1.80 mm。',
     '晶片面的光斑','正對卡的圓斑轉到晶片面後，橫寬約乘 1.095，高度相同。確認四角都在可用亮區內。',
     '先查對心、遮擋與 ACL 鏡距，再查 ON 入口與靶面條紋。仍缺角才評估 L1、L2。邊界難辨時可用照片讀半峰寬。'],
    ['裝上 DMD，確認 ON 光','撤下白卡，換上直立的 DMD。沿指定對角入射，在投影鏡預定位置放卡，切換全 ON 和全 OFF。',
     '沿 24° 入射軸，黑筒出口到晶片中心先取 110 mm。沿晶片法線，往投影鏡約 200 mm 處放卡。',
     '投影鏡入口 · 金圈為開口','保持卡位與曝光固定。全 ON 時亮區進開口，全 OFF 時同一區域明顯變暗。',
     '兩態都暗，查入射側、晶片中心和鏡框。兩態都亮，查顯示狀態、窗片反光和漏光。'],
    ['裝上投影鏡，找清楚的十字','讓 100 mm 投影鏡對準 ON 光。顯示十字，前後移動白卡，在線緣最清楚的位置放霧面靶。',
     '微鏡面到前主面約 200 mm，後主面到靶面約 200 mm。這是 1× 初擺值，實鏡須換算機械基準後微調。',
     '白卡上的十字','換成雙線，用同面尺核對倍率。兩線中心相隔 200 個微鏡節距時，1× 的線距應為 1.512 mm。',
     '十字清楚但倍率不對，移鏡再找焦。確認投影方向，讓條紋相位梯度沿投影與接收的基線。'],
    ['接上相機，對焦刻度','讓 TTL180-A 的 ∞ 端朝靶。鏡頭與相機一起沿 −30° 接收軸對準靶心，先看實體刻度。',
     '0.65×、感測面與鏡頭平行時，後側 WD 基準端面至 C 接口法蘭先取 233 mm。靶心至前主面約 456.9 mm。',
     '相機看到的刻度與十字','中央、近側、遠側刻度都要清楚。再量水平與垂直方向每毫米有多少像素。',
     '刻度清楚、條紋糊，查投影焦點。刻度只有一側清楚，查靶面方向、景深與感測面傾斜。對焦後記下靶面到鏡框的距離。'],
    ['鎖定光路，驗證四相','固定投影和相機，依序投四張條紋。等相機最後一列曝光完再換相，拍完重做一組。',
     '以霧面靶為 Z＝0，沿樣品法線移到已知高度。各高度都檢查中心與四角，另留一個高度驗證。',
     '相機看到的相移條紋','切相時只有亮暗帶平移。確認四張均無飽和、無逐列條帶，重拍可得到相同的明暗變化。',
     '飽和就降曝光，重拍整組。條帶先查切相時序。用獨立高度檢查符號、整週和殘差後，再換金屬樣品。']
  ];
  // x is centre offset from the same card fiducial, measured across the beam.
  // Widths describe the Gaussian teaching profile at half its own peak (mm).
  const cases=[
    {name:'斑心一路偏移',x:[0,3,6],w:[12,12,12],h:[10,10,10],
     read:'斑心從 0 移到 +6 mm，核心寬高相同。先調對心。',fix:'確認三站卡心都在參考軸上。近站若偏，平移光源座讓斑心對上卡心。再看遠站，微調整組指向，回查近站。若三站都等量偏同側，先查整組平移。'},
    {name:'斑心穩定，光斑展寬',x:[0,0,0],w:[10,14,18],h:[8,11,14],
     read:'三站都居中，W50 從 10 增至 18 mm，H50 也變大。先查鏡框，再試調 ACL 鏡距。',fix:'記下原位，小轉 SM1V05 一次，鎖回重測。比較展寬、四角與 ON 入口收光；若惡化就退回。有限晶粒與磨砂也會展寬，三張卡無法指定唯一旋轉方向。'},
    {name:'斑心穩定，先縮後展',x:[0,0,0],w:[16,10,16],h:[12,8,12],
     read:'近、遠站等寬，但中站比較窄。這段可能跨過束腰。',fix:'在中站前後加測，確認最窄區。需要較平穩的輸出時小調 ACL 鏡距，重新比較三站，並查晶片四角。'},
    {name:'差異接近重放波動',x:[0,.1,0],w:[12,12.2,12.1],h:[10,10.1,10],
     read:'假設本站重放三次的寬度範圍約 0.4 mm，站間最大寬度差只有 0.2 mm。此段無法分辨擴縮。',fix:'先保留鏡距，驗晶片四角與 ON 入口。若必須分辨更小差異，拉開站距並重放；實台要用自己的重放波動。'}
  ];
  const settings={example:0,station:0,tilted:true,on:true,focus:1,phase:0};
  let current=-1, axesOnly=false;
  const axisButton=document.getElementById('axis-preview');
  axisButton.onclick=()=>{
    axesOnly=!axesOnly;
    render(true);
  };
  const signed=x=>(x>0?'+':'')+x;
  const g=image.getContext('2d'),w=image.width,h=image.height;
  function line(ctx,x,y,u,v,color,width=1){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function cross(ctx,x,y,r,color,width=1){
    line(ctx,x-r,y,x+r,y,color,width);line(ctx,x,y-r,x,y+r,color,width);
  }
  function glow(ctx,x,y,wx,hy){
    // wx and hy are FULL widths at half maximum. At normalised radius 1 the intensity is 0.5.
    ctx.save();ctx.translate(x,y);ctx.scale(wx/2,hy/2);
    const gradient=ctx.createRadialGradient(0,0,0,0,0,3);
    for(let i=0;i<=24;i++){const r=i/8;gradient.addColorStop(r/3,'rgba(172,221,254,'+Math.pow(.5,r*r)+')');}
    ctx.fillStyle=gradient;ctx.fillRect(-3,-3,6,6);ctx.restore();
  }
  function drawCard(cv,i){
    const ctx=cv.getContext('2d'),c=cases[settings.example],k=cv.width/40,cx=cv.width/2,cy=cv.height/2,x=cx+k*c.x[i];
    ctx.fillStyle='#142c34';ctx.fillRect(0,0,cv.width,cv.height);
    glow(ctx,x,cy,k*c.w[i],k*c.h[i]);
    ctx.setLineDash([4,4]);cross(ctx,cx,cy,cv.height*.43,'#c5dbc9');ctx.setLineDash([]);
    const half=k*c.w[i]/2;
    line(ctx,x-half,cy,x+half,cy,'#ffd180',2);
    for(const sign of [-1,1])line(ctx,x+sign*half,cy-4,x+sign*half,cy+4,'#ffd180',2);
    ctx.beginPath();ctx.arc(x,cy,3,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
  }
  function option(label,items,value,change){
    const wrap=document.createElement('label'),sel=document.createElement('select');
    items.forEach((t,i)=>sel.add(new Option(t,String(i))));sel.value=String(value);
    sel.onchange=()=>{change(Number(sel.value));render(false);by('options').querySelector('select')?.focus({preventScroll:true});};
    wrap.append(label,sel);by('options').append(wrap);
    if(current<3)return;
    sel.className='sr-only';
    sel.tabIndex=-1;
    const choices=document.createElement('div');
    choices.className='option-buttons';
    choices.setAttribute('role','group');
    choices.setAttribute('aria-label',label);
    items.forEach((text,i)=>{
      const button=document.createElement('button');
      button.textContent=text;
      button.setAttribute('aria-pressed',String(i===value));
      button.onclick=()=>{
        change(i);render(false);
        by('options').querySelectorAll('button')[i].focus({preventScroll:true});
      };
      choices.append(button);
    });
    by('options').append(choices);
  }
  const cardButtons=stations.slice(0,3).map((station,i)=>{
    const b=document.createElement('button'),title=document.createElement('strong'),cv=document.createElement('canvas');
    const offset=document.createElement('span'),width=document.createElement('span'),height=document.createElement('span');
    title.textContent=station.z+' mm';cv.width=200;cv.height=136;cv.setAttribute('aria-hidden','true');
    b.type='button';b.append(title,cv,offset,width,height);cards.append(b);
    b.onclick=()=>{settings.station=i;render(false);};
    return {b,cv,offset,width,height};
  });
  function scene(){
    const cfg={route:'bench',roi:4,on:true,external:false,cardIndex:0};
    switch(current){
      case 0:return {...cfg,walkAxes:axesOnly};
      case 1:{
        const i=settings.station,c=cases[settings.example];
        return {...cfg,walkCard:{z:stations[i].z,x:c.x[i],width:c.w[i],canvas:cardButtons[i].cv}};
      }
      case 2:return {...cfg,assembly:'acl',cardIndex:settings.tilted?3:2};
      case 3:return {...cfg,assembly:'dmd',on:settings.on};
      case 4:return {...cfg,assembly:'projection',cardIndex:settings.focus,walkImage:image};
      case 5:return {...cfg,assembly:'camera',walkCamera:true,walkImage:image};
      case 6:return {...cfg,assembly:'camera',walkPhase:settings.phase,walkImage:image};
    }
  }
  function drawAxes(){
    // Top view. The DMD normal points right, the target normal points left.
    const left=45, right=434, y=91;
    const blue='#2468db', green='#047e67', amber='#ad5d0b', ink='#1c3552';
    g.fillStyle='#f2f6fc';g.fillRect(0,0,w,h);
    g.fillStyle='#dce6f2';
    for(let i=10;i<w;i+=16)for(let j=10;j<h;j+=16)g.fillRect(i,j,1.5,1.5);
    function label(str,x,y,color,size=18){
      g.fillStyle=color;g.textAlign='center';g.font='600 '+size+'px "Microsoft JhengHei", sans-serif';g.fillText(str,x,y);
    }
    function arrow(x0,y0,x1,y1,color){
      const a=Math.atan2(y1-y0,x1-x0);
      line(g,x0,y0,x1,y1,color,3);
      const x=x0+(x1-x0)*.55,py=y0+(y1-y0)*.55;
      g.save();g.translate(x,py);g.rotate(a);g.fillStyle=color;
      g.beginPath();g.moveTo(7,0);g.lineTo(-6,-6);g.lineTo(-6,6);g.closePath();g.fill();g.restore();
    }
    const deg=Math.PI/180;
    arrow(left+142,y-142*Math.tan(24*deg),left,y,green);
    arrow(left,y,right,y,blue);
    arrow(right,y,right-130,y+130*Math.tan(30*deg),amber);
    for(const [x,start,end,color] of [[left,-24,0,green],[right,150,180,amber]]){
      g.beginPath();g.arc(x,y,54,start*deg,end*deg);g.strokeStyle=color;g.lineWidth=1.7;g.stroke();
      line(g,x,y-21,x,y+21,ink,5);
    }
    label('LED',213,32,green);label('24°',134,81,green,19);
    label('DMD',left,139,ink);label('投影 0°',259,78,blue,19);
    label('靶心',right,55,ink);label('−30°',345,121,amber,19);label('相機',270,172,amber);
  }
  function drawPreview(){
    if(current===0){drawAxes();return;}
    const x=w/2,y=h/2;
    g.fillStyle='#152e35';g.fillRect(0,0,w,h);
    if(current===5){
      g.fillStyle='#cbd7c8';g.fillRect(36,18,w-72,h-36);
      for(let j=-8;j<=8;j++)line(g,x+j*20,y+40,x+j*20,y+(j%2?30:23),'#374c47',2);
      cross(g,x,y,42,'#2e6497',5);
    }else if(current===3){
      if(settings.on)glow(g,x,y,64,52);
      g.strokeStyle='#ffc774';g.lineWidth=3;g.beginPath();g.arc(x,y,65,0,2*Math.PI);g.stroke();
    }else if(current===4){
      g.save();g.filter=settings.focus===1?'none':'blur(7px)';cross(g,x,y,60,'#c5ebff',8);g.restore();
    }else if(current===6){
      for(let u=0;u<w;u++){
        const v=Math.round(128+78*Math.cos(u*2*Math.PI/70+settings.phase*Math.PI/2));
        g.fillStyle='rgb('+v+','+v+','+v+')';g.fillRect(u,0,1,h);
      }
    }
  }
  function render(reset){
    const [title,action,measure,plane,reading,fix]=steps[current];
    by('title').textContent=title;by('action').textContent=action;by('measure').textContent=measure;
    by('plane').textContent=plane;by('count').textContent='步驟 '+(current+1)+' / '+steps.length;
    by('phase').textContent=['準備','照明','照明','投影','投影','收像','校正'][current];
    if(reset){
      by('trouble').open=false;
      by('form').open=false;
    }
    by('form').hidden=current!==1;
    axisButton.hidden=current!==0;
    axisButton.setAttribute('aria-pressed',String(axesOnly));
    axisButton.querySelector('span').textContent=axesOnly?'看完整光路':'只看基準線';
    document.getElementById('measure-label').textContent=current===0?'統一中心高度':'量測基準';
    const progress=document.getElementById('guide-progress');
    for(const [i,link] of Array.from(progress.children).entries()){
      link.classList.toggle('past',i<current);
      if(i===current)link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
      link.firstElementChild.textContent=i<current?'✓':String(i+1);
    }
    by('prev').disabled=current===0;by('next').textContent=current===6?'完成，前往自由組裝 →':'下一步 →';
    by('options').replaceChildren();image.hidden=current===1;cards.hidden=current!==1;
    by('observation').hidden=current===2;
    by('layout').hidden=current>2;
    by('diffraction').hidden=current!==3&&current!==4;
    by('real').hidden=current!==2;let note=reading,adjust=fix;
    const manual=by('manual-spot');
    manual.hidden=current!==1;
    if(current===1)window.manualSpot.show(manual,'direct');
    else window.manualSpot.home('direct',false);
    const coverage=by('coverage');
    coverage.hidden=current!==2;
    if(current===2){
      window.cardCoverage.place(coverage,turned=>{settings.tilted=turned;render(false);});
      window.cardCoverage.pose(settings.tilted);
    }else window.cardCoverage.home(false);
    if(current===1){
      option('比較情況',cases.map(c=>c.name),settings.example,i=>settings.example=i);
      const c=cases[settings.example];
      cardButtons.forEach(({b,cv,offset,width,height},i)=>{
        b.setAttribute('aria-pressed',String(i===settings.station));drawCard(cv,i);
        offset.textContent='斑心 '+signed(c.x[i])+' mm';width.textContent='W50 '+c.w[i]+' mm';height.textContent='H50 '+c.h[i]+' mm';
      });
      note=c.read+' 虛線是卡心，白點是斑心，金線是半峰寬 W50。';adjust=c.fix;
    }else{
      if(current===3)option('DMD 狀態',['全 ON','全 OFF'],settings.on?0:1,i=>settings.on=i===0);
      if(current===4)option('白卡位置（從 DMD 面量）',['367 mm','400 mm','433 mm'],settings.focus,i=>settings.focus=i);
      if(current===6)option('固定一相',['0°','90°','180°','270°'],settings.phase,i=>settings.phase=i);
      drawPreview();
      const selection=by('options').querySelector('select')?.selectedOptions[0].textContent;
      image.setAttribute('aria-label',plane+'。'+(selection||'')+'。'+reading);
    }
    by('reading').textContent=note;by('fix').textContent=adjust;
    const sceneNames=[axesOnly?'光軸基準':'完整光路預覽','三站白卡','晶片覆蓋','DMD 反射','十字成像','斜收對焦','相移條紋'];
    showScene(scene(),sceneNames[current],reset,current);
  }
  by('prev').onclick=()=>{if(current>0)location.hash='walk-'+current;};
  by('next').onclick=()=>{location.hash=current===6?'bench-assembly':'walk-'+(current+2);};
  panel.hidden=true;
  return {
    open(i){current=i;panel.hidden=false;render(true);},
    close(){current=-1;panel.hidden=true;axisButton.hidden=true;},
    get active(){return current>=0;}
  };
};
