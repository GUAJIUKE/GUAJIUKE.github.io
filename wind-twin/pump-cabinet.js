// Model A. The original GLB is normalized by the scene loader (10 mm/source unit).
// The cabinet is drawn in 500 mm units. Its service side faces the aisle (-Z).
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
const mm=.0014935071232709033/10, base=20.761496, edge=.944, back=.377;
const centerZ=back-275*mm, left=edge-780*mm, u=500*mm;
const world=([x,y,z])=>[edge-(x+.644)*u, base+(y+.14)*u, centerZ-z*u];
const tail=(h)=>[left-106*mm,base+h*mm,centerZ];
export const liquidOut=tail(607),condensateIn=tail(1698.5);
export const cabinetView={eye:[.705,20.948,.135],at:[.87,20.896,.32],fov:79,cutaway:true};
export const portViews={
  'cooling-a':{eye:[.712,21.040,.192],at:[.827,21.003,.332],cutaway:true},
  'cooling-b':{eye:[.702,20.887,.186],at:[.832,20.850,.333],cutaway:true},
};

// Keep only CAD primitives from the supplied R134a cabinet. No external viewer, UI or scripts.
function skid(T){
  const V=(...a)=>new T.Vector3(...a),scene=new T.Group(),frame=new T.Group(),flow=[],pi=Math.PI;
  scene.add(frame);
  const steel=0x96afbe, dark=0x264054,black=0x132938,wht=0xd5e2e8,brass=0xd69a47,hot=0xe76124,liq=0x079b9a,cold=0x1472d4,out=0x14499a,rev=0x9951ce,oil=0xba7414
  function mesh(g,c,x,y,z,parent=scene,extra={}){let m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,metalness:.27,roughness:.37,...extra}));m.position.set(x,y,z);parent.add(m);return m}
  function box(x,y,z,a,b,d,c,p){return mesh(new T.BoxGeometry(a,b,d),c,x,y,z,p)}
  function cyl(x,y,z,r,h,c,axis='y',p){let m=mesh(new T.CylinderGeometry(r,r,h,r<.018?12:r<.07?24:48),c,x,y,z,p);if(axis=='z')m.rotation.x=pi/2;if(axis=='x')m.rotation.z=pi/2;return m}
  function ring(x,y,z,r,t,c,axis='z',p){let m=mesh(new T.TorusGeometry(r,t,8,r<.09?32:64),c,x,y,z,p);if(axis=='y')m.rotation.x=pi/2;if(axis=='x')m.rotation.y=pi/2;return m}
  function cap(x,y,z,r,h,c){let m=mesh(new T.SphereGeometry(r,48,24),c,x,y,z);m.scale.y=h/r;return m}
  function pipe(c,r,points,moving=true){let a=points.map(t=>V(...t)),path=new T.CurvePath(),s=a[0]
  for(let i=1;i<a.length;i++){let b=a[i],n=a[i+1];if(!n){path.add(new T.LineCurve3(s,b));break}let k=r===.048?Math.min(.16,b.distanceTo(a[i-1])*.44,b.distanceTo(n)*.44):Math.min(.09,b.distanceTo(a[i-1])*.42,b.distanceTo(n)*.42),u=b.clone().lerp(a[i-1],k/b.distanceTo(a[i-1])),v=b.clone().lerp(n,k/b.distanceTo(n));path.add(new T.LineCurve3(s,u));path.add(new T.QuadraticBezierCurve3(u,b,v));s=v}
  mesh(new T.TubeGeometry(path,Math.max(40,a.length*18),r,16,false),c,0,0,0);if(!moving)return
  flow.push({path,r,c})}
  function flange(x,y,z,r,axis){cyl(x,y,z,r,.045,steel,axis);for(let i=0;i<4;i++){let R=r===.15?.110:r===.115?.085:r===.09?.06:.75*r,a=R*Math.cos(i*pi/2+pi/4),b=R*Math.sin(i*pi/2+pi/4);cyl(x+(axis=='x'?0:a),y+(axis=='y'?0:axis=='x'?a:b),z+(axis=='z'?0:b),.009,.064,dark,axis)}}
  function plate(x,y,z,w,h,t,bg='#153c51',fg='white'){if(typeof document==='undefined')return;let cv=document.createElement('canvas');cv.width=512;cv.height=128;let ctx=cv.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=fg;ctx.font='bold 75px Microsoft YaHei';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(t,256,64,482);let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);scene.add(m)}
  // 顶部电气控制舱
  const begin=scene.children.length
  box(0,2.35,-.15,2.95,.58,.06,steel);box(0,2.066,.01,2.94,.025,.95,dark);box(0,2.36,-.08,2.86,.075,.08,dark)
  for(let y of [2.127,2.58]){box(0,y,.008,2.83,.062,.15,dark);for(let j=0;j<100;j++)box(-1.38+j*.028,y,.09,.009,.05,.01,steel)}
  for(let i=0;i<6;i++){let x=-1.31+i*.084;box(x,2.35,.06,.079,.31,.24,wht);box(x,2.35,.2,.055,.065,.05,i<3?0xbf503a:dark);for(let y of [2.23,2.47])cyl(x,y,.185,.014,.016,dark,'z')}
  for(let i=0;i<9;i++){let x=-.675+i*.089;box(x,2.35,.107,.085,.328,.29,0x345460);box(x,2.43,.26,.076,.035,.02,liq);for(let j=0;j<5;j++)box(x,2.37-j*.029,.258,.046,.013,.015,j==0?0x6adc96:black)}
  box(-.785,2.35,.13,.2,.33,.28,dark);plate(-.785,2.36,.275,.18,.068,'PLC','#078383')
  for(let x of [.34,.81]){box(x,2.35,.1,.394,.39,.41,0x334d5e);box(x,2.37,.31,.34,.31,.02,wht);plate(x,2.42,.33,.22,.075,x==.34?'VFD':'FAN');for(let i=0;i<7;i++)box(x-.12+i*.04,2.29,.328,.017,.07,.01,dark)}
  for(let i=0;i<12;i++)box(1.1+i*.025,2.35,.1,.022,.29,.27,i%3?steel:brass)
  const controlsEnd=scene.children.length
  for(const m of scene.children.slice(begin)){m.position.y=(m.position.y-2.35)*1.41+2.246;m.position.z+=.128;m.position.x=m.position.x*.275+.164;m.scale.x*=.275;m.scale.y*=1.41}
  for(let x of [-.27,.60])box(x,2.18,.04,.042,.868,.88,steel)
  for(let y of [1.75,2.61]){box(.164,y,.04,.88,.042,.88,steel);box(.164,y,.485,.88,.055,.035,dark)}
  box(.164,2.18,-.41,.86,.828,.04,wht)
  plate(.164,1.75,.506,.525,.05,'电控舱   /   PLC     VFD')
  box(.164,2.693,.028,.946,.039,.966,0x397c89).rotation.z=-.023
  for(let z of [-.45,.51])box(.164,2.718,z,.946,.055,.019,0x397c89).rotation.z=-.023
  for(let x of [-.171,.66])box(x,1.695,0,.065,.06,1.04,dark,frame)
  // Fit the PLC bay between the two service risers.
  for(const m of scene.children.slice(begin)){m.position.y=1.35+.79*(m.position.y-1.75);m.scale.y*=.79;m.position.x=.244+.96*(m.position.x-.164);m.scale.x*=.96}
  // Reposition the original devices as a group. Trim only the upper edge of the mounting plate.
  const controls=scene.children.slice(begin,controlsEnd)
  for(const m of controls)m.position.y-=.042
  const ctrlPlate=controls[0]
  ctrlPlate.position.y-=.012
  ctrlPlate.scale.y-=.024/.58
  const shieldParts=scene.children.slice(-3)
  for(const m of frame.children)m.position.y-=.40
  // Frame 780 x 550 x 1780 mm. 1 world unit = 500 mm.
  const cabinet={left:-.644,right:.916,front:.55,back:-.55,top:3.42,foot:-.14}
  const gasX=-.343,gasY=3.23,gasH=Math.round((gasY+.14)*500).toLocaleString('en-US')
  const splitY=2.22,tx=-.365,rx=.786,rz=.30,tz=0,px=tx+.376
  // HE-1318, mm: axial suction, pump center 200 above foot, 80 to discharge and 466 to reverse port.
  function plan(x,y,z=0){return [px+x+.04,y+.06,z]}
  function mounted(m){m.position.set(...plan(...m.position.toArray()));return m}
  const [tailX,,tailZ]=plan(.732,.41)
  const cargo=new T.Group(),clad=new T.Group(),liftParts=[],forkParts=[],gold=0xf5a42c,ink=0x163447
  frame.add(cargo,clad)
  // Dimensions in 500 mm units. The pad is the datum for the unchanged process assembly.
  const selectable={lift:liftParts,fork:forkParts,beam:[],brace:[],joint:[],foot:[],split:[]}
  const beamGold=0xeb8215,braceBlue=0x057c83,linerColor=0x1a4964
  function part(m,kind){m.userData.transport=kind;selectable[kind].push(m);return m}
  const columnShells=[]
  function rhs(x,y,z,width,height,wall,len,axis,col,parent=frame){
   const a=rectangle(new T.Shape(),-width/2,-height/2,width,height)
   a.holes.push(rectangle(new T.Path(),-width/2+wall,-height/2+wall,width-2*wall,height-2*wall))
   const g=new T.ExtrudeGeometry(a,{depth:len,bevelEnabled:false})
   g.translate(0,0,-len/2)
   const m=mesh(g,col,x,y,z,parent)
   if(axis==='x')m.rotation.y=pi/2
   if(axis==='y')m.rotation.x=-pi/2
   return m
  }
  function sectionShape(shape,depth,x,y,z,col){
   const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:40})
   return mesh(g,col,x,y,z,cargo)
  }
  function rectangle(path,x,y,w,h){
   path.moveTo(x,y);path.lineTo(x+w,y);path.lineTo(x+w,y+h);path.lineTo(x,y+h);path.closePath();return path
  }
  const pocketCenters=[-.39,.39]
  for(const z of pocketCenters){
   part(rhs(.136,-.07,z,.272,.14,.006,1.56,'x',0x334c60,cargo),'fork')
   for(const x of [-.6425,.9145])part(rhs(x,-.07,z,.272,.14,.006,.003,'x',gold,cargo),'fork')
  }
  for(const x of [-.614,.886]){
   for(const z of [-.538,.538])box(x,-.07,z,.06,.14,.024,0x284b5e,cargo)
   for(const z of [-.52,.52]){
    // Hollow 30 x 30 x 3 post, with steel load transfer at both ends.
    for(const [lo,hi] of [[.012,splitY-.016],[splitY+.016,3.262]]){
     const shell=rhs(x,(lo+hi)/2,z,.06,.06,.006,hi-lo,'y',steel)
     columnShells.push(shell)
    }
    // Matching seats are separated on the horizontal parting plane.
    const dx=x<0?1:-1,dz=z>0?-1:1
    for(const sign of [-1,1]){
     part(box(x+dx*.031,splitY+sign*.008,z+dz*.023,.121,.016,.105,sign===1?beamGold:ink,frame),'split')
     part(box(x,splitY+sign*.048,z,.060,.064,.060,linerColor,frame),'split')
     for(const u of [0,.051])part(cyl(x+dx*.063,splitY+sign*.025,z+dz*u,.014,.018,steel,'y',frame),'split')
    }
    part(box(x,.006,z,.06,.012,.06,ink,cargo),'foot')
    for(const [mode,base,sign] of [['joint',3.262,-1],['foot',.012,1]]){
     part(box(x,base+sign*.085,z,.046,.17,.046,linerColor,cargo),mode)
     for(const d of [.047,.125]){
      const y=base+sign*d
      part(cyl(x,y,z,.009,.06,gold,'x',cargo),mode)
      for(const dir of [-1,1]){
       part(cyl(x+dir*.029,y,z,.015,.0012,ink,'x',cargo),mode)
       part(cyl(x+dir*.0294,y,z,.009,.001,0xf8b542,'x',cargo),mode)
      }
     }
    }
   }
  }
  for(const z of [-.247,.247])box(.136,-.08,z,1.56,.12,.014,ink,cargo)
  for(const [x,w] of [[.315,.86],[tx,.39]]){
   box(x,-.13,0,w,.02,.48,0x516b7c,x===tx?scene:cargo).userData.inletBase=x===tx
   for(const dx of [-1,1])for(const dz of [-1,1])cyl(x+dx*(w/2-.023),-.115,dz*.223,.014,.01,steel,'y',x===tx?scene:cargo).userData.inletBase=x===tx
  }
  const footX=px+.39
  for(const sgn of [-1,1]){
   box(footX,-.114,sgn*.18,.60,.012,.08,steel,cargo)
   box(footX,-.095,sgn*.145,.60,.012,.064,steel,cargo).rotation.x=sgn*.68
   for(const a of [-1,1])cyl(footX+a*.24,-.099,sgn*.18,.016,.02,ink,'y',cargo)
  }
  box(footX,-.075,0,.60,.012,.242,steel,cargo)
  for(const x of [px+.125,px+.517])box(x,.035,0,.022,.216,.21,steel,cargo)
  // Recessed steel lifting eyes with genuine open bores and individual corner shoes.
  const lugPoints=[]
  for(const x of [-.584,.856])for(const side of [1,-1]){
   const z=side*.52
   const eye=new T.Shape()
   eye.moveTo(-.06,0);eye.lineTo(.06,0);eye.lineTo(.049,.079)
   eye.absarc(0,.079,.049,0,Math.PI,false);eye.lineTo(-.06,0);eye.closePath()
   const hole=new T.Path();hole.absarc(0,.079,.024,0,2*pi,true);eye.holes.push(hole)
   part(sectionShape(eye,.020,x,3.282,z-.01,gold),'lift')
   lugPoints.push([x,3.361,z])
   part(box(x,3.272,z,.12,.02,.06,ink,cargo),'joint')
   // Bearing shoe bridges to the top perimeter rail; the insert extends inside the post.
   const dir=x<0?1:-1
   const gus=new T.Shape()
   gus.moveTo(0,0);gus.lineTo(dir*.082,0);gus.lineTo(0,-.10);gus.closePath()
   part(sectionShape(gus,.008,x,3.262,z-side*.024-.004,linerColor),'joint')
   for(const a of [-1,1]){
    const rib=new T.Shape()
    rib.moveTo(0,0);rib.lineTo(a*.019,0);rib.lineTo(0,.038);rib.closePath()
    let stiff=part(sectionShape(rib,.008,x-.004,3.282,z+a*.01,0xf7b343),'joint')
    stiff.rotation.y=-pi/2;stiff.position.x=x+.004
   }
  }
  for(const z of [-.52,.52])box(.136,z>0?3.387:3.239,z,1.44,.046,.036,steel,frame)
  for(const x of [-.614,.886])box(x,2.6,0,.06,.06,.98,steel,frame)
  // Corner cutouts leave the eyes clear of the inspection cover.
  box(-.475,3.418,0,.338,.004,.76,wht,frame)
  box(.805,3.418,0,.222,.004,.76,wht,frame)
  for(const z of [-.465,.465]){
   box(.136,3.418,z,1.21,.004,.17,wht,frame)
   if(z<0)box(.136,3.331,z,1.18,.138,.018,steel,clad);else box(.252,3.331,z,.948,.138,.018,steel,clad)
  }
  for(const z of [-.285,.375])box(.194,3.418,z,1.0,.004,z<0?.19:.01,wht,frame)
  // Removable folded aluminium covers; pierce the panels at projecting service hardware.
  function sheet(w,h,x,y,z,holes,rot=0){
   let sh=rectangle(new T.Shape(),-w/2,0,w,h)
   for(const [a,b,c,d] of holes)sh.holes.push(rectangle(new T.Path(),a-c/2,b-d/2,c,d))
   const m=mesh(new T.ExtrudeGeometry(sh,{depth:(rot||z<0) ? .0014 : .0016,bevelEnabled:false}),0xd3e4ed,x,y,z,clad);m.rotation.y=rot
  }
  for(const [lo,hi] of [[0,splitY-.003],[splitY+.003,3.26]]){
   sheet(1.56,hi-lo,.136,lo,-.55,[])
   sheet(1.09,hi-lo,-.642,lo,0,[],-pi/2)
  }
  sheet(1.21,.14,.136,3.26,-.55,[])
  sheet(.758,.14,-.642,3.26,0,[],-pi/2)
  sheet(.758,.082,.914,3.318,0,[],pi/2)
  for(const u of [-.221,.221])sheet(.316,.12,.914,3.198,-u,[],pi/2)
  sheet(1.09,splitY-.003,.914,0,0,[[0,1.074,.116,.116]],pi/2)
  sheet(1.09,3.198-splitY-.003,.914,splitY+.003,0,[],pi/2)
  for(const u of [-.462,.462])sheet(.166,.062,.914,3.198,-u,[],pi/2)
  sheet(1.556,1.258,.136,.003,.549,[[.044,1.074,.27,.27],[.510,.858,.27,.27]])
  sheet(1.556,splitY-1.274,.136,1.271,.549,[])
  sheet(1.21,1.177,.136,splitY+.003,.549,[[gasX-.136,gasY-splitY-.003,.158,.158]])
  for(const x of [-.5555,.8275])sheet(.173,1.037,x,splitY+.003,.549,[])
  for(const y of [1.265,splitY-.005])box(.136,y,.549,1.556,.006,.005,ink,clad)
  for(const y of [.585,1.755,2.706]){
   for(const x of [-.58,.851])for(const dy of [-.31,.31])cyl(x,y+dy,.553,.012,.006,dark,'z',clad)
   box(.758,y,.56,.035,.182,.02,ink,clad)
  }
  for(const y of [.25,1.995])for(let j=0;j<5;j++)box(.136,y+j*.042,.553,.84,.012,.008,0x536d7d,clad)
  box(.136,1.78,.553,.75,.285,.01,ink,clad)
  box(.136,1.609,.554,.75,.022,.012,0x009b99,clad)
  function facadeTitle(){if(typeof document==='undefined')return;
   const c=document.createElement('canvas');c.width=640;c.height=200
   const k=c.getContext('2d');k.fillStyle='white';k.font='bold 64px Microsoft YaHei';k.fillText('氟泵循环单元',44,89);k.font='40px Arial';k.fillStyle='#97e8eb';k.fillText('60 kW     /     R134a',45,156)
   const m=new T.Mesh(new T.PlaneGeometry(.74,.28),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true}));m.position.set(.136,1.78,.56);clad.add(m)
  }
  facadeTitle()
  const hatch=new T.Group();frame.add(hatch)
  // Flush lift-off cover above the two top entries and PSV
  box(.194,3.414,.09,.994,.008,.554,0x21818d,hatch)
  for(let x of [-.269,.657])for(let z of [-.153,.333])cyl(x,3.419,z,.014,.002,dark,'y',hatch)
  for(let x of [-.285,.673])box(x,3.419,.09,.005,.002,.445,0xa9e5e6,hatch)
  for(let z of [-.173,.353])box(.194,3.419,z,.89,.002,.005,0xa9e5e6,hatch)
  plateOnCover()
  function plateOnCover(){if(typeof document==='undefined')return;
   const c=document.createElement('canvas');c.width=512;c.height=144
   const cx=c.getContext('2d');cx.font='bold 65px Microsoft YaHei';cx.textAlign='center';cx.fillStyle='white';cx.fillText('罐顶检修盖',256,95)
   const m=new T.Mesh(new T.PlaneGeometry(.46,.13),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true}))
   m.position.set(.194,3.419,.09);m.rotation.x=-pi/2;hatch.add(m);return m
  }
  box(.136,3.41,.544,1.21,.02,.012,dark,frame)
  for(const x of [-.614,.886])for(const z of [-.35,.35])box(x,3.275,z,.06,.25,.05,steel,frame)
  for(let x of [-.614,.886])for(let y of [.207,1.30,2.37])box(x,y,0,.048,.05,.98,steel,frame)
  for(let y of [1.2,1.3,2.015])box(.136,y,-.50,1.44,.06,.06,steel,frame)
  // Independent rear tension straps, staggered in depth. No joint at the crossing.
  const braceEnds=[]
  for(const [mid,dy] of [[1.11,1.82],[2.65,.40]])for(const sign of [-1,1]){
   const z=sign===1?-.542:-.534
   const dx=1.36*sign
   const strap=part(box(.136,mid,z,.05,Math.hypot(dx,dy)+.050,.006,braceBlue,frame),'brace')
   strap.rotation.z=-Math.atan2(dx,dy)
   for(const j of [-1,1]){
    const x=.136+j*dx/2,y=mid+j*dy/2
    braceEnds.push([x,y,z])
    const dir=Math.sign(x-.136)
    part(box(x+.005*dir,y,-.526,.07,.123,.008,linerColor,frame),'brace')
    part(box(x+.038*dir,y,-.536,.004,.123,.027,linerColor,frame),'brace')
    part(cyl(x,y,(z-.526)/2,.009,-.526-z+.008,gold,'z',frame),'brace')
    part(cyl(x,y,z-.0036,.017,.0012,0xf7ac35,'z',frame),'brace')
    for(const d of [-1,1])part(cyl(x+.070*Math.sign(x-.136),y+d*.034,-.549,.011,.002,ink,'z',frame),'brace')
   }
  }
  // Strong axis vertical. Top of the two 40 mm deep members meets both transverse bearers.
  for(const z of [.39,-.50]){
   part(rhs(.136,2.46,z,.06,.08,.006,1.44,'x',beamGold),'beam')
   for(const x of [-.614,.886]){
    if(z>0)part(box(x,2.46,.455,.06,.08,.13,linerColor,frame),'beam')
    const dir=x<0?1:-1
    part(box(x+dir*.068,2.412,z,.076,.016,.06,ink,frame),'beam')
    const g=new T.Shape()
    g.moveTo(0,0);g.lineTo(dir*.076,0);g.lineTo(0,-.095);g.closePath()
    part(sectionShape(g,.012,x+dir*.03,2.404,z-.006,linerColor),'beam')
   }
  }
  // 240 mm ID, straight shell 583 mm, two 2:1 heads. Outer envelope includes an illustrative allowance.
  for(const sign of [-1,1]){
   for(const z of [.505,-.493])part(rhs(.136,splitY+sign*.027,z,.042,.042,.004,1.44,'x',sign>0?0x177b80:dark),'split')
   for(const x of [-.614,.886])part(rhs(x,splitY+sign*.027,0,.042,.042,.004,.923,'z',sign>0?0x177b80:dark),'split')
  }
  function jointPair(x,z,r){
   for(const sign of [-1,1]){
    const y=splitY+sign*.017
    part(cyl(x,y,z,r,.034,sign>0?0x21858a:ink,'y'),'split')
    part(cyl(x,splitY+sign*.038,z,r*.71,.012,steel,'y'),'split')
    for(let k=0;k<4;k++){
     const t=pi*(k+.5)/2
     part(cyl(x+r*.83*Math.cos(t),splitY+sign*.04,z+r*.83*Math.sin(t),.008,.012,brass,'y'),'split')
    }
   }
  }
  const vesselStart=scene.children.length;jointPair(rx,rz,.060)
  for(const m of scene.children.slice(vesselStart))m.userData.reverseBranch=true
  cyl(.136,2.88,tz,.25,1.166,steel,'x')
  for(let x of [-.447,.719]){let dome=mesh(new T.SphereGeometry(.25,48,32),steel,x,2.88,tz);dome.scale.x=.5;ring(x,2.88,tz,.25,.005,dark,'x')}
  for(let x of [-.21,.49]){
   cyl(x,2.88,tz,.256,.052,dark,'x')
   part(box(x,2.606,tz,.135,.092,.34,dark,frame),'beam')
   part(rhs(x,2.53,-.046,.06,.06,.005,.968,'z',0x4f8496),'beam')
   box(x,1.084,-.456,.06,2.168,.06,steel,frame)
   box(x,2.33,-.456,.06,.22,.06,steel,frame)
  }
  plate(.136,2.808,tz+.258,.536,.078,'卧式储液罐  30 L')
  const n5Root=2.88-.25 // receiver underside, 1385 mm above base
  for(const m of scene.children.slice(vesselStart))if(m.isMesh&&m.position.y>=2.6)m.userData.vessel=true
  // Separate 12 o'clock tank sockets. Axis parallel to Y, z=0.
  const returnX=.372,reverseX=.156,returnY=3.257,reverseY=3.308
  for(const [x,r0,c] of [[returnX,.034,liq],[reverseX,.018,rev]]){
   cyl(x,3.137,0,r0+.018,.033,steel,'y')
   cyl(x,3.158,0,r0+.010,.011,c,'y')
  }
  pipe(liq,.034,[[.905,returnY,0],[returnX,returnY,0],[returnX,3.124,0]])
  const targets=[],amber=0xdc610a,red=0xc73534
  // DN40 suction line. Units here are 500 mm. Four-bolt RF pairs are layout proposals.
  const inox=0xb4c8d7,edge40=0x63859c,guide40=0x096b78,gasket40=0x009e91
  const splitBolts=[],lineParts=new Set()
  function onLine(id,build){
   const n=scene.children.length
   hardware(id,build)
   for(const m of scene.children.slice(n))lineParts.add(m)
  }
  function boltHex(x,y,z,r,h,axis,metal){
   const m=mesh(new T.CylinderGeometry(r,r,h,6),metal,x,y,z)
   if(axis==='x')m.rotation.z=pi/2
   if(axis==='z')m.rotation.x=pi/2
   return m
  }
  // Make four actual holes and a through bore on both members of the joint.
  function rfPair(id,x,y,ax,spacer=0){
   const vert=ax==='y',pitch=.110
   const point=(d,u=0,v=0)=>vert?[x+u,y+d,tz+v]:[x+d,y+u,tz+v]
   const washer=(d,r,h,col)=>sleeve([...point(d),ax],-h*250,h*250,r*500,21.15,col)
   const holes=Array.from({length:4},(_,i)=>[pitch*Math.cos(pi/4+pi*i/2),pitch*Math.sin(pi/4+pi*i/2)])
   onLine(id,()=>{
    const z=spacer/2
    if(spacer)washer(0,.088,spacer,0x39788a)
    for(const side of [-1,1]){
     const q=z+(spacer?.004:.002)
     const shape=new T.Shape()
     shape.absarc(0,0,.15,0,2*pi,false)
     for(const [u,v,r] of [[0,0,.0423],...holes.map(([a,b])=>[a,b,.018])]){
      const h=new T.Path();h.absarc(u,v,r,0,2*pi,true);shape.holes.push(h)
     }
     const g=new T.ExtrudeGeometry(shape,{depth:.036,bevelEnabled:false,curveSegments:40})
     g.translate(0,0,-.018)
     const m=mesh(g,vert&&side>0?0x76bdbd:side>0?inox:0x92aabd,...point(side*(q+.022)))
     if(vert)m.rotation.x=-pi/2;else m.rotation.y=pi/2
     washer(side*(q+.002),.088,.004,edge40)
     if(vert){
      const a=[...point(0),ax]
      if(side>0){
       // N5 stub ends at the upper butt weld. V1 runs down to the J1 hub.
       const reach=(n5Root-splitY)*500
       const neck=turned(a,[[21.15,161],[24.15,161],[24.15,reach-9],[26,reach-6],[29,reach-4],[29,reach+6],[21.15,reach+6]],0x76bdbd)
       neck.userData.n5=true
       ring(x,n5Root+.002,tz,.058,.004,edge40,'y')
      }else{
       turned(a,[[21.15,-21],[32,-21],[24.15,-39],[24.15,-46],[21.15,-46]],inox)
       ring(x,y-.092,tz,.0483,.0025,edge40,'y')
      }
     }
    }
    if(spacer){for(const sign of [-1,1])washer(sign*(z+.002),.087,.004,gasket40)}
    else {const pad=washer(0,.087,.004,gasket40);if(id==='J1')splitBolts.push(pad)}
    const first=scene.children.length,seat=z+(spacer?.044:.042)
    for(const [u,v] of holes){
     cyl(...point(0,u,v),.016,2*seat+.072,edge40,ax)
     for(const sign of [-1,1]){
      cyl(...point(sign*(seat+.003),u,v),.031,.006,dark,ax)
      boltHex(...point(sign*(seat+.018),u,v),.0275,.024,ax,0xc39146)
      cyl(...point(sign*(seat+.033),u,v),.015,.007,steel,ax)
     }
    }
    if(id==='J1')splitBolts.push(...scene.children.slice(first))
   })
  }
  // Pipe appears as a drawn stainless tube. Small bands mark the upstream and downstream legs.
  const v1Y=splitY+.20 // centre 1280 mm; RF at 1181, weld at 1341
  function riser40(y0,y1,flowEnd=y1,moving=true){
   const n=scene.children.length
   pipe(inox,.048,[[tx,y0,tz],[tx,flowEnd,tz]],moving)
   const m=scene.children[n]
   m.geometry=new T.CylinderGeometry(.0483,.0483,y0-y1,64,1,true)
   m.position.set(tx,(y0+y1)/2,tz)
   m.material.metalness=.32;m.material.roughness=.25
   const inner=cyl(tx,(y0+y1)/2,tz,.0423,y0-y1,0x39596c)
   inner.geometry=new T.CylinderGeometry(.0423,.0423,y0-y1,56,1,true)
   inner.material.side=T.BackSide
  }
  onLine('L40',()=>{
  // Keep the hydraulic centreline. The real N5 neck is already present.
   const start=scene.children.length
   pipe(inox,.048,[[tx,n5Root,tz],[tx,splitY+.004,tz]])
   const carrier=scene.children[start];scene.remove(carrier);carrier.geometry.dispose()
   riser40(splitY-.092,1.234+.004)
   for(const y of [2.055,1.336])cyl(tx,y,tz,.049,.025,liq)
   const n=scene.children.length
   pipe(inox,.048,[[tx,.658,tz],[tx,.28,tz],plan(-.20,.22)])
   const bend=new T.CurvePath()
   const R=.114,cy=.28+R
   bend.add(new T.LineCurve3(V(tx,.658,tz),V(tx,cy,tz)))
   bend.add(new T.CubicBezierCurve3(V(tx,cy,tz),V(tx,cy-.55228475*R,tz),V(tx+R-.55228475*R,.28,tz),V(tx+R,.28,tz)))
   bend.add(new T.LineCurve3(V(tx+R,.28,tz),V(tx+.216,.28,tz)))
   scene.children[n].geometry=new T.TubeGeometry(bend,88,.0483,48,false)
   flow.at(-1).path=bend
   ring(tx,cy,tz,.0483,.0026,edge40,'y')
   cyl(tx,.508,tz,.049,.027,cold)
  })
  rfPair('J1',tx,splitY,'y')
  // Weld-end spool, removable screen from the cabinet front.
  const wIn=1.234,wOut=.662
  onLine('S2',()=>{
   for(const [y,side] of [[wIn,1],[wOut,-1]]){
    const neck=.948+side*.168
    cyl(tx,(neck+y)/2,tz,.0483,Math.abs(y-neck)+.008,inox)
    ring(tx,y,tz,.0483,.004,edge40,'y')
    for(const e of [-1,1])ring(tx,y+e*.004,tz,.0483,.0011,steel,'y')
    ring(tx,neck+side*.021,tz,.050,.003,edge40,'y')
   }
  })
  rfPair('F4',tx+.189,.28,'x',.046)
  // V1: full-port welded ball valve, normally locked open. Layout envelope only.
  onLine('V1',()=>{
   const a=[tx,v1Y,tz,'y']
   turned(a,[[21.15,-79],[32,-79],[32,-52],[42,-35],[46,-23],[46,23],[42,35],[32,43],[24.15,46],[24.15,61],[21.15,61]],0x76bdbd)
   for(const sign of [-1,1]){
    ring(tx,v1Y+sign*.060,tz,.088,.003,edge40,'y')
   }
   ring(tx,v1Y+.122,tz,.0483,.0035,edge40,'y')
   cyl(tx,v1Y,tz+.116,.042,.084,steel,'z')
   cyl(tx,v1Y,tz+.146,.049,.017,edge40,'z')
   boltHex(tx,v1Y,tz+.171,.038,.03,'z',brass)
   cyl(tx,v1Y,tz+.201,.018,.042,dark,'z')
   cyl(tx,v1Y,tz+.211,.051,.009,edge40,'z')
   box(tx,v1Y+.066,tz+.222,.042,.187,.012,steel)
   cyl(tx,v1Y,tz+.230,.029,.009,inox,'z')
   boltHex(tx,v1Y,tz+.240,.021,.014,'z',dark)
   box(tx,v1Y+.099,tz+.223,.051,.108,.026,0xff8515)
   for(const y of [.045,.153])cyl(tx,v1Y+y,tz+.223,.0255,.026,0xff8515,'z')
   plate(tx,v1Y+.115,tz+.237,.043,.024,'V1','#993400')
   box(tx+.034,v1Y-.028,tz+.222,.034,.021,.023,edge40)
   ring(tx+.041,v1Y-.042,tz+.242,.019,.004,steel,'z')
   box(tx+.041,v1Y-.066,tz+.242,.047,.037,.022,0xffb520)
   cyl(tx+.041,v1Y-.065,tz+.254,.005,.003,dark,'z')
  })
  // Structural guide on a front-to-rear rail; no bracket attaches to the cover or electrical bay.
  const guideY=1.960
  onLine('S1',()=>{
   rhs(-.614,guideY,0,.06,.06,.006,.98,'z',steel,scene)
   box(-.578,guideY,0,.012,.11,.172,guide40)
   for(const z of [-.066,.066])boltHex(-.566,guideY,z,.012,.014,'x',brass)
   box(-.500,guideY,0,.144,.05,.050,edge40)
   const gusset=new T.Shape()
   gusset.moveTo(0,0);gusset.lineTo(.116,0);gusset.lineTo(0,-.060);gusset.closePath()
   mesh(new T.ExtrudeGeometry(gusset,{depth:.008,bevelEnabled:false}),guide40,-.572,guideY-.024,-.004)
   // Left and right semicircular shells, sliding liner and two bolted ears.
   for(const sign of [-1,1]){
    for(const [r0,r1,h,c] of [[.0487,.054,.054,black],[.054,.065,.060,guide40]]){
     const profile=[[r0,-h/2],[r1,-h/2],[r1,h/2],[r0,h/2],[r0,-h/2]].map(p=>new T.Vector2(...p))
     mesh(new T.LatheGeometry(profile,48,sign>0?.035:pi+.035,pi-.07),c,tx,guideY,0,scene,{side:T.DoubleSide})
    }
    for(const z of [-.080,.080])box(tx+sign*.010,guideY,z,.015,.060,.043,guide40)
   }
   for(const z of [-.082,.082]){
    cyl(tx,guideY,z,.008,.081,steel,'x')
    for(const side of [-1,1])boltHex(tx+side*.026,guideY,z,.015,.016,'x',brass)
   }
  })
  onLine('S2',()=>{
   cyl(tx,.948,tz,.085,.342,0x226870)
   for(const y of [.79,1.106])cyl(tx,y,tz,.091,.024,steel)
   for(let y=.85;y<1.055;y+=.018)ring(tx,y,tz,.085,.002,guide40,'y')
   cyl(tx,.948,.081,.066,.064,edge40,'z')
   boltHex(tx,.948,.12,.064,.024,'z',brass)
   plate(tx,.948,.134,.11,.036,'粗滤 ↓')
  })
  const startPump=scene.children.length
  cyl(-.088,.22,0,.074,.195,steel,'x')
  cyl(-.032,.22,0,.185,.125,0x137380,'x')
  cyl(.032,.22,0,.20,.04,dark,'x')
  ring(-.094,.22,0,.145,.012,steel,'x')
  cyl(-.04,.424,0,.055,.216,0x137380)
  flange(-.04,.5175,0,.115,'y')
  cyl(.301,.22,0,.141,.50,0x176382,'x')
  for(let x of [.063,.54])cyl(x,.22,0,.148,.023,dark,'x')
  cyl(.572,.22,0,.116,.043,steel,'x')
  cyl(.602,.22,0,.079,.024,dark,'x')
  box(.416,.22,.206,.148,.125,.181,dark)
  box(.416,.22,.294,.16,.14,.012,steel)
  cyl(.51,.22,.222,.024,.052,brass,'x')
  plate(.22,.22,.146,.228,.075,'1.1 kW')
  for(const m of scene.children.slice(startPump)){mounted(m);m.userData.pumpMain=true}
  pipe(out,.034,[[px,.60,0],[px,1.074,0],[.905,1.074,0]])
  const returnStart=scene.children.length
  pipe(rev,.018,[plan(.605,.27),[tailX,.33,tailZ],[tailX,.59,tailZ],[rx,.708,rz],[rx,splitY,rz]])
  pipe(rev,.018,[[rx,splitY,rz],[rx,2.54,rz],[.638,2.65,.33],[.638,reverseY,.33],[reverseX,reverseY,.33],[reverseX,reverseY,0],[reverseX,3.124,0]])
  flange(tailX,.4475,tailZ,.09,'y')
  for(const m of scene.children.slice(returnStart))m.userData.reverseBranch=true
  // isolation and service fittings. The handles are fixed in the normal operating state.
  function hardware(id,build){const i=scene.children.length;build();for(const part of scene.children.slice(i)){part.userData.id=id;targets.push(part)}}
  function valve(id,x,y,z,r,ax){
  hardware(id,()=>{
  const horiz=ax==='x', front=z+r+.064
  cyl(x,y,z,r*.87,3.4*r,brass,ax)
  mesh(new T.SphereGeometry(r,32,20),brass,x,y,z)
  for(let k of [-1,1]){
   const u=x+(horiz?k*r*1.46:0),v=y+(horiz?0:k*r*1.46)
   const nut=mesh(new T.CylinderGeometry(r*.98,r*.98,.038,6),steel,u,v,z)
   if(horiz)nut.rotation.z=pi/2
   cyl(x+(horiz?k*r*1.87:0),y+(horiz?0:k*r*1.87),z,.68*r,.05,brass,ax)
  }
  cyl(x,y,(front+z)/2,.034,front-z,dark,'z')
  cyl(x,y,front,.05,.032,steel,'z')
  const l=r*2.6
  box(x+(horiz?l*.32:0),y+(horiz?0:l*.32),front+.029,horiz?l+.075:.042,horiz?.042:l+.075,.03,amber)
  cyl(x,y,front+.05,.019,.022,dark,'z')
  if(id==='V3'){ring(x+.043,y-.042,front+.05,.024,.006,steel);box(x+.043,y-.071,front+.05,.054,.045,.024,0xffbf16)}
  })}
  valve('V2',.387,1.074,0,.076,'x')
  hardware('F2',()=>{
   const x=.7,y=1.074
   cyl(x,y,0,.089,.204,0x124f78,'x')
   for(const k of [-1,1]){
    cyl(x+k*.102,y,0,.092,.012,steel,'x')
    cyl(x+k*.117,y,0,.058,.018,edge40,'x')
    ring(x+k*.126,y,0,.034,.004,brass,'x')
   }
   plate(x,y,.09,.167,.056,'精滤 →')
  })
  valve('V3',.638,2.825,.33,.056,'y')
  valve('V4',.602,returnY,0,.068,'x')
  // Concept envelope of a replaceable relief cartridge on a factory-integrated vapour tapping.
  // The 90 mm height above shell is a packaging target, not a vendor dimension.
  hardware('PSV',()=>{
   cyl(-.006,3.121,tz,.088,.058,steel)
   ring(-.006,3.139,tz,.08,.008,steel,'y')
   cyl(-.006,3.154,tz,.078,.016,dark)
   cyl(-.006,3.192,tz,.070,.067,brass)
   cyl(-.006,3.191,tz-.085,.039,.102,brass,'z')
   mesh(new T.CylinderGeometry(.048,.048,.03,6),steel,-.006,3.191,tz-.127).rotation.x=pi/2
   mesh(new T.CylinderGeometry(.076,.076,.031,6),dark,-.006,3.234,tz)
   cyl(-.006,3.267,tz,.057,.054,red)
   ring(-.006,3.261,tz,.058,.005,red,'y')
   cyl(-.006,3.298,tz,.049,.024,red)
   cyl(-.006,3.191,tz-.143,.032,.003,black,'z')
   ring(-.006,3.191,tz-.144,.032,.003,brass)
  })
  let reliefView=''
  // The two local transmitters sense sidewall pressure. PT1 uses the existing gap between inlet flanges.
  const sense=0x037989,impulse=0xb3612b
  function transmitter(id,x,y,base){
   hardware(id,()=>{
    cyl(x,y,base/2,.019,base,steel,'z')
    const z=base
    mesh(new T.CylinderGeometry(.041,.041,.05,6),brass,x,y,z+.015).rotation.x=pi/2
    cyl(x,y,z+.097,.054,.124,steel,'z')
    for(const dz of [.052,.144])ring(x,y,z+dz,.053,.005,dark)
    cyl(x,y,z+.162,.056,.038,sense,'z')
    cyl(x,y,z+.195,.041,.034,dark,'z')
    box(x,y,z+.231,.108,.096,.076,black)
    plate(x,y,z+.271,.104,.054,id,'#006275')
    cyl(x,y-.061,z+.23,.022,.039,steel)
    cyl(x,y-.089,z+.23,.015,.025,dark)
   })
  }
  const beforePT1=scene.children.length
  transmitter('PT1',-.227,.22,.18)
  for(const m of scene.children.slice(beforePT1))mounted(m)
  cyl(px,.873,0,.048,.085,steel)
  transmitter('PT2',px,.873,.072)
  // P1: rear-entry gauge on a dedicated bracket below the controls.
  // The DN25 branch and the gauge are at 607 mm elevation. Distances in 500 mm units.
  const p2x=.646,p2y=.858,p2z=.395
  const gx=.18,gy=1.074,zTap=.074,zSocket=.474
  const gaugeTubeMM=Math.round((zSocket-zTap)*500)
  box(.136,1.253,.482,1.44,.041,.049,dark,frame)
  // Short rail to right post, clear of V2 lever.
  for(const y of [p2y-.084,p2y+.084]){
   box(.801,y,.49,.174,.031,.034,steel,frame)
   cyl(.881,y,.524,.011,.02,steel,'z',frame)
  }
  for(const x of [gx-.09,gx+.09]){
   box(x,1.21,.49,.038,.105,.032,steel,frame)
   cyl(x,1.252,.515,.011,.02,steel,'z',frame)
  }
  function gaugeDial(gx,gy,label){
   cyl(gx,gy,.502,.026,.062,steel,'z')
   box(gx,gy,.516,.262,.258,.023,dark)
   box(gx,gy,.532,.25,.246,.012,steel)
   for(let dx of [-.109,.109])for(let dy of [-.106,.106])cyl(gx+dx,gy+dy,.543,.009,.012,black,'z')
   cyl(gx,gy,.57,.106,.076,dark,'z')
   cyl(gx,gy,.611,.101,.018,steel,'z')
   ring(gx,gy,.622,.094,.008,steel)
if(typeof document==='undefined')return
  const cv=document.createElement('canvas');cv.width=cv.height=512
  const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,512,512);c.translate(256,256)
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=c.strokeStyle='#13344b'
  for(let i=0;i<=40;i++){let a=Math.PI*(.75+i*1.5/40),x=Math.cos(a),y=Math.sin(a);c.lineWidth=i%5?3:7;c.beginPath();c.moveTo(230*x,230*y);c.lineTo((i%5?211:190)*x,(i%5?211:190)*y);c.stroke();if(i%10===0){c.font='bold 44px Arial';c.fillText(i/10,x*154,y*154)}}
  c.font='bold 48px Arial';c.fillText(label,0,-48);c.font='32px Arial';c.fillText('MPa(g)',0,83);c.fillStyle='#bc3728';c.beginPath();c.moveTo(-135,135);c.lineTo(-9,-9);c.lineTo(9,9);c.fill();c.beginPath();c.arc(0,0,16,0,2*pi);c.fill()
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
  let face=new T.Mesh(new T.CircleGeometry(.091,64),new T.MeshBasicMaterial({map:tex}));face.position.set(gx,gy,.624);scene.add(face)
  }
  hardware('P1',()=>{
   cyl(gx,gy,0,.049,.105,brass,'x')
   cyl(gx,gy,.048,.029,.064,brass,'z')
   pipe(impulse,.011,[[gx,gy,zTap],[gx,gy,zSocket]],false)
   for(const z of [zTap,zSocket]){
    mesh(new T.CylinderGeometry(.033,.033,.036,6),brass,gx,gy,z).rotation.x=pi/2
    ring(gx,gy,z,.028,.0035,dark)
   }
   gaugeDial(gx,gy,'P1')
  })
  hardware('P2',()=>{
   // Lateral pressure tapping, constant height. Clear the right upright and keep DN10 through bore.
   cyl(rx,p2y,rz,.029,.084,steel)
   cyl(rx,p2y,rz+.029,.022,.055,steel,'z')
   ring(rx,p2y,rz+.051,.019,.003,dark)
   pipe(impulse,.009,[[rx,p2y,rz+.048],[rx,p2y,p2z],[p2x,p2y,p2z],[p2x,p2y,zSocket]],false)
   for(const [x,z] of [[rx,rz+.058],[p2x,zSocket]]){
    boltHex(x,p2y,z,.025,.029,'z',brass)
    ring(x,p2y,z-.012,.022,.0025,dark)
   }
   gaugeDial(p2x,p2y,'P2')
  })
  // D draws from the crown with a dedicated flush boss, separate from PSV, A and V3.
  hardware('D',()=>{
   cyl(gasX,3.134,0,.037,.034,steel,'y')
   cyl(gasX,3.155,0,.027,.016,brass,'y')
   pipe(brass,.018,[[gasX,3.148,0],[gasX,3.21,0],[gasX,gasY,.38],[gasX,gasY,.421]],false)
  })
  box(-.505,gasY,.513,.196,.053,.044,steel,frame)
  // Cabinet fittings. Profiles use radius & axial station in mm, around local +Y.
  function turned(a,profile,color,n=80){
   const pts=profile.concat([profile[0]]).map(([r,d])=>new T.Vector2(r/500,d/500))
   const g=new T.LatheGeometry(pts,n)
   const m=mesh(g,color,...a.slice(0,3),scene,{side:T.DoubleSide,metalness:.33,roughness:.32})
   if(a[3]==='x')m.rotation.z=-pi/2;else if(a[3]!=='y')m.rotation.x=pi/2
   return m
  }
  function sleeve(a,d,e,ro,ri,color,facets=80){
   const b=Math.min(.45,(ro-ri)*.2,(e-d)*.2)
   return turned(a,[[ri,d],[ro-b,d],[ro,d+b],[ro,e-b],[ro-b,e],[ri,e]],color,facets)
  }
  function helical(a,d,turns,major,pitch,depth,metal,inner=false){
   const xyz=[],tones=[],idx=[],res=64
   for(let k=0;k<=turns*res;k++){
    const phi=k*2*pi/res
    for(let [offset,h] of [[-.46,0],[-.068,1],[.068,1],[.46,0]]){
     const shade=h?1:.13;tones.push(shade,shade,shade)
     let r=major+(inner?1:-1)*depth*(1-h)
     xyz.push(r*Math.sin(phi)/500,(d+(k/res+offset)*pitch)/500,r*Math.cos(phi)/500)
    }
    if(k){let j=k*4;for(let l=j;l<j+3;l++)idx.push(l-4,l,l+1,l-4,l+1,l-3)}
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(tones,3));g.setIndex(idx);g.computeVertexNormals()
   const m=mesh(g,metal,...a.slice(0,3),scene,{side:T.DoubleSide,vertexColors:true,metalness:.43,roughness:.29})
   if(a[3]==='x')m.rotation.z=-pi/2;else if(a[3]!=='y')m.rotation.x=pi/2
   return m
  }
  const silver=0xc6d4dc,bronze=0xe1a04a
  for(const [id,y,c] of [['A',returnY,liq],['B',1.074,out]])hardware(id,()=>{
   const a=[.916,y,0,'x']
   // Panel collar, backing locknut, body wrench flats, exposed male union end.
   for(const [side,len,x,col] of [[.19,.012,.909,dark],[.171,.005,.921,steel]]){
    const shape=rectangle(new T.Shape(),-side/2,-side/2,side,side)
    const hole=new T.Path();hole.absarc(0,0,.037,0,2*pi,true);shape.holes.push(hole)
    const g=new T.ExtrudeGeometry(shape,{depth:len,bevelEnabled:false,curveSegments:32})
    mesh(g,col,x,y,0).rotation.y=pi/2
   }
   for(let u of [-1,1])for(let v of [-1,1])cyl(.929,y+u*.068,v*.068,.007,.008,ink,'x')
   sleeve(a,-32,5,21,12.5,steel)
   sleeve(a,-16,-3,29,17,dark,6)
   sleeve(a,4.8,8,33,13,c)
   sleeve(a,8,23,29,15,silver,6)
   sleeve(a,8,23,16,12.5,silver)
   sleeve(a,23,26,19.3,12.5,dark)
   turned(a,[[12.5,26],[19.52,26],[19.52,46.5],[18.6,47.4],[18.6,49],[13,49],[12.5,48.5]],steel)
   helical(a,27.55,7,20.955,25.4/11,1.51,silver)
   sleeve(a,-31,48.45,12.51,12.42,0x294154)
   sleeve(a,48.98,49.07,18.5,13.1,0xe5ebed)
  })
  const serviceStart=scene.children.length
  for(let [u,z,t] of [[gasX,gasY,'D  气相口']])hardware(t[0],()=>{
  cyl(u,z,.524,.053,.124,brass,'z')
  cyl(u,z,.48,.061,.032,steel,'z')
  const gas=t[0]==='D'
  box(u,z-(gas?.043:.045),.583,gas?.27:.3,gas?.31:.384,.034,dark)
  box(u,z-(gas?.043:.045),.606,gas?.246:.266,gas?.29:.354,.016,steel)
  for(let dx of (gas?[-.105,.105]:[-.124,.124]))for(let dy of (gas?[-.171,.083]:[-.213,.12]))cyl(u+dx,z+dy,.62,.012,.019,black,'z')
  const a=[u,z,.614,'z']
  // Front mounting plate ends here. Exposed SAE male seat and the recessed core.
  sleeve(a,0,2.9,22,6,dark)
  sleeve(a,2.9,5,18,6,gas?0x9951ce:liq)
  sleeve(a,5,15.5,14.43,6.8,brass,6)
  sleeve(a,5,15.5,7.4,3.1,brass)
  turned(a,[[3.1,15.5],[9.3,15.5],[9.3,17],[7,19.3],[7,21],[5.12,21],[5.12,31.25],[5.3,31.25],[3.25,33.3],[3.1,33.3]],bronze)
  sleeve(a,18.8,20.1,7.4,5.5,0x915323)
  helical(a,22.1,6,5.556,1.27,.54,0xf7c368)
  sleeve(a,19,32.9,3.11,3.02,0x40291d)
  sleeve(a,23,30.3,2.82,2.18,silver)
  cyl(u,z,.666,.0044,.003,black,'z')
  cyl(u,z,.673,.00118,.012,silver,'z')
  cyl(u,z,.6785,.00178,.0017,0xe1e8ec,'z')
  plate(u,z-(gas?.119:.138),.625,gas?.187:.237,gas?.055:.068,t,'#825022')})
  for(const m of scene.children.slice(serviceStart))m.position.z-=.05
  let fittingId='',fittingMode=0
  const lineSide=[]
  function freeTail(y,split){
   const gap=split?42:0,base=[.916,y,0,'x']
   const track=m=>{lineSide.push(m);return m}
   track(sleeve(base,49+(split?20:0),51+(split?17:0),18.5,12.8,0x038c84))
   // Stem, shoulder and pipe are stationary while the captive nut turns.
   track(turned(base,[[12.5,51+gap],[19,51+gap],[19,57+gap],[16.8,57+gap],[16.8,106+gap],[12.5,106+gap]],silver))
   track(sleeve(base,(split?102:85)+gap,105.6+gap,16.98,16.6,fittingId==='A'?liq:out))
   const lo=split?109:31,hi=lo+32
   const sh=new T.Shape()
   for(let j=0;j<=6;j++){const q=(j+.5)*pi/3;sh[j?'lineTo':'moveTo'](.06*Math.cos(q),.06*Math.sin(q))}
   const h=new T.Path();h.absarc(0,0,.0421,0,2*pi,true);sh.holes.push(h)
   const g=new T.ExtrudeGeometry(sh,{depth:.060,bevelThickness:.002,bevelSize:.001,bevelSegments:3,curveSegments:40})
   const nut=track(mesh(g,bronze,.916+(lo+1)/500,y,0));nut.rotation.y=pi/2
   track(sleeve(base,hi-6,hi,22,17.1,brass))
   track(helical(base,lo+1.8,7,19.66,25.4/11,1.5,0xd79b50,true))
  }
  // The attachment shows the external half only in the union detail. Fit both halves.
  fittingId='A';freeTail(returnY,false);
  fittingId='B';freeTail(1.074,false);
  for(const [name,y,bg] of [['A  回液',returnY,'#006e65'],['B  供液',1.074,'#134b94']]){
    // Front-facing plates at the cabinet edge, above the union.
    plate(.953,y+.085,.131,.158,.054,name,bg);
  }
  return {scene,clad,flow};
}

// Bake static transforms once, retain the source dials/lettering, and merge
// the many small parts into vertex-coloured meshes, separated by cladding.
export function pumpCabinet({THREE:T,receiver,running}){
  const {scene,clad,flow}=skid(T);
  const origin=world([0,0,0]);
  const cabinet=new T.Group(), skin=new T.Group();
  cabinet.name='R134a-30L-HE1318';skin.name='removable-panels';
  for(const [group,parent] of [[cabinet,receiver.root],[skin,receiver.housing]]){
    parent.add(group);group.position.fromArray(origin);
    group.rotation.y=Math.PI;group.scale.setScalar(u);
  }
  const bins=new Map();
  scene.updateMatrixWorld(true);
  scene.traverse(m=>{
    if(!m.isMesh)return;
    const cover=m.parent===clad, dest=cover?skin:cabinet,mat=m.material,g=m.geometry;
    g.applyMatrix4(m.matrixWorld);
    if(mat.map){
      mat.map.colorSpace=T.SRGBColorSpace;mat.map.anisotropy=4;
      dest.add(new T.Mesh(g,mat));return;
    }
    const k=[cover,mat.side,mat.metalness,mat.roughness,mat.transparent,mat.opacity].join('|');
    if(!bins.has(k)){
      const finish=mat.clone();
      finish.color.setHex(0xffffff);finish.vertexColors=true;
      bins.set(k,{finish,dest,parts:[]});
    }
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
    if(!g.attributes.normal)g.computeVertexNormals();
    g.deleteAttribute('uv');
    const rgb=g.attributes.color?.array||new Float32Array(g.attributes.position.count*3).fill(1);
    for(let i=0;i<rgb.length;i+=3){
      rgb[i]*=mat.color.r;rgb[i+1]*=mat.color.g;rgb[i+2]*=mat.color.b;
    }
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    bins.get(k).parts.push(g);mat.dispose();
  });
  for(const {finish,dest,parts} of bins.values()){
    const shape=mergeGeometries(parts);shape.computeBoundingSphere();shape.computeBoundingBox();
    dest.add(new T.Mesh(shape,finish));for(const g of parts)g.dispose();
  }
  // Keep source curves including the actual pump inlet elbow. Sample in the
  // turbine world frame, synchronized with high-temperature operation.
  for(const {path:local,r,c} of flow){
    const length=local.getLength()*u;
    const path={getPoint(t,p){local.getPoint(t,p);p.x=origin[0]-p.x*u;p.y=origin[1]+p.y*u;p.z=origin[2]-p.z*u;return p}};
    running.push({path,length,color:c===0x9951ce?0xf4b8ff:0x86fcff,radius:r*u,auxiliary:true,skid:true});
  }
}

// Use the union's actual 33.6 mm tail OD. The DN25 liquid lines meet the
// common ports shared by all seven cores, in both installation positions.
export function refrigerantLines({pipe,tube,cylinder,liquid,material},supply,ret,roof=false){
  const r=16.8*mm, feed=material(0x237fe4,.24), clamp=material(0x95a7ae,.55),
        rim=material(0x334e5a,.35);
  feed.emissive.setHex(0x0b356a);
  const x=.790,yA=condensateIn[1],yB=liquidOut[1];
  // Clear the top of the gearbox, then drop at the wall rather than spanning the bay overhead.
  const level=roof?21.150:21.089;
  const A=[ret,[ret[0],level+.003,ret[2]],[ret[0],level,.313],
    [ret[0],yA+.012,.313],[ret[0],yA+.010,.358],[x,yA+.004,.358],
    [x,yA,.358],[x,yA,centerZ],condensateIn];
  // The pressure line traverses under the raised grating, including the transverse run.
  const B=[liquidOut,[x,yB,centerZ],[x,20.7714,centerZ],[.745,20.7714,centerZ],
    [.745,20.775,.143],[.550,20.775,.143],[.480,20.785,.143],
    [supply[0],20.785,.143],[supply[0],20.785,supply[2]],supply];
  pipe(tube,liquid,0x9affe2,r,A,true,.010);
  pipe(tube,feed,0x8bcfff,r,B,true,.011);
  function band(a,b,s,half){
    const at=t=>a.map((v,i)=>v+(b[i]-v)*t),len=Math.hypot(...a.map((v,i)=>v-b[i]));
    for(const [d,rad,mat] of [[half,r*1.22,rim],[half*.60,r*1.29,clamp]])
      cylinder(at(s-d/len),at(s+d/len),rad,mat,20);
  }
  for(const p of [liquidOut,condensateIn])
    band(p,[p[0]-.005,p[1],p[2]],.2,.0014);
  for(const i of [0.25,.55,.84])band(A[4],A[5],i,.0024);
  for(const [i,j] of [[1,.5],[3,.34],[3,.72],[4,.42],[6,.5],[7,.35],[7,.78],[8,.23],[8,.70]])band(B[i],B[i+1],j,.0024);
  if(roof)for(const p of [supply,ret])
    cylinder(p,[p[0],p[1]-.009,p[2]],.0055,clamp,8);
}
