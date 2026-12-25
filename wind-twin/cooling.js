import {oilLines} from './oil-lines.js?v=z8r1';
import {pumpCabinet,cabinetView,portViews,refrigerantLines} from './pump-cabinet.js?v=z8r1';
import {buildInside,mountFans} from './inside.js?v=z8r1';
import {unit,world,mm,yRoof,yInside,ends,centers,assembly,colors} from './concepts.js?v=z8r1';
import * as THREE from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';

export const coolingViews = {
  'cooling-evaporator': { eye: [.365,21.394,.243], at: [.261,21.291,.027] },
  'cooling-receiver': cabinetView,
  ...portViews,
  'cooling-loop':{eye:[.67,21.387,.930],at:[.54,21.038,.155],cutaway:true},
  'cooling-direct':{eye:[.538,21.244,.751],at:[.395,21.061,.122],cutaway:true},
  'cooling-oil':{eye:[.942,21.425,.488],at:[.448,21.008,.094],cutaway:true},
  'cooling-condenser': { eye: [.316,21.56,.105], at: [.261,21.33,.025] },
  'cooling-layout': { eye: [.64,21.581,1.30], at: [.60,21.043,.025], cutaway: true },
};

export function coolingTour(mode,design='z8',layout='roof') {
  const concept=unit;
  const stock = mode === 'stock';
  const steps = [
    { view:'cooling-evaporator', title:stock ? '齿轮箱原机风冷' : concept.name, marker:stock ? '原机油冷器' : '油氟换热区',
      hint:stock ? '舱外风扇经风道直吹油冷器翅片，带走齿轮箱润滑油的热量。' : concept.description,
      anchor:stock ? [.2,21.11,.13] : [.261,21.29,.06] },
    ...(stock ? [] : [{ view:'cooling-receiver', title:'30 L 分体式氟泵柜', marker:'储液罐与氟泵',
      hint:'柜顶卧罐接 A 口冷凝回液，罐底经粗滤网供泵。泵后经过 V2、F2，从 B 口送入换热芯体。紫色管为泵尾逆循环。', anchor:[.888,20.986,.313] }]),
    { view:'cooling-condenser', title:stock ? '舱外直吹风扇' : '轮毂侧舱顶冷凝器', marker:stock ? '原风冷送风' : '冷凝散热区',
      hint:stock ? '单风扇从舱外向下送风。按 6 查看下方的油冷器和润滑油管。' :
        '新总成替换旧风扇、风道和油冷器。合盖可见顶部风机，开盖查看冷凝排。', anchor:stock ? [.235,21.275,.025] : [.261,21.338,.027] },
    { view:'cooling-layout', title:'冷却系统布置', marker:stock ? '原机风冷' : '齿轮箱上方',
      hint:stock ? '轮毂在左，空气从舱外进入原风道。切换工况可对比改装位置。' :
        '软管沿箱体上方布置，油路接点和流向待核。供回液管沿通道板下接入泵柜。', anchor:[.286,21.148,.086] },
  ];
  const parts = [
    ...(stock ? [{ id:'air', label:'原风扇与油冷器', view:'cooling-evaporator' }] : []),
    ...(stock ? [] : [
      { id:'evaporator', label:'油氟换热区', view:'cooling-evaporator' },
      { id:'receiver', label:'储液罐与氟泵', view:'cooling-receiver' },
      { id:'condenser', label:'共架冷凝排', view:'cooling-condenser' },
      { id:'cooling-pipes', label:'新总成油管及氟管', view:'cooling-layout' },
    ]),
  ];
  if(!stock&&layout==='inside'){
    Object.assign(steps[0],{title:'齿轮箱上方 · '+concept.name,marker:'舱内换热芯体',
      hint:'支架从齿轮箱两侧托起换热芯体和冷凝排。下方为减振座，上方软接风道通往舱顶。',anchor:[.26,21.14,.071]});
    Object.assign(steps[2],{title:'舱外双风机',marker:'舱顶抽风',
      hint:'室外空气从后侧百叶进入，经过舱内芯体，由独立固定在舱顶的双风机向上排出。',anchor:[.26,21.266,.027]});
    Object.assign(steps[3],{hint:'油管贴近箱体侧面，上方管端留空待核。供回液管均从通道板下通过。青管从柜侧上接 A 口，蓝管从 B 口供液。'});
    parts.find(p=>p.id==='condenser').view='cooling-evaporator';
    parts.splice(1,0,{id:'carrier',label:'支架、风道与双风机',view:'cooling-evaporator'});
  }
  if(!stock)steps.push(
    {view:'cooling-a',title:'A · 冷凝回液',marker:'DN25 回液',anchor:[.821,21.01517,.33593],
      hint:'从冷凝排下行，沿通道板下回到柜侧，从 A 口上接 V4 回罐。相邻紫管为独立的泵尾逆循环。'},
    {view:'cooling-b',title:'B · 氟泵供液',marker:'DN25 供液',anchor:[.821,20.85215,.33593],
      hint:'从泵出口经 V2、F2 精滤桶至下方活接，沿侧面下行，折入通道板下方。'},
    {view:'cooling-loop',title:'泵柜与换热总成',marker:'供回液回路',anchor:[.783,21.02,.355],
      hint:'隐藏风机其余部件。蓝管供液，青管回液。按 7 回到柜体，按 9 查看机舱内安装位置。'}
  );
  steps.push({view:'cooling-oil',title:'上方油管 · 接点待核',marker:'接口未确认',
    hint:'黄环标出示意管端，原模型在该处没有油口。走向参考照片，接口位置和油向需按原机润滑图确认。',
    anchor:[.575,20.994,.110]});
  return { steps, parts };
}

const V = (coordinates) => new THREE.Vector3().fromArray(coordinates);
const UP = new THREE.Vector3(0, 1, 0);
const material = (color, metalness = 0.18, roughness = 0.59) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
// Roof coordinates in the same frame as the normalized turbine and camera.
const [hotPort,coldPort,inletPort,returnPort]=ends(yRoof);
const roofPorts = ends(yRoof).map(([x,,z],i)=>[x,z,i<2?.0078:.005]);
// Model A's scoop is an isolated 66-triangle island of the roof mesh. Fit a
// round intake only in the stock comparison.
// Only change the runtime index, never the original GLB or other roof panels.
export function fitAirIntake(roof) {
  roof.updateWorldMatrix(true,true);
  const v = new THREE.Vector3();
  roof.traverse(mesh => {
    if (!mesh.isMesh || !mesh.geometry.index) return;
    const g = mesh.geometry;
    const pos = g.attributes.position;
    const scoop = new Set();
    for (let i=0; i<pos.count; i++) {
      const {x,y,z} = v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
      if (x>.176 && x<.407 && y>21.2253 && y<21.3 && z>-.073 && z<.123) scoop.add(i);
    }
    if (!scoop.size) return;
    const indices = g.index.array, keep = [];
    for (let i=0; i<indices.length; i+=3) {
      const a=indices[i], b=indices[i+1], c=indices[i+2];
      if (!scoop.has(a) || !scoop.has(b) || !scoop.has(c)) keep.push(a,b,c);
    }
    if (indices.length - keep.length === 66*3) g.setIndex(keep);
  });
}

// The original intake cut-out and new service penetrations are mutually exclusive.
export function prepareRoofPenetrations(materials) {
  const opened = { value: true }, ducts={ value:false };
  const cut = roofPorts.map(([x,z,r]) =>
    `distance(vRetrofitWorld.xz, vec2(${x}, ${z})) < ${r}`).join(' || ');
  for (const surface of materials) {
    const compile = surface.onBeforeCompile;
    surface.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      shader.uniforms.retrofitPorts = opened;
      shader.uniforms.indoorDucts = ducts;
      shader.vertexShader = 'varying vec3 vRetrofitWorld;\n' + shader.vertexShader.replace('#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvRetrofitWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = 'uniform bool indoorDucts; uniform bool retrofitPorts;\nvarying vec3 vRetrofitWorld;\n' + shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>\nif (abs(vRetrofitWorld.y - 21.2248) < 0.012 && (retrofitPorts ? (indoorDucts ? ((abs(vRetrofitWorld.x-.261)<.064 && abs(vRetrofitWorld.z-.027)<.041) || (abs(vRetrofitWorld.x-.261)<.059 && abs(vRetrofitWorld.z+.044)<.021)) : (${cut})) : distance(vRetrofitWorld.xz, vec2(.235,.027)) < .064)) discard;`);
    };
  }
  return (enabled,inside=false) => { opened.value = enabled; ducts.value=inside; };
}

export function batch(group, draw) {
  const parts = new Map();
  const add = (geometry, finish) => {
    if (!parts.has(finish)) parts.set(finish, []);
    parts.get(finish).push(geometry);
  };
  const box = (center, size, finish, tilt = 0) => {
    const shape = new THREE.BoxGeometry(...size);
    shape.rotateX(tilt).translate(...center);
    add(shape, finish);
  };
  const cylinder = (start, end, radius, finish, sides = 16, opening = false) => {
    const low = V(start);
    const high = V(end);
    const axis = high.clone().sub(low);
    const rotation = new THREE.Quaternion().setFromUnitVectors(UP, axis.clone().normalize());
    const geometry = new THREE.CylinderGeometry(radius, radius, axis.length(), sides, 1, opening);
    geometry.applyQuaternion(rotation).translate(...low.lerp(high, 0.5));
    add(geometry, finish);
  };
  const tube = (path, radius, finish) => add(new THREE.TubeGeometry(path, Math.max(8, Math.ceil(path.getLength() / 0.004)), radius, 8, false), finish);
  draw({ add, box, cylinder, tube });
  for (const [finish, shapes] of parts) {
    const geometry = mergeGeometries(shapes);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, finish);
    group.add(mesh);
    for (const shape of shapes) shape.dispose();
  }
}

export function route(points, corner = 0.024) {
  const knots = points.map(V);
  const curve = new THREE.CurvePath();
  let from = knots[0];
  for (let i = 1; i < knots.length - 1; i++) {
    const pivot = knots[i];
    const toward = knots[i + 1];
    const before = pivot.clone().lerp(knots[i - 1], Math.min(0.4, corner / pivot.distanceTo(knots[i - 1])));
    const after = pivot.clone().lerp(toward, Math.min(0.4, corner / pivot.distanceTo(toward)));
    curve.add(new THREE.LineCurve3(from, before));
    curve.add(new THREE.QuadraticBezierCurve3(before, pivot, after));
    from = after;
  }
  curve.add(new THREE.LineCurve3(from, knots.at(-1)));
  curve.arcLengthDivisions = Math.max(40, Math.ceil(curve.getLength() / 0.012));
  return curve;
}

export function buildCooling(originalCooling=[]) {
  const group = new THREE.Group();
  group.name = 'Gearbox_oil_cooling';
  const system = new Map();
  const housings = [];
  function section(id) {
    const root = new THREE.Group();
    root.name = id;
    group.add(root);
    system.set(id, root);
    const housing = new THREE.Group();
    housing.name = `${id}_housing`;
    root.add(housing);
    housings.push(housing);
    return { root, housing };
  }

  const steel = material(0x778488, .53);
  const dark = material(0x303d42, .31);
  const panel = material(0xbfc6c1, .25);
  const coated = material(0xaebdbe, .26);
  const fastener = material(0x98a7ad, .55);
  const stripe = material(0xd1a854, .16);
  const fin = material(0x536e75, .48);
  const tankFinish = material(0xa1b9b9, .34);
  const seam = material(0x405359, .30);
  const braze = material(0xb67c42, .41);
  const oilHot = material(0x343636, .08);
  const oilCool = material(0xb7a256, .38);
  const vapor = material(0x8065a3, .36);
  const liquid = material(0x318f9f, .37);

  // Keep the removed equipment and old pipes together for the stock view only.
  const air = section('air');
  batch(air.root, ({ add, cylinder, box }) => {
    const x=.235, z=.027;
    cylinder([x,21.218,z],[x,21.29,z],.071,coated,48,true);
    for (const y of [21.226,21.286]) {
      cylinder([x,y,z],[x,y+.005,z],.076,steel,48,true);
      add(new THREE.RingGeometry(.066,.076,48).rotateX(-Math.PI/2).translate(x,y+.005,z),panel);
    }
    box([x,21.254,z],[.141,.008,.012],steel);
    cylinder([x,21.25,z],[x,21.269,z],.016,dark);
    for (const r of [.023,.041,.058,.067])
      add(new THREE.TorusGeometry(r,.0013,6,36).rotateX(Math.PI/2).translate(x,21.292,z),steel);
    for (const a of [-1,1]) {
      cylinder([x,21.292,z],[x+a*.069,21.292,z],.0016,steel,8);
      cylinder([x,21.292,z],[x,21.292,z+a*.069],.0016,steel,8);
    }
  });

  const evaporator = section('evaporator');
  const receiver = section('receiver');
  const condenser = section('condenser');
  const fans = [];
  const feet=new THREE.Group();condenser.root.add(feet);
  batch(feet,({box,cylinder})=>{
    for(const z of [-.025,.036]){
      box([.261,21.248,z],[.134,.01,.009],steel);
      for(const x of [.201,.321]){
        box([x,21.23,z],[.021,.009,.016],steel);
        cylinder([x,21.234,z],[x,21.243,z],.007,dark,24);
        for(const t of [-1,1])cylinder([x+t*.008,21.234,z],[x+t*.008,21.237,z],.0016,fastener,6);
      }
    }
  });
  function makeFan(root, x, y, scale) {
    const fan = new THREE.Group();
    fan.name = root.name + '-fan';
    fan.position.set(x,y,.027);
    fan.scale.setScalar(scale);
    root.add(fan);
    batch(fan, ({ add,cylinder }) => {
      cylinder([0,-.009,0],[0,.009,0],.021,dark);
      for (let i=0; i<7; i++) {
        const blade = new THREE.Shape();
        blade.moveTo(.016,-.005);
        blade.quadraticCurveTo(.042,-.021,.076,-.014);
        blade.lineTo(.078,.006);
        blade.quadraticCurveTo(.049,.020,.015,.009);
        blade.closePath();
        add(new THREE.ExtrudeGeometry(blade,{ depth:.003, bevelEnabled:false, curveSegments:5 })
          .rotateX(Math.PI/2).rotateZ(.055).rotateY(i*Math.PI*2/7),coated);
      }
    });
    return fan;
  }

  const blower = makeFan(air.root,.235,21.273,.795);


  const pipes = new THREE.Group();
  pipes.name = 'cooling-pipes';
  system.set(pipes.name, pipes);
  group.add(pipes);
  const running = [];
  function pipe(tube, finish, glow, radius, points, auxiliary = false, corner=.024) {
    const path = route(points,corner);
    tube(path,radius,finish);
    running.push({ path, color:glow, length:path.getLength(), radius, auxiliary });
  }
  batch(air.root, ({tube,cylinder}) => {
    oilLines({pipe,tube,cylinder,oilHot,oilCool,braze},[.128,21.1,.152],[.357,21.079,-.100]);
  });
  for(const path of running)path.stock=true;
  pumpCabinet({THREE,receiver,running});
  const firstExternal=running.length;
  const externalLines = new THREE.Group();pipes.add(externalLines);
  const roofOil=new THREE.Group(), sleeves=new THREE.Group();
  roofOil.name='external-oil'; sleeves.name='roof-collars';
  externalLines.add(roofOil,sleeves);
  batch(roofOil, ({cylinder,tube}) => {
    // The gearbox supply and return now terminate on the replacement unit.
    oilLines({pipe,tube,cylinder,oilHot,oilCool,braze},hotPort,coldPort);
  });
  batch(externalLines, ({cylinder,tube}) => {
    refrigerantLines({pipe,tube,cylinder,material,liquid},inletPort,returnPort,true);
  });
  batch(sleeves, ({add,cylinder})=>{
    for (const [x,z,r] of roofPorts) {
      add(new THREE.RingGeometry(r,r+.003,24).rotateX(-Math.PI/2).translate(x,21.227,z),coated);
      cylinder([x,21.214,z],[x,21.242,z],r+.001,seam,24,true);
      cylinder([x,21.24,z],[x,21.242,z],r+.002,fastener,24,true);
    }
  });

  const beads = new THREE.Group();
  group.add(beads);
  const beadShape = new THREE.SphereGeometry(1,8,6);
  // Arrow bands wrap the pipe so that the tip remains visible in side views.
  const flowArrow=new THREE.BufferGeometry(),verts=[],faces=[];
  for(let i=0;i<=32;i++){
    const a=i*Math.PI/16,tip=-2.68+.52*Math.abs((i%16)-8);
    for(const y of [tip*.62,tip*.62+.82])verts.push(1.055*Math.sin(a),y,1.055*Math.cos(a));
    const j=i*2;
    if(i)faces.push(j-2,j,j-1,j-1,j,j+1);
  }
  flowArrow.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));flowArrow.setIndex(faces);
  const tangent=new THREE.Vector3();
  const airArrows = new THREE.Group();
  beads.add(airArrows);
  const arrowMaterial = new THREE.MeshBasicMaterial({ color:0xa5d6ff });
  const airStreams = [];
  function stream(x,z,top,bottom,auxiliary=false,id,lateral=false) {
    const arrow = new THREE.Group();
    const direction = lateral?1:Math.sign(bottom-top);
    const head = new THREE.Mesh(new THREE.ConeGeometry(.009,.019,10),arrowMaterial);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.003,.003,.028,8),arrowMaterial);
    shaft.position.y = -.021*direction;
    if (direction<0) head.rotation.x = Math.PI;
    arrow.add(head,shaft);
    arrow.position.set(x,top,z);
    arrow.traverse(o=>{o.userData.ignoreCameraAnchor=true;});
    airArrows.add(arrow);
    if(lateral)arrow.rotation.x=(id==='intake'?1:-1)*Math.PI/2;
    if(id)arrow.scale.setScalar(.44);
        airStreams.push({arrow,top,bottom,auxiliary,id,lateral,z});
  }
  for (const x of [.203,.26]) stream(x,.055,21.393,21.303);
  for (const x of [.19,.243]) stream(x,.119,21.179,21.135);
  for(const p of running.slice(firstExternal))p.layout='roof';
  // Both installation positions use the same metric geometry.
  const components=[],paints=new Map();
  const coat=c=>{if(!paints.has(c))paints.set(c,material(c,.35,.45));return paints.get(c)};
  const byRole={case:evaporator.housing,frame:evaporator.root,air:evaporator.root,bank:condenser.root,links:pipes,matrix:evaporator.root,headers:evaporator.root};
  assembly((role,draw)=>{
    const part=new THREE.Group();part.name='z8-'+role;byRole[role].add(part);components.push(part);
    batch(part,({box,cylinder,tube})=>draw({
      box:(p,d,c)=>box(world(p),d.map(x=>x*mm),coat(c)),
      cyl:(a,b,r,c,n)=>cylinder(world(a),world(b),r*mm,coat(c),n),
      flow:(pts,k,r,trace)=>{
        const path=route(pts.map(p=>world(p)),Math.max(.0035,mm*r*1.9));
        if(!trace)tube(path,r*mm,coat(colors[k]));
        running.push({path,color:colors[k],length:path.getLength(),radius:Math.min(r,17)*mm,auxiliary:k!=='hot'&&k!=='oil',id:'z8',kind:k});
      }
    }));
  });
  const carrier=section('carrier');
  const indoorPipes=new THREE.Group();pipes.add(indoorPipes);
  const firstIndoor=running.length;
  buildInside({THREE,batch,material,makeFan,pipe,fans,carrier,indoorPipes,stream,oilHot,oilCool,liquid,braze});
  for(const p of running.slice(firstIndoor))p.layout='inside';
  const roofFans=new THREE.Group();condenser.root.add(roofFans);
  mountFans({THREE,batch,material,makeFan,stream,fans},roofFans,yRoof+440*mm,'z8');
  for(const x of centers)stream(x,-.025,21.266,21.303,false,'z8');
  const paths = running.map(({path,color,length,radius,auxiliary,id,stock,layout,skid}) => {
    const count=Math.max(2,Math.ceil(length/(skid ? .032 : id ? .028 : auxiliary ? .085 : .125)));
    const dotMaterial = new THREE.MeshBasicMaterial({color});
    const oilLine=!id&&!auxiliary;
    const mesh = new THREE.InstancedMesh(oilLine?flowArrow:beadShape,dotMaterial,count);
    mesh.name=oilLine?'oil-direction':'circuit-flow';
    mesh.frustumCulled = false;
    mesh.userData.ignoreCameraAnchor = true;
    beads.add(mesh);
    return {path,length,scale:radius*1.18,mesh,auxiliary,id,stock,layout,oilLine};
  });
  const marker = new THREE.Object3D();
  const point = new THREE.Vector3();
  let elapsed = 0;
  let runningDemo = false, showOilDirections = false, loopOnly=false;
  const indoorOil=indoorPipes.getObjectByName('external-oil');

  let mode='high', design='z8', inspect=false,layout='roof',opened=false,saddleView=false;
  function setOpen(open){
    opened=open;roofFans.visible=layout==='roof'&&!open;
    for(const housing of housings)if(housing!==receiver.housing)housing.visible=!open;
    condenser.housing.visible=!open&&layout==='roof';
  }
  function setLayout(value){
    if(!['roof','inside'].includes(value))return;
    layout=value;
    const indoor=layout==='inside';
    for(const o of [...components,...paths.filter(p=>p.id).map(p=>p.mesh)])
      o.position.y=indoor?yInside-yRoof:0;
    setOpen(opened);setMode(mode);
  }
  function setMode(next){
    mode=next;
    const hot=mode==='high',stock=mode==='stock';
    for(const root of originalCooling)root.visible=stock;
    for(const [key,root] of system)root.visible=(key==='air')===stock;
    const indoor=layout==='inside';
    carrier.root.visible=indoor&&!stock&&!inspect;
    externalLines.visible=feet.visible=!indoor;
    indoorPipes.visible=indoor&&!saddleView;
    roofFans.visible=!indoor&&!opened;
    if(inspect){condenser.root.visible=false;pipes.visible=false;receiver.root.visible=false;}
    for(const item of paths){
      item.mesh.visible=(!item.oilLine||(showOilDirections&&!loopOnly))&&!inspect && !(saddleView&&item.layout==='inside') && (stock?!!item.stock:!item.stock&&(!item.layout||item.layout===layout)&&(!item.id||item.id===design)&&(!item.auxiliary||hot));
    }
    for(const {arrow,auxiliary,id} of airStreams){
      arrow.visible=!inspect&&(stock?!id:(indoor?(id==='indoor'||id==='intake'):id===design)&&mode!=='start'&&(!auxiliary||hot));
    }
    if (runningDemo) animate(0);
  }
  function animate(dt) {
    elapsed += dt;

    if(mode==='stock')blower.rotation.y -= dt*7.8;
    for (const {arrow,top,bottom,lateral,z,id} of airStreams){
      if(lateral)arrow.position.z=id==='intake'?z-.048*(1-elapsed*1.28%1):z-.064*(elapsed*1.28%1);
      else arrow.position.y=top+(bottom-top)*(elapsed*1.28%1);
    }
    if(mode!=='stock'&&mode!=='start')for(const fan of fans){
      if(mode==='high'||!fan.userData.condensingOnly)fan.rotation.y+=dt*(mode==='high'?6.9:4.2);
    }
    for (const {path,length,scale,mesh,oilLine} of paths) {
      if (!mesh.visible) continue;
      marker.scale.setScalar(scale);
      for (let i=0; i<mesh.count; i++) {
        const u=(i/mesh.count+elapsed*(oilLine ? .116 : .18)/length)%1;
        path.getPoint(u,point);
        if(oilLine)marker.quaternion.setFromUnitVectors(UP,path.getTangent(u,tangent));
        else marker.quaternion.identity();
        marker.position.copy(point);
        marker.updateMatrix();
        mesh.setMatrixAt(i,marker.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  function setPlayback(value) {
    runningDemo = value;
    beads.visible = value;
    if (value) animate(0);
  }
  setPlayback(false);
  setMode(mode);

  // Materials are isolated per selectable assembly.
  const highlights = Object.fromEntries([...system].map(([id,root]) => {
    const finishes = new Map();
    root.traverse(object => {
      if (!object.isMesh) return;
      if (!finishes.has(object.material)) finishes.set(object.material,object.material.clone());
      object.material = finishes.get(object.material);
    });
    return [id,[...finishes.values()]];
  }));
  return {
    group, highlights, setPlayback, animate, setMode,
    setLoopOnly(value){
      loopOnly=value;
      indoorOil.visible=roofOil.visible=sleeves.visible=!value;
      setMode(mode);
    },
    setInspect(value){inspect=value;setMode(mode);},
    setOilDirections(value){showOilDirections=value;setMode(mode);},
    get inspecting(){return inspect;},
    get design(){return design;},
    get mode() { return mode; },
    get playing() { return runningDemo && group.visible; },
    setCabinetOpen(value){receiver.housing.visible=!value;},
    get cabinetOpen(){return !receiver.housing.visible;},
    setOpen, setLayout, setSaddleView(value){if(value!==saddleView){saddleView=value;setMode(mode);}}, get layout(){return layout;},
  };
}
