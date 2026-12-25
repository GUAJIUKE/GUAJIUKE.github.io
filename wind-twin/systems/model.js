import * as T from 'three';
import {mergeGeometries} from '../vendor/utils/BufferGeometryUtils.js';
import {assembly,colors} from '../concepts.js?v=z8r1';
import {traces} from './z8-traces.js?v=z8r1';
export {colors};
const vector=a=>new T.Vector3(...a),up=vector([0,1,0]);
function pathOf(points,r){
 const p=points.map(vector),curve=new T.CurvePath();let start=p[0];
 for(let j=1;j<p.length-1;j++){
  const a=p[j],before=a.clone().lerp(p[j-1],Math.min(.39,r/a.distanceTo(p[j-1]))),
   after=a.clone().lerp(p[j+1],Math.min(.39,r/a.distanceTo(p[j+1])));
  curve.add(new T.LineCurve3(start,before));curve.add(new T.QuadraticBezierCurve3(before,a,after));start=after;
 }
 curve.add(new T.LineCurve3(start,p.at(-1)));return curve;
}
export function build(world,redraw){
 const parts={},lines=[],tracers=[],pipes=[],micro=new T.Group();world.add(micro);
 const dot=new T.SphereGeometry(1,10,7),marker=new T.Object3D(),dir=new T.Vector3();
 const shell=(c)=>new T.MeshStandardMaterial({color:c,metalness:.32,roughness:.43});
 function stream(curve,kind,r,parent,section=false){
  const length=curve.getLength(), count=Math.max(1,Math.floor(length/(section?134:100)));
  const color=kind==='air'?colors.air:new T.Color(colors[kind]).lerp(new T.Color(0xffffff),.44);
  const mesh=new T.InstancedMesh(kind==='air'?new T.ConeGeometry(.68,2.3,10):dot,new T.MeshBasicMaterial({color}),count);
  mesh.frustumCulled=false;parent.add(mesh);
  lines.push({curve,mesh,kind,r,length,section});
 }
 assembly((role,draw)=>{
  const group=parts[role]=new T.Group();world.add(group);
  const batch=new Map();
  const add=(geo,c)=>{if(!batch.has(c))batch.set(c,[]);batch.get(c).push(geo)};
  draw({
   box:(p,d,c)=>add(new T.BoxGeometry(...d).translate(...p),c),
   cyl:(p,q,r,c,n=16)=>{
    const a=vector(p),b=vector(q),ax=b.clone().sub(a);
    add(new T.CylinderGeometry(r,r,ax.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,ax.normalize())).translate(...a.lerp(b,.5).toArray()),c);
   },
   flow:(pts,kind,r,trace)=>{
    const path=pathOf(pts,Math.max(24,r*1.9));
    const mesh=new T.Mesh(new T.TubeGeometry(path,Math.ceil(path.getLength()/6)+6,r,12),shell(colors[kind]));
    mesh.userData={trace,kind};pipes.push(mesh);group.add(mesh);
    stream(path,kind,trace?6:Math.min(r,13)*1.1,group);
   }
  });
  for(const [color,geos] of batch){
   group.add(new T.Mesh(mergeGeometries(geos),shell(color)));
   for(const g of geos)g.dispose();
  }
 });
 const arrows=new T.Group();world.add(arrows);
 for(const x of [-312,-216,-110,110,216,312])stream(pathOf([[x,196,-318],[x,196,12],[x,442,12]],70),'air',15,arrows);
 const offsets={air:[-114,205,0],bank:[114,205,0],matrix:[0,48,160],headers:[0,-110,0],frame:[0,0,-200]};
 let loaded=false,wall,requested=false;
 function loadSection(){
  if(requested)return;
  requested=true;
  fetch(new URL('./z8.bin?v=z8r1',import.meta.url)).then(res=>{if(!res.ok)throw Error(res.status);return res.arrayBuffer()}).then(buffer=>{
   const [n,t]=new Uint32Array(buffer,0,2),src=new Uint16Array(buffer,8,4*n),indices=new Uint32Array(buffer,8+8*n,3*t);
   const pos=new Float32Array(n*3),rgb=pos.slice(),a=new T.Color(0x218eab),b=new T.Color(0xed9b45),color=new T.Color();
   for(let i=0;i<n;i++){
    for(let j=0;j<3;j++)pos[3*i+j]=(src[4*i+j]/2000-[12,8,8][j])*32;
    color.lerpColors(a,b,src[4*i+3]/750).toArray(rgb,3*i);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
   g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setIndex(new T.BufferAttribute(indices,1));g.computeVertexNormals();
   wall=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.49,metalness:.14}));
   micro.add(wall);
   for(const [sign,pts] of traces){
    const kind=sign===1?'hot':'feed',c=pathOf(pts.map(p=>p.map((v,i)=>(v-[12,8,8][i])*32)),0.001);
    const line=new T.Mesh(new T.TubeGeometry(c,118,3.5,6),new T.MeshBasicMaterial({color:colors[kind]}));
    micro.add(line);line.userData.kind=kind;tracers.push(line);stream(c,kind,8,micro,true);
   }
   loaded=true;document.querySelector('#progress').hidden=true;set(...latest);redraw();
  }).catch(()=>{document.querySelector('#progress').textContent='剖面加载失败，请刷新重试。';requested=false;});
 }
 let latest;
 const refrigerant=k=>['gas','feed','return'].includes(k);
 function set(step,see,combo,opening){
  latest=[step,see,combo,opening];const sample=step===3;
  document.querySelector('#progress').hidden=!sample||loaded;
  if(sample)loadSection();
  micro.visible=sample;
  if(wall){
   wall.material.opacity=see?.19:1;wall.material.transparent=see;wall.material.depthWrite=!see;
   for(const x of tracers)x.visible=see&&(combo||x.userData.kind==='hot');
  }
  for(const [name,group] of Object.entries(parts)){
   group.visible=!sample&&name!=='case'&&!(opening&&name==='links')&&!(step===2&&name==='bank')&&!(step===4&&name==='air');
   group.position.copy(vector(offsets[name]||[0,0,0])).multiplyScalar(opening);
   for(const x of group.children){
    if(x.isInstancedMesh||x.userData.kind)continue;
    const faded=see&&!(step===2&&name==='air')&&!(step===4&&name==='bank');
    x.material.opacity=faded?(name==='frame'?.09:.15):1;x.material.transparent=faded;x.material.depthWrite=!faded;
   }
  }
  const selected=k=>k==='air'?[0,2,4,5].includes(step):refrigerant(k)?combo&&step!==1&&step!==2:step!==4;
  for(const x of pipes){
   const {trace,kind}=x.userData;const muted=!selected(kind);
   x.visible=trace?see&&!muted:!muted||step===0||step===5;
   x.material.opacity=muted?.14:1;x.material.transparent=muted;x.material.depthWrite=!muted;
  }
  arrows.visible=!opening&&!sample;
  for(const {mesh,kind,section} of lines)mesh.visible=!opening&&(section?sample&&see&&(combo||kind==='hot'):!sample&&selected(kind));
 }
 function animate(time){
  for(const {curve,mesh,r,length,section,kind} of lines){
   if(!mesh.visible)continue;
   marker.scale.setScalar(r);
   for(let i=0;i<mesh.count;i++){
    const u=(time*(section?120:kind==='air'?250:160)/length+i/mesh.count)%1;
    curve.getPoint(u,marker.position);
    if(kind==='air')marker.quaternion.setFromUnitVectors(up,curve.getTangent(u,dir));else marker.quaternion.identity();
    marker.updateMatrix();mesh.setMatrixAt(i,marker.matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;
  }
 }
 return {set,animate};
}
