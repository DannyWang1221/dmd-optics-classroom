(() => {
  'use strict';
  const stages = [
    {id:'led', title:'裸 LED → 白卡', caption:'理想朗伯點源的白卡照度。虛線是 50% 核心邊界。',
      plane:'白卡垂直照明軸，距離從 LED 發光面沿軸量到卡面。若黑筒已裝好，台上直接從 ACL 後的站位開始。',
      action:'固定低電流，放同面刻度並拍亮、暗各一張。再移卡，看中心位置與斑徑怎麼改變。實物封裝與角度分布會改變讀值。'},
    {id:'acl', title:'ACL 後 → A 段白卡', caption:'芯部和光暈只示意形狀，灰色刻線供在台上對照。',
      plane:'ACL 收集 LED 的一部分光。發光面靠近焦點時，光束出來可接近準直。磨砂面、有限晶粒與鏡筒孔徑會一起改變束寬。',
      measure:'ACL 名目焦距 20.1 mm 從主面量。依裝向，發光面到平磨砂面約 12 mm 可作初估。若晶粒有效全寬取 1.5 mm、正好在焦點，忽略磨砂與截光，離後主面 150 mm 處的光束幾何全寬比鏡上亮區多約 11.2 mm。此算例描述光束邊界，實機 W50／W10 仍待量。',
      action:'保留原裝，卡面正對光軸，從筒出口起量近、中、遠三站，分別記 50% 核心及 10% 光暈的寬×高。光斑兩站相近時再掃中間，排除剛好橫跨束腰。'},
    {id:'l1', title:'L1 後 → B 段白卡', caption:'理想正透鏡示意。白卡位置切換可比較束腰前、束腰處與束腰後。',
      plane:'先假設 ACL 出光近似平行、L1 是正透鏡。白卡從 L1 出光面往原 L2 位置移，可能看到光斑先縮，越過中間像後再變寬。',
      measure:'教學假設 L1 焦距 20 mm，平行輸入的束腰在 L1 後主面約 20 mm。實鏡焦距、入射光是否準直、腰部實測斑寬均待量。',
      action:'若架上本來有兩片鏡，先標記原位，避免一開始就改動。用 B 段白卡從前往後找最窄處，寫下鏡框到卡面的物理距離。再查是否看到晶粒像或截邊。'},
    {id:'l2', title:'L2 後 → C 段白卡', caption:'理想雙正鏡擴束的輸出。圖中的核心與光暈為示意。',
      plane:'在這個例子裡，中間像落在 L2 前焦面，L2 把重新散開的光調回近似準直。',
      measure:'教學假設 f₁＝20 mm、f₂＝36 mm，薄鏡主面間距 56 mm，光束直徑比約 1.8。兩片實鏡的焦距、間距、出口斑徑及用途仍待量。',
      action:'在 C1、C 中、C2 測斑徑並找截光。決定是否保留雙鏡時，用同一 LED 電流、曝光和圖樣，和 ACL 直打比較 DMD 四角、投影入口及霧面靶調變。'},
    {id:'dmd', title:'DMD 預定面 → 看覆蓋', caption:'綠橢圓表示斜照足跡。白框是名目中央 4×4 所需照明的範圍。',
      plane:'把卡放在微鏡陣列預定位置，卡面保持直立並對齊晶片。水平圓束斜入射，足跡在晶片面上向左右拉長。',
      measure:'24° 時沿入射方向約拉長 1／cos 24°＝1.095 倍。照明至少蓋過置中的 1.80 × 1.80 mm 外包框（1×、0.50 mm 球距及 0.30 mm 球徑估算）。若以圓形均勻核心包住四角，至少 Ø2.55 mm，實際還要留對心餘裕。',
      action:'在卡上畫 1.80 mm 方框，調光束中心到框中心，查四角有沒有低光或鏡框陰影。量完取走卡，保留支架座標後裝回 DMD。'},
    {id:'on', title:'投影鏡前｜ON 光有進鏡頭嗎？', caption:'想像從 DMD 朝鏡座看。虛線圓標出要接光的開口；切換全 ON／全 OFF，看亮區是否落在圈內。',
      plane:'這是光從 DMD 反射後、進入投影鏡前的位置。「DMD 後」指光路的下一段。把白卡暫放在鏡座迎光的一側，標出鏡框中心與開口。全 ON 時圈內應亮，全 OFF 時應明顯變暗。這站查收光方向。',
      measure:'假設淨入口 Ø45.72 mm、距 DMD 200 mm 且對心，從中央 4×4 最遠角點算，約可容下相對投影軸 ≤6.16° 的光線。這是例題。實際入瞳位置、淨口徑、照明角分布與耦光比例仍待量。',
      action:'若 OFF 也亮，逐段檢查封裝窗反光和雜散光。若近軸 ON 光進不去，先查指定入射角落、24°、鏡框和投影鏡口徑。'},
    {id:'orders', title:'鏡後約一個焦距｜光往哪些方向走？', caption:'理想單色示意。受照的多片微鏡共同形成亮點。每個點代表一個出射方向，十字是晶片法線。',
      plane:'裝上投影鏡並設全 ON。沿光走的方向，從後主面往樣品量一個焦距，就是後焦面；100 mm 示範鏡約在鏡後 100 mm。沿同一方向進鏡的平行光會聚在同一位置，不同方向各有落點。規則排列的微鏡像二維光柵，讓一些方向的光互相加強；這些方向在卡上的亮斑稱為繞射級斑。',
      measure:'在 450 nm 理想準直、名目 100 mm 鏡的例子，(5,5) 離法線約 0.81°，後焦面離中心約 1.42 mm。有限 LED 與實際鏡頭會使級斑展寬、重合或被擋，亮度和尺寸待量。',
      action:'想診斷方向分布時，在鏡後約一個焦距放白卡，前後小移找級斑。LED 若只見重疊的亮團，也可記錄。看投影圖樣時，改到樣品成像面找十字。'},
    {id:'sample', title:'樣品 A 的位置｜圖樣有成像嗎？', caption:'霧面靶和金屬的對比示意。金屬亮點位置只用來說明可能出現的情況。',
      plane:'換成十字或條紋。100 mm 單鏡在 1× 初擺時，從後主面往前沿光路約 200 mm 放霧面靶。鏡頭把同一個 DMD 位置發出的多個方向的光重新聚在對應像點；移靶找線緣最清楚處。霧面靶向多方向散射；金屬表面另有集中的鏡面反光。',
      measure:'單鏡 1× 時，200 個 DMD 像素約 1.512 mm，P32 條紋週期約 0.242 mm。用同平面刻度核對倍率，再量中心與四角的條紋對比。',
      action:'先拍霧面靶查焦點、亮度、裁切，並固定曝光。換金屬後查飽和與暗區的有效調變。保持樣品表面原樣。'},
    {id:'ttl', title:'樣品返回 → TTL180-A 入口', caption:'圓框代表有效入瞳。光分布依角度、材質及口徑而變。',
      plane:'這一段像普通相機拍照。亮在樣品上的條紋由相機鏡頭收進來。霧面靶容易從 −30° 看見；平坦鏡面在正投影下把主要反射送回投影方向，球面則可能把某些部位的亮點送進接收鏡。',
      measure:'本段以 TTL 有效入瞳、照明量及樣品散射來決定訊號，單一白卡斑徑無法代表接收成像。能否看得到以相機的原始亮度、暗區調變與飽和比例確認。',
      action:'先用霧面靶和相機即時畫面確認對心、曝光和遮擋。換金屬後保持同設定位比較。沿路放白卡可查遮擋，卡會散射並中斷原光路，拍攝時取走。'},
    {id:'camera', title:'TTL180-A 後 → 相機感測面', caption:'固定中央焦點後的趨勢示意。比較兩種感測面時，看條紋兩側是否同時清楚。',
      plane:'相機與 TTL 整組沿 −30° 對著樣品。沙姆調整另外改變接收鏡和感測面的相對角，讓平靶的近、遠兩側同時接近焦面。',
      measure:'0.65×、30° 物面傾角的薄鏡初估為 arctan(0.65 tan 30°) ≈ 20.6°。這是感測面相對鏡頭的角度大小。實際轉向、最佳角與倍率靠霧面靶掃焦量；主線硬體另有沙姆要求。',
      action:'先保持接收鏡與感測面平行、整組 −30°。TTL 後側基準面到相機法蘭可從約 233 mm 初擺。若有獨立傾斜機構，再比較靶面近端、中心與遠端，每次微調相對角後重找中央焦，取兩側都清楚的位置並重做標定。只有整組轉座時，先以中央 4×4 做架機診斷。'},
  ];

  window.mountBenchInspection = function mountBenchInspection(locate){
    const el=id=>document.getElementById(id);
    const station=el('inspection-station'), canvas=el('inspection-image'),g=canvas.getContext('2d');
    const cx=canvas.width/2,cy=146;
    for(const item of stages){
      const option=document.createElement('option');option.value=item.id;option.textContent=item.title;station.append(option);
    }

    function beam(x,y,rx,ry,color=[101,190,255]){
      const [r,gc,b]=color;
      g.save();g.translate(x,y);g.scale(rx,ry);
      const profile=g.createRadialGradient(0,0,0,0,0,1);
      profile.addColorStop(0,`rgba(${r},${gc},${b},.97)`);
      profile.addColorStop(.64,`rgba(${r},${gc},${b},.48)`);
      profile.addColorStop(1,`rgba(${r},${gc},${b},0)`);
      g.fillStyle=profile;g.fillRect(-1,-1,2,2);g.restore();
    }
    function outline(x,y,rx,ry){
      g.save();g.setLineDash([7,5]);g.strokeStyle='#d9e8e1';
      g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.stroke();g.restore();
    }
    function text(value,x,y){g.fillStyle='#e3ede9';g.fillText(value,x,y)}
    function target(metal,blur){
      g.fillStyle='#536564';g.fillRect(115,67,330,154);
      for(let i=0;i<11;i++){
        g.filter=blur?`blur(${Math.abs(i-5)*.65}px)`:'none';
        g.fillStyle=metal?'#426d87':'#91d7fb';
        g.fillRect(129+28*i,73,metal?7:11,142);
      }
      g.filter='none';
      if(metal){beam(363,126,56,43,[255,239,188]);beam(216,170,28,37,[245,251,255])}
    }

    function draw(id,distance,width,metal){
      g.clearRect(0,0,canvas.width,canvas.height);
      g.fillStyle='#152c34';g.fillRect(0,0,canvas.width,canvas.height);
      g.strokeStyle='#31505a';g.beginPath();g.moveTo(45,cy);g.lineTo(515,cy);g.moveTo(cx,20);g.lineTo(cx,265);g.stroke();
      g.font='16px "Microsoft JhengHei", sans-serif';
      g.textAlign='center';
      if(id==='led'){
        const unitsPerMm=1.16,halfWidth=width*unitsPerMm/2;
        // Point Lambertian source on a normal card: E(r)/E(0)=(1+(r/z)^2)^-2.
        const edge=Math.hypot(cx,canvas.height-cy);
        const radial=g.createRadialGradient(cx,cy,0,cx,cy,edge);
        const stops=Array.from({length:25},(_,i)=>i/24);
        stops.push(halfWidth/edge);
        for(const fraction of stops.sort((p,q)=>p-q)){
          const rho=edge*fraction/unitsPerMm;
          radial.addColorStop(fraction,`rgba(102,197,255,${(1+(rho/distance)**2)**-2})`);
        }
        g.fillStyle=radial;g.fillRect(0,0,canvas.width,canvas.height);
        outline(cx,cy,halfWidth,halfWidth);
        g.strokeStyle='#d9e8e1';g.lineWidth=2;g.beginPath();g.moveTo(45,277);g.lineTo(45+50*unitsPerMm,277);g.stroke();g.lineWidth=1;
        text('50 mm',45+25*unitsPerMm,299);text('卡距 '+distance+' mm · 理想 W50 '+width.toFixed(1)+' mm',cx,282);
      }else if(id==='dmd'){
        beam(cx,cy,128,117,[125,234,176]);outline(cx,cy,101,92);
        g.strokeStyle='#f7f3d9';g.strokeRect(cx-54,cy-54,108,108);text('1.80 × 1.80 mm 名目範圍',cx,271);
      }else if(id==='on'){
        outline(cx,cy,88,88);
        if(el('inspection-on').value==='on')beam(cx,cy,89,78,[125,234,176]);
        else beam(cx+175,cy+28,68,55,[125,234,176]);
        text('投影鏡入口',cx,262);
      }else if(id==='orders'){
        g.strokeStyle='#688b96';g.beginPath();g.moveTo(cx-87,cy);g.lineTo(cx+87,cy);g.moveTo(cx,cy-84);g.lineTo(cx,cy+84);g.stroke();
        for(const [m,n] of [[4,5],[5,4],[5,5],[6,5],[5,6]]){
          const [u,v]=window.dmdDiffraction.orderPosition(m,n),x=cx+10*u,y=cy-10*v;
          beam(x,y,16,16,[141,207,255]);
          if(m===5&&n===5){g.fillStyle='#ffc36e';g.beginPath();g.arc(x,y,4,0,2*Math.PI);g.fill();text('(5,5)',x+22,y-14);}
        }
        text('名目後焦面',cx,270);
      }else if(id==='sample'||id==='camera'){
        target(metal,id==='camera'&&el('inspection-tilt').value==='parallel');
        text(id==='sample'?'樣品成像面':(el('inspection-tilt').value==='parallel'?'感測面平行 · 檢查兩側離焦':'獨立沙姆 · 理想焦面匹配'),cx,263);
      }else if(id==='ttl'){
        outline(cx,cy,90,90);
        if(metal){beam(cx+39,cy-24,70,64,[255,216,129]);beam(cx-128,cy+13,35,27,[255,216,129])}
        else beam(cx,cy,110,106,[255,216,129]);
        text('TTL 有效入瞳',cx,270);
      }else{
        const size=id==='acl'?88:id==='l2'?130:{near:80,waist:28,far:102}[el('inspection-waist').value];
        beam(cx,cy,size,size*.89);outline(cx,cy,size*.64,size*.89*.64);
        text(id==='acl'?'A 段':id==='l1'?'B 段 · 束腰前後':'C 段 · 擴束示例',cx,270);
      }
    }

    function render(){
      const index=station.selectedIndex,item=stages[index];
      const distance=Number(el('inspection-distance').value);
      const width=2*distance*Math.sqrt(Math.SQRT2-1);
      const metal=el('inspection-material').value==='metal';
      el('inspection-prev').disabled=index===0;el('inspection-next').disabled=index===stages.length-1;
      const settings={led:item.id==='led',l1:item.id==='l1',on:item.id==='on',material:['sample','ttl','camera'].includes(item.id),tilt:item.id==='camera'};
      Object.entries(settings).forEach(([key,visible])=>{el('inspection-'+key+'-setting').hidden=!visible});
      el('inspection-plane').textContent=item.plane;
      el('inspection-diffraction').hidden=item.id!=='orders'&&item.id!=='on';
      el('inspection-measure').textContent=item.id==='led'?`卡距 ${distance} mm 時，理想朗伯點源照度半高全寬約 ${width.toFixed(1)} mm。以白卡正對光束、均勻反射且相機反應線性為條件。實機中心亮度、光暈與斑徑待量。`:item.measure;
      el('inspection-action').textContent=item.action;
      el('inspection-caption').textContent=item.caption;canvas.setAttribute('aria-label',item.caption);
      draw(item.id,distance,width,metal);
    }
    el('inspection-prev').onclick=()=>{station.selectedIndex--;render()};
    el('inspection-next').onclick=()=>{station.selectedIndex++;render()};
    el('inspection-locate').onclick=()=>locate(station.value,{
      on:el('inspection-on').value==='on',tilt:el('inspection-tilt').value==='tilted',
      waist:el('inspection-waist').selectedIndex,
    });
    el('inspection').addEventListener('input',render);
    el('inspection').addEventListener('change',render);
    render();
  };
})();
