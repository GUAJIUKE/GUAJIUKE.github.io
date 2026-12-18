// Milliscene coordinates for the pump skid, relative to the neighbouring switchgear.
// Geometry here is a demonstration of the component layout, not a pressure rating.
const world=([x,y,z])=>[.780+x*.001,20.7804+y*.001,.316+z*.001];
// Both couplings enter the recessed left plinth horizontally below the aisle.
const feedZ=19, returnZ=54, riserX=10, entryY=-9;
const feedPort=[0,entryY,feedZ], returnPort=[0,entryY,returnZ];
export const liquidOut=world(feedPort),condensateIn=world(returnPort);
export const cabinetView={eye:[.967,20.996,.736],at:[.863,20.909,.351],cutaway:true};
// Bundle the two refrigerant lines below the oil return, inside the
// bedplate. Stagger the bends at the cabinet end to keep the lines apart.
export function refrigerantLines({pipe,tube,liquid},supply,ret,roof=false){
  const up=roof?21.176:21.078;
  const drop=roof
    ? [[.487,21.154,.116],[.487,21.154,.151],[.287,21.154,.151]]
    : [[ret[0],21.082,ret[2]],[ret[0],21.082,.151],[.287,21.082,.151]];
  pipe(tube,liquid,0x66e4f4,.0036,[
    ret,...drop,[.287,20.914,.151],[.287,20.779,.159],[.480,20.779,.159],[.550,20.758,.159],
    [.715,20.758,.159],[.715,condensateIn[1],condensateIn[2]],condensateIn,
  ],true,.012);
  pipe(tube,liquid,0x66e4f4,.0036,[
    liquidOut,[.745,liquidOut[1],liquidOut[2]],[.745,20.775,.143],[.550,20.775,.143],[.480,20.785,.143],
    [.210,20.785,.143],[.210,21.058,.143],[.162,21.058,.143],[.162,up,.143],[.162,up,supply[2]],[supply[0],up,supply[2]],supply,
  ],true,.012);
}
export function pumpCabinet({THREE,receiver,batch,material,route,pipe,cylinderHead,liquid}){
  const paint=material(0xdde2de,.27), panel=material(0xb9c8c7,.31),
    base=material(0x586975,.45),steel=material(0xb4c0c2,.57),black=material(0x24323b,.21),
    brass=material(0xc89042,.55), enamel=material(0x2a5265,.32), red=material(0xbe382b,.25),
    white=material(0xf8f6ed,.12), dial=material(0x16262c,.26), blue=material(0x17829c,.32),
    fluid=material(0x65d4da,.27), stripe=material(0xddab4d,.38);
  function assembly(label,draw,cover=false){
    const group=new THREE.Group();group.name=label;
    (cover?receiver.housing:receiver.root).add(group);
    batch(group,({box,cylinder,add,tube})=>{
      const b=(x,y,z,dx,dy,dz,m,tilt=0)=>box(world([x,y,z]),[dx*.001,dy*.001,dz*.001],m,tilt);
      const c=(a,e,r,m,n=20,open=false)=>cylinder(world(a),world(e),r*.001,m,n,open);
      const line=(points,r,m)=>tube(route(points.map(world),.005),r*.001,m);
      const flow=(points,r)=>pipe(tube,liquid,0x68efff,r*.001,points.map(world),true,.007);
      const v=(x,y0,y1,z,r,m,n=22)=>c([x,y0,z],[x,y1,z],r,m,n);
      const h=(x0,x1,y,z,r,m,n=22)=>c([x0,y,z],[x1,y,z],r,m,n);
      const a=(x,y,z0,z1,r,m,n=22)=>c([x,y,z0],[x,y,z1],r,m,n);
      draw({b,c,line,flow,v,h,a,add});
    });
    return group;
  }
  // Opaque printing is local to the enclosure. Dial ticks and indicators are 3D
  // so the instruments still read correctly where canvas textures are unavailable.
  function legend(group,txt,x,y,z,w,ht,dark=true){
    if(typeof document==='undefined')return;
    const sheet=document.createElement('canvas');
    sheet.width=512;sheet.height=Math.max(48,Math.round(512*ht/w));
    const ctx=sheet.getContext('2d');
    ctx.fillStyle=dark?'#203642':'#faf9f2';ctx.fillRect(0,0,512,sheet.height);
    ctx.font='bold '+Math.min(sheet.height*.73,440/txt.length)+'px "Microsoft YaHei",sans-serif';
    ctx.fillStyle=dark?'#ffffff':'#152c36';ctx.textBaseline='middle';ctx.textAlign='center';
    ctx.fillText(txt,256,sheet.height*.52,478);
    const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    group.add(new THREE.Mesh(new THREE.PlaneGeometry(.001*w,.001*ht).translate(...world([x,y,z])),new THREE.MeshBasicMaterial({map})));
  }
  assembly('cabinet-frame',({b,v,h,a})=>{
    // The base, top and door face align with the existing switch cabinet.
    // Leave two elbow pockets in the plinth and matching openings through
    // the base sheets. The back panel behind the cabinet stays closed.
    b(92,-9.44,38,152,18.88,70,base);
    for(const [start,end] of [[3,feedZ-6],[feedZ+6,returnZ-6],[returnZ+6,73]]) {
      b(10,-9.44,(start+end)/2,12,18.88,end-start,base);
    }
    for(const [y,x0,x1,z0,z1,m] of [[2,0,172,0,76,paint],[6,4,168,5,71,panel]]){
      b((x1+16)/2,y,38,x1-16,4,z1-z0,m);
      for(const [l,r] of [[z0,feedZ-5],[feedZ+5,returnZ-5],[returnZ+5,z1]]){
        b((16+x0)/2,y,(l+r)/2,16-x0,4,r-l,m);
      }
      b((x0+5)/2,y,38,5-x0,4,z1-z0,m);
    }
    for(const z of [feedZ,returnZ]){
      h(0,4,entryY,z,5.8,steel,12);
      v(riserX,8,12,z,5.8,steel,12);
      v(riserX,12,16,z,5.1,brass,8);
      for(const y of [69,149]){
        b(5,y,z,4,4,11,base);
        v(riserX,y-2,y+2,z,4.7,steel,16);
      }
    }
    b(86,137.25,1.5,166,266.5,3,paint);
    b(86,139,4.5,156,250,3,panel);
    b(86,272,38,172,3,76,paint);
    b(170.5,137,38,3,267,76,paint);
    b(1.5,137,38,3,267,76,paint);
    for(const x of [5,167]){
      b(x,137,72,7,267,5,paint);
      for(const y of [13,94,187,263])a(x,y,74,75.5,1.6,base,6);
    }
    for(const y of [10,266])b(86,y,72,156,5,5,paint);
    for(const x of [24,162])for(const z of [12,63])v(x,8,10.5,z,2.6,steel,6);
    for(const y of [72,168]){
      b(123,y,8.5,68,9,5,base);
      for(const x of [93,153])a(x,y,10,14,2.1,steel,6);
    }
  });
  const tank=assembly('liquid-receiver',({b,v,h,a,add,line})=>{
    const x=123,z=34;
    v(x,87,177,z,24,steel,48);
    for(const [y,top] of [[87,false],[177,true]]){
      add(cylinderHead(.024,.013,world([x,y,z]),top),steel);
      v(x,y-1,y+1,z,24.6,base,36);
    }
    for(const y of [98,164]){
      v(x,y-3.5,y+3.5,z,25.3,base,40);
      v(x,y-2.4,y+2.4,z,25.6,paint,40);
      for(const x0 of [95,151]){
        b(x0,y,20,7,7,26,base);a(x0,y,32,35,2.2,steel,6);
      }
    }
    for(const y of [104,155]){
      a(139,y,49,61,3.4,brass,8);
      v(139,y-3,y+3,61,3.4,brass,8);
    }
    v(139,107,152,61,2.35,black,16);
    v(139,108,134,62,1.55,fluid);
    for(let k=0;k<8;k++)b(144,110+k*5.5,61,3,1,1,white);
    // Service and outlet unions on the two dished ends.
    v(x,68,76,z,5.8,brass,8);
    v(134,186,195,25,5.4,brass,8);
    v(112,187,195,37,4.8,brass,8);
    line([[112,191,37],[112,206,37],[112,206,49],[112,218,49]],2.1,brass);
    v(112,195,202,37,3.6,base,8);
    a(112,198,39,44,2,brass);b(112,198,45,11,2.4,2,red);
  });
  legend(tank,'储 液 罐',119,131,58.2,26,8);
  const pump=assembly('circulation-pump',({b,v,h,a,add})=>{
    b(46,14,34,65,5,39,base);
    for(const x of [24,56])for(const z of [21,47]){
      v(x,8,11.5,z,4,black);v(x,16.5,19,z,2,steel,6);
    }
    for(const x of [29,57])b(x,22,34,9,11,19,enamel);
    h(17,48,42,34,14,enamel,38);h(15,20,42,34,14.6,base,32);
    h(48,53,42,34,12,steel);h(53,68,42,34,16,blue,40);
    h(67,70,42,34,16.5,steel,40);
    for(let i=0;i<14;i++){
      const t=i*Math.PI/7;
      b(34,42+14.3*Math.cos(t),34+14.3*Math.sin(t),25,2.8,1.8,base,t);
      if(!(i%2))h(70,71.5,42+12*Math.cos(t),34+12*Math.sin(t),1.5,base,6);
    }
    b(32,58,34,15,6,15,black);
    b(32,61,34,16,2,16,steel);
    h(70,78,42,34,6.8,brass,8);v(60,53,64,34,5.7,brass,8);
    a(60,42,49,51,6.8,steel,24);a(60,42,51,53,3.5,black,8);
  });
  legend(pump,'氟 泵',33,42,50.3,20,7);
  const circuit=assembly('instrument-piping',({b,v,h,a,flow,line})=>{
    // Condensate return -> receiver -> isolation -> pump -> filter -> sight glass -> evaporator.
    flow([returnPort,[riserX,entryY,returnZ],[riserX,258,returnZ],
      [riserX,258,25],[134,258,25],[134,189,25]],3.45);
    flow([[123,74,34],[123,42,34],[70,42,34]],3.7);
    flow([[60,58,34],[60,184,34],[riserX,184,34],[riserX,184,feedZ],
      [riserX,entryY,feedZ],feedPort],3.5);
    for(const [x,y,z] of [[102,42,34],[134,211,25],[60,82,34]]){
      if(x===102){
        h(x-7,x+7,y,z,6.5,brass);for(const s of [-10,7])h(x+s,x+s+3,y,z,5.6,steel,6);
      }else{
        v(x,y-7,y+7,z,6.5,brass);for(const s of [-10,7])v(x,y+s,y+s+3,z,5.6,steel,6);
      }
      a(x,y,z+4,z+12,3.2,brass,8);
      b(x,y,z+13,x===102?20:4,x===102?4:20,3,red);
      a(x,y,z+14,z+16,1.9,steel,6);
    }
    // Serviceable filter and inspection window.
    v(60,105,148,34,11,enamel,32);
    for(const y of [105,148]){
      v(60,y-2,y+2,34,11.6,steel,32);
      v(60,y-6,y+6,34,6.7,brass,8);
    }
    v(60,121,131,34,11.4,paint,32);
    v(60,159,172,34,6,brass,8);
    a(60,165.5,38,43,6,brass,12);a(60,165.5,43,44,4.8,black);a(60,165.5,44,45,3.8,fluid);
    h(31,45,184,34,4.8,brass,10);
    line([[38,184,34],[38,201,34],[38,201,49],[38,218,49]],2.1,brass);
    v(38,191,198,34,3.6,base,8);a(38,194,36,41,2,brass);b(38,194,42,11,2.4,2,red);
    for(const y of [112,141])b(60,y,15,7,4,18,base);
    for(const x of [27,88]){b(x,258,14,4,6,16,base);h(x-1.6,x+1.6,258,25,4.5,steel);}
  });
  legend(circuit,'过滤器',60,126,45.6,20,6,false);
  for(const [x,name,angle] of [[38,'泵后',-.79],[112,'罐顶',-1.17]]){
    const gauge=assembly('pressure-dial-'+x,({b,c,a,v,add})=>{
      const y=232;
      v(x,209,219,49,3.6,brass,6);v(x,212,216,49,4.1,steel,6);
      a(x,y,43,54,15.6,black,56);a(x,y,53,56,15.8,steel,56);
      a(x,y,56,56.6,14.1,white,60);
      add(new THREE.TorusGeometry(.01485,.00072,6,60).translate(...world([x,y,56.65])),steel);
      const radial=(deg,len,z)=>[x+Math.sin(deg)*len,y+Math.cos(deg)*len,z];
      for(let i=0;i<=40;i++){
        const t=(i/40-.5)*Math.PI*1.48;
        c(radial(t,i%5===0?9.4:11.05,56.8),radial(t,12.75,56.8),i%5===0?.4:.18,i>33?red:dial,6);
      }
      c(radial(angle,-2.6,57.3),radial(angle,10,57.3),.5,red,8);
      a(x,y,56.9,57.65,1.45,dial,12);
      for(const sx of [-1,1])a(x+sx*12,y-15,5,9,1.6,base,6);
      b(x,y,24,8,7,38,base);
    });
    legend(gauge,name,x,226,56.9,11,4.6,false);
  }
  const door=assembly('service-door',({b,a})=>{
    b(86,138,76,169,265,3,paint);
    for(const x of [30,142])for(const y of [24,246])a(x,y,77.5,78.5,1.7,steel,8);
    for(const y of [48,138,228])b(3,y,78,4,19,4,steel);
    for(let i=0;i<8;i++)b(86,35+i*5.5,78,108,2.9,2,base,-.35);
    for(const y of [119,148])a(151,y,77,82,3,black);
    b(151,133.5,83,4,32,4,base);b(86,207,78,108,1.8,1,blue);
    for(let i=0;i<3;i++)a(44+i*10,195,77,79.5,2.6,[blue,stripe,base][i]);
  },true);
  legend(door,'氟泵循环单元',86,222,77.7,108,20);
}
