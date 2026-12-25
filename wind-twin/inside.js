import {oilLines} from './oil-lines.js?v=z8r1';
import {refrigerantLines} from './pump-cabinet.js?v=z8r1';
import {mm,ends,centers,yInside} from './concepts.js?v=z8r1';
export const insideViews = {
  'cooling-loop':{eye:[.670,21.315,.890],at:[.54,20.974,.155],cutaway:true},
  'cooling-evaporator':{eye:[.369,21.231,.282],at:[.261,21.16,.028],cutaway:true},
  'cooling-condenser':{eye:[.342,21.425,-.175],at:[.26,21.24,-.013]},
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

        for(const h of [21.077,21.086])box([x,h,z],[.022,.003,.019],frame);
        cylinder([x,21.078,z],[x,21.085,z],.007,rubber,24);
        for(const s of [-1,1])cylinder([x+s*.0084,21.0745,z],[x+s*.0084,21.077,z],.0019,bolt,6);
      }
      box([x,21.091,.02525],[.012,.007,.121],rail);
    }
    // Keep the measured shoe locations. Cross rails carry the narrower module.
    for(const z of [-.025,.049]){
      box([.278,21.096,z],[.182,.005,.008],rail);
      for(const x of [.201,.321])box([x,21.10075,z],[.016,.0045,.011],rubber);
    }
  });
  const top=yInside+440*mm;
  batch(plenum,({box})=>{
    const collar=(y,w,d,h,m,z=.027)=>{
      for(const s of [-1,1]){
        box([.261,y,z+s*(d-.003)/2],[w,h,.003],m);
        box([.261+s*(w-.003)/2,y,z],[.003,h,d-.006],m);
      }
    };
    // Short flexible exhaust bellows and an independent rear outside-air intake.
    for(const [z,w,d,y0] of [[.027,.132,.085,top],[-.044,.122,.048,top]]){
      collar((21.23+y0)/2,w,d,21.23-y0,boot,z);
      for(let i=0;i<=8;i++)collar(y0+.002+i*.0068,w+.003,d+.003,.003,i%4?rubber:frame,z);
    }
    box([.261,top-.026,-.067],[.123,.052,.003],rail);
    box([.261,top-.051,-.043],[.123,.003,.05],rail);
    for(const x of [.201,.321])box([x,top-.026,-.043],[.003,.052,.05],louvre);
    box([.261,21.252,-.044],[.126,.004,.054],trim);
    box([.261,21.241,-.021],[.123,.022,.003],rail);
    for(const x of [.201,.321])box([x,21.241,-.044],[.003,.022,.047],frame);
    for(let i=0;i<4;i++)box([.261,21.231+i*.005,-.066],[.12,.002,.008],louvre,-.48);
  });
  mountFans({THREE,batch,material,makeFan,stream,fans},roof,21.23,'indoor');
  for(const x of centers){
    stream(x,-.044,21.19,21.14,false,'indoor');
    stream(x,-.079,21.244,21.244,false,'intake',true);
  }
  const oil=new THREE.Group();oil.name='external-oil';indoorPipes.add(oil);
  const [hot,cold,supply,ret]=ends(yInside);
  batch(oil,({tube,cylinder})=>oilLines({pipe,tube,cylinder,oilHot,oilCool,braze},hot,cold));
  batch(indoorPipes,({tube,cylinder})=>refrigerantLines({pipe,tube,cylinder,material,liquid},supply,ret));
}

export function mountFans({THREE,batch,material,makeFan,stream,fans},root,y,id){
  const rail=material(0x344952,.56),rim=material(0xaebab8,.36),trim=material(0xd3dcdb,.43);
  const plate=new THREE.Shape();
  const w=450*mm,d=300*mm;
  plate.moveTo(-w,-d);plate.lineTo(w,-d);plate.lineTo(w,d);plate.lineTo(-w,d);plate.closePath();
  for(const x of centers){
    const hole=new THREE.Path();hole.absarc(x-.261,0,.0285,0,Math.PI*2,true);plate.holes.push(hole);
  }
  root.add(new THREE.Mesh(new THREE.ExtrudeGeometry(plate,{depth:.003,bevelEnabled:false,curveSegments:32}).rotateX(-Math.PI/2).translate(.261,y,.027),trim));
  batch(root,({add,cylinder})=>{
    for(const x of centers){
      cylinder([x,y+.003,.027],[x,y+.023,.027],.029,rim,56,true);
      cylinder([x,y+.003,.027],[x,y+.023,.027],.0285,rail,56,true);
      for(let j=1;j<=6;j++)add(new THREE.TorusGeometry(j*.0048,j===6?.0015:.00052,6,56).rotateX(Math.PI/2).translate(x,y+.023,.027),rail);
      for(const s of [-1,1]){
        cylinder([x-.021,y+.023,.027-s*.021],[x+.021,y+.023,.027+s*.021],.0008,rail);
        for(const t of [-1,1])cylinder([x+s*.028,y+.003,.027+t*.035],[x+s*.028,y+.005,.027+t*.035],.0017,rail,6);
      }
    }
  });
  for(const x of centers){
    fans.push(makeFan(root,x,y+.013,.34));
    stream(x,.027,y+.039,y+.078,false,id);
  }
}
