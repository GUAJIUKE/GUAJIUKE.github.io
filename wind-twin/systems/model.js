import * as T from 'three';
import {buildConcepts} from '../concepts.js?v=hoses2';
import {batch,route} from '../cooling.js?v=hoses2';
export const colors={hot:0xff8836,back:0xffd855,feed:0x17e5e2,gas:0xca89ff,drain:0x92f8cd,air:0xb9d8ff};
const V=a=>new T.Vector3(...a),up=V([0,1,0]),mat=(color,metalness=.32,roughness=.42)=>new T.MeshStandardMaterial({color,metalness,roughness});
const steel=mat(0xa8b7c4,.57),iron=mat(0x495b68),navy=mat(0x395a86),hose=mat(0x272c34,.05),brass=mat(0xbb8542),blue=mat(0x2464a1);
const group=(parent,name)=>{let o=new T.Group();o.name=name;parent.add(o);return o};
const mesh=(parent,g,m,p)=>{let o=new T.Mesh(g,m);o.position.set(...p);parent.add(o);return o};
const solid=(p,a,b,r,m,n=24)=>{const v=V(a),w=V(b),d=w.clone().sub(v);let o=mesh(p,new T.CylinderGeometry(r,r,d.length(),n),m,v.lerp(w,.5).toArray());o.quaternion.setFromUnitVectors(up,d.normalize());return o};
const rounded=(x,y,w,h,r)=>{const s=new T.Shape();s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s};
function gearbox(world){
 const g=group(world,'gearbox'), gears=[];
 const outer=rounded(-72,-213,190,132,29),inner=rounded(-60,-201,166,108,23);
 mesh(g,new T.ExtrudeGeometry(outer,{depth:10,bevelThickness:1,bevelSize:2}),navy,[0,0,-46]);
 outer.holes.push(inner);
 for(const [z,d,m] of [[-36,68,navy],[33,3,steel]]){
  mesh(g,new T.ExtrudeGeometry(outer,{depth:d,bevelThickness:1,bevelSize:1}),m,[0,0,z]);
 }
 batch(g,({box,cylinder})=>{
  for(let x=-45;x<=100;x+=28)for(let y of [-87,-207])cylinder([x,y,36],[x,y,41],3.1,iron,6);
  for(let x of [-66,112])for(let y=-179;y<-94;y+=25)cylinder([x,y,36],[x,y,41],3.1,iron,6);
  for(let x of [-45,90]){box([x,-220,0],[27,13,67],navy);box([x,-228,0],[48,5,84],iron)}
  box([23,-191,-2],[158,20,64],Object.assign(mat(0xe09321),{transparent:true,opacity:.66,depthWrite:false}));
 });
 for(const [x,n] of [[-13,28],[57,18]]){
  const r=n*70/46,gear=group(g,'spur');gear.position.set(x,-142,0);gears.push(gear);
  let outline=new T.Shape();
  for(let i=0;i<n;i++)for(const [frac,offset] of [[-.5,-3.2],[-.32,-3.2],[-.15,2.6],[.15,2.6],[.32,-3.2]]){
    const a=2*Math.PI*(i+frac)/n;
    outline[i===0&&frac===-.5?'moveTo':'lineTo']((r+offset)*Math.cos(a),(r+offset)*Math.sin(a));
  }
  outline.closePath();
  mesh(gear,new T.ExtrudeGeometry(outline,{depth:27,bevelThickness:.65,bevelSize:.45,bevelSegments:1}),steel,[0,0,-14]);
  for(let [k,z,h,m] of [[.81,14,2,iron],[.71,16,2,steel],[.47,18,5,iron],[.39,23,7,steel],[.24,30,3,iron]])solid(gear,[0,0,z],[0,0,z+h],r*k,m,40);
  for(let a=0;a<6;a++){const X=.59*r*Math.cos(a*Math.PI/3),Y=.59*r*Math.sin(a*Math.PI/3);solid(gear,[X,Y,17],[X,Y,19],r*.066,iron,10)}
 }
 return {g,gears};
}
function station(parent){
 const skid=group(parent,'skid'),tank=group(parent,'receiver');
 batch(skid,({cylinder:c,box:b})=>{
  for(const x of [174,471]){
    b([x,-227,0],[70,6,65],iron);b([x,-211,0],[35,28,30],blue);
    c([x-24,-191,0],[x+24,-191,0],18,blue,36);
    for(let i=-4;i<=4;i++)c([x+i*4-1,-191,0],[x+i*4+1,-191,0],19.5,blue,28);
    for(const s of [-1,1])c([x+s*21,-191,0],[x+s*27,-191,0],17,steel,24);
    c([x,-191,0],[x,-191,25],13,iron,32);c([x,-191,25],[x,-191,27],10,steel,32);
    b([x,-169,0],[19,9,20],navy);
  }
  c([242,-212,0],[242,-132,0],17,iron,32);
  for(let i=0;i<28;i++){let a=i*Math.PI/14,x=242+17*Math.cos(a),z=17*Math.sin(a);c([x,-207,z],[x,-141,z],1.45,brass,8)}
  for(let y of [-215,-142,-135])c([242,y,0],[242,y+6,0],20,steel,32);
  c([242,-129,0],[242,-121,0],9,iron,6);
 });
 const teal=Object.assign(mat(0x0acea9,.12),{transparent:true,opacity:.68,depthWrite:false});
 const glass=Object.assign(mat(0xbad4d7,.12),{transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide});
 batch(tank,({add,cylinder:c,box:b})=>{
   for(let x of [348,395]){b([x,-211,0],[8,32,14],iron);b([x,-228,0],[25,5,34],steel)}
   c([372,-176,0],[372,-90,0],38,glass,52,true);
   c([372,-176,0],[372,-125,0],36,teal,48);
   for(let y of [-176,-91]){
    add(new T.SphereGeometry(38,40,18,0,Math.PI*2,y<-100?Math.PI/2:0,Math.PI/2).scale(1,.64,1).translate(372,y,0),steel);
    c([372,y-4,0],[372,y+4,0],39,iron,48);
    c([372,y-2,0],[372,y+2,0],40,steel,48);
   }
   c([372,-72,0],[372,-57,0],11,steel,12);c([372,-63,0],[372,-59,0],14,iron,12);
   for(let y of [-161,-106])c([406,y,0],[419,y,0],4,brass);
   c([417,-161,0],[417,-106,0],3.1,iron);c([417,-154,0],[417,-125,0],3.3,teal);
 });
 return {skid,tank};
}
function makeFan(root,x,y,k){
 const fan=group(root,'fan');fan.position.set(x,y,.027);fan.scale.setScalar(k);
 batch(fan,({add,cylinder})=>{
  cylinder([0,-.01,0],[0,.011,0],.021,iron,28);
  for(let i=0;i<8;i++){
    const s=new T.Shape();s.moveTo(.01,-.005);s.quadraticCurveTo(.06,-.032,.077,-.012);s.lineTo(.077,.006);s.quadraticCurveTo(.041,.022,.01,.004);s.closePath();
    add(new T.ExtrudeGeometry(s,{depth:.003,bevelEnabled:false}).rotateX(-Math.PI/2).rotateZ(.12).rotateY(i*Math.PI/4),steel);
  }
 });
 return fan;
}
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
 const {g,gears}=gearbox(world),{tank,skid}=station(world),circuits=group(world,'circuits');
 const assembly=group(world,'assembly');assembly.scale.setScalar(1000);assembly.position.set(-167,-21267,-27);
 const core=group(assembly,'core'),bank=group(assembly,'bank'),pipes=group(assembly,'links'),lid=group(assembly,'lid');
 const fans=[],lines=[],records=[],fins=group(world,'fins');
 const coolant={hot:0xe67121,feed:0x0aa9bf,gas:0xaf67e1,drain:0x4bbf99,back:0xe2b434};
 const materials=Object.fromEntries(Object.keys(coolant).map(k=>[k,mat(coolant[k])]));

 function line(kind,points,radius,zone='ext',hidden=false,rubber=false){
   const pts=points.filter((p,i)=>!i||p.some((n,j)=>n!==points[i-1][j]));
   if(pts.length<2)return;
   const path=pts.length>70?new T.CatmullRomCurve3(pts.map(V)):route(pts,rubber?45:Math.min(10,radius*2));
   const length=path.getLength(),air=kind==='air';
   const tube=air?null:mesh(circuits,new T.TubeGeometry(path,Math.max(12,Math.ceil(length/4)),radius,10,false),rubber?hose:materials[kind],[0,0,0]);
   if(rubber){
     for(const [p,q] of [[pts[0],pts[1]],[pts.at(-1),pts.at(-2)]]){
       const at=t=>V(p).lerp(V(q),t/V(p).distanceTo(V(q))).toArray();
       solid(skid,p,at(7),radius*1.45,steel,6);solid(skid,at(7),at(15),radius*1.18,steel);
       for(let t of [8,12])solid(skid,at(t),at(t+1),radius*1.25,iron);
     }
   }
   const n=Math.max(1,Math.ceil(length/(air?50:hidden?83:73)));
   const curve=[];
   const count=Math.ceil(length/1.6);
   for(let j=0;j<=count;j++)curve.push(path.getPoint(j/count));
   lines.push({tube,original:tube?.material,curve,length,n,kind,zone,hidden,radius,air});
 }
 buildConcepts({THREE:T,only:id,material:mat,route,batch,evaporator:{root:core},condenser:{root:bank,housing:lid},pipes,
   makeFan,fans,running:[],stream:()=>{},record:(...args)=>records.push(args)});
 // Keep the structural meshes. The pressure lines are drawn separately for selective isolation.
 pipes.visible=false;
 for(const [p,kind,r,trace,zone] of records){
   let k=kind==='water'?'feed':kind==='oil'?'hot':'gas';
   const end=p.at(-1);
   if(zone==='links'&&kind==='oil'&&end[0]===141)k='back';
   if(kind==='water'&&end[0]===320&&end[2]===89)k='drain';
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
 // Supply from the bottom of the sump. Return on the upper flank feeds the bearing/spray gallery.
 line('hot',[[109,-191,0],[147,-191,0]],7,'oil',false,true);
 line('hot',[[201,-191,0],[225,-191,0]],6,'oil');
 line('hot',[[225,-191,0],[242,-191,0],[242,-153,0],[225,-153,0]],4,'oil',true);
 line('hot',[[225,-153,0],[183,-153,0],[151,-129,29],[143,-65,84],[87,-43,89],[41,-46,88],[41,-5,88]],6,'oil',false,true);
 line('back',[[141,-5,88],[141,-25,88],[99,-22,122],[21,-38,118],[-15,-50,84],[-15,-81,0]],5.6,'oil',false,true);
 line('back',[[-15,-81,0],[-15,-101,0]],3.8,'oil');
 line('back',[[-15,-101,0],[57,-101,0],[57,-117,0]],3.8,'oil');
 line('back',[[-15,-101,0],[-15,-117,0]],3.8,'oil');
 for(let x of [-15,57])line('hot',[[x,-117,0],[x,-142,0],[x,-177,0],[x,-191,0]],3,'oil',true);
 line('hot',[[-15,-191,0],[109,-191,0]],4,'oil',true);
 line('hot',[[147,-191,0],[201,-191,0]],4,'oil',true);
 line('drain',[[320,8,89],[320,-27,89],[372,-29,47],[372,-57,0]],5,'tank');
 line('drain',[[372,-57,0],[372,-145,0],[372,-191,0],[395,-191,0]],4,'tank',true);
 line('feed',[[395,-191,0],[444,-191,0]],5,'tank');
 line('feed',[[444,-191,0],[498,-191,0]],4,'tank',true);
 line('feed',[[498,-191,0],[522,-191,0],[522,-78,-60],[490,-51,-128],[227,-48,-128],[79,-40,-121],[79,8,-121]],5,'tank');
 // Air travels in open channels. Arrows indicate the direction across the fins, not a calculation of airflow.
 const staged=id==='staged',ring=id==='ring',split=id==='split',vee=id==='vee';
 const extra=staged?163:ring?140:vee?162:126;
 for(const x of staged?[45,112,164]:ring?[146,254]:vee?[139,261]:split?[57,130]:[63,168,283,346]){
   if(staged)line('air',[[x,52,110],[x,52,-121]],6,'air');
   else line('air',[[x,-14,31],[x,extra+60,31]],6,'air');
 }
 for(const x of split?[260,335]:ring?[111,289]:vee?[44,356]:[55,161,267,354]){
   if(vee)line('air',[[x+(x<200?-55:55),46,-8],[x,86,-8],[200,147,0],[200,207,0]],6,'vent');
   else line('air',[[x,staged?84:0,split||ring||staged?0:-65],[x,extra+53,split||ring||staged?0:-65]],6,'vent');
 }
 // Frame uprights and through-bolts. The louvres are removed on this cutaway.
 batch(fins,({box,cylinder})=>{
   if(!ring)for(const x of [0,400])for(const z of [-103,103]){
    box([x,extra/2,z],[6,extra+6,7],iron);
    for(let y of [5,extra-4])cylinder([x,y,z],[x,y,z+6],3,steel,6);
   }
   if(!ring)for(const z of [-103,103])for(let y of [2,extra])box([200,y,z],[412,6,6],steel);
 });
 // Fan assemblies are children of the removable cover. Hide louvres only.
 for(const o of lid.children[0].children)if(o.isMesh&&o.material.color.getHex()===0x799aa6)o.visible=false;
 const marker=new T.Object3D(),white=new T.Color(),normal=new T.Vector3();
 const geom=new T.ConeGeometry(1,2.9,12);const count=lines.reduce((s,l)=>s+l.n,0);
 const arrows=new T.InstancedMesh(geom,new T.MeshBasicMaterial(),count);
 arrows.frustumCulled=false;arrows.instanceMatrix.setUsage(T.DynamicDrawUsage);world.add(arrows);
 const surfaces=[g,skid,tank,core,bank,lid,fins].map(o=>{
   let items=[];o.traverse(obj=>{if(obj.isMesh)items.push([obj,obj.material])});return items;
 });
 const outline=new T.MeshBasicMaterial({color:0xabbec7,transparent:true,opacity:.17,depthWrite:false});
 const ghost=new T.MeshBasicMaterial({color:0xb8c6c4,transparent:true,opacity:.028,depthWrite:false});
 let hot=true;
 function set(step,see,combo){
   hot=combo;
   const active=[[0,1],[0,1,5],[0,5],[0,2],[0,4],[0,2,4],[0,2,4]];
   surfaces.forEach((items,i)=>{for(const [obj,base] of items)obj.material=see&&((step===5&&i===2)||(step===1&&i===0))?outline:see||!active[i].includes(step)?ghost:base;});
   for(let l of lines){
    const {kind:k,zone:z}=l,oil=k==='hot'||k==='back',aux=!oil&&k!=='air';
    const relevant=[true,oil,z==='air'||(oil&&z==='core'),(z==='core'||z==='links')&&(k!=='drain'),z==='bank'||k==='gas'||z==='vent'||(k==='drain'&&z==='links'),z==='tank'||(z==='links'&&k==='feed')][step];
    const on=(!aux||hot)&&(z!=='vent'||hot);
    l.enabled=relevant&&on&&(!l.hidden||see||step!==0);
    if(l.tube){
      l.tube.visible=relevant&&(see||!l.hidden||step!==0);
      l.tube.material=on?l.original:iron;
      l.tube.renderOrder=1;
    }
   }
 }
 function animate(t){
   gears[0].rotation.z=t*.37;gears[1].rotation.z=Math.PI/18-t*.37*28/18;
   for(const fan of fans)fan.rotation.y=(!hot&&fan.userData.condensingOnly)?0:t*4.2;
   let j=0;
   for(const l of lines){
    if(!l.enabled)continue;
    const {curve:c,n,length,kind,radius,air}=l;
    white.setHex(colors[kind]);
    for(let i=0;i<n;i++){
     const u=((i+.25)/n+t*(air?88:42)/length)%1*(c.length-1),idx=Math.floor(u);
     marker.position.lerpVectors(c[idx],c[idx+1],u-idx);normal.subVectors(c[idx+1],c[idx]).normalize();
     marker.quaternion.setFromUnitVectors(up,normal);
     marker.scale.setScalar(air?6.8:Math.max(3.15,radius*1.68));marker.updateMatrix();
     arrows.setMatrixAt(j,marker.matrix);arrows.setColorAt(j++,white);
    }
   }
   arrows.count=j;arrows.instanceMatrix.needsUpdate=true;if(arrows.instanceColor)arrows.instanceColor.needsUpdate=true;
 }
 return {set,animate};
}
