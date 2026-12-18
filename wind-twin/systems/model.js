import * as T from 'three';
import {structure} from './structure.js?v=rad3';
import {batch,route} from '../cooling.js?v=rad3';
export const colors={hot:0xff8836,back:0xffd855,feed:0x17e5e2,gas:0xca89ff,drain:0x92f8cd,air:0xb9d8ff};
const V=a=>new T.Vector3(...a),up=V([0,1,0]),mat=(color,metalness=.32,roughness=.42)=>new T.MeshStandardMaterial({color,metalness,roughness});
const group=(parent,name)=>{let o=new T.Group();o.name=name;parent.add(o);return o};
const mesh=(parent,g,m,p)=>{let o=new T.Mesh(g,m);o.position.set(...p);parent.add(o);return o};
// Representative channels through each core. These paths share the exact port coordinates of the full turbine.
function inside(id,line){
 const f=(k,p,r=2)=>line(k,p,r,'core',true);
 function plates(L,R,F,B,y,d,n){
  const ay=y+d*(n-1),by=ay-d;
  f('hot',[[L,y,F],[L,ay,F]],3);f('back',[[R,ay,F],[R,y,F]],3);
  f('feed',[[L,y+d,B],[L,by,B]],3);f('gas',[[R,y+d,B],[R,by,B]],3);
  for(let i=0;i<n;i++){
   const h=y+i*d,z=i%2?B:F,w=i%2?F-15:B+15;
   f(i%2?'feed':'hot',[[L,h,z],[L+12,h,z],[L+12,h,w],[R-12,h,w],[R-12,h,z],[R,h,z]],2);
  }
 }
 if(id==='layers')plates(38,359,88,0,15,9,9);
 if(id==='split')plates(24,171,65,-62,15,10,7);
 if(id==='vee'){
   for(const [x,k] of [[151,'hot'],[249,'back']])f(k,k==='hot'?[[x,19,66],[x,59,66]]:[[x,59,66],[x,19,66]],3);
   f('feed',[[154,35,-61],[154,69,-61]]);f('feed',[[154,35,-61],[154,29,-61]]);f('gas',[[246,29,-61],[246,69,-61]]);
   for(let h of [19,39,59])f('hot',[[151,h,66],[161,h,28],[238,h,28],[249,h,66]]);
   for(let h of [29,49,69])f('feed',[[154,h,-61],[165,h,-5],[235,h,-5],[246,h,-61]]);
 }
 if(id==='flat'){
   for(const h of [16,44,72])f('hot',[[28,24,36],[28,h,36],[28,h,-10],[372,h,-10],[372,h,36],[372,24,36]],2.3);
   f('feed',[[60,33,91],[340,33,91]],3);f('gas',[[60,75,91],[340,75,91]],3);
   for(let x=60;x<=340;x+=28)f('feed',[[x,33,91],[x,33,4],[x,75,4],[x,75,91]]);
 }
 if(id==='staged'){
   f('hot',[[25,29,55],[25,29,-48]],3);f('back',[[373,29,-48],[373,29,55]],3);
   for(let z=-48;z<50;z+=24)f('hot',[[25,29,z],[373,29,z]],3.2);
   f('feed',[[193,61,-51],[193,61,54]],3);
   f('gas',[[373,61,-51],[373,61,10]],3);f('gas',[[373,61,54],[373,61,10]],3);
   for(let z=-51;z<=54;z+=15)f('feed',[[193,61,z],[373,61,z]]);
 }
 if(id==='drawer'){
   for(let h of [45,223]){
    f('feed',[[h,55,-10],[h,55,80]],3);f('gas',[[h+132,55,80],[h+132,55,-10]],3);
    for(let z=2;z<91;z+=13)f('feed',[[h,55,z],[h+132,55,z]]);
   }
   for(let z of [4,24,44,64,84])f('hot',[[25,24,44],[25,24,z],[375,24,z],[375,24,44]],2.5);
 }
}

export function build(world,id){
 const {pieces,records,top,fans}=structure(world,id);
 const circuits=group(world,'core-circuits'),lines=[];
 const dark=mat(0x39494c),nut=mat(0xdaccab,.58),steel=mat(0xbbcbce,.52);
 const inactivity=mat(0x556367,.23);
 const activeMetal=Object.fromEntries(Object.entries(colors).map(([k,c])=>[k,mat(c,.22)]));
 const gradient=new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.36});
 const isOil=k=>k==='hot'||k==='back';
 // Placement of chromatic transitions is illustrative, not a quality or temperature solution.
 function line(kind,p,radius,zone,hidden=false){
   const pts=p.filter((q,i)=>!i||q.some((n,j)=>n!==p[i-1][j]));
   if(pts.length<2)return;
   const path=pts.length>70?new T.CatmullRomCurve3(pts.map(V)):route(pts,Math.min(9,radius*1.8));
   const length=path.getLength(),air=kind==='air';
   const coil=id==='ring'&&(zone==='core'||zone==='bank')&&pts.length>50;
   const change=zone==='bank'&&kind==='gas'&&(pts.length>3||coil||(id==='vee'&&pts[0][1]===126&&pts.at(-1)[1]===18))?'drain':
     zone==='core'&&kind==='feed'&&(coil||Math.abs(pts[0][0]-pts.at(-1)[0])>52&&pts[0][2]===pts.at(-1)[2]&&
       (id!=='flat'||pts.length>2)||id==='flat'&&pts.length===4)?'gas':
     zone==='core'&&kind==='hot'&&(Math.abs(pts[0][0]-pts.at(-1)[0])>43)?'back':null;
   let tube=null;
   if(!air){
     const segments=Math.max(14,Math.ceil(length/3)),sides=12;
     const geo=new T.TubeGeometry(path,segments,radius,sides,false);
     if(change){
       const a=new T.Color(colors[kind]),b=new T.Color(colors[change]),tint=new T.Color(),rgb=[];
       for(let j=0;j<=segments;j++){
         tint.lerpColors(a,b,T.MathUtils.smoothstep(j/segments,.22,.84));
         for(let l=0;l<=sides;l++)rgb.push(tint.r,tint.g,tint.b);
       }
       geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
     }
     tube=mesh(circuits,geo,change?gradient:activeMetal[kind],[0,0,0]);
   }
   const curve=[],count=Math.ceil(length/1.3);
   for(let i=0;i<=count;i++)curve.push(path.getPoint(i/count));
   lines.push({tube,original:tube?.material,curve,length,n:Math.max(1,Math.floor(length/(air?51:hidden?75:77))),kind,change,zone,hidden,radius,air,coil});
 }
 for(const [p,kind,r,trace,zone] of records){
   if(id==='vee'&&zone==='bank'&&!trace&&kind==='gas'){
     if(p.at(-1)[0]<200)line('gas',[p[0],p[1]],r,'links');
     line('gas',p.slice(1),r,'links');continue;
   }
   let k=kind==='water'?'feed':kind==='oil'?'hot':'gas';
   const end=p.at(-1);
   if(zone==='links'&&kind==='oil'&&end[0]===141)k='back';
   if(kind==='water'&&((end[0]===320&&end[2]===89)||zone==='bank'))k='drain';
   if(zone==='core'&&trace&&id!=='ring')continue;
   if(zone==='core'&&id==='ring'&&kind==='oil')line(k,p,3.2,zone,true);
   else if(zone==='bank'&&trace&&id!=='vee'){
     const [a,b,c,d,e,h]=p,top=a[1],bottom=h[1];
     line('gas',[a,[a[0],bottom+6,a[2]]],3,'bank',true);
     line('drain',[[h[0],top-6,h[2]],h],3,'bank',true);
     for(let i=0;i<4;i++)for(const s of [-1,1]){
       let y=top-6-i*(top-bottom-12)/3,z=a[2]+s*(c[2]-a[2]);
       line('gas',[[a[0],y,a[2]],[a[0],y,z],[h[0],y,z],[h[0],y,h[2]]],1.9,'bank',true);
     }
   }else if(zone==='bank'&&trace&&id==='vee'){
     const [a,,b]=p;
     for(const side of [-1,1]){
       line('gas',[a,[a[0],126,side*78]],3,'bank',true);
       for(const z of [26,53,78])line('gas',[[a[0],126,side*z],[b[0],18,side*z]],2,'bank',true);
     }
     line('gas',[a,[b[0],18,0]],2,'bank',true);
     line('drain',[[b[0],18,-78],[b[0],18,83]],3,'bank',true);
   }else line(k,p,r,zone,trace);
 }
 inside(id,line);

 // Terminate exactly at the four couplings on the radiator, never at auxiliary equipment.
 const ports=group(world,'ports');
 const couplers=[[[41,-5,88],'hot',7],[[141,-5,88],'back',7],[[79,8,-121],'feed',5.7],[[320,8,89],'drain',5.7]];
 for(const [[x,y,z],k,r] of couplers){
   const end=[x,y-18,z];
   const body=group(ports,k);
   batch(body,({cylinder:c,add})=>{
     const at=t=>[x,y-t,z];
     c(at(0),at(7),r,steel,24);c(at(5),at(12),r*1.37,nut,6);c(at(12),at(18),r,steel,24,true);
     c(at(13),at(15),r*1.05,activeMetal[k],24);c(at(14),at(17.6),r*.9,dark,24);
     add(new T.TorusGeometry(r,.85,8,28).rotateX(Math.PI/2).translate(...end),steel);
   });
 }
 const staged=id==='staged',ring=id==='ring',split=id==='split',vee=id==='vee';
 // Route air between fins or over the exposed surfaces, never through the oil plate itself.
 if(staged){
   for(const x of [47,102,157])line('air',[[x,55,141],[x,55,62],[x,55,-52],[x,42,-132]],5,'air');
 }else if(ring){
   for(const x of [148,252])line('air',[[x,-21,15],[x,93,15],[x,184,15]],5,'air');
 }else if(vee){
   for(const x of [141,259])line('air',[[x,0,93],[x,37,58],[x,80,-5],[x,204,-7]],5,'air');
 }else if(id==='drawer'){
   for(const x of [54,194,331])line('air',[[x,5,135],[x,5,-12],[x,40,-21],[x,168,-21]],5,'air');
 }else {

   const y=split?93:id==='flat'?88:95;
   for(const x of split?[45,96,145]:[61,139,254,326])line('air',[[x,y,131],[x,y,45],[x,y+9,25],[x,top+52,17]],5,'air');
 }
 for(const x of split?[251,329]:ring?[111,289]:vee?[44,356]:[54,159,253,344]){
   if(vee)line('air',[[x+(x<200?-55:55),46,-8],[x,86,-8],[200,147,0],[200,201,0]],5,'vent');
   else if(staged)line('air',[[x,87,-129],[x,87,-24],[x,121,12],[x,top+47,12]],5,'vent');
   else line('air',[[x,-14,split||ring?0:-65],[x,top+45,split||ring?0:-65]],5,'vent');
 }

 const mark=new T.Object3D(),tone=new T.Color(),normal=new T.Vector3();
 const cone=new T.ConeGeometry(1,2.9,12);
 const arrows=new T.InstancedMesh(cone,new T.MeshBasicMaterial(),lines.reduce((s,l)=>s+l.n,0));
 arrows.frustumCulled=false;arrows.instanceMatrix.setUsage(T.DynamicDrawUsage);world.add(arrows);
 const ghost=new T.MeshBasicMaterial({color:0xc2d5d3,transparent:true,opacity:.036,depthWrite:false});
 const film=new T.MeshBasicMaterial({color:0xe6c790,transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide});
 for(const [name,o] of pieces){
   o.objects=[];o.root.traverse(obj=>{if(obj.isMesh)o.objects.push([obj,obj.material])});
 }
 let combined=true,open=0;
 function set(step,see,combo,amount){
   open=amount;combined=combo;
   for(const [name,o] of pieces){
     const guard=name==='guard',deck=name==='lid'||name==='rear',base=name==='base';
     const bank=['bank','leftWing','rightWing'].includes(name);
     const support=base||guard||deck;
     const core=!support&&!bank&&name!=='baffle';
     const interest=[true,core,core||deck,core||name==='baffle',bank||deck,true][step];
     // An exploded assembly is static. Disconnect jumpers before separating parts.
     const removeGuard=guard&&!ring;
     o.root.visible=open>0?(!removeGuard||open<.04):
       (step===0&&!see)||(!support||(!see&&deck&&interest));
     o.root.position.copy(o.offset).multiplyScalar(open);
     if(guard&&ring)o.root.position.set(0,-108*open,0);
     for(const [obj,m] of o.objects){
       obj.material=open>0?m:see||!interest?ghost:m;
       if(see&&!open&&(step===3||step===5)&&(name==='contact'||(name!=='baffle'&&m.color.getHex()===0xe2d5b5)))obj.material=film;
     }
   }
   ports.visible=!open;
   for(const p of ports.children){
     p.visible=step===0||step===5||(step===1&&isOil(p.name))||(step===3&&p.name!=='drain')||(step===4&&p.name==='drain');
   }
   for(const l of lines){
     const {kind:k,zone:z,air,coil}=l,oil=isOil(k);
     const relevant=[true,oil,z==='air'||(oil&&z==='core'),z==='core'||z==='links'&&k!=='drain',z==='bank'||k==='gas'||z==='vent'||k==='drain',true][step];
     const on=oil||z==='air'||combo;
     const visible=relevant&&(see||!l.hidden||coil);
     l.enabled=!open&&visible&&on;
     if(l.tube){
       l.tube.visible=open>0?coil:visible;
       if(coil)l.tube.position.set(0,open*(z==='bank'?127:6),0);
       l.tube.material=on||open?l.original:inactivity;
     }
   }
 }
 const allColors=Object.fromEntries(Object.entries(colors).map(([k,val])=>[k,new T.Color(val)]));
 function animate(t){
   for(const {fan,aux} of fans)fan.rotation.y=(!combined&&aux)?0:t*4.2;
   let j=0;
   for(const l of lines){
     if(!l.enabled)continue;
     const {curve:c,n,length,kind,radius,air,change}=l;
     for(let i=0;i<n;i++){
       const ratio=((i+.52)/n+t*(air?63:37)/length)%1;
       const u=ratio*(c.length-1),idx=Math.floor(u);
       mark.position.lerpVectors(c[idx],c[idx+1],u-idx);
       normal.subVectors(c[idx+1],c[idx]).normalize();
       mark.quaternion.setFromUnitVectors(up,normal);
       mark.scale.setScalar(air?6:Math.min(length*.24,Math.max(2.6,radius*1.58)));mark.updateMatrix();
       tone.copy(allColors[kind]);if(change)tone.lerp(allColors[change],T.MathUtils.smoothstep(ratio,.22,.84));
       arrows.setMatrixAt(j,mark.matrix);arrows.setColorAt(j++,tone);
     }
   }
   arrows.count=j;arrows.instanceMatrix.needsUpdate=true;if(arrows.instanceColor)arrows.instanceColor.needsUpdate=true;
 }
 return {set,animate,top,pieces};
}
