import * as T from 'three';
import {buildConcepts} from '../concepts.js?v=rad3';
import {batch,route} from '../cooling.js?v=rad3';

const metal=(color,metalness=.35,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness});
const steel=metal(0xb7c7cb,.49),rail=metal(0x49616c),edge=metal(0x899fa6,.52),dark=metal(0x263237),
 bolt=metal(0xe0e9ea,.64,.28),blade=metal(0x516776,.48),pad=metal(0x26282a,.1),sep=metal(0xe3d5b2,.15);
const v=p=>new T.Vector3(...p);
function circle(s,x,y,r){
 const hole=new T.Path();hole.absarc(x,y,r,0,2*Math.PI,true);s.holes.push(hole);
}
export function structure(world,id){
 const staged=id==='staged',vee=id==='vee',ring=id==='ring',split=id==='split';
 const top=staged?163:vee?162:ring?140:126;
 const rotors=ring?[[200,99]]:vee?[[200,93]]:[[104,79],[296,79]];
 const records=[],pieces=new Map(),fans=[],tasks=new Map();
 // All coordinates use the local frame of the seven cartridges in concepts.js.
 function part(name,offset=[0,0,0]){
   if(!pieces.has(name)){
     const root=new T.Group();root.name=name;world.add(root);
     pieces.set(name,{root,offset:v(offset)});tasks.set(name,[]);
   }
   return pieces.get(name).root;
 }
 function draw(name,offset,fn){part(name,offset);tasks.get(name).push(fn)}
 const coreShift=split?[-48,12,0]:ring?[0,-26,0]:[0,0,0];
 const bankShift=split?[78,22,0]:staged?[0,84,0]:ring?[0,127,0]:[0,48,-126];
 const hoodShift=[0,ring?231:staged?169:185,0];
 const layerDelta=(y,pitch)=>[...coreShift].map((n,i)=>n+(i===1?(y-15)/pitch*9:0));
 // Classify each primitive before it joins a material batch. Only physically
 // connected elements of the same subassembly share a transform.
 function getPart(section,x,y,z,form,m){
   const color=m.color.getHex(),fin=color===0x799aa6,oil=color===0xea963a;
   if(section==='bank'){
     if(vee)return x<200?['leftWing',[-89,35,0]]:['rightWing',[89,35,0]];
     if(split&&color===0xe2d5b5)return ['baffle',[0,16,0]];
     if(staged&&y===80)return ['baffle',[0,35,0]];
     if(!split&&!staged&&!ring&&color===0xe2d5b5)return ['baffle',[0,18,-62]];
     return ['bank',bankShift];
   }
   if(split||id==='layers'){
     const pitch=split?10:9;
     if(fin)return ['fins',layerDelta(split?95:105,pitch)];
     if(form==='post')return z>30?['frontHeader',[coreShift[0],12,49]]:['backHeader',[coreShift[0],12,-37]];
     return ['plate-'+y,layerDelta(y,pitch)];
   }
   if(id==='flat'){
     if(form==='post'&&z===91)return ['headers',[0,0,194]];
     if([0x168fa5,0x40cbcc].includes(color))return ['insert',[0,0,132]];
     if(fin)return ['fins',[0,27,0]];
   }
   if(staged){
     if(fin)return ['fins',[-14,38,0]];
     if(color===0xe2d5b5||color===0xe7c15c)return ['contact',[0,15,0]];
     if(y>=50&&!oil)return ['insert',[14,36,0]];
   }
   if(vee){
     if(fin)return ['fins',[0,7,0]];
     if(form==='box'&&y<74)return ['plate-'+y,[0,(y-19)*.66,0]];
     if(color===0xe2d5b5)return ['contact',[0,43,0]];
     if(form==='post'&&z!==0)return z>0?['frontHeader',[0,0,48]]:['backHeader',[0,0,-48]];
   }
   if(ring){
     if(fin)return ['fins',[0,44,0]];
     if(form==='pipe')return ['insert',[0,6,0]];
   }
   if(id==='drawer'){
     if(fin)return ['fins',[0,-16,0]];
     if(color===0xe2d5b5||y===36)return ['contact',[0,0,0]];
     if(y>36&&!(color===0x485d65&&y===49))return x<200?['boxA',[0,0,158]]:['boxB',[0,0,107]];
   }
   return ['core',coreShift];
 }
 function detail(section){
   const skip=section==='lid'||section==='links';
   const make=(point,type,m,fn)=>{
     if(skip)return;
     const [name,shift]=getPart(section,...point,type,m);draw(name,shift,fn);
   };
   return {
    b(x,y,z,w,h,d,m,rz=0,ry=0){
     // A socket is hollow. Model its two cheeks and leave the insert visible.
     if(id==='flat'&&section==='core'&&w===19){
       for(const s of [-1,1])draw('core',coreShift,({box})=>box([x+s*7.8,y,z],[3.4,h,d],sep));
       return;
     }
     make([x,y,z],'box',m,({add})=>add(new T.BoxGeometry(w,h,d).rotateZ(rz).rotateY(ry).translate(x,y,z),m));
    },
    c(a,b,r,m,n=18,open=false){
     const post=a[0]===b[0]&&a[2]===b[2]||id==='flat'&&a[2]===91&&b[2]===91;
     make(a,post?'post':'pipe',m,({cylinder})=>cylinder(a,b,r,m,n,open));
    },
    line(pts,r,m){
     if(id==='ring')return; // The separate circuit renderer supplies both coils.
     make(pts[0],'pipe',m,({add})=>add(new T.TubeGeometry(route(pts,6),48,r,12,false),m));
    },
    torus(x,y,z,r,t,m){make([x,y,z],'ring',m,({add})=>add(new T.TorusGeometry(r,t,8,88).rotateX(Math.PI/2).translate(x,y,z),m))},
    flow(p,k,r=4,trace=false){records.push([p,k,r,trace,section])}
   };
 }
 buildConcepts({THREE:T,only:id,detail,material:metal,evaporator:{root:new T.Group()},condenser:{root:new T.Group(),housing:new T.Group()},
   pipes:new T.Group(),fans:[],makeFan:()=>new T.Group(),stream:()=>{}});
 // Hex screws with a steel washer and a darker socket.
 function fastener(c,x,y,z,face='z',r=2.7){
   const a=t=>face==='z'?[x,y,z+t]:[x,y+t,z];
   c(a(-.3),a(.6),r*1.25,rail,16);c(a(.6),a(2.3),r,bolt,6);c(a(2.3),a(2.48),r*.48,dark,6);
 }
 function hoop(add,x,y,z,r,t,m){
   add(new T.TorusGeometry(r,t,8,96).rotateX(Math.PI/2).translate(x,y,z),m);
 }
 function rotor(parent,x,y,z,r,side=false,aux=false){
   const bracket=new T.Group(),fan=new T.Group();
   bracket.position.set(x,y,z);if(side)bracket.rotation.x=-Math.PI/2;
   parent.add(bracket);bracket.add(fan);fans.push({fan,aux});
   batch(bracket,({add,cylinder:c,box:b})=>{
    c([0,-9,0],[0,8,0],r+3,rail,72,true);
    c([0,-9,0],[0,8,0],r+.6,dark,72,true);
    for(let a of [-8,8])hoop(add,0,a,0,r+2,2,edge);
    for(let k=2;k<9;k++)hoop(add,0,11,0,r*k/9,r*.011,rail);
    for(let a=0;a<Math.PI;a+=Math.PI/4)c([-r*Math.cos(a),12,-r*Math.sin(a)],[r*Math.cos(a),12,r*Math.sin(a)],1.1,rail,8);
    c([0,10,0],[0,13,0],r*.21,rail);c([0,13,0],[0,14,0],r*.13,steel);
    for(let i=0;i<4;i++){
      const a=Math.PI/4+i*Math.PI/2;
      c([0,-8,0],[r*Math.cos(a),-8,r*Math.sin(a)],2.1,rail);
    }
   });
   batch(fan,({add,cylinder:c})=>{
    c([0,-8,0],[0,7,0],.239*r,ironHub,36);
    for(let i=0;i<7;i++){
     const s=new T.Shape();s.moveTo(.14,-.04);s.quadraticCurveTo(.58,-.4,.898,-.26);
     s.lineTo(.958,-.04);s.quadraticCurveTo(.602,.18,.18,.095);s.closePath();
     add(new T.ExtrudeGeometry(s,{depth:.029,bevelEnabled:false}).scale(r,r,r).rotateX(-Math.PI/2)
       .rotateZ(.054).rotateY(i*2*Math.PI/7),blade);
    }
   });
 }
 const ironHub=metal(0x253341);
 const deck=part('lid',hoodShift);
 draw('lid',hoodShift,({add,box:b,cylinder:c})=>{
   const s=new T.Shape();
   if(ring)s.absarc(200,0,117,0,Math.PI*2,false);
   else {s.moveTo(-6,-115);s.lineTo(406,-115);s.lineTo(406,115);s.lineTo(-6,115);s.closePath()}
   for(const [x,r] of rotors)circle(s,x,0,r+1);
   add(new T.ExtrudeGeometry(s,{depth:5,bevelEnabled:false,curveSegments:48}).rotateX(-Math.PI/2).translate(0,top-1,0),steel);
   if(!ring){
     for(const z of [-112,112]){b([200,top-4,z],[412,7,5],edge);b([200,top-8,z],[411,2,4],dark)}
     for(const x of [-2,402])b([x,top-4,0],[6,7,221],edge);
   }
   for(const [x,r] of rotors)for(let i=0;i<8;i++){
    const a=i*Math.PI/4+Math.PI/8;
    fastener(c,x+(r+9)*Math.cos(a),top+4,(r+9)*Math.sin(a),'y');
   }
 });
 for(const [x,r] of rotors)rotor(deck,x,top-1,0,r,false,staged||(split&&x>200));
 if(staged){
   const rear=part('rear',[0,0,-98]);
   for(const x of [69,200,331])rotor(rear,x,38,-94,30,true);
   draw('rear',[0,0,-98],({add,cylinder:c})=>{
     const plate=new T.Shape();plate.moveTo(8,4);plate.lineTo(392,4);plate.lineTo(392,73);plate.lineTo(8,73);plate.closePath();

     for(const x of [69,200,331]){circle(plate,x,38,31);for(const dx of [-29,29])for(const y of [10,67])fastener(c,x+dx,y,-94)}
     add(new T.ExtrudeGeometry(plate,{depth:3,bevelEnabled:false,curveSegments:38}).translate(0,0,-97),steel);
   });
 }
 draw('base',[0,-68,0],({box:b,cylinder:c,add})=>{
   const W=ring?111:203;
   if(ring){
     hoop(add,200,-7,0,109,5,edge);
     for(const x of [110,290])c([x,-11,0],[x,2,0],8,rail);
   }
   for(const z of [-76,47]){
     for(const y of [-20,-10])b([200,y,z],[2*W,3,22],edge);
     b([200,-15,z],[2*W-3,10,5],rail);
     for(const x of ring?[115,285]:[26,200,374]){
       b([x,-38,z],[48,5,33],steel);c([x,-36,z],[x,-30,z],14,pad,32);
       for(const y of [-35,-29,-25])c([x,y,z],[x,y+2,z],14,edge,32);
       c([x,-30,z],[x,-21,z],11,dark,28);
       for(const dx of [-19,19])fastener(c,x+dx,-35,z,'y',2.6);
     }
   }
   if(!ring){
     for(const x of [2,398]){
       b([x,-5,0],[11,8,228],rail);b([x,0,0],[14,3,230],steel);
       for(const z of [-107,107]){
         b([x,top/2-4,z],[8,top-8,9],edge);
         b([x,top/2-4,z],[4,top-12,10],rail);
         for(let y of [9,top-18])fastener(c,x,y,z+5);
       }
     }
     for(const z of [-109,109]){
       b([200,-4,z],[408,11,9],rail);b([200,1,z],[408,3,11],steel);
       for(const x of [13,91,201,310,386])fastener(c,x,-4,z+4.5,'z',2.2);
     }
   }
   // Cartridge loads are carried on two cross-members and resilient pads.
   for(const [x,z,y] of ({
     split:[[55,0,12],[145,0,12],[244,0,12],[356,0,12]],
     layers:[[60,38,12],[343,38,12],[62,-63,12],[345,-63,12]],
     flat:[[28,31,10],[372,31,10],[62,-63,12],[345,-63,12]],
     staged:[[60,0,16],[340,0,16]],vee:[[162,0,15],[238,0,15],[117,0,12],[283,0,12]],
     ring:[[200,0,9]],drawer:[[31,38,1],[370,38,1],[62,-63,12],[345,-63,12]]
   })[id]){
     b([x,-6,z],[18,6,Math.max(38,Math.abs(z-47)*2+14)],rail);
     c([x,-4,z],[x,y-2,z],8,edge,16);c([x,y-2,z],[x,y,z],9,pad,20);
   }
 });
 // Removable slats leave the pressure parts visible in the explanatory view.
 draw('guard',[0,0,100],({box:b,cylinder:c,add})=>{
   if(ring){
     for(let i=0;i<16;i++){
       const t=2*Math.PI*i/16;
       c([200+111*Math.cos(t),-4,111*Math.sin(t)],[200+111*Math.cos(t),top,111*Math.sin(t)],2,edge);
     }
     for(let y=3;y<top;y+=21)hoop(add,200,y,0,111,1.6,rail);
   }else{
     for(const x of [13,387]){
       b([x,top/2-2,114],[13,top-8,5],steel);
       for(const y of [9,top-18])fastener(c,x,y,116);
     }
     for(let y=id==='drawer'?72:13;y<top-11;y+=15)b([200,y,113],[366,2.7,7],edge,-.18);
   }
 });
 if(!ring&&!staged)draw('rear',[0,0,-72],({box:b})=>{
   for(let y=11;y<top-12;y+=15)b([200,y,-110],[390,3.5,6],edge,.36);
 });
 if(staged)draw('bank',bankShift,({box:b,cylinder:c})=>{
   for(const x of [18,380])for(const z of [-55,75]){
     b([x,106,z],[8,50,8],edge);b([x,91,z],[17,5,10],rail);fastener(c,x,106,z+4);
   }
 });
 for(const [key,list] of tasks){
   if(list.length)batch(pieces.get(key).root,tools=>list.forEach(fn=>fn(tools)));
 }
 return {pieces,records,top,fans};
}
