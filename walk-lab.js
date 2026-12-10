// Seven-step first-image lesson. All spot examples here are synthetic and independent
// of the photo reader and its persistent station measurements.
window.mountWalkLab = function mountWalkLab(showScene) {
  'use strict';
  const by=id=>document.getElementById('walk-'+id);
  document.querySelector('.workspace').append(by('template').content.cloneNode(true));
  const panel=by('panel'), image=by('image'), cards=by('cards');
  const stations=window.assemblyGuide.directStations;
  const steps=[
    ['標靶心，定三條軸','關光。先放直立霧面靶，以靶心作原點。用膠帶和近、遠兩個中心記號標出各軸。',
     '桌面 → 靶心量高度 H。LED 出口、晶片中心、投影與接收鏡中心都取 H。俯視量三個角：投影 0° 與接收 −30° 從靶面法線量；照明 24° 從晶片法線量。',
     '霧面靶上的中心記號 · 關燈示意','俯視看投影線與接收線交在靶心。側視看照明軸是否與桌面平行。','先按封裝 A1 找原廠指定的入射方位。晶片面保持直立，若需要就繞晶片法線轉約 45°，使沿微鏡對角的入射方向水平。'],
    ['裝 LED 與 ACL，讀三站白卡','用 DC40 低電流點亮，固定 LED 黑筒。把白卡直立在鐵塊底座，十字中心設在高度 H。沿桌面畫好的照明線推底座，每站重放三次。',
     '從黑筒出光端面中心沿照明軸量 30、70、110 mm，卡心放在軸上，卡面正對光束。ACL 名目焦距為 20.1 mm。準直起點是晶粒發光面靠近前焦面，轉 SM1V05 調晶粒與 ACL 的間距。',
     '三站白卡 · 相同尺度的教學例，點卡沿桌面移動','',''],
    ['把白卡轉到晶片面，檢查覆蓋','先量正對卡，再在 110 mm 站讓卡心留在原位、卡面保持直立。讓底座在桌上轉 24°，使卡面與晶片面平行；在卡面標出中央圖樣區四角。',
     '黑筒出光端面中心 → 卡心均為 110 mm。尺與光斑在同一平面。1× 首拍的中央圖樣區約 1.80 × 1.80 mm。',
     '110 mm 白卡正面 · 金框為圖樣區，示意放大','切換卡的姿態。圓束以 24° 打在直立晶片面上，足跡沿水平方向約拉寬到 1.095 倍，高度不變。用實際圖樣區四角核對照明。',
     '白卡＋尺先看四角。邊界難讀或需要可重複的 50%、10% 寬度時再拍照。先排除對心、截光和 ACL 鏡距問題，再看 ON 入口及霧面靶結果決定是否試 L1／L2。'],
    ['換上 DMD，辨認進鏡的 ON 光','抽走晶片卡，讓晶片面維持直立、指定入射對角保持水平。保持 LED 亮，在預定投影入口用同一張白卡切換全 ON、全 OFF。',
     '黑筒出口 → 微鏡陣列中心沿 24° 入射軸先試 110 mm。觀察卡放在預定投影鏡開口，100 mm 單鏡 1× 時位置約在晶片沿 ON 軸前方 200 mm。',
     '預定投影入口的白卡 · 示意','保持卡位與曝光固定。ON 時看亮區有沒有進開口，OFF 時看同一開口有沒有明顯變暗。',
     '兩態都暗先查晶片中心、入射角落與鏡框；兩態都亮先查顯示狀態、窗片反光與直漏光。'],
    ['裝 100 mm 投影鏡，移卡找像面','讓鏡中心對準 ON 光，顯示十字。沿投影軸在像面前後移卡，找到線緣最清楚的位置，再把霧面靶放在這裡。',
     '微鏡面 → 前主面約 200 mm；後主面 → 霧面靶約 200 mm。兩段是薄鏡 1× 初擺值。換實鏡後，從已知機械基準量並微調。',
     '投影白卡 · 同一十字的線緣示意','像面處十字最清楚。換雙線，用靶上同面尺量線中心距；相隔 200 微鏡節距在 1× 時應為 1.512 mm。',
     '清楚但間距不對，移鏡後重新找像面。滾轉後用十字核對投影方向，實拍再讓條紋相位梯度沿桌面投影–接收基線方向。'],
    ['接 TTL 與相機，先看實體刻度','讓 TTL180-A 的 ∞ 端朝靶，沿 −30° 接收軸將整組對靶心。以實體刻度找焦，再比較投影線緣。',
     '平行鏡面與感測面、目標倍率 0.65× 時，後側 WD 基準端面 → C 接口法蘭先取約 233 mm。靶心 → 前主面約 456.9 mm；靶心到鏡框的距離在對焦後量。',
     '相機畫面 · 實體刻度與投影十字示意','中央、近側與遠側的刻度應在同一焦點可讀，再量兩方向 px/mm。',
     '刻度清楚但投影條紋糊，回查投影焦點。刻度也只有一側清楚，查靶面方向、景深及感測面相對鏡頭的傾斜。'],
    ['鎖定光路，用已知高度驗四相','鎖好兩臂，在霧面靶投同一組條紋。每一相等最後一列曝光完再切換，拍完重做一組。',
     '沿樣品法線量位移：霧面靶的參考平面 Z＝0 → 同一靶面的已知 Z。每一層都看中心與四角，另留一個高度供驗證。',
     '相機畫面 · 四張相移條紋示意','切相時亮暗帶平移，靶與相機保持固定。實拍要有可重複的亮暗起伏，且各相無飽和、無逐列條帶。',
     '飽和先降曝光並重拍整組；條帶先查持相時序。用獨立高度驗符號、整週與殘差後，再換金屬樣品。']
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
  let current=-1;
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
      case 0:return {...cfg,walkAxes:true};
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
  function drawPreview(){
    const x=w/2,y=h/2;
    g.fillStyle='#152e35';g.fillRect(0,0,w,h);
    if(current===0 || current===5){
      g.fillStyle='#cbd7c8';g.fillRect(36,18,w-72,h-36);
      for(let j=-8;j<=8;j++)line(g,x+j*20,y+40,x+j*20,y+(j%2?30:23),'#374c47',2);
      cross(g,x,y,42,current===0?'#384e49':'#2e6497',current===0?2:5);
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
    by('plane').textContent=plane;by('count').textContent='架設導覽　'+(current+1)+' / '+steps.length;
    by('prev').disabled=current===0;by('next').textContent=current===6?'完成 · 回到自由組裝':'下一步 →';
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
      note='虛線交點是卡心，白點是斑心；圖例示範向右偏。實台也要看斑心是否上下偏。金線長度是橫向半峰寬 W50；直向同樣量得 H50。'+c.read;adjust=c.fix;
    }else{
      if(current===3)option('DMD 狀態',['全 ON','全 OFF'],settings.on?0:1,i=>settings.on=i===0);
      if(current===4)option('白卡位置（從 DMD 面量）',['像面前 · 367 mm','名目像面 · 400 mm','像面後 · 433 mm'],settings.focus,i=>settings.focus=i);
      if(current===6)option('固定一相',['0°','90°','180°','270°'],settings.phase,i=>settings.phase=i);
      drawPreview();
      const selection=by('options').querySelector('select')?.selectedOptions[0].textContent;
      image.setAttribute('aria-label',plane+'。'+(selection||'')+'。'+reading);
    }
    by('reading').textContent=note;by('fix').textContent=adjust;
    showScene(scene(),title,reset);
  }
  by('prev').onclick=()=>{if(current>0)location.hash='walk-'+current;};
  by('next').onclick=()=>{location.hash=current===6?'bench-assembly':'walk-'+(current+2);};
  panel.hidden=true;
  return {
    open(i){current=i;panel.hidden=false;render(true);},
    close(){current=-1;panel.hidden=true;},
    get active(){return current>=0;}
  };
};
