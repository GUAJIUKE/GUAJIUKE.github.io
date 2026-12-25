import {oilLines} from './oil-lines.js?v=rad3';
import {refrigerantLines} from './pump-cabinet.js?v=unit2';
// The fan deck, housing and cooler sit on different structures. Dimensions are
// measured in the normalized scene of turbine A, not fabrication dimensions.
export const compactScale = [.49,.56,.62];
const [sx,sy,sz] = compactScale;
export const compactOffset = [.163-.167*sx,21.104-21.267*sy,.027*(1-sz)];
const port=([x,y,z])=>[.163+sx*x/1000,21.104+sy*y/1000,.027+sz*z/1000];
export const insideViews = {
  'cooling-loop':{eye:[.842,21.393,-.522],at:[.535,21.02,.15],cutaway:true},
  'cooling-evaporator':{eye:[.447,21.314,.342],at:[.26,21.145,.028],cutaway:true},
  'cooling-condenser':{eye:[.409,21.521,-.286],at:[.26,21.24,-.013]},
  'cooling-direct':{eye:[.687,21.126,.698],at:[.435,20.959,.138],cutaway:true},
  'cooling-saddle':{eye:[.167,21.058,.304],at:[.295,21.07,.023],cutaway:true},
};
export function buildInside({THREE,batch,material,makeFan,pipe,fans,carrier,indoorPipes,stream,oilHot,oilCool,liquid,braze}) {
  const frame=material(0xa9baba,.47), trim=material(0xd4dfdc,.3),rubber=material(0x28383d,.23),
    rail=material(0x536d76,.45), boot=material(0x3b5862,.15),bolt=material(0xc2c7c6,.6),
    ochre=material(0xebb54d,.34), louvre=material(0x7e969e,.43);
  const part=name=>{const g=new THREE.Group();g.name=name;carrier.root.add(g);return g;};
  const cradle=part('gearbox-saddle'), plenum=part('flexible-ducts'), roof=part('roof-fan-frame');
  // A four-point saddle follows the two different flanks of mesh 15.
  batch(cradle,({add,box,cylinder})=>{
    for(const [x,y,slope] of [[.25,21.01465,.579],[.36,21.06095,.326]]){
      for(const [z,sign] of [[-.025,1],[.0755,-1]]) {
        const shoe=new THREE.BoxGeometry(.012,.005,.012);
        const pos=shoe.attributes.position;
        for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)-.0875*pos.getX(i)+sign*slope*pos.getZ(i));
        shoe.computeVertexNormals();
        add(shoe.translate(x,y+.00255,z),rail);
        // Conforming lower land, horizontal upper surface.
        const seat=new THREE.BoxGeometry(.012,.005,.012);
        const a=seat.attributes.position;
        for(let i=0;i<a.count;i++)if(a.getY(i)<0)a.setY(i,a.getY(i)-.0875*a.getX(i)+sign*slope*a.getZ(i));
        seat.computeVertexNormals();
        add(seat.translate(x,y+.00755,z),ochre);
        box([x,(y+.010+21.077)/2,z],[.009,21.077-y-.010,.009],frame);
        if(x===.25)cylinder([x,y+.016,z],[x-.055,21.087,sign>0?z:.059],.0036,rail,8);
        for(const h of [21.077,21.086])box([x,h,z],[.022,.003,.019],frame);
        cylinder([x,21.078,z],[x,21.085,z],.007,rubber,24);
        for(const s of [-1,1])cylinder([x+s*.0084,21.0745,z],[x+s*.0084,21.077,z],.0019,bolt,6);
      }
      box([x,21.091,.02525],[.012,.007,.121],rail);
    }
    for(const z of [-.025,.059]){
      box([.264,21.092,z],[.203,.010,.007],rail);
      for(const y of [21.088,21.096])box([.264,y,z],[.203,.002,.012],frame);
      for(const x of [.167,.355])box([x,21.1,z],[.008,.006,.012],rubber);
    }
    for(const x of [.164,.358]) {
      box([x,21.105,.024],[.007,.006,.154],trim);
      for(const z of [-.049,.098]){
        box([x,21.144,z],[.006,.076,.006],frame);
        for(const h of [21.109,21.181])cylinder([x,h,z],[x,h,z+.004],.002,bolt,6);
      }
    }
    // Narrow bottom rails leave access to the three downward connections.
    for(const z of [-.0578,.098])box([.261,21.105,z],[.195,.006,.006],frame);
    for(const x of [.164,.358])box([x,21.105,-.053],[.007,.006,.01],trim);
  });
  // Flexible rectangular connectors take up relative motion at the roof.
  batch(plenum,({box,cylinder})=>{
    function collar(y,z,w,d,t,h,m){
      for(const s of [-1,1]){
        box([.261,y,z+s*(d-t)/2],[w,h,t],m);
        box([.261+s*(w-t)/2,y,z],[t,h,d-2*t],m);
      }
    }
    for(const [z,w,d] of [[.027,.194,.112],[-.085,.18,.068]]){
      collar(21.185,z,w,d,.006,.006,frame);
      collar(21.2,z,w-.008,d-.008,.003,.028,boot);
      for(let j=0;j<5;j++)collar(21.19+j*.005,z,w-.002,d-.002,.004,.0025,rubber);
      collar(21.214,z,w,d,.005,.004,frame);
      collar(21.221,z,w-.006,d-.006,.004,.011,rail);
      collar(21.2273,z,w+.003,d+.003,.007,.0054,rubber);
    }
    // Outside inlet turns forward behind the heat exchanger, below the fan plenum.
    box([.261,21.142,-.117],[.18,.080,.004],rail);
    box([.261,21.102,-.0894],[.18,.004,.0572],rail);
    for(const x of [.173,.349])box([x,21.143,-.0879],[.004,.078,.0542],louvre);
    for(let i=0;i<4;i++)box([.261,21.12+i*.014,-.089],[.169,.002,.033],frame,.48);
    box([.261,21.184,.09],[.199,.004,.02],frame);
    box([.261,21.184,-.04],[.182,.004,.022],frame);
    for(const x of [.168,.354])box([x,21.184,.025],[.010,.004,.153],frame);
    // Independent rear-facing weather louvre and a taller lip towards the exhaust.
    collar(21.232,-.085,.182,.072,.005,.004,rail);
    // Open throat between the upper and lower collars.
    for(const x of [.172,.350])box([x,21.243,-.085],[.004,.027,.071],frame);
    box([.261,21.257,-.086],[.185,.004,.077],trim,-.045);
    box([.261,21.246,-.051],[.184,.032,.004],frame);
    for(let i=0;i<4;i++)box([.261,21.233+i*.006,-.12],[.176,.0023,.009],louvre,-.48);
    for(const x of [.216,.261,.306])box([x,21.243,-.116],[.003,.026,.004],trim);
  });
  batch(carrier.housing,({box,cylinder})=>{
    for(const x of [.1595,.3625])box([x,21.145,.025],[.002,.074,.142],rail);
    for(const x of [.212,.31]){
      box([x,21.145,.102],[.096,.076,.002],louvre);
      for(const y of [21.11,21.18])box([x,y,.104],[.096,.004,.003],trim);
      for(const dx of [-.045,.045])for(const y of [21.111,21.18])
        cylinder([x+dx,y,.104],[x+dx,y,.107],.0017,bolt,6);
      box([x,21.145,.106],[.024,.004,.006],rubber);
    }
  });
const centers=[.213,.309];
  const tray=new THREE.Shape();
  tray.moveTo(-.098,-.074);tray.lineTo(.098,-.074);tray.lineTo(.098,.086);tray.lineTo(-.098,.086);tray.closePath();
  for(const [x,y,z] of [[41,-5,88],[141,-5,88],[320,8,89],[79,8,-121]].map(port)){
    const hole=new THREE.Path();
    hole.absarc(x-.261,.027-z,.0083,0,Math.PI*2,true);
    tray.holes.push(hole);
  }
  cradle.add(new THREE.Mesh(new THREE.ExtrudeGeometry(tray,{depth:.0015,bevelEnabled:false,curveSegments:24})
    .rotateX(-Math.PI/2).translate(.261,21.097,.027),rail));
  const rests=[];
  // Individual support lands reference the underside of each cartridge.
  for(const [id,xs,z,bottom] of [
    ['split',[50,151],0,12],['layers',[62,324],42,12],['flat',[28,372],31,10],
    ['staged',[66,330],0,16],['vee',[163,237],0,15],['ring',[200],0,10],['drawer',[44,352],16,1],
  ]){
    const land=part('support-'+id); rests.push([id,land]);
    batch(land,({box})=>{
      const cap=port([0,bottom,0])[1], base=21.0985;
      for(const x of xs)for(const dz of [-1,1]){
        const seatZ=id==='flat'?(x===28?8+dz*9:36+dz*26):z+dz*(id==='ring'?16:id==='drawer'?8:21);
        const [px,,pz]=port([x,0,seatZ]);
        box([px,(base+cap)/2,pz],[id==='ring'?.018:.008,cap-base,.008],rubber);
      }
    });
  }
  const plate=new THREE.Shape();
  plate.moveTo(-.099,-.055);plate.lineTo(.099,-.055);plate.lineTo(.099,.055);plate.lineTo(-.099,.055);plate.closePath();
  for(const x of centers){
    const opening=new THREE.Path();
    opening.absarc(x-.261,0,.0435,0,Math.PI*2,true);plate.holes.push(opening);
  }
  const flange=new THREE.ExtrudeGeometry(plate,{depth:.005,bevelEnabled:false,curveSegments:40});
  roof.add(new THREE.Mesh(flange.rotateX(-Math.PI/2).translate(.261,21.23,.027),trim));
  batch(roof,({add,box,cylinder})=>{
    for(const x of centers){
      cylinder([x,21.235,.027],[x,21.267,.027],.044,frame,64,true);
      cylinder([x,21.235,.027],[x,21.267,.027],.043,rubber,64,true);
      for(const [r,t,y,m] of [[.044,.002,21.237,rail],[.044,.002,21.266,rail],[.044,.0015,21.269,trim]])
        add(new THREE.TorusGeometry(r,t,8,64).rotateX(Math.PI/2).translate(x,y,.027),m);
      for(let j=1;j<6;j++)
        add(new THREE.TorusGeometry(.0075*j,.00075,6,64).rotateX(Math.PI/2).translate(x,21.269,.027),rubber);
      for(const s of [-1,1]){
        cylinder([x-.031,21.27,.027-s*.031],[x+.031,21.27,.027+s*.031],.0011,rail,8);
        for(const t of [-1,1])cylinder([x+s*.042,21.235,.027+t*.048],[x+s*.042,21.238,.027+t*.048],.0023,bolt,6);
      }
    }
  });
  for(const x of centers){
    const fan=makeFan(carrier.root,x,21.252,.51);fans.push(fan);
    stream(x,.027,21.296,21.341,false,'indoor');
    stream(x,-.085,21.184,21.144,false,'indoor');
    stream(x,-.131,21.251,21.251,false,'intake',true);
  }
  // All oil and refrigerant pipes stay below the roof. Port locations are derived
  // from the exact same transform as the modular inlet and drain connections.
  const oil=new THREE.Group();oil.name='external-oil';indoorPipes.add(oil);
  const hot=port([41,-5,88]),cold=port([141,-5,88]),supply=port([79,8,-121]),ret=port([320,8,89]);
  batch(oil,({tube,cylinder})=>{
    oilLines({pipe,tube,cylinder,oilHot,oilCool,braze},hot,cold);
    for(const p of [hot,cold])cylinder(p,[p[0],p[1]-.007,p[2]],.007,braze,8);
  });
  batch(indoorPipes,({tube,cylinder})=>{
    refrigerantLines({pipe,tube,cylinder,material,liquid},supply,ret);
    for(const p of [ret,supply])cylinder(p,[p[0],p[1]-.007,p[2]],.006,braze,8);
  });
  return selected=>{for(const [id,land] of rests)land.visible=id===selected;};
}
