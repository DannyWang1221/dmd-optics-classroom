/* Lengths in the overview use mm, Y up. The enlarged lessons have their own scale. */
window.makeBench = function makeBench(stage) {
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  stage.prepend(renderer.domElement);
  const scene = new T.Scene();
  scene.background = new T.Color(0xf1f5fa);
  const camera = new T.OrthographicCamera(-400,400,300,-300,1,5000);
  scene.add(new T.HemisphereLight(0xf3f8ff,0x93a5ba,1.85));
  const sun = new T.DirectionalLight(0xfff9ef,2.45);
  sun.position.set(-360,720,440);
  const rim = new T.DirectionalLight(0xd7ecff,1.8);
  rim.position.set(320,220,-490);
  scene.add(sun,rim);
  const V=(x,y,z)=>new T.Vector3(x,y,z), up=V(0,1,0), X=V(1,0,0);
  const rayColors=[0x079975,0x2675e4,0xcc7415];
  const target=V(0,0,0), tags=stage.querySelector('#tags');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let group, routes=[], anchors=[], yaw=.20,pitch=.82,zoom=1, span=650, mode=0,age=0,view='iso';
  let moving=!reducedMotion.matches,showLabels=true,showDims=false,raf=0,visible=true;
  let transition=null,needsDraw=false,tableView=false;
  const D=V(0,115,0),P=V(200,115,0),A=V(400,115,0);
  // X is the horizontal array normal. Rolling the chip brings its incident diagonal to -Z.
  const a=24*Math.PI/180,roll=-Math.PI/4;
  const inc=V(Math.cos(a),0,-Math.sin(a)),off=V(Math.cos(2*a),0,Math.sin(2*a));
  const out=V(-Math.cos(Math.PI/6),0,.5),end=(p,n,len)=>p.clone().addScaledVector(n,len);
  const ttl=end(A,out,456.923),sensor=end(ttl,out,297);
  // The front-on preview and the card in the scene use the very same drawing.
  const projectionTexture=new T.CanvasTexture(window.benchProjection.canvas);
  projectionTexture.minFilter=T.LinearFilter;
  const observationTexture=new T.CanvasTexture(document.getElementById('assembly-image'));
  observationTexture.minFilter=T.LinearFilter;
  const walkTexture=new T.CanvasTexture(document.createElement('canvas'));
  walkTexture.minFilter=T.LinearFilter;
  // Reuse the same textures as the bench is rebuilt at different stations.
  function paintedTexture(size,paint){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    paint(canvas.getContext('2d'),size);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  const contactMap=paintedTexture(64,(ctx,size)=>{
    const gradient=ctx.createRadialGradient(32,32,3,32,32,32);
    gradient.addColorStop(0,'rgba(29,48,76,.48)');
    gradient.addColorStop(.53,'rgba(40,56,78,.30)');
    gradient.addColorStop(1,'rgba(40,56,78,0)');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,size,size);
  });
  const holeMap=paintedTexture(128,(ctx,size)=>{
    ctx.fillStyle='#d9e1eb';
    ctx.fillRect(0,0,size,size);
    for(const [y,r,color] of [[66,12,'#f4f7fb'],[64,11,'#97a7bb'],[64,8,'#687a90']]){
      ctx.beginPath();ctx.arc(64,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
  });
  holeMap.wrapS=holeMap.wrapT=T.RepeatWrapping;
  holeMap.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const glassMap=paintedTexture(128,(ctx,size)=>{
    const gradient=ctx.createLinearGradient(16,8,90,124);
    gradient.addColorStop(0,'#318cac');
    gradient.addColorStop(.37,'#7cdef1');
    gradient.addColorStop(.42,'#e8ffff');
    gradient.addColorStop(.54,'#98e0ef');
    gradient.addColorStop(.98,'#448ebc');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,size,size);
  });
  for(const t of [projectionTexture,observationTexture,walkTexture])t.colorSpace=T.SRGBColorSpace;
  function walkScreen(canvas,p,width,height,normal,vertical){
    walkTexture.image=canvas;walkTexture.needsUpdate=true;
    const face=solid(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:walkTexture,side:T.DoubleSide}),p);
    face.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(vertical.clone().cross(normal).normalize(),vertical,normal));
  }
  function observationScreen(p,walkImage){
    if(walkImage){
      walkScreen(walkImage,p,74,74*walkImage.height/walkImage.width,X.clone().negate(),up);
      return;
    }
    observationTexture.needsUpdate=true;
    const screen=solid(new T.PlaneGeometry(74,74*156/440),new T.MeshBasicMaterial({map:observationTexture,side:T.DoubleSide}),p);
    screen.rotation.y=-Math.PI/2;
    box(end(p,X,1.2),1,29,77,0xd4dbce);
  }
  function material(color,opacity=1,glow=false){
    const args={color,transparent:opacity<1,opacity,depthWrite:opacity>=1,side:T.DoubleSide};
    return glow?new T.MeshBasicMaterial(args):new T.MeshStandardMaterial({...args,roughness:.35,metalness:.31});
  }
  function solid(geometry,mat,pos){const m=new T.Mesh(geometry,mat);m.position.copy(pos);group.add(m);return m;}
  function box(pos,w,h,d,col,axis=null,opacity=1){
    const m=solid(new T.BoxGeometry(w,h,d),material(col,opacity),pos);
    if(axis)m.quaternion.setFromUnitVectors(X,axis);return m;
  }
  function rod(p,q,r,col,opacity=1,rEnd=r,glow=false){
    const dir=q.clone().sub(p),len=dir.length();
    const m=solid(new T.CylinderGeometry(rEnd,r,len,32,1,false),material(col,opacity,glow),p.clone().lerp(q,.5));
    m.quaternion.setFromUnitVectors(up,dir.normalize());return m;
  }
  function line(points,col,op=1){
    const m=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:col,transparent:op<1,opacity:op}));group.add(m);return m;
  }
  function ring(pos,axis,r,width,col){
    const m=solid(new T.TorusGeometry(r,width,10,48),material(col),pos);
    m.quaternion.setFromUnitVectors(V(0,0,1),axis);return m;
  }
  function optic(pos,axis,r){
    const glass=solid(new T.CircleGeometry(r,48),new T.MeshBasicMaterial({
      map:glassMap,transparent:true,opacity:.64,side:T.DoubleSide,depthWrite:false
    }),pos);
    glass.quaternion.setFromUnitVectors(V(0,0,1),axis);
    ring(pos,axis,r,3,0x29394e);
    for(const sign of [-1,1])ring(end(pos,axis,sign*2),axis,r+.5,.7,0x8498ad);
  }
  function tag(text,pos,dim=false,angle=false,shift=0){
    const el=document.createElement('span');
    el.className='tag'+(dim?' dim':'');el.textContent=text;
    const leader=document.createElement('i');
    leader.style.cssText='position:absolute;height:1px;transform-origin:left;background:#617892aa;pointer-events:none';
    leader.hidden=true;
    tags.append(leader,el);
    anchors.push({el,leader,pos,dim,angle,shift});
  }
  function path(p,q,index,r=2){
    const beam=rod(p,q,r,rayColors[index],.95,r,true);
    const dot=solid(new T.SphereGeometry(r*2.1,12,8),material(0xffffff,1,true),p);
    const halo=solid(new T.SphereGeometry(r*3.5,12,8),material(rayColors[index],.45,true),p);
    dot.attach(halo);
    const start=routes.length?routes[routes.length-1].finish:0;
    routes.push({p,q,beam,dot,start,finish:start+p.distanceTo(q)});
  }
  function contact(p){
    const shadow=solid(new T.PlaneGeometry(87,70),new T.MeshBasicMaterial({
      map:contactMap,transparent:true,depthWrite:false
    }),V(p.x+3,2.52,p.z-3));
    shadow.rotation.x=-Math.PI/2;
  }
  function stand(p){
    const base=V(p.x,8,p.z);
    contact(p);
    box(base,43,10,38,0x394b5d);
    box(end(base,up,5),41,1.3,36,0x64788e);
    for(const dz of [-12,12])rod(V(p.x-14,13,p.z+dz),V(p.x-14,15,p.z+dz),2.4,0xaebed0);
    rod(end(base,up,5),end(p,up,-15),4,0xc4d2df);
    rod(end(base,up,5),end(base,up,45),7,0x3b5066);
    ring(end(base,up,44),up,6.8,1.4,0x95a5b5);
    rod(end(base,up,36),V(p.x+12,44,p.z),3,0x2e3b4e);
  }
  function slidingCardBase(center){
    const b=V(center.x,7,center.z);
    contact(b);
    box(b,30,10,37,0x52636a,inc);
    box(V(center.x,center.y/2,center.z),3,center.y-34,12,0x85969b,inc);
  }
  function slideGuide(exit,span){
    const p=V(exit.x,2.7,exit.z);
    line([p,end(p,inc,-span)],rayColors[0],.85);
    for(const {z} of window.assemblyGuide.directStations.slice(0,3)){
      const step=end(p,inc,-z),side=up.clone().cross(inc);
      line([end(step,side,-6),end(step,side,6)],rayColors[2]);
    }
  }
  function table(x=75,z=122,width=845,depth=578){
    box(V(x,-4,z),width,12,depth,0x91a4b9);
    box(V(x,-8,z),width+1,3,depth+1,0x526780);
    holeMap.repeat.set(width/25,depth/25);
    holeMap.offset.set(.5-width/50+x/25,.5-depth/50-z/25);
    const surface=solid(new T.PlaneGeometry(width,depth),
      new T.MeshBasicMaterial({map:holeMap}),V(x,2.1,z));
    surface.rotation.x=-Math.PI/2;
  }
  function head(led,inc,hasAcl=true){
    if(hasAcl)rod(led,end(led,inc,33),15,0x232f37);
    else{
      rod(end(led,inc,25),end(led,inc,33),14,0x252e35);
      solid(new T.SphereGeometry(2,12,8),material(0xffecb5,1,true),end(led,inc,25));
    }
    rod(end(led,inc,30),end(led,inc,74),21,0xa33728);
    for(let j=33;j<=71;j+=7)ring(end(led,inc,j),inc,21,2.3,0xe76042);
    rod(end(led,inc,74),end(led,inc,76),18,0x343e4b);
    if(hasAcl)for(const j of [5,9,27])ring(end(led,inc,j),inc,15,.85,0x758a9d);
    if(hasAcl)optic(led,inc,12);
    stand(end(led,inc,42));
  }
  function chip(roll,inc){
    box(end(D,X,-5),7,49,57,0x1c6758).rotation.x=roll;
    box(end(D,X,-1.5),1.1,27,38,0xb0b9c1).rotation.x=roll;
    box(end(D,X,-.8),1.1,22,33,0x26394e).rotation.x=roll;
    box(D,2,17,28,0x81bfd7).rotation.x=roll;
    for(const y of [-19,19])for(const z of [-23,23]){
      const screw=V(0,y,z).applyAxisAngle(X,roll).add(D);
      rod(end(screw,X,-2),screw,2,0xdaae60);
    }
    stand(mode===0?end(D,X,-8):D);
    if(mode===0){
      const center=end(D,X,2.4);
      const diagonal=V(0,inc.y,inc.z).normalize();
      const tip=end(center,diagonal,25);
      rod(center,tip,.95,rayColors[0],1,.95,true);
      solid(new T.SphereGeometry(2.6,12,8),material(rayColors[0],1,true),tip);
      solid(new T.SphereGeometry(1.8,12,8),material(0xffffe8,1,true),center);
    }
  }
  function sample(striped=false,phase=0,roi=4,flatTarget=false){
    box(end(A,X,5),7,52,52,0xb6b7a9);
    box(A,3,35,35,striped||flatTarget?0xe1e7d6:0x314a43);
    if(striped){
      for(let j=-5;j<=5;j++){const z=j*4-phase;if(Math.abs(z)<17)box(V(397.9,115,z),.4,34,1.7,0x5187a7)}
    }else if(!flatTarget){
      const geom=new T.SphereGeometry(1.55,10,8),mat=material(0xd5d7c3);
      for(let k=0;k<roi;k++)for(let j=0;j<roi;j++)solid(geom,mat,V(397.6,115+(j-(roi-1)/2)*3.8,(k-(roi-1)/2)*3.8));
    }stand(A);
  }
  function tube(hasCamera=true){
    // Sensor optical distance is from H′; the front principal plane is schematically co-located.
    const back=end(sensor,out,-250.5),flange=end(sensor,out,-17.526);
    const front=end(back,out,-31.1);
    rod(front,back,17,0x303d42);optic(front,out,15);stand(front.clone().lerp(back,.5));
    for(const offset of [5,8,25])ring(end(front,out,offset),out,17,.7,0x8193a7);
    rod(back,flange,10,0x516367,.32);
    if(hasCamera){
      box(end(sensor,out,10),42,35,38,0x34475d,out);
      box(end(sensor,out,29),4,35.5,38.5,0x22354a,out);
      box(end(sensor,out,-9),3,35.5,38.5,0x7890a5,out);
      for(const offset of [3,9,15,21]){
        box(end(end(sensor,out,offset),up,17.6),2,.6,25,0x1b2c3f,out);
      }
      optic(flange,out,12);stand(sensor);
    }
  }
  function card(pos,axis,radius=12,oblique=null){
    box(pos,1,46,55,0xf8f8ea,axis);
    const long=oblique?oblique.clone().projectOnPlane(axis).normalize():up.clone().projectOnPlane(axis).normalize();
    const short=axis.clone().cross(long);
    for(const side of [-1,1]){
      const spot=solid(new T.CircleGeometry(radius,48),material(0x86c9f3,.82,true),end(pos,axis,side*.65));
      spot.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(long,short,axis));
      if(oblique)spot.scale.x=1/Math.abs(axis.dot(oblique));
    }
  }
  function arc(origin,from,to,r,color){
    const pts=[];for(let j=0;j<=24;j++)pts.push(end(origin,from.clone().lerp(to,j/24).normalize(),r));line(pts,color);
  }
  function walkReferences(){
    table();sample(false,0,4,true);
    const mark=end(A,X,-1.8);
    box(mark,.5,28,1.2,0x364e4a);box(mark,.5,1.2,28,0x364e4a);
    line([D,A],rayColors[1]);line([A,end(A,out,315)],rayColors[2]);
    line([D,end(D,inc,110)],rayColors[0]);
    for(const axis of [X,out]){
      const start=axis===X?D:A;
      for(const d of [75,160])ring(end(start,axis,d),axis,5,.8,0xc2d6c9);
    }
    arc(D,X,inc,55,rayColors[0]);arc(A,X.clone().negate(),out,78,rayColors[2]);
    tag('晶片中心預定位置',end(D,up,18));tag('24° · 水平照明軸對晶片法線',end(D,inc,95));
    tag('0° · 投影基準線',end(D,X,190));tag('霧面靶心',end(A,up,36));
    tag('−30° · 接收基準線',end(A,out,220));target.set(180,105,48);span=535;
  }
  function walkAclCard(c){
    const exit=end(D,inc,window.assemblyGuide.directDistance);
    const center=end(exit,inc,-c.z);
    table();head(exit,inc);slidingCardBase(center);slideGuide(exit,window.assemblyGuide.directDistance);
    line([exit,center],rayColors[0]);
    walkScreen(c.canvas,center,40,40*c.canvas.height/c.canvas.width,inc,up);
    tag('LED＋ACL · 出口 0 mm',end(exit,up,42));
    tag('正對白卡 · '+c.z+' mm',end(center,up,26));
    tag('斑心偏移 '+c.x+' mm · W50 '+c.width+' mm',end(center,up,-24),true);
    target.copy(exit).lerp(center,.45);span=250;
  }
  function assembly(cfg){
    const stages=window.benchAssembly.map(item=>item.id);
    const step=stages.indexOf(cfg.assembly||'camera');
    const has=id=>step>=stages.indexOf(id);
    const at=distance=>end(D,inc,distance);
    const hasAcl=has('acl'), hasL1=cfg.external&&has('l1'),hasL2=cfg.external&&has('l2');
    const hasDmd=has('dmd'),hasProjection=has('projection'),hasTarget=has('target');
    const hasReceiver=has('receiver'),hasCamera=has('camera');
    // Axial distances in mm from the DMD toward the LED. This ideal afocal example
    // uses f1=20, f2=36 and a 56 mm separation. The real external lenses are unidentified.
    const {aclAt,l1At,l2At,waistAt,emitterAt,stop,radius,signedRadius}=window.assemblyGuide.illumination(cfg);
    const cardIndex=cfg.cardIndex??0;
    const stationsLabel=hasL2?['C1','C 中','C2']:hasL1?['B 近','B 中','B 遠']:window.assemblyGuide.externalAclStations.map(z=>'出口後 '+z+' mm');
    const breaks=[emitterAt,...[aclAt,l1At,waistAt,l2At].filter((distance,index)=>
      distance>stop&&[hasAcl,hasL1,hasL1,hasL2][index]),stop];
    table();head(at(aclAt),inc,hasAcl);
    tag(hasAcl?'M450LP2 · 內置 ACL':'M450LP2 · 裸光源示意',end(at(aclAt+42),up,44));
    path(at(emitterAt),at(stop),0,1.2);
    const fan=V(0,1,0).projectOnPlane(inc).normalize();
    const direct=!cfg.external&&cfg.assembly==='acl'?window.assemblyGuide.directCard(cfg):null;
    for(const crossBeam of [fan,fan.clone().cross(inc)]){
      for(const sign of [-1,1]){
        const points=breaks.map(d=>end(at(d),crossBeam,sign*signedRadius(d)));
        // Clip marginal rays to the tilted card (or chip), not to a plane normal to the beam.
        if(direct?.tilted||hasDmd){
          const tip=points[points.length-1],dir=tip.clone().sub(points[points.length-2]);
          tip.addScaledVector(dir,(D.x-tip.x)/dir.x);
        }
        line(points,rayColors[0],.82);
      }
    }
    if(hasL1){optic(at(l1At),inc,16);stand(at(l1At));tag('外鏡 L1',end(at(l1At),up,27))}
    if(hasL2){optic(at(l2At),inc,22);stand(at(l2At));tag('外鏡 L2',end(at(l2At),up,30))}
    if(!hasDmd){
      card(at(stop),direct?.tilted?X:inc,radius(stop),direct?.tilted?inc:null);
      slidingCardBase(at(stop));
      if(direct){
        slideGuide(at(aclAt),Math.max(direct.z,window.assemblyGuide.directDistance));
        tag('出口 0 mm',end(at(aclAt),up,-21));
        tag(direct.z+' mm · '+(direct.tilted?'晶片姿態':'正對光束'),end(at(stop),up,36));
        tag('估計包絡 '+direct.size,end(at(stop),up,-23));
      }else tag('白卡 · '+(hasAcl?stationsLabel:['近站','中站','遠站'])[cardIndex],end(at(stop),up,36));
    }else{
      chip(roll,inc);tag('DMD · 入射對角水平',end(D,up,37));
      const diagonal=V(0,inc.y,inc.z).normalize();
      const cross=diagonal.clone().cross(X);
      const footprint=[];
      for(let i=0;i<=32;i++){
        const t=2*Math.PI*i/32;
        const p=end(D,X,2.8).addScaledVector(diagonal,radius(0)*Math.cos(t)/Math.cos(a));
        footprint.push(p.addScaledVector(cross,radius(0)*Math.sin(t)));
      }
      line(footprint,rayColors[0],.60);
      arc(D,X,inc,82,rayColors[0]);
      tag('24° · 對晶片法線',end(D,X.clone().lerp(inc,.5).normalize(),88));
      tag(cfg.external?'L2 至晶片 150 mm':'出口至晶片 '+aclAt+' mm',at((cfg.external?l2At:aclAt)/2),true);
      const screen=end(A,X,[-33,0,33][cardIndex]);
      if(hasProjection){optic(P,X,23);stand(P);tag('100 mm 投影鏡',end(P,up,37))}
      if(!hasProjection){if(cfg.on)card(P,X);else box(P,1,46,55,0xf8f8ea);tag('白卡 · 預定入口',end(P,up,40))}
      if(hasProjection&&!hasTarget){observationScreen(screen,cfg.walkImage);tag('白卡 · '+['像面前','名目像面','像面後'][cardIndex],end(screen,up,35))}
      if(hasTarget){
        sample(false,0,cfg.roi,Boolean(cfg.assembly));
        if(cfg.walkImage){
          walkScreen(cfg.walkImage,end(A,X,-2),35,35*cfg.walkImage.height/cfg.walkImage.width,X.clone().negate(),up);
        }else if(cfg.assembly){
          const face=end(A,X,-1.9);
          box(face,.4,35,35,0x253d43);
          if(cfg.on){box(end(face,X,-.4),.4,26,2.8,0xb4e5fa);box(end(face,X,-.4),.4,2.8,26,0xb4e5fa);}
        }
        tag(cfg.assembly?'霧面對準靶':'樣品 A',end(A,up,42));
      }
      if(!cfg.on){
        path(D,end(D,off,135),0);tag('OFF · 偏離投影鏡',end(end(D,off,135),up,16));
      }else{
        path(D,P,1);
        if(hasProjection){
          path(P,hasTarget?A:screen,1);
          for(const h of [-12,12]){
            const last=hasTarget?A:screen;
            line([D,end(P,up,h),end(last,up,h*(1-(last.x-P.x)/200))],rayColors[1],.8);
          }
        }
      }
      if(hasProjection){
        tag('晶片至前主面 ≈200 mm',D.clone().lerp(P,.5),true);
        const plane=hasTarget?A:screen;
        const distance=Math.round(plane.distanceTo(P));
        tag('後主面至'+(hasTarget?'靶':'白卡')+' ≈'+distance+' mm',P.clone().lerp(plane,.5),true);
      }
      if(hasTarget)tag('0° · 正對靶面',end(A,X,-45),true);
      if(hasReceiver){
        tube(hasCamera);tag('TTL180-A',end(ttl,up,35));
        arc(A,V(-1,0,0),out,85,rayColors[2]);
        tag('−30° · 對樣品法線',end(A,out,84));
        if(cfg.on){
          path(A,ttl,2);path(ttl,sensor,2);
          if(cfg.assembly)for(const h of [-12,12])line([A,end(ttl,up,h),sensor],rayColors[2],.45);
        }
        if(hasCamera)tag('相機 B',end(sensor,up,34));
        if(cfg.walkCamera){
          tag('靶心至前主面 ≈456.9 mm',A.clone().lerp(ttl,.46),true);
          tag('WD 基準至 C 法蘭 ≈233 mm',ttl.clone().lerp(sensor,.57),true);
        }
        if(cfg.walkPhase!==undefined)tag('Z＝0 參考面 · '+cfg.walkPhase*90+'°',end(A,up,-35),true);
      }
    }
    if(!hasDmd){
      target.copy(at(stop).lerp(at(emitterAt+45),.5));
      target.y=82;
    }
    else target.set(hasReceiver?60:hasProjection?210:105,100,hasReceiver?114:0);
    span=hasReceiver?670:hasProjection?560:hasDmd?(cfg.external?500:415):Math.max(215,emitterAt+104-stop);
  }
  function research(cfg){
    const layout=window.benchProjection.layouts.c6;
    const seq=window.assemblyGuide.research.map(s=>s.id);
    const n=cfg.assembly?seq.indexOf(cfg.assembly):seq.length-1;
    const has=id=>n>=seq.indexOf(id);
    const ax=x=>end(D,X,x),object=ax(layout.image);
    const source=end(D,inc,146),stopX=263.08;
    const [first,second]=layout.groups;
    const entrance=end(object,out,191.549),exit=end(entrance,out,35.2),detector=end(exit,out,189.317);
    table(269,68,674,372);
    // Neutral source symbol: the research prescription does not establish a measured LED head.
    ring(source,inc,12,2,0x96b79e);stand(source);tag('照明入口',end(source,up,28));
    path(source,D,0);
    if(!has('chip')){
      observationScreen(D);tag('對準卡 · 晶片位置',end(D,up,32));
    }else{
      chip(roll,inc);arc(D,X,inc,70,rayColors[0]);
      tag('DMD · 24° 對晶片法線',end(D,up,34));
      if(!has('first')){
        const screen=ax(layout.glass[0][0]);
        if(cfg.on){path(D,screen,1);card(screen,X);}
        else{
          box(screen,1,46,55,0xf8f8ea);
          path(D,end(D,off,120),0);tag('OFF · 48°',end(end(D,off,120),up,12));
        }
        tag('白卡 · 第一組入口',end(screen,up,36));
      }else{
        layout.glass.slice(0,has('second')?4:2).forEach(([front,back])=>{
          rod(ax(front),ax(back),24,0x81cac9,.42);ring(ax(front),X,25,1,0x51636a);
        });
        stand(ax(first));tag('C6 第一組',end(ax(first),up,34));
        if(has('stop')){
          const disk=solid(new T.RingGeometry(10.6958/2,21,64),material(0x5e686b),ax(stopX));
          disk.rotation.y=Math.PI/2;ring(ax(stopX),X,10.6958/2,.4,0xffce81);
          tag('中央光闌',end(ax(stopX),up,32));
        }
        if(has('second')){stand(ax(second));tag('C6 第二組',end(ax(second),up,35));}
        const last=has('second')?layout.image:stopX+(has('stop')?2:0);
        path(D,ax(first),1);path(ax(first),ax(last),1);
        // Representative rays from the axial DMD point. The mechanical glass surfaces
        // are shown separately from these equivalent-group paraxial paths.
        for(const h of [-9,-4,4,9]){
          const points=[D,end(ax(first),up,h)];
          if(has('stop')&&Math.abs(h)>10.6958/2)points.push(end(ax(stopX),up,h));
          else if(has('second'))points.push(end(ax(second),up,h),object);
          else points.push(end(ax(last),up,h));
          line(points,rayColors[1],.75);
        }
        if(!has('object')){observationScreen(ax(last));tag(has('second')?'白卡 · 樣品像面':'白卡 · 方向分布',end(ax(last),up,-27));}
        else{
          stand(object);
          if(cfg.assembly){
            box(object,2,39,48,0x264047);
            const face=end(object,X,-1.4);box(face,.55,28,3,0xc8e8ee);box(face,.55,3,28,0xc8e8ee);
            tag('樣品 A · 對準靶',end(object,up,32));
          }else{
            // Display enlargement only. Ball apexes lie on the optical reference plane.
            box(end(object,X,3),2,39,48,0x264047);
            const balls=new T.InstancedMesh(new T.SphereGeometry(1,10,8),material(0xcbd2cb),169);
            const transform=new T.Matrix4();
            for(let row=0;row<13;row++)for(let col=0;col<13;col++){
              balls.setMatrixAt(row*13+col,transform.makeTranslation(object.x+1,object.y+2.8*(row-6),2.8*(col-6)));
            }
            group.add(balls);tag('樣品 A · BGA169',end(object,up,32));
          }
          tag('0° 正投影',end(object,X,-57),true);
        }
        tag('光闌位置 263.08 mm',end(ax(stopX),up,-40),true);
        if(has('object'))tag('像面約 526 mm',end(object,up,-30),true);
      }
    }
    if(has('k3')){
      const iris=end(entrance,out,-2);
      const disk=solid(new T.RingGeometry(14.416/2,23,64),material(0x627171),iris);
      disk.quaternion.setFromUnitVectors(V(0,0,1),out);
      for(const [a,b] of [[0,16.6],[18.6,35.2]]){
        rod(end(entrance,out,a),end(entrance,out,b),24,0x83c7c5,.44);
        ring(end(entrance,out,b),out,25,1,0x536769);
      }
      const mid=entrance.clone().lerp(exit,.5);stand(mid);tag('K3_N2 接收鏡組',end(mid,up,37));
      arc(object,V(-1,0,0),out,65,rayColors[2]);tag('−30° 對樣品法線',end(object,out,60));
      path(object,mid,2);path(mid,detector,2);
      for(const h of [-6,6])line([object,end(mid,up,h),detector],rayColors[2],.65);
      if(has('sensor')){
        const norm=out.clone().applyAxisAngle(up,26*Math.PI/180);
        box(end(detector,norm,9),16,40,46,0x344248,norm);
        box(detector,1.2,33,40,0xb3ccca,norm);stand(detector);
        tag('感測面 · 對鏡軸 26°',end(detector,up,32));
      }
    }
    target.copy(has('first')?ax(has('second')?263:150):ax(64));
    if(has('k3'))target.z=66;
    span=has('second')?635:has('first')?390:300;
  }
  function diffraction(){
    // The chart uses local array axes; place them on the rolled mount in this view.
    const scale=15;
    const screen=V(0,0,0);
    box(screen,1,248,248,0x243c47);
    const guide=0x688a92;
    line([V(1,-116,0),V(1,116,0)],guide);
    line([V(1,0,-116),V(1,0,116)],guide);
    tag('晶片法線落點',V(1,-12,0));
    for(const [m,n] of [[4,5],[5,4],[5,5],[6,5],[5,6]]){
      const [y,z]=window.dmdDiffraction.orderPosition(m,n);
      const pos=V(2,scale*y,-scale*z).applyAxisAngle(X,roll);
      const reference=m===5&&n===5;
      solid(new T.SphereGeometry(3.2,12,8),material(reference?0xffc36e:rayColors[1],1,true),pos);
      tag('('+m+','+n+')',end(pos,up,8));
    }
    tag('名目後焦面 · 理想單色',V(1,115,0));
    target.set(0,0,0);span=225;
  }
  function angleComparison(cfg){
    const d=cfg.angleComparison;
    const direction=angle=>V(Math.cos(angle*Math.PI/180),0,-Math.sin(angle*Math.PI/180));
    const incident=direction(d.incidence), led=end(D,incident,window.assemblyGuide.directDistance);
    table();head(led,incident);chip(roll,incident);
    line([D,end(P,X,20)],0x95b6b7,.82);
    path(led,D,0);
    box(P,1,53,234,0xd6e3d7,null,.25);
    ring(end(P,X,-.8),X,d.diameter/2,1,0xf6cc88);
    stand(P);
    arc(D,X,incident,48,rayColors[0]);
    tag('LED 入射 '+d.incidence.toFixed(1)+'°',end(led,up,32));
    tag('DMD 陣列法線 · 0°',end(D,up,30));
    tag('入口白卡 · 200 mm · Ø'+d.diameter+' mm',end(P,up,34));
    if(cfg.on){
      const centre=V(P.x,P.y,-d.centre),order=V(P.x,P.y,-d.orderCentre);
      path(D,centre,1);
      arc(D,X,direction(d.output),75,rayColors[1]);
      solid(new T.SphereGeometry(3,12,8),material(rayColors[1],1,true),centre);
      ring(end(order,X,-1),X,4,1,0xf6cc88);
      tag('ON 出射 '+d.output.toFixed(1)+'° · '+(d.centreInside?'開口內':'開口外'),end(centre,up,18));
      tag('級次 ('+d.order+','+d.order+')',end(order,up,-14));
    }else{
      const tip=end(D,direction(-24-d.incidence),147);
      path(D,tip,0);tag('OFF 主反射方向',end(tip,up,18));
    }
    target.set(100,105,10);span=328;
  }
  function overview(cfg){
    if(mode===0&&(cfg.assembly||cfg.external)){assembly(cfg);return}
    const directDistance=window.assemblyGuide.directDistance;
    const led=end(D,inc,directDistance);
    table();head(led,inc);chip(roll,inc);optic(P,X,23);stand(P);sample(mode===4||mode===7,cfg.phase, cfg.roi);tube();
    path(led,D,0);
    if(mode===3 && !cfg.on){
      const offTip=end(D,off,125);
      path(D,offTip,0);tag('OFF · 偏離投影鏡',end(offTip,up,12));
    }else{
      path(D,P,1);path(P,A,1);path(A,ttl,2);path(ttl,sensor,2);
      if(mode===0){
        // Illustrative cones for the on-axis object point, not a measured NA.
        const cone=(p,q,r1,r2,index)=>rod(p,q,r1,rayColors[index],.15,r2,true);
        cone(led,D,10,13,0);
        cone(D,P,0,16,1);cone(P,A,16,0,1);
        cone(A,ttl,0,12,2);cone(ttl,sensor,12,0,2);
      }
    }
    arc(D,X,inc,82,rayColors[0]);arc(A,V(-1,0,0),out,85,rayColors[2]);
    tag('M450LP2 · ACL',end(end(led,inc,42),up,42));
    tag('DMD',end(D,up,31));
    tag('100 mm 投影鏡',end(P,up,37),false,false,53);
    tag('樣品 A',end(A,up,42));tag('TTL180-A',end(ttl,up,35));tag('相機 B',end(sensor,up,34));
    tag('出口至晶片 '+directDistance+' mm',D.clone().lerp(led,.52),true);tag('晶片至前主面 ≈200 mm',D.clone().lerp(P,.55),true);
    tag('後主面至靶 ≈200 mm',P.clone().lerp(A,.5),true);tag('靶至 TTL 前主面 ≈456.9 mm',A.clone().lerp(ttl,.47),true);
    tag('WD 基準至法蘭 ≈233 mm',ttl.clone().lerp(sensor,.62),true);
    if(mode===0){
      tableView=true;
      tag('0° 正投影',end(A,X,-76),false,true);
      tag('−30° 斜收',end(A,out,109),false,true);
      const bisector=X.clone().lerp(inc,.5).normalize();
      const incidence=(X.angleTo(inc)*180/Math.PI).toFixed(0);
      tag(incidence+'° 入射',end(D,bisector,86),false,true);
    }
    if(mode===3)tag('24° · 對晶片法線',end(D,inc,78));
    if(mode===5)tag('−30° · 對樣品法線',end(A,out,84));
    if(mode===5){
      box(A,1,68,65,0xb4f3c5,null,.24);
      const guide=box(sensor,1.6,72,72,0xa6faf1,out,.42);
      if(cfg.tilt)guide.rotateOnWorldAxis(up,Math.atan(.65*Math.tan(Math.PI/6)));
      tag('感測面方向（放大）',end(sensor,up,-30));
    }
    target.set(60,78,114);span=670;
    if(mode===3){target.set(116,96,6);span=410}
  }
  function projection(cfg){
    const layout=window.benchProjection.layouts[cfg.layout],z=cfg.z;
    const axial=x=>V(x,D.y,0);
    // The matched 100 mm designs share framing. Include a card beyond the image
    // when it is moved down the rail, without changing its DMD-referenced coordinate.
    const extent=Math.max(440,z+15,(layout.image||0)+15);
    box(V(extent/2,2,0),extent+70,9,94,0xaebfd1);
    for(let x=0;x<=extent;x+=50)line([V(x,7,31),V(x,7,x%100===0?46:39)],0x64778f);
    for(const x of [0,200,400,600,760])if(x<=extent)tag(x+' mm',V(x,5,46),true);
    chip(roll,inc);
    box(V(1.5,D.y,0),.7,14,2,0xd5f4ff);
    box(V(1.5,D.y,0),.7,2,14,0xd5f4ff);
    tag('DMD 十字 · 0 mm',end(D,up,39));
    for(const [front,back] of layout.glass){
      const center=axial((front+back)/2);
      if(cfg.layout==='c6'){
        rod(axial(front),axial(back),24,0x81cac9,.42);
        ring(center,X,25,1.3,0x51636a);
      }else{
        optic(center,X,45);stand(center);
        if(cfg.layout==='ttl')ring(end(center,X,5),X,46,4,0x465257);
        const name=cfg.layout==='relay'?(front===100?'第一鏡':'第二鏡'):cfg.layout==='ttl'?'TTL180-A':'100 mm 正鏡';
        tag(name+' · '+front+' mm',end(center,up,42));
      }
    }
    if(cfg.layout==='c6'){
      for(const [x,name] of [[131.54,'第一組 Plössl'],[394.62,'第二組 Plössl']]){
        stand(axial(x));tag(name,end(axial(x),up,42));
      }
    }
    if(layout.image){
      // Guides mark the two diagnostic planes even when the removable card is upstream.
      ring(axial(layout.orders),X,31,.6,0xe0b66e);
      ring(axial(layout.image),X,31,.6,0x9ec79a);
      const iris=solid(new T.RingGeometry(cfg.diameter,18,72),material(0x54716e,.82),axial(layout.orders));
      iris.rotation.y=Math.PI/2;
      if(cfg.diameter>0)ring(axial(layout.orders),X,cfg.diameter,.4,0xf6d49c);
      tag('光闌 · '+layout.orders+' mm',end(axial(layout.orders),up,-35));
      tag('十字像面 · '+layout.image+' mm',end(axial(layout.image),up,-35));
    }
    // A and B share the same launch angles. Transverse ray and iris dimensions
    // are enlarged 2x. x remains in bench mm. Every blocked ray ends at the stop.
    const sources=cfg.trace==='A'?[0]:cfg.trace==='B'?[6]:[0,6];
    for(const source of sources)for(const tangent of window.benchProjection.slopes){
      const slope=2*tangent;
      const nodes=[[0,source]];
      if(layout.groups){
        const [first,second]=layout.groups;
        const atStop=layout.f*slope;
        nodes.push([first,source+atStop],[layout.orders,atStop],[second,atStop-source],
          [layout.image,-source],[800,-source-(800-layout.image)*atStop/(layout.image-second)]);
      }else if(layout.image){
        const lens=layout.glass[0][0],h=source+slope*lens;
        nodes.push([lens,h],[layout.orders,layout.f*slope],[800,h+(800-lens)*(slope-2*h/lens)]);
      }else nodes.push([800,source+slope*800]);
      const blocked=!window.benchProjection.admitted(layout,tangent,cfg.diameter);
      const endpoint=blocked?Math.min(z,layout.orders):z;
      const points=[V(0,D.y+source,0)];
      for(let j=1;j<nodes.length;j++){
        const [start,h]=nodes[j-1],[stop,k]=nodes[j];
        const x=Math.min(endpoint,stop),y=h+(k-h)*(x-start)/(stop-start);
        points.push(V(x,D.y+y,0));
        if(x===endpoint)break;
      }
      line(points,source===0?rayColors[1]:0x9c47c3,.9);
      if(blocked&&endpoint===layout.orders&&source===sources[0]){
        solid(new T.SphereGeometry(1.2,10,8),material(0xff9561,1,true),points[points.length-1]);
      }
    }
    if(cfg.trace!=='B')path(D,axial(layout.f&&cfg.diameter===0?Math.min(z,layout.orders):z),1,.45);
    // A physical card cannot be inserted in glass. Only show the position guide there.
    if(cfg.plane==='glass'){
      tag('白卡位置與鏡片重合',end(axial(z),up,64));
    }else{
      projectionTexture.needsUpdate=true;
      const cardX=cfg.plane==='orders'?z+.55:z;
      const screen=solid(new T.PlaneGeometry(68,38.25),new T.MeshBasicMaterial({map:projectionTexture,side:T.DoubleSide}),axial(cardX));
      screen.rotation.y=-Math.PI/2;
      line([V(z,D.y-19.2,-34),V(z,D.y+19.2,-34),V(z,D.y+19.2,34),V(z,D.y-19.2,34),V(z,D.y-19.2,-34)],0xfbfae9);
      tag('白卡 · '+z+' mm',end(axial(z),up,60));
    }
    target.set(extent/2,82,0);span=extent+48;
  }
  function illumination(cfg){
    const tube=cfg.naMode==='tube';
    // Tube distances in mm, with collapsed principal planes and an axial point.
    // The 25 mm optic body does not specify the measured entrance pupil.
    const f=tube?20.1:65,u=tube?cfg.sourceDistance:f;
    const glassRadius=tube?12.5:51,rayRadius=tube?3.5:u*Math.tan(Math.asin(cfg.value/100));
    const src=V(0,0,0),lens=V(u,0,0),far=tube?110:175;
    rod(end(lens,X,-.4),end(lens,X,.4),glassRadius,0x8bdedc,.38);
    ring(lens,X,glassRadius,tube ? .5 : 1.4,0x495a61);
    box(V(-1.8,0,0),3,7,7,0x8f5145);
    solid(new T.SphereGeometry(tube ? .55 : 1.2,12,8),material(0xfcf2c2,1,true),src);
    // Outgoing paraxial slope at lens height h: h*(1/u - 1/f).
    const radiusAt=x=>rayRadius*(1+(x-u)*(1/u-1/f));
    for(let i=0;i<8;i++){
      const y=Math.cos(i*Math.PI/4),z=Math.sin(i*Math.PI/4);
      line([src,V(u,rayRadius*y,rayRadius*z),V(far,radiusAt(far)*y,radiusAt(far)*z)],rayColors[0],.9);
    }
    const axisWidth=tube ? .2 : .48;
    path(src,lens,0,axisWidth);path(lens,V(far,0,0),0,axisWidth);
    tag('LED 發光點',V(0,tube?6:20,0));
    if(tube){
      tag('ACL · 鏡片直徑固定',V(u,15,0));
      tag('物距 '+u.toFixed(1)+' mm',V(u/2,-9,0),true);
      for(const [x,label] of [[48,'近站'],[far,'遠站']]){
        ring(V(x,0,0),X,radiusAt(x),.18,0xc0ddba);
        tag(label,V(x,-9,0));
      }
      target.set(51,0,0);span=118;
    }else{
      const stop=solid(new T.RingGeometry(rayRadius,glassRadius,72),material(0x647674,.92),V(u-.6,0,0));
      stop.rotation.y=Math.PI/2;
      ring(V(u-.65,0,0),X,rayRadius,.65,0xf5d29c);
      tag('假想光闌 · 鏡片外圈固定',V(u,glassRadius+8,0));
      target.set(84,0,0);span=216;
    }
  }
  function opticalDetail(cfg){
    const lens=V(0,0,0),radius=35;
    const src=V(-110,0,0),screenX=110+cfg.value;
    optic(lens,X,radius);box(end(src,X,-3),5,17,17,0xb4aea0);
    solid(new T.SphereGeometry(2,12,8),material(0xcffff3,1,true),src);
    const actualFocus=V(110,0,0);
    for(let j=0;j<8;j++){
      const h=radius*.96*Math.cos(j*Math.PI/4),z=radius*.96*Math.sin(j*Math.PI/4);
      const edge=V(0,h,z),last=V(screenX,h*(1-screenX/110),z*(1-screenX/110));
      line([src,edge,last],rayColors[1],.85);
    }
    path(src,lens,1,.65);path(lens,V(screenX,0,0),1,.65);
    box(V(screenX,0,0),.5,65,65,0xaad4f1,null,.35);
    const r=Math.max(1.6,Math.abs(cfg.value)*radius/110);
    rod(V(screenX-.6,0,0),V(screenX+.6,0,0),r,0xffdf8a,.96,r,true);
    ring(actualFocus,X,3.5,.7,0xf1d598);tag('物點',end(src,up,16));tag('投影鏡',V(0,43,0));tag('理想像點',V(110,-14,0));tag('觀察屏',V(screenX,38,0));
    target.set(13,0,0);span=315;
  }
  function clear(){
    if(group){
      const materials=new Set(),geometries=new Set();group.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material)});
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene.remove(group);
    }
    tags.replaceChildren();anchors=[];routes=[];group=new T.Group();scene.add(group);
  }
  function configure(index,cfg,reset=true){
    clear();mode=index;age=0;tableView=false;
    if(cfg.walkAxes)walkReferences();
    else if(cfg.walkCard)walkAclCard(cfg.walkCard);
    else if(index===2)assembly(cfg);
    else if(index===0&&cfg.route==='research')research(cfg);
    else if(index===3&&cfg.angleComparison)angleComparison(cfg);
    else if(index===8)diffraction();else if(index===4)projection(cfg);else if(index===1)illumination(cfg);else if(index===6)opticalDetail(cfg);else overview(cfg);
    if(index===0&&cfg.assembly){
      const names={led:'M450LP2',acl:'M450LP2',l1:'外鏡 L1',l2:'外鏡 L2',dmd:'DMD',projection:'100 mm 投影鏡',target:'霧面對準靶',receiver:'TTL180-A',camera:'相機 B',
        source:'照明入口',chip:'DMD',first:'C6 第一組',stop:'中央光闌',second:'C6 第二組',object:'樣品 A',k3:'K3_N2',sensor:'感測面'};
      for(const mark of anchors)if(mark.el.textContent.startsWith(names[cfg.assembly]))mark.el.classList.add('current');
    }
    transition=null;
    if(reset)preset('iso');else draw();
  }
  function preset(type){
    const previous=view;
    view=type;
    const closeUp=type==='chip'||type==='orders';
    const angles={
      top:[0,1.568],side:[0,.018],chip:[Math.PI/2,0],orders:[Math.PI/2,0],
      iso:tableView?[.20,.82]:mode===4?[.48,.38]:mode===1||mode===6?[-.30,.35]:[-.26,.53]
    };
    const [toYaw,toPitch]=angles[type]||angles.iso;
    const delta=Math.atan2(Math.sin(toYaw-yaw),Math.cos(toYaw-yaw));
    if(reducedMotion.matches||closeUp||previous==='chip'||previous==='orders'||!visible||
       (Math.abs(delta)+Math.abs(pitch-toPitch)<.001&&zoom===1)){
      transition=null;
      yaw=toYaw;pitch=toPitch;zoom=1;
      draw();
      return;
    }
    transition={start:performance.now(),yaw,pitch,zoom,delta,toPitch};
    requestDraw();
  }
  function placeLabels(width,height){
    const boxes=[];
    const margin=7;
    const bottom=height-48;
    const compact=tableView&&view==='iso'&&width<620;
    // Measure visible labels together before setting positions to avoid forced layouts.
    for(const mark of anchors){
      const p=mark.pos.clone().project(camera);
      mark.x=(p.x+1)*width/2;
      mark.y=(1-p.y)*height/2;
      const enabled=mark.dim?showDims:showLabels;
      const hideAngle=mark.angle&&view!=='top'&&!showDims;
      mark.el.hidden=!enabled||hideAngle||Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(p.z)>1;
      mark.leader.hidden=true;
    }
    const list=anchors.filter(mark=>!mark.el.hidden);
    for(const mark of list){
      mark.width=mark.el.offsetWidth;
      mark.height=mark.el.offsetHeight;
    }
    for(const mark of list){
      const w=mark.width,h=mark.height;
      const shift=view==='iso'&&tableView?(compact?mark.shift*.33:mark.shift):0;
      const x=Math.max(w/2+margin,Math.min(width-w/2-margin,mark.x+shift));
      const offset=mark.dim?5:view==='top'?23:8;
      let above=mark.y-offset;
      const below=mark.y+offset+h;
      if(compact&&!mark.dim&&!mark.angle){
        // Two staggered rows keep the labels above the narrow illumination arm.
        const [led,dmd,lens,sample,receiver]=anchors;
        if(mark===led||mark===sample)above=led.y-h-12;
        if(mark===dmd||mark===lens)above=led.y-6;
        if(mark===receiver)above=mark.y+h+41;
      }
      const candidates=[above,above-h-5,below];
      for(let j=1;j<=list.length;j++)candidates.push(above-(j+1)*(h+5),below+j*(h+5));
      const y=candidates.find(y=>y-h>=margin&&y<=bottom&&!boxes.some(b=>
        Math.abs(b.x-x)<(b.width+w)/2+5&&y>b.top-5&&y-h<b.bottom+5));
      if(y===undefined){mark.el.hidden=true;continue}
      boxes.push({x,width:w,top:y-h,bottom:y});
      mark.el.style.left=Math.round(x)+'px';mark.el.style.top=Math.round(y)+'px';
      const dx=x-mark.x,dy=(y<mark.y?y:y-h)-mark.y;
      const length=Math.hypot(dx,dy);
      if(length>10){
        const line=mark.leader;
        line.style.left=mark.x+'px';line.style.top=mark.y+'px';
        line.style.width=length+'px';line.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
        line.hidden=false;
      }
    }
  }
  function draw(){
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||!group)return;
    if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio())) renderer.setSize(w,h,false);
    const faceView=mode===0&&view==='chip';
    const center=faceView?D:tableView?V(62,83,151):target;
    for(const route of routes)route.beam.visible=!faceView;
    traceLight();
    const aspect=w/h;
    let half=span/(2*zoom)*Math.max(.72,1.22/aspect);
    if(view==='orders')half=145/zoom*Math.max(1,1/aspect);
    else if(faceView)half=57/zoom*Math.max(1,1/aspect);
    else if(tableView){
      const elevation=Math.max(0,Math.sin(pitch));
      half=Math.max(185+117*elevation*elevation,424/aspect)/zoom;
    }
    else if(mode===0||mode===2)half=Math.max(121/zoom,half);
    camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
    // The axial close-up clips the intervening optics so the chip face stays visible.
    camera.near=faceView?1387:1;camera.far=faceView?1420:5000;
    camera.position.set(center.x+1400*Math.sin(yaw)*Math.cos(pitch),center.y+1400*Math.sin(pitch),center.z+1400*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    renderer.render(scene,camera);
    placeLabels(w,h);
    scheduleFrame();
  }
  function scale(f){
    transition=null;
    zoom=Math.max(.48,Math.min(3.5,zoom*f));
    requestDraw();
  }
  function rotate(dx,dy){
    if(view==='orders')return;
    transition=null;
    if(view!=='custom'){
      view='custom';
      document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed','false'));
    }
    yaw-=dx*.008;
    pitch=Math.max(-.15,Math.min(1.568,pitch+dy*.007));
    requestDraw();
  }
  const pointers=new Map();
  function separation(){
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||e.button!==0||pointers.size>=2)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    const point=pointers.get(e.pointerId);
    if(!point)return;
    const before=pointers.size===2?separation():0;
    const dx=e.clientX-point.x,dy=e.clientY-point.y;
    point.x=e.clientX;point.y=e.clientY;
    if(pointers.size===1)rotate(dx,dy);
    else if(before>3)scale(separation()/before);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    stage.addEventListener(type,e=>pointers.delete(e.pointerId));
  }
  stage.addEventListener('wheel',e=>{
    e.preventDefault();
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1);
    scale(Math.exp(-Math.max(-140,Math.min(140,pixels))*.0015));
  },{passive:false});
  stage.addEventListener('keydown',e=>{if(e.target!==stage)return;const k=e.key;
    if(k.startsWith('Arrow')||['+','=','-'].includes(k)){e.preventDefault();if(k==='ArrowLeft')rotate(-9,0);if(k==='ArrowRight')rotate(9,0);if(k==='ArrowUp')rotate(0,8);if(k==='ArrowDown')rotate(0,-8);if(k==='+'||k==='=')scale(1.15);if(k==='-')scale(1/1.15)}});
  function traceLight(){
    const total=routes.length?routes[routes.length-1].finish:0;
    const distance=(age%4)/4*total;
    for(const r of routes){
      r.dot.visible=moving&&view!=='chip'&&distance>=r.start&&distance<r.finish;
      if(r.dot.visible)r.dot.position.lerpVectors(r.p,r.q,(distance-r.start)/(r.finish-r.start));
    }
  }
  let last=0;
  function scheduleFrame(){
    const running=moving&&routes.length&&view!=='chip';
    if(!raf&&visible&&!document.hidden&&(needsDraw||transition||running))raf=requestAnimationFrame(frame);
  }
  function requestDraw(){needsDraw=true;scheduleFrame()}
  function frame(t){
    raf=0;
    if(!visible||document.hidden||!group)return;
    if(moving)age+=Math.min(.06,(t-last)/1000);
    last=t;
    if(transition){
      const motion=transition;
      const amount=Math.min(1,Math.max(0,(t-motion.start)/330));
      const ease=amount*amount*(3-2*amount);
      yaw=motion.yaw+motion.delta*ease;
      pitch=motion.pitch+(motion.toPitch-motion.pitch)*ease;
      zoom=motion.zoom+(1-motion.zoom)*ease;
      if(amount===1)transition=null;
      needsDraw=true;
    }
    if(needsDraw){
      needsDraw=false;draw();
    }else{
      traceLight();renderer.render(scene,camera);
    }
    scheduleFrame();
  }
  new ResizeObserver(requestDraw).observe(stage);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;scheduleFrame()}).observe(stage);
  document.addEventListener('visibilitychange',scheduleFrame);
  return {configure,preset,scale,setMoving(v){moving=v;draw()},layers(l,d){showLabels=l;showDims=d;draw()}};
};
