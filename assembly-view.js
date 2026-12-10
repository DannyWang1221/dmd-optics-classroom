// Assembly observations are drawings of named planes, not irradiance predictions.
(() => {
  'use strict';
  const research = [
    ['source','照明入口','先標出晶片中心和指定入射對角。','用對準卡標記晶片預定位置。從光源側沿指定對角瞄向中心。','C6 處方的設計波長是 530 nm。實台照明的光譜、角度分布和入口耦合仍待確認。','卡上能同時標出入射中心和預定圖樣範圍。','有偏心時先平移光源座，再用近、遠兩站分辨位置與方向。'],
    ['chip','DMD 微鏡陣列','把對準卡換成 DMD。','辨認 DLP6500 的指定入射角落。從晶片法線量 24°，切全 ON／全 OFF，在第一鏡預定入口比較落點。','±12° 的微鏡傾角使 ON 的中央幾何反射沿晶片法線出光。','同一卡位下，ON 時入口亮，OFF 時主要反射離開。','先查指定對角、入射側和旋轉方向，再調鏡座。'],
    ['first','C6 第一組鏡','在 DMD 後裝第一組 Plössl。','沿正投影軸放兩顆 ACT508-250-A，曲面相對，組內留 2 mm。第一個玻璃頂點距 DMD 約 115.24 mm。','4f 的物面位於第一組的前焦面。近軸下，同一物點的光經第一組後大致平行，不同物點的光束方向不同。','把卡放在預定中央光闌處，看光分布在哪些位置。這一站按出射方向分光。','找不到亮區時先退回第一鏡前，查 ON 光有沒有進鏡。'],
    ['stop','C6 中央光闌','在兩組鏡的共焦面限制通過的角度。','從 DMD 量約 263.08 mm，將名目 Ø10.70 mm 光闌置中。把卡貼近光闌後側觀察，再抽走。','同一出射方向會落在共焦面的相應位置。孔外的方向被擋，孔內的方向可進入第二組。','看開口是否偏向光分布的一側。LED 的角度展寬可能使級斑重疊。','先查光闌中心與第一鏡位置。要辨認級次，還需要實際波長和照明角度。'],
    ['second','C6 第二組鏡','接上第二組 Plössl，讓 DMD 圖樣重新成像。','抽走光闌後的白卡，第二組也用兩顆 ACT508-250-A，組內留 2 mm。把白卡移到 DMD 下游約 526 mm。','第二組將來自同一物點、通過光闌的光重新會聚。對稱配置的名目倍率為 −1。','投十字與不對稱記號，在此找清楚的倒像，再以雙線間距核倍率。','只有一團亮光時，先確認卡已經從共焦面移到像面，再微調對焦。'],
    ['object','樣品 A','用樣品參考面接住投影。','先用霧面刻度靶找清楚的十字，再將樣品待測區放到同一參考位置。投影軸沿樣品法線，記為 0°。','投影鏡決定樣品上圖樣的尺度。表面的材質、坡度又會改變朝相機方向的光量。','先核霧面靶的尺度與四角清晰度，再看金屬樣品的亮點或暗區。','霧面靶清楚、換金屬後局部消失時，分開檢查反射方向與曝光。'],
    ['k3','K3_N2 接收鏡組','從樣品中心沿 −30° 裝接收臂。','從名目球頂參考點沿接收軸量至首玻璃 191.549 mm。兩顆 ACT508-200-A 組內隔 2 mm。Ø14.416 mm 光闌在首玻璃前 2 mm。','樣品散射或反射的光只有一部分落入接收口徑。接收鏡把樣品上的位置映到感測面。','用霧面靶先確認取景方向，從俯視確認接收光軸通過靶心。','接近鏡面的金屬可能把主反射送到其他方向。先查霧面參照與接收通光口。'],
    ['sensor','傾斜感測面','最後在接收鏡後對準相機感測面。','從末玻璃沿接收軸量約 189.317 mm 至感測面中心。固定鏡組，依研究處方將感測面法線相對鏡軸再傾 26°。','斜收造成物面兩側物距不同。傾斜感測面使它靠近整個斜物面的像面。','用有刻線的平靶分別檢查中心、近側、遠側。以成像畫面確認方向和焦點。','若中心清楚、兩側輪流清楚，查傾斜方向、感測器中心、窗片與鏡筒內孔。'],
  ].map(([id,title,intro,action,why,check,fix])=>({id,title,intro,action,why,check,fix}));

  // z is measured from the tube exit along the illumination axis (mm).
  // Effective circular envelope, emitter in the front focal plane; no diffuser or clipping.
  const directDistance=110;
  const exitWidth=22;
  const envelopeWidth=z=>exitWidth+z*1.5/20.1;
  const directStations=[
    {z:30,name:'近站'}, {z:70,name:'中站'}, {z:directDistance,name:'遠站'},
    {z:directDistance,name:'晶片面',tilted:true}
  ];
  const externalAclStations=[11,17,25];
  function directCard(c){
    const station=directStations[c.cardIndex]||directStations[0];
    const z=c.cardDistance??station.z;
    const tilted=z===directDistance&&(c.cardTilt??Boolean(station.tilted));
    const width=envelopeWidth(z);
    const major=tilted?width/Math.cos(24*Math.PI/180):width;
    const size=tilted?major.toFixed(1)+' × '+width.toFixed(1):'Ø'+width.toFixed(1);
    return {z,tilted,width,major,size:size+' mm',plane:tilted?'卡面貼齊晶片姿態':'卡面正對光束'};
  }

  function illumination(c){
    const ids=window.benchAssembly.map(s=>s.id),step=ids.indexOf(c.assembly||'camera');
    const has=id=>step>=ids.indexOf(id);
    const aclAt=c.external?241:directDistance,l1At=206,waistAt=186,l2At=150,emitterAt=aclAt+25;
    const hasAcl=has('acl'),hasL1=c.external&&has('l1'),hasL2=c.external&&has('l2');
    const stations=hasL2?[126,75,18]:hasL1?[200,waistAt,158]:c.external?externalAclStations.map(z=>aclAt-z):[90,55,10];
    const direct=hasAcl&&!c.external;
    const stop=has('dmd')?0:direct?aclAt-directCard(c).z:stations[c.cardIndex||0];
    function signedRadius(d){
      if(!hasAcl)return 2+.13*(emitterAt-d);
      if(direct){
        if(d>=aclAt)return 1.2+(exitWidth/2-1.2)*(emitterAt-d)/(emitterAt-aclAt);
        return envelopeWidth(aclAt-d)/2;
      }
      if(d>=aclAt)return 1.2+7.8*(emitterAt-d)/(emitterAt-aclAt);
      if(!hasL1||d>=l1At)return 9;
      if(hasL2&&d<=l2At)return -9*36/20;
      return 9*(d-waistAt)/20;
    }
    return {aclAt,l1At,waistAt,l2At,emitterAt,stop,signedRadius,radius:d=>Math.max(.75,Math.abs(signedRadius(d)))};
  }

  const el=id=>document.getElementById(id);
  function observe(c){
    const id=c.assembly;
    el('assembly-observe').hidden=!id;
    if(!id)return;
    const i=c.cardIndex||0;
    let size=33, shape='spot', plane, effect;
    if(['led','acl','l1','l2'].includes(id)){
      const profile=illumination(c);
      size=2.5*profile.radius(profile.stop);
      plane='白卡正面 · '+({led:['近站','中站','遠站'],acl:externalAclStations.map(z=>'出口後 '+z+' mm'),l1:['束腰前','束腰處','束腰後'],l2:['C1','C 中','C2']}[id][i]);
      effect={led:'同一束光向外散開。卡越遠，斑越寬。',acl:'教室預留下一片 L1 的位置，所以短段的三站只看入射基線。名目等寬是教學假設，實台仍要量斑心和寬高。',l1:'光束先縮再展開。有限面積的 LED 在腰部仍有寬度。',l2:'本例輸出再度接近平行，斑徑約為 ACL 後的 1.8 倍。'}[id];
      if(id==='acl'&&!c.external){
        const card=directCard(c);
        plane='出口後 '+card.z+' mm · '+card.plane;
        effect='幾何包絡約 '+card.size+'。'+(card.tilted?'長軸沿桌面水平方向，垂直尺寸不因入射角拉長。白框是 4 × 4 mm 對位區。':'尺與光斑放同一面。')+' 下方金色兩點量核心、青色兩點量外圍。';
      }
    }else if(id==='source'){
      plane='晶片預定面 · 對準卡';effect='先查中心與覆蓋。斜入射會沿入射平面拉長足跡。';shape='ellipse';
    }else if(id==='dmd'||id==='chip'){
      plane='投影第一鏡預定入口 · 白卡';effect=c.on?'ON 主反射進入口，這裡先看落點。':'OFF 主反射偏離，入口卡仍在原位。實機可能有漏光。';
    }else if(id==='first'||id==='stop'){
      plane=id==='first'?'第一組後焦面 · 白卡':'中央光闌後側 · 白卡';
      shape=id==='first'?'directions':'aperture';effect=id==='first'?'卡上位置對應出射方向。亮區是否分開，要看照明角度分布。':'光闌外的方向被截去，孔內分布通過。圈線標示開口。';
    }else if(id==='receiver'||id==='k3'){
      plane='從樣品看接收鏡入口';shape='pupil';effect='只有進入口徑的方向能被相機收集。此處看通光口，無法直接讀樣品圖樣。';
    }else{
      const sensor=id==='camera'||id==='sensor';
      shape=id==='projection'&&i!==1?'defocus':'pattern';
      plane=sensor?'感測面 · 霧面對準靶的影像':id==='projection'?'白卡 · '+['像面前','名目像面','像面後'][i]:id==='second'?'白卡 · 第二組後的樣品像面':'樣品面 · 霧面對準靶';
      effect=shape==='defocus'?'卡離開像面，同一物點的光還沒聚攏或已再次散開，線緣變寬。':sensor?'相機對焦在樣品。用中心與兩側的線緣判斷焦面，有金屬亮點時另查曝光。':'在名目像面，各物點的光各自聚攏，十字線緣較清楚。';
    }
    const dim=c.route!=='research'&&!c.on||c.route==='research'&&id==='chip'&&!c.on;
    if(dim&&id!=='dmd'&&id!=='chip')effect='全 OFF 時主要反射偏離投影入口，下游圖樣消失。實機背景與漏光待量。';
    el('assembly-plane').textContent=plane;el('assembly-effect').textContent=effect;
    if(id==='acl'&&!c.external){window.whiteCardLab.draw(directCard(c));return}
    const cv=el('assembly-image'),g=cv.getContext('2d'),w=cv.width,h=cv.height;
    cv.setAttribute('aria-label',plane+'。'+effect);
    g.save();g.fillStyle='#132b33';g.fillRect(0,0,w,h);g.translate(w/2,h/2);
    function glow(x,y,r){
      const fill=g.createRadialGradient(x,y,0,x,y,r);
      fill.addColorStop(0,'#eafaf4');fill.addColorStop(.65,'#abdde5');fill.addColorStop(1,'rgba(135,205,222,0)');
      g.fillStyle=fill;g.fillRect(x-r,y-r,2*r,2*r);
    }
    if(!dim){
      if(shape==='spot'||shape==='ellipse'){
        g.save();if(shape==='ellipse')g.scale(1/Math.cos(24*Math.PI/180),1);glow(0,0,size);g.restore();
      }
      else if(shape==='directions'||shape==='aperture'||shape==='pupil'){
        if(shape==='aperture'){g.save();g.beginPath();g.arc(0,0,37,0,2*Math.PI);g.clip();}
        if(shape==='pupil')glow(0,0,37);else for(const [x,y] of [[0,0],[30,-18],[-30,18],[30,20],[-30,-20]])glow(x,y,21);
        if(shape==='aperture')g.restore();
        if(shape!=='directions'){g.strokeStyle='#efc17e';g.lineWidth=2;g.beginPath();g.arc(0,0,37,0,2*Math.PI);g.stroke();}
      }else{
        if(shape==='defocus')g.filter='blur(5px)';
        g.fillStyle='#cce9ed';g.fillRect(-61,-5,122,10);g.fillRect(-5,-43,10,86);
      }
    }
    g.restore();
  }
  window.assemblyGuide={research,illumination,observe,directDistance,directStations,directCard,externalAclStations};
})();
