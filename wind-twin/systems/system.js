import * as T from 'three';
import {unit as item} from '../concepts.js?v=z8r1';
import {build,colors} from './model.js?v=z8r1';
const $=s=>document.querySelector(s);
const roof=new URLSearchParams(location.search).get('layout')==='roof';
if(roof)$('#back').href='../#cooling/z8/roof/layout';
const names=['散热器总成','润滑油路','风冷翅片','Z8 隔壁剖面','冷凝回液','风氟联动'];
const icons=['M12 6v4M5 15v-5h14v5M9 2h6v5H9zM2 15h6v6H2zM16 15h6v6h-6z','M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13zM9 14q-1 3 2 4','M2 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M5 16h9a3 3 0 1 1-3 3','M12 2v20M4 7l16 10M4 17L20 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-2-1-4M17 19l-1-5 4-1','M5 21C-2 14 12 10 5 3M12 21C5 14 19 10 12 3M19 21C12 14 26 10 19 3','M4 11a8 8 0 0 1 14-5l2 3M20 4v5h-5M20 13a8 8 0 0 1-14 5l-2-3M4 20v-5h5'];
$('#steps').innerHTML=names.map((n,i)=>'<button><svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+n+'</button>').join('');
$('#intro').textContent='Fischer–Koch S 短流程芯体 · 六列三排，单块有效区 120 × 72 × 48 mm。';
$('#legend').innerHTML=['进油','回油','供液','两相','回液','气流'].map((n,i)=>'<span style="--color:#'+Object.values(colors)[i].toString(16).padStart(6,'0')+'"><i></i>'+n+'</span>').join('');
const canvas=$('canvas'),stage=$('#stage'),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,5000);
let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true})}catch(e){$('#error').hidden=false;throw e}
scene.background=new T.Color(0x191f1d);scene.fog=new T.FogExp2(0x191d18,.00016);
const grid=new T.GridHelper(4000,80,0x384439,0x282f29);grid.position.set(0,-48,0);grid.material.transparent=true;grid.material.opacity=.42;scene.add(grid);
scene.add(new T.HemisphereLight(0xe9f4ff,0xbab6a9,1.82));
for(const [x,y,z,v] of [[-500,850,540,2.7],[620,290,-790,3.1],[320,80,700,.85]]){
 let l=new T.DirectionalLight(0xffffff,v);l.position.set(x,y,z);scene.add(l);
}
const world=new T.Group();scene.add(world);const model=build(world,redraw);
const vec=p=>new T.Vector3(...p),center=new T.Vector3(),pos=new T.Vector3(),sph=new T.Spherical(2500),ray=new T.Raycaster();
let step=0,combo=true,see=false,labels=true,running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let h=1,w=1,scale=1,span=1,frame=0,elapsed=0,last=0,dirty=true;

const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let opening=0,motion=null;
const pins=[
 [['风冷油排',[-285,280,90],-80,-48,'hot'],['冷凝排',[220,280,70],78,-54,'gas'],['Z8 阵列',[270,108,110],60,57,'feed']],
 [['热油入口',[-392,10,236],-55,-32,'hot'],['风冷后进芯',[-36,195,218],58,-45,'hot'],['回油',[-204,10,236],30,48,'oil']],
 [['翅片组',[-250,255,160],-64,-36,'hot'],['向上排风',[-110,410,12],52,-12,'air']],
 [['油侧 ↓',[-245,221,172],-75,-38,'hot'],['冷媒侧 ↑',[225,-200,125],56,35,'feed']],
 [['两相入口',[396,228,-161],62,-22,'gas'],['底部回液 A',[100,8,240],45,50,'return']],
 [['油侧预冷',[-200,264,32],-80,-48,'hot'],['两相上行',[396,228,-161],39,-28,'gas'],['泵柜供液 B',[-342,0,-240],-48,40,'feed']]
];
const openedPins=()=>[['风冷油排',[-218-opening*114,246+205*opening,130],-64,-30,'hot'],['冷凝排',[218+opening*114,246+205*opening,130],65,-30,'gas'],['18 块芯体',[245,108+48*opening,116+160*opening],47,42,'feed']];
function mark(){
 const box=$('#pins');box.replaceChildren();if(!labels)return;
 const taken=[];
 for(const [label,pt,dx,dy,k] of (opening?openedPins():pins[step])){
  const q=vec(pt).project(cam),x=(q.x+1)*w/2,y=(1-q.y)*h/2;
  if(x<0||x>w||y<0||y>h-42)continue;
  let b=document.createElement('b'),s=document.createElement('span');
  s.textContent=label;s.style.setProperty('--color','#'+colors[k].toString(16).padStart(6,'0'));
  box.append(s);const sw=s.offsetWidth,sh=s.offsetHeight,u=w<600?.57:1;
  let ok=false;
  for(let flip of [1,-1])for(let shift of [0,27,-27,52,-52]){
    if(ok)continue;
    const sign=dx*flip;
    const X=T.MathUtils.clamp(x+sign*u-(sign<0?sw:0),6,w-sw-6),Y=T.MathUtils.clamp(y+dy*u-sh/2+shift,6,h-sh-$('#legend').offsetHeight-62);
    if((X<252&&Y<58)||taken.some(([a,c,d])=>X<a+d+4&&X+sw>a-4&&Math.abs(c-Y)<sh+3))continue;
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

const views=[
 [0,205,0,1320,980,.54,1.10],
 [-35,151,5,1250,890,.29,1.31],
 [-106,236,0,1220,930,-.52,.96],
 [0,0,0,1170,944,.54,1.16],
 [90,164,0,1240,920,2.45,1.08],
 [0,185,0,1300,970,.35,1.12]
];
function camera(){
 const view=views[step];
 const width=view[3]+opening*300;
 const height=view[4]+opening*310;
 const usable=Math.max(140,h-(w<540?130:138));
 span=Math.max(width*h/w,height*h/usable)/scale;
 const x=span*w/h/2;
 Object.assign(cam,{left:-x,right:x,top:span/2,bottom:-span/2});
 const aim=pos.copy(center);aim.y+=opening*60;
 cam.position.setFromSpherical(sph).add(aim);cam.lookAt(aim);cam.updateProjectionMatrix();cam.updateMatrixWorld();dirty=true;redraw();
}
function home(){
 const [x,y,z,,,yaw,phi]=views[step];scale=1;center.set(x,y,z);sph.theta=yaw;sph.phi=phi;
 camera();
}
function render(now){
 frame=0;
 if(motion){
   let u=Math.min(1,Math.max(0,(now-motion.start)/630));
   openTo(motion.from+(motion.to-motion.from)*u*u*(3-2*u));
   if(u>=1)motion=null;
 }
 if(running&&!opening&&last)elapsed+=Math.min(.075,(now-last)/1000);last=now;
 model.animate(elapsed);renderer.render(scene,cam);
 if(dirty){mark();dirty=false}
 if(running&&!opening||motion)redraw();
}
function press(el,v){el.setAttribute('aria-pressed',String(v))}
const notes=[
 '拖动环绕，滚轮缩放。外罩已移除，拖动下方滑块分解总成。',
 '油路仅示意散热器内的方向，齿轮箱接点仍待原机图纸确认。',
 '风冷与冷凝共用上方排风口。风机和接管可返回风机整机查看。',
 '橙、蓝表示隔壁两面。开启透视可看两条流道内的示例路径，光点速度不代表实测流速。',
 '回液低点与回罐抬升需结合可用压差、两相状态和排液条件复核。',
 '联动起点需要实测设定。单芯计算结果不能直接相乘作为总成额定功率。'
];
const info=[
 '左侧油排先向空气放热，右侧冷凝排负责排出冷媒带走的热量。下层 18 块 Z8 芯体共用分配与汇流组件。',
 '热油从左下进入翅片油排，经上分配腔进入芯体，沿 48 mm 短边下行，汇集到下部回油口。集流腔按功能分区示意。',
 '空气从后方引入，穿过左侧油排的翅片，由上方风机抽出。仅风冷时油仍流过下层芯体，冷媒泵停转。',
 '放大单芯内 24 × 16 × 16 mm 局部，周期 8 mm。油向下、冷媒向上，两侧通过连续金属隔壁传热。图中取样 3 × 2 × 2 个周期。',
 '芯体上集管送出的两相冷媒进入右排，向空气放热后汇入青管。A 管下行至通道板下方，在柜侧上接储液罐。',
 '高温时 B 口供液，经下分配腔流入芯体，在金属隔壁另一侧吸热汽化。油侧风冷同时工作，冷媒经右排散热回罐。'
];
function update(){
 press($('#low'),!combo);press($('#high'),combo);press($('#labels'),labels);press($('#xray'),see);
 $('#play').textContent=opening?'已拆开':running?'Ⅱ　暂停':'▶　播放';$('#play').disabled=!!opening;
 $('#explode').value=Math.round(opening*100);$('#explode-value').value=Math.round(opening*100)+'%';
 $('#explode-toggle').textContent=opening?'合拢总成':'拆解总成';
 $('#explain').textContent=opening?'上方为风冷油排和冷凝排，中间为 Z8 阵列，下方为分配及汇流组件。拆解时隐藏跨接管。':!combo&&[0,4,5].includes(step)?
 '仅风冷时，润滑油照常流经芯体，翅片向空气散热。氟泵停转，冷媒侧停止流动。':info[step];
 $('#caution').textContent=opening?'合拢后可继续查看流动。':notes[step];
 $('#explode-panel').hidden=step===3;
 $('#xray').textContent=step===3?(see?'查看隔壁':'查看流迹'):'流道透视';
 [...$('#steps').children].forEach((el,i)=>press(el,i===step));
 [...$('#legend').children].forEach((el,i)=>el.style.opacity=opening||!combo&&i>=2&&i<=4?.44:1);
 model.set(step,see,combo,opening);dirty=true;redraw();
}
function choose(i){
 motion=null;opening=0;grid.position.y=-48;step=(i+6)%6;grid.visible=step!==3;see=[1,4,5].includes(step);home();update();
 history.replaceState(null,'',location.pathname+location.search+'#'+step);
}
function openTo(x){
 if(x>0&&(step!==0||see))choose(0);
 opening=x;grid.position.y=-48-74*x;camera();update();
}
$('#explode').oninput=e=>{motion=null;openTo(+e.target.value/100)};
$('#explode-toggle').onclick=()=>{
 const to=opening>0?0:1;
 if(step!==0||see)choose(0);
 if(reduced)openTo(to);
 else{motion={from:opening,to,start:performance.now()};redraw()}
};
$('#prev').onclick=()=>choose(step-1);$('#next').onclick=()=>choose(step+1);
$('#play').onclick=()=>{running=!running;last=0;update()};
$('#reset').onclick=home;
$('#low').onclick=()=>{if(opening)choose(0);combo=false;update()};
$('#high').onclick=()=>{if(opening)choose(0);combo=true;update()};
$('#labels').onclick=()=>{labels=!labels;update()};
$('#xray').onclick=()=>{if(opening)choose(0);see=!see;update()};
[...$('#steps').children].forEach((el,i)=>el.onclick=()=>choose(i));
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT')return;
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
 const hit=ray.intersectObjects(objs,false)[0];if(hit){center.copy(hit.point);center.y-=opening*60;camera()}
};
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight;renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false);camera()
}
new ResizeObserver(resize).observe(stage);resize();choose(/^[0-5]$/.test(location.hash.slice(1))?Number(location.hash.slice(1)):0);
