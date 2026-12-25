// Retain the turbine layout and core selected when opening this module.
const params=new URLSearchParams(location.search);
function choice(k,values,fallback){const v=params.get(k);return values.includes(v)?v:fallback}
$('return').href='./#cooling/'+[
  choice('design',['split','layers','flat','staged','vee','ring','drawer'],'staged'),
  choice('layout',['inside','roof'],'inside'),
  choice('view',['pump','layout','inlet','outlet','oil','direct','loop'],'pump')
].join('/');
const angles=Array.from(document.querySelectorAll('[data-angle]'));
function refreshFocus(){
  const angle=transportMode==='shell'?'shell':transportMode||suctionMode||reliefView||fittingId||!$('reading').hidden?'':closeUp?'pump':String(idx);
  for(const b of angles){
    b.classList.toggle('active',b.dataset.angle===angle);b.setAttribute('aria-pressed',String(b.dataset.angle===angle))
  }
  for(const b of document.querySelectorAll('#portKeys button'))b.classList.toggle('active',!$('reading').hidden&&b.getAttribute('onclick').includes("'"+$('reading').innerText.trim().split(/\s/)[0]+"'"));
}
function showBlock(el){
 const panel=document.querySelector('aside');
 panel.scrollTop+=el.getBoundingClientRect().top-panel.getBoundingClientRect().top-12;
}
function revealCurrent(){
 const detail=$(moduleModes.includes(transportMode)?'fold-split':'fold-shell');
 if(transportMode==='shell'&&!detail.open){document.querySelector('aside').scrollTop=0;return}
 detail.open=true;showBlock(detail);
}
angles.forEach(b=>b.onclick=()=>{
  const v=b.dataset.angle;
  if(v==='shell')transportView('shell');
  else if(v==='pump')pumpView();
  else pos(+v);
  refreshFocus();
});
for(const id of ['zoomin','zoomout'])$(id).onclick=()=>{
 cam.zoom=Math.max(.4,Math.min(18,cam.zoom*(id==='zoomin'?1.2:1/1.2)));
 cam.updateProjectionMatrix();ctrl.update()
};
document.querySelectorAll('.drawer').forEach(el=>el.addEventListener('toggle',()=>{if(el.open)showBlock(el)}));
document.querySelectorAll('.step').forEach(el=>{
 el.tabIndex=0;el.setAttribute('role','button');el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}}
});
$('expand').onclick=async()=>{
 if(!document.fullscreenEnabled){document.body.classList.toggle('wide');window.onresize();return}
 if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()
};
document.addEventListener('fullscreenchange',()=>{
 $('expand').lastElementChild.textContent=document.fullscreenElement?'退出全屏':'全屏';
 window.onresize()
});
window.addEventListener('keydown',e=>{
 if(e.target.matches('input,select,button,a,summary,[role=button]')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Space'){e.preventDefault();pause(document.querySelectorAll('nav button')[4])}
 if(e.key==='Escape'&&!document.fullscreenElement)pos(0)
});
if(matchMedia('(prefers-reduced-motion:reduce)').matches)pause(document.querySelectorAll('nav button')[4]);
refreshFocus();
