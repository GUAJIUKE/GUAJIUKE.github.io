import * as T from 'three';
import {concepts} from '../concepts.js?v=rad3';
import {build,colors} from './model.js?v=rad3';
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
const names=['总成结构','油侧流道','风冷翅片','蒸发段剖面','冷凝管排','风氟联动'];
const icons=['M12 6v4M5 15v-5h14v5M9 2h6v5H9zM2 15h6v6H2zM16 15h6v6h-6z','M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13zM9 14q-1 3 2 4','M2 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M5 16h9a3 3 0 1 1-3 3','M12 2v20M4 7l16 10M4 17L20 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-2-1-4M17 19l-1-5 4-1','M5 21C-2 14 12 10 5 3M12 21C5 14 19 10 12 3M19 21C12 14 26 10 19 3','M4 11a8 8 0 0 1 14-5l2 3M20 4v5h-5M20 13a8 8 0 0 1-14 5l-2-3M4 20v-5h5'];
$('#steps').innerHTML=names.map((n,i)=>'<button><svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'+n+'</button>').join('');
$('#intro').textContent=item.description;
$('#legend').innerHTML=['进油','回油','工质液','两相流','冷凝液','气流'].map((n,i)=>'<span style="--color:#'+Object.values(colors)[i].toString(16).padStart(6,'0')+'"><i></i>'+n+'</span>').join('');
const canvas=$('canvas'),stage=$('#stage'),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,5000);
let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true})}catch(e){$('#error').hidden=false;throw e}
scene.background=new T.Color(0x191f1d);scene.fog=new T.FogExp2(0x191d18,.00016);
const grid=new T.GridHelper(4000,80,0x384439,0x282f29);grid.position.set(200,-48,0);grid.material.transparent=true;grid.material.opacity=.42;scene.add(grid);
scene.add(new T.HemisphereLight(0xe9f4ff,0xbab6a9,1.82));
for(const [x,y,z,v] of [[-500,850,540,2.7],[620,290,-790,3.1],[320,80,700,.85]]){
 let l=new T.DirectionalLight(0xffffff,v);l.position.set(x,y,z);scene.add(l);
}
const world=new T.Group();scene.add(world);const model=build(world,id);
const vec=p=>new T.Vector3(...p),center=new T.Vector3(),pos=new T.Vector3(),sph=new T.Spherical(1550),ray=new T.Raycaster();
let step=0,combo=true,see=false,labels=true,running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let h=1,w=1,scale=1,span=1,frame=0,elapsed=0,last=0,dirty=true;

const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const split=id==='split',ring=id==='ring',vee=id==='vee',staged=id==='staged',rear=['layers','flat','drawer'].includes(id);
const top=model.top;
let opening=0,motion=null;
const field={
  split:[[95,48,0],[302,56,14],[70,94,35]],
  layers:[[205,58,50],[239,58,-63],[114,95,46]],
  flat:[[200,47,45],[218,66,-63],[129,86,47]],
  staged:[[276,52,19],[166,112,65],[100,53,58]],
  vee:[[200,44,42],[318,69,62],[142,50,30]],
  ring:[[200,64,41],[125,65,52],[146,56,0]],
  drawer:[[128,53,42],[221,66,-63],[75,6,61]],
}[id];
const [contact,bank,fins]=field;
const explanation={
  split:['板组与冷凝排分列左右，中间留隔热缝。拆开后，可看到左侧叠板和四根集管。','左侧翅片和油板相连，工质在相邻板层吸热后经上跨管进入右排。油与工质的通道由隔板分开。'],
  layers:['油板和蒸发板交错排列。分解后可从侧面辨认各层，前后两对集管分别接油与工质。','顶端翅片直接散热。板间隔壁的另一侧，工质吸收油热，在后排冷凝后从下部流出。'],
  flat:['浅色槽壁留在油芯上，扁管和端部集管沿正面分开，露出贴合面。','油侧槽壁把热量传给翅片和嵌入式扁管。工质在扁管内吸热蒸发，经上集管汇入后排冷凝。'],
  staged:['底部贯通油道，左侧布置翅片，右侧叠放蒸发板。上层是独立的冷凝排。','热油先经过左侧翅片段，再从右侧蒸发板下方通过。工质隔壁吸热后由右侧立管进入上排，风机把热量排出。'],
  vee:['中间是叠板芯体，左右各有一组斜置翅片管。两翼分别向外分开，露出顶部汇流位置。','中央翅片与气流直接换热。芯体内工质吸热后从顶部一分为二，沿两翼冷凝并在底部汇合。'],
  ring:['内层油筒与蒸发盘管同轴，外层环形冷凝排向上套出。外翅片局部留空以便观察。','油筒的径向翅片直接散热。内盘管中的工质沿筒壁吸热上升，经顶端短管进入外环向下冷凝。'],
  drawer:['固定油板之上有两只并联蒸发盒。前向抽出后可见导轨、隔板和导漏槽。','底部翅片直接风冷，两只蒸发盒经导热隔板吸热。两股工质在背面汇合后进入同一冷凝排。']
}[id];
const bodyLabel={split:'左侧叠板',layers:'交替板组',flat:'嵌入扁管',staged:'右段蒸发板',vee:'中央板组',ring:'内筒盘管',drawer:'双蒸发盒'}[id];
const condLabel=vee?'双翼冷凝排':ring?'外圈冷凝排':split?'右侧冷凝排':staged?'上层冷凝排':'后置冷凝排';
const oilIn=['进油口',[41,-5,88],-25,37,'hot'],oilOut=['回油口',[141,-5,88],24,44,'back'],
 feed=['工质入口',[79,8,-121],-48,-46,'feed'],drain=['冷凝液出口',[320,8,89],40,31,'drain'];
const evaporator=[bodyLabel,contact,46,32,'feed'];
const cooler=[condLabel,bank,55,-42,'gas'];
const airFin=['风冷翅片',fins,-52,-25,'air'];
const bridge=['两相出口',{split:[171,65,-62],layers:[359,78,0],flat:[340,75,91],staged:[373,79,10],vee:[200,110,0],ring:[267,101,0],drawer:[350,82,-10]}[id],44,-28,'gas'];
const fan=['轴流风机',[ring||vee?200:296,top+11,4],42,-34,'air'];
const pins=[
 [fan,airFin,evaporator,cooler,['减振支座',[ring?285:374,-28,47],45,19,'air']],
 [oilIn,oilOut,['油侧通道',ring?[175,70,0]:vee?[183,59,28]:[139,staged?29:id==='drawer'?24:44,staged?0:id==='flat'?-10:52],47,-33,'hot']],
 [airFin,[staged?'后排风机':'上部排风',staged?[68,38,-99]:[ring||vee?200:107,top,0],48,-30,'air'],oilIn],
 [evaporator,feed,bridge,oilIn],
 [cooler,bridge,drain],
 [oilIn,oilOut,feed,bridge,drain,cooler]
];
function openedPins(){
 const make=(text,p,part,dx,dy,k='air')=>[text,vec(p).add(model.pieces.get(part)?.root.position||new T.Vector3()).toArray(),dx,dy,k];
 return [
   make('风机顶板',fan[1],'lid',52,-24),
   make(condLabel,bank,vee?'rightWing':'bank',50,-19,'gas'),
   make(bodyLabel,contact,{split:'plate-45',layers:'plate-42',flat:'insert',staged:'insert',vee:'plate-49',ring:'insert',drawer:'boxA'}[id],35,27,'feed'),
   make('底梁和减振座',[ring?115:26,-28,47],'base',-39,22),
   id==='drawer'?make('固定油板',[280,21,64],'core',44,21,'hot'):make('油侧芯体',ring?[210,43,0]:vee?[152,39,66]:[split?40:114,22,44],model.pieces.has('core')?'core':'plate-15',-40,-18,'hot')
 ];
}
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
 [200,top*.42,0,ring?348:573,ring?311:400,.46,1.12],
 [ring?144:200,33,31,ring?390:502,271,.26,.83],
 [200,top/2,0,ring?365:556,350,staged?-.62:.48,staged?1.16:.92],
 [split?105:200,56,14,split?361:ring||vee?395:544,split?295:328,.39,id==='layers'||split?1.24:.86],
 [split?278:200,78,0,split?406:ring?382:553,364,rear?2.81:-.46,1.09],
 [200,61,0,ring?459:571,389,staged?-.29:.40,staged?1.26:1.10]
];
function camera(){
 const view=views[step];
 const width=view[3]+opening*(ring?34:vee?213:split?146:119);
 const height=view[4]+opening*(ring?324:id==='drawer'||id==='flat'?265:200);
 const usable=Math.max(140,h-(w<540?130:138));
 span=Math.max(width*h/w,height*h/usable)/scale;
 const x=span*w/h/2;
 Object.assign(cam,{left:-x,right:x,top:span/2,bottom:-span/2});
 const aim=pos.copy(center);aim.y+=opening*(ring?56:38);
 if(id==='drawer'||id==='flat')aim.z+=opening*42;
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
 '拖动环绕，双击聚焦，右键平移，滚轮缩放。',
 '橙色进油，黄色回油。管口以散热器为边界。',
 '蓝白色箭头表示穿过翅片的空气。',
 '青色为液态工质，紫色为含蒸气的两相流。',
 '紫色进入冷凝排，浅绿色从冷凝液出口引出。',
 '油道与工质管独立密封，热量通过金属壁传递。'
];
function update(){
 press($('#low'),!combo);press($('#high'),combo);press($('#labels'),labels);press($('#xray'),see);
 $('#play').textContent=opening?'已拆开':running?'Ⅱ　暂停':'▶　播放';$('#play').disabled=!!opening;
 $('#explode').value=Math.round(opening*100);$('#explode-value').value=Math.round(opening*100)+'%';
 $('#explode-toggle').textContent=opening?'合拢总成':'拆解总成';
 const full='风冷通过翅片直接散热。氟工质隔着金属壁吸热蒸发，再进入冷凝排向空气放热。选择「风氟联动」查看两条路径。';
 const msg=[full,...info,explanation[1]][step];
 $('#explain').textContent=opening?explanation[0]:!combo&&(step===0||step>=3)?
  '仅风冷时，润滑油照常流经油芯，翅片直接向空气散热。氟侧处于待机状态，灰色管路保留作位置参照。':msg;
 $('#caution').textContent=opening?'分解示意中，跨接管已隐藏，流动暂停。合拢后可查看流道。':notes[step];
 [...$('#steps').children].forEach((el,i)=>press(el,i===step));
 [...$('#legend').children].forEach((el,i)=>el.style.opacity=opening||!combo&&i>=2&&i<=4?.44:1);
 model.set(step,see,combo,opening);dirty=true;redraw();
}
function choose(i){
 motion=null;opening=0;grid.position.y=-48;step=(i+6)%6;see=[1,3,4,5].includes(step);home();update();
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
 const hit=ray.intersectObjects(objs,false)[0];if(hit){center.copy(hit.point);center.y-=opening*(ring?56:38);if(id==="drawer"||id==="flat")center.z-=opening*42;camera()}
};
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight;renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false);camera()
}
new ResizeObserver(resize).observe(stage);resize();choose(/^[0-5]$/.test(location.hash.slice(1))?Number(location.hash.slice(1)):0);
