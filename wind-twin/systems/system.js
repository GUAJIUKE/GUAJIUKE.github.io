import * as T from 'three';
import {concepts} from '../concepts.js?v=hoses2';
import {build,colors} from './model.js';
const $=s=>document.querySelector(s),id=document.body.dataset.design,item=concepts.find(c=>c.id===id);
const roof=new URLSearchParams(location.search).get('layout')==='roof';
if(roof){$('#back').href='../#cooling/'+id+'/roof/layout';document.querySelectorAll('nav a').forEach(a=>a.href+='?layout=roof')}
const tab=$('nav [aria-current]');$('nav').scrollLeft=tab.offsetLeft+tab.offsetWidth/2-innerWidth/2;
const info={
 split:['油板与蒸发板共用左侧板组。润滑油经前集管分配到各油层，平行通过后汇入右端回油集管。','左侧板组上方的干翅片与油板导热连接，风机抽走热空气。','液态工质从左后集管进入相间的蒸发层，在隔板另一侧吸热。共用传热面，流道各自密封。','两相流向右跨过隔热缝，进入独立冷凝排。并排管束将热量交给空气，末端集管向下汇液。'],
 layers:['前侧两根集管把油分配至奇数层并收回。切换透视，沿橙色通道观察并联油层。','板组顶面以翅片向空气放热。层间金属导热，背部冷凝排另设风路。','工质由后集管进入偶数层，夹在相邻油层之间。隔板两侧分别是油和蒸发工质。','各蒸发层在后侧集气，送入背面冷凝排。上部进气，下部汇液。'],
 flat:['油从左端集油腔分到三层横向通道，沿扁管间的油槽换热后，在右端汇集。','嵌槽间保留散热翅片。风穿过翅片间隙，经槽壁带走油热。','下集管把液体送入并联扁管。工质沿槽内扁管折返，在干式接触面吸热后进入上集管。','上集管引出两相流，绕到芯体背面的翅片管排，凝液从右下侧排出。'],
 staged:['热油沿下层油道从左向右，先经过翅片风冷段，再通过蒸发板下方。两段共用连续的油道。','看左下方的密排翅片。横向气流先带走部分油热，上层冷凝排另走排风通道。','右下方的供液集管分配工质，各蒸发通道隔壁吸收余热，右端汇成两相流，向上进入冷凝器。','两相流由右侧短立管进入上层冷凝排。气流穿过翅片，工质由右向左放热，冷凝液从左端下行。'],
 vee:['油从中央芯体下部进入，多层油道由左向右并联，汇流后由下部引出。','中央芯体两侧设风冷翅片，空气沿两侧通道向上汇集。','供液进入中央叠板的蒸发层，隔板从油层导热。两相流在上方汇集后分向两翼。','两股工质进入左右斜排的上集管，沿翼面向下冷凝，在两侧下集管汇入回液管。'],
 ring:['热油经中央油筒下端进入，沿筒内折返油道上行再下行，冷却后由同侧另一接口返回。','轴向气流经过内筒径向翅片和环形间隙，带走筒壁热量。','供液沿内筒外壁螺旋上升。盘管与油筒隔壁传热，吸热后从上端接入外环。','工质沿外圈螺旋管逐圈下降，翅片与气流带走热量。凝液在外圈底部引出。'],
 drawer:['油从左向右通过底部固定油板。两只可更换蒸发盒共用此传热面，油道始终留在底座内。','固定油板下方的散热翅片提供基础风冷。换热盒和油板之间设独立隔板。','供液支管并联接入两只蒸发盒。每盒内部单独分配，隔板传热，盒体与油板无流体连通。','两盒出口在上方汇合，向背部共用冷凝排放热，冷凝液经右下角回流。']
}[id];
const names=['全回路','润滑油路','翅片风冷','蒸发吸热','冷凝排热','储液供液'];
const icons=['M12 6v4M5 15v-5h14v5M9 2h6v5H9zM2 15h6v6H2zM16 15h6v6h-6z','M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13zM9 14q-1 3 2 4','M2 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M5 16h9a3 3 0 1 1-3 3','M12 2v20M4 7l16 10M4 17L20 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-2-1-4M17 19l-1-5 4-1','M5 21C-2 14 12 10 5 3M12 21C5 14 19 10 12 3M19 21C12 14 26 10 19 3','M4 6c0-5 16-5 16 0v12c0 5-16 5-16 0zM4 6c0 5 16 5 16 0M4 15c0 5 16 5 16 0'];
$('#steps').innerHTML=names.map((n,i)=>'<button><svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+n+'</button>').join('');
$('#intro').textContent=item.description;
$('#legend').innerHTML=['热油','回油','供液','两相流','冷凝液','空气'].map((n,i)=>'<span style="--color:#'+Object.values(colors)[i].toString(16).padStart(6,'0')+'"><i></i>'+n+'</span>').join('');
const canvas=$('canvas'),stage=$('#stage'),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,5000);
let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true})}catch(e){$('#error').hidden=false;throw e}
scene.background=new T.Color(0x1a1f1b);scene.fog=new T.FogExp2(0x191d18,.00016);
const grid=new T.GridHelper(4000,80,0x384439,0x282f29);grid.position.set(200,-232,0);scene.add(grid);
scene.add(new T.HemisphereLight(0xe9f4ff,0xc1b398,1.66));
for(const [x,y,z,v] of [[-500,850,540,2.15],[620,290,-790,2.2],[320,80,700,.85]]){
 let l=new T.DirectionalLight(0xffffff,v);l.position.set(x,y,z);scene.add(l);
}
const world=new T.Group();scene.add(world);const model=build(world,id);
const vec=p=>new T.Vector3(...p),center=new T.Vector3(),pos=new T.Vector3(),sph=new T.Spherical(1550),ray=new T.Raycaster();
let step=0,combo=true,see=false,labels=true,running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let h=1,w=1,scale=1,span=1,frame=0,elapsed=0,last=0,dirty=true;
const cameraViews=[
 [219,-22,0,735,530,.12,1.31],[126,-55,28,605,435,.34,1.24],
 [200,65,0,555,350,-.31,1.06],[200,51,0,534,340,.31,.88],
 [200,71,0,562,360,-.48,1.01],[288,-82,0,596,402,.38,1.26]];
const focus={split:[100,48,0],layers:[196,48,37],flat:[200,50,46],staged:[289,54,3],vee:[200,51,0],ring:[200,57,0],drawer:[200,52,38]}[id];
const bank={split:[304,56,6],staged:[155,109,51],vee:[320,77,39],ring:[120,74,39]}[id]||[310,70,-63];
const pin=(text,x,y,z,dx,dy,k='air')=>[text,[x,y,z],dx,dy,k];
const pins=[
 [pin('齿轮箱',-58,-130,36,-44,-32,'back'),pin('循环油泵',174,-195,25,-20,32,'hot'),pin('油过滤器',243,-136,12,19,-28,'hot'),pin('储液罐',401,-129,20,31,-24,'drain'),pin('氟泵',473,-181,10,25,-27,'feed'),pin('风冷翅片',id==='staged'?85:id==='ring'?145:id==='vee'?145:50,id==='drawer'?6:65,40,-52,-25),['蒸发区',focus,38,31,'feed'],['冷凝排',bank,49,-42,'gas']],
 [pin('油池吸油',105,-191,0,19,28,'hot'),pin('循环油泵',174,-191,6,21,33,'hot'),pin('过滤器侧口',225,-153,0,23,-29,'hot'),pin('进油软管',143,-65,84,35,22,'hot'),pin('上方回油',-14,-81,0,-16,-32,'back'),pin('分配油道',52,-103,0,18,-20,'back'),pin('油芯入口',41,-5,88,-45,-24,'hot')],
 [pin('冷空气',id==='staged'?112:80,id==='staged'?52:3,id==='staged'?97:32,-24,39),pin('强制排风',id==='staged'?115:205,id==='staged'?53:140,id==='staged'?-96:0,64,-21),pin('油侧传热',128,33,30,-51,-28,'hot')],
 [['蒸发通道',focus,37,-30,'feed'],pin('供液入口',79,8,-121,-36,-25,'feed'),pin('热油入口',41,-5,88,-30,30,'hot')],
 [['冷凝排',bank,42,-29,'gas'],pin('凝液出口',320,8,89,33,25,'drain')],
 [pin('冷凝回液',320,8,89,-41,-18,'drain'),pin('气液空间',376,-115,0,-27,-26,'drain'),pin('罐底取液',372,-190,0,-35,28,'feed'),pin('氟泵',471,-192,0,25,-25,'feed'),pin('送往蒸发区',79,8,-121,-17,-21,'feed')]
];
function mark(){
 const box=$('#pins');box.replaceChildren();if(!labels)return;
 const taken=[];
 for(const [label,pt,dx,dy,k] of pins[step]){
  const q=vec(pt).project(cam),x=(q.x+1)*w/2,y=(1-q.y)*h/2;
  if(x<0||x>w||y<0||y>h-42)continue;
  let b=document.createElement('b'),s=document.createElement('span');
  s.textContent=label;s.style.setProperty('--color','#'+colors[k].toString(16).padStart(6,'0'));
  box.append(s);const sw=s.offsetWidth,sh=s.offsetHeight,u=w<600?.57:1;
  let ok=false;
  for(let flip of [1,-1])for(let shift of [0,27,-27,52,-52]){
    if(ok)continue;
    const sign=dx*flip;
    const X=T.MathUtils.clamp(x+sign*u-(sign<0?sw:0),6,w-sw-6),Y=T.MathUtils.clamp(y+dy*u-sh/2+shift,6,h-sh-$('#legend').offsetHeight-20);
    if((X<252&&Y<55)||taken.some(([a,c,d])=>X<a+d+4&&X+sw>a-4&&Math.abs(c-Y)<sh+3))continue;
    const ex=X+(sign<0?sw:0)-x,ey=Y+sh/2-y;
    b.style.cssText='left:'+x+'px;top:'+y+'px;width:'+Math.hypot(ex,ey)+'px;transform:rotate('+Math.atan2(ey,ex)+'rad);--color:'+s.style.getPropertyValue('--color');
    box.prepend(b);s.style.transform='translate('+X+'px,'+Y+'px)';taken.push([X,Y,sw]);ok=true;
  }
  if(!ok)s.remove();
 }
}
function redraw(){
 if(!frame)frame=requestAnimationFrame(render);
}
function camera(){
 const view=cameraViews[step];span=Math.max(view[3]*h/w,view[4]*h/Math.max(150,h-95))/scale;
 const x=span*w/h/2;
 Object.assign(cam,{left:-x,right:x,top:span/2,bottom:-span/2});
 cam.position.setFromSpherical(sph).add(center);cam.lookAt(center);cam.updateProjectionMatrix();cam.updateMatrixWorld();dirty=true;redraw();
}
function home(){
 const [x,y,z,,,yaw,phi]=cameraViews[step];scale=1;center.set(x,y,z);sph.theta=yaw;sph.phi=phi;
 if(step===3&&id==='split'){center.x=106;scale=1.48}
 if(step===3&&['ring','vee'].includes(id))scale=1.29;
 if(step===4){center.y=65;scale=.89}
 if(step===4&&['flat','layers','drawer'].includes(id))sph.theta=2.8;
 camera();
}
function render(now){
 frame=0;if(running&&last)elapsed+=Math.min(.08,(now-last)/1000);last=now;
 model.animate(elapsed);renderer.render(scene,cam);
 if(dirty){mark();dirty=false}
 if(running)redraw();
}
function press(el,v){el.setAttribute('aria-pressed',String(v))}
function update(){
 press($('#low'),!combo);press($('#high'),combo);press($('#labels'),labels);press($('#xray'),see);
 $('#play').textContent=running?'Ⅱ　暂停':'▶　播放';
 const msg=[combo?'沿箭头追踪两个独立回路。油把齿轮箱的热量送至芯体，部分热量经翅片直接排出，另一部分由工质带到冷凝排。':'油泵和风冷继续运行。氟泵停机，氟侧不显示循环箭头。只演示运行逻辑，不代表散热能力已经验证。',
 '下部油池 → 油泵 → 过滤器侧口 → 热油软管 → 油芯 → 上方回油软管 → 齿轮及轴承 → 油池。'+info[0],info[1],info[2],info[3],
 '冷凝液回到储液罐。氟泵从罐底取液，送往蒸发区。工质在封闭管路内循环，与齿轮箱润滑油隔壁换热。'][step];
 $('#explain').textContent=!combo&&step>=3?'仅风冷工况下此段待机。切到风氟联动可查看流向。'+msg:msg;

 $('#caution').textContent=step===0 ?'拖动环绕，双击聚焦，右键平移，滚轮缩放。':item.check;
 [...$('#steps').children].forEach((el,i)=>press(el,i===step));
 [...$('#legend').children].forEach((el,i)=>el.style.opacity=!combo&&i>=2&&i<=4?.42:1);
 model.set(step,see,combo);dirty=true;redraw();
}
function choose(i){
 step=(i+6)%6;see=[1,3,4,5].includes(step);home();update();
 history.replaceState(null,'',location.pathname+location.search+'#'+step);
}
$('#prev').onclick=()=>choose(step-1);$('#next').onclick=()=>choose(step+1);
$('#play').onclick=()=>{running=!running;last=0;update()};
$('#reset').onclick=home;$('#low').onclick=()=>{combo=false;update()};$('#high').onclick=()=>{combo=true;update()};
$('#labels').onclick=()=>{labels=!labels;update()};$('#xray').onclick=()=>{see=!see;update()};
[...$('#steps').children].forEach((el,i)=>el.onclick=()=>choose(i));
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='ArrowRight')choose(step+1);
 if(e.key==='ArrowLeft')choose(step-1);
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('#play').click()}
});
const pointers=new Map();
function zoom(f){scale=T.MathUtils.clamp(scale*f,.42,12);camera()}
function pan(dx,dy){center.addScaledVector(pos.setFromMatrixColumn(cam.matrixWorld,0),-dx*span/h).addScaledVector(pos.setFromMatrixColumn(cam.matrixWorld,1),dy*span/h)}
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-T.MathUtils.clamp(e.deltaY*(e.deltaMode?16:1),-240,240)*.0017))},{passive:false});
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,new T.Vector2(e.clientX,e.clientY))};
canvas.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y,other=[...pointers.values()].find(q=>q!==p);
 if(other){const a=p.distanceTo(other);pan(dx/2,dy/2);p.set(e.clientX,e.clientY);zoom(Math.max(10,p.distanceTo(other))/Math.max(10,a));return}
 if(e.buttons===2||e.shiftKey||e.buttons===4)pan(dx,dy);
 else{sph.theta-=dx*.006;sph.phi=T.MathUtils.clamp(sph.phi-dy*.006,.045,Math.PI-.045)}
 p.set(e.clientX,e.clientY);camera();
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.ondblclick=e=>{
 const rect=canvas.getBoundingClientRect();ray.setFromCamera({x:2*(e.clientX-rect.left)/w-1,y:1-2*(e.clientY-rect.top)/h},cam);
 const objs=[];world.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material.opacity>.14)objs.push(o)});
 const hit=ray.intersectObjects(objs,false)[0];if(hit){center.copy(hit.point);camera()}
};
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight;renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false);camera()
}
new ResizeObserver(resize).observe(stage);resize();choose(/^[0-5]$/.test(location.hash.slice(1))?Number(location.hash.slice(1)):0);
