import {insideViews} from './inside.js?v=unit2';
import {concepts} from './concepts.js?v=unit2';
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { DRACOLoader } from './vendor/loaders/DRACOLoader.js';
import { prepareTurbine, setTransparency, turbines } from './turbines.js?v=unit2';
import { createTour } from './tour.js?v=unit2';

const $ = (selector) => document.querySelector(selector);
const viewport = $('#viewport');
const canvas = $('#scene');
const choices = [...document.querySelectorAll('.scene-choice')];
const viewButtons = [...document.querySelectorAll('[data-view]')];
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const nacelleSlider = $('#nacelle-transparency');
const towerSlider = $('#tower-transparency');
const opacityControls = [
  { key: 'nacelle', slider: nacelleSlider, value: $('#nacelle-transparency-value') },
  { key: 'tower', slider: towerSlider, value: $('#tower-transparency-value') },
];
const doorSwitch = $('#open-door');
const playButton = $('#play-demo');
const speedSelect = $('#demo-speed');
const coolingPanel = $('#cooling-panel');
const coolingModes = [...document.querySelectorAll('[data-cooling]')];
const coolingCovers = $('#open-cooling');
const coolingPlay = $('#play-cooling');
const pointerButton = $('#lock-pointer');
const tools = [
  ...['#zoom-in', '#zoom-out', '#reset'].map($), ...viewButtons, ...modeButtons,
  nacelleSlider, towerSlider, doorSwitch, playButton, speedSelect, pointerButton,
];
const directions = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'Space', 'ShiftLeft', 'ShiftRight']);
const shortcutViews = {
  Digit1: 'overview', Digit2: 'door', Digit3: 'nacelle', Digit4: 'drive', Digit5: 'tower',
  Digit6: 'cooling-evaporator', Digit7: 'cooling-receiver', Digit8: 'cooling-condenser', Digit9: 'cooling-layout',
};

function state(status, message = '') {
  $('#state-dot').className = `dot ${status}`;
  $('#state-text').textContent = { ready: '可漫游', loading: '加载中', error: '无法加载' }[status];
  $('#notice').hidden = status === 'ready';
  $('#spinner').hidden = status !== 'loading';
  $('#retry').hidden = status !== 'error' || !renderer;
  $('#notice-text').textContent = message;
  tools.forEach(button => { button.disabled = status !== 'ready'; });
}

const stage = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, 1, 0.003, 250);
const fullResolution = Math.min(window.devicePixelRatio || 1, 1.5);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(fullResolution);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
} catch (error) {
  console.error(error);
  state('error', '浏览器无法使用 WebGL 2，请启用硬件加速后重试。');
}

stage.add(new THREE.HemisphereLight(0xfff2df, 0x858c7e, 1.8));
const keyLight = new THREE.DirectionalLight(0xfff4df, 2.5);
keyLight.position.set(6, 13, 8);
stage.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xe0f0ff, 0.95);
fillLight.position.set(-6, 5, -8);
stage.add(fillLight);

const grid = new THREE.GridHelper(320, 128, 0x586352, 0x505a4c);
grid.position.y = -0.08;
grid.material.transparent = true;
grid.material.opacity = 0.17;
stage.add(grid);

const draco = new DRACOLoader()
  .setDecoderPath(new URL('./vendor/draco/', import.meta.url).href)
  .setWorkerLimit(3);
const loader = new GLTFLoader().setDRACOLoader(draco);
const cache = new Map();
const pressed = new Set();
const pointerPositions = new Map();
const target = new THREE.Vector3();
const eye = new THREE.Vector3();
const offset = new THREE.Vector3();
const displacement = new THREE.Vector3();
const velocity = new THREE.Vector3();
const goal = new THREE.Vector3();
const spherical = new THREE.Spherical();
const cameraPosition = new THREE.Vector3();
const cameraRotation = new THREE.Quaternion();
const lookMatrix = new THREE.Matrix4();
const anchor = new THREE.Vector3();
const centerRay = new THREE.Raycaster();
const screenCenter = new THREE.Vector2();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const tour = createTour({
  goToView, invalidate, reducedMotion,
  onLocate(part) {
    goToView(part.view);
    if (part.shell) {
      const { slider } = opacityControls.find(control => control.key === part.shell);
      if (slider.valueAsNumber > 55) slider.value = '0';
      syncParts();
    }
  },
});
let requested = '21344434';
let pending = 0;
let active;
let yaw = 0.72;
let pitch = 0.96;
let distance = 39;
let wantedDistance = distance;
let previousTime = 0;
let previousBearing;
let needsRender = true;
let frame = 0;
let quality = 1;
let restoreQuality;
let averageFrameMs = 16.7;
let lastQualityChange = 0;
let mode = 'orbit';
let wantedFov = 48;
let focusDistance = 1;
let dragDistance = 0, refocus = false;
let currentView;
const isCabinetView=v=>['cooling-receiver','cooling-a','cooling-b'].includes(v);
let cabinetLens=null;
let loopOnly=false;
function circuitView(enabled){
  if(loopOnly===enabled)return;
  loopOnly=enabled;
  // Both parents use the same coordinates. Keep the complete turbine away
  // from the circuit while transparency sliders and drive controls change.
  if(enabled){
    stage.add(active.cooling.group);
    stage.remove(active.group);
  }else{
    active.group.add(active.cooling.group);
    stage.add(active.group);
  }
  active.cooling.setLoopOnly(enabled);
  $('#loop-focus').textContent=enabled?'返回机舱':'回路全景';
  $('#loop-focus').setAttribute('aria-pressed',String(enabled));
  invalidate();
}
let transition;
let precision = false;
let playing = false;
let phase = 0;
let doorAngle = 0;

function wake() {
  if (frame || !renderer) return;
  previousTime = 0;
  frame = requestAnimationFrame(tick);
}

function invalidate() {
  needsRender = true;
  wake();
}

function changeQuality(level) {
  if (level === quality) return;
  quality = level;
  renderer.setPixelRatio(fullResolution * quality);
  invalidate();
}

function tuneQuality(time, elapsed, moving) {
  clearTimeout(restoreQuality);
  if (!moving) {
    averageFrameMs = 16.7;
    if (quality < 1) restoreQuality = setTimeout(() => changeQuality(1), 220);
    return;
  }
  averageFrameMs += (Math.min(elapsed, 60) - averageFrameMs) * 0.14;
  if (averageFrameMs > 25 && time - lastQualityChange > 420) {
    changeQuality(Math.max(0.65, quality - 0.15));
    lastQualityChange = time;
  } else if (averageFrameMs < 18 && quality < 1 && time - lastQualityChange > 950) {
    changeQuality(Math.min(1, quality + 0.10));
    lastQualityChange = time;
  }
}

function updateCamera(time) {
  offset.setFromSpherical(spherical.set(mode === 'orbit' ? distance : 1, pitch, yaw));
  if (mode === 'orbit') {
    cameraPosition.copy(target).add(offset);
    lookMatrix.lookAt(cameraPosition, target, camera.up);
  } else {
    cameraPosition.copy(eye);
    lookMatrix.lookAt(cameraPosition, offset.negate().add(eye), camera.up);
  }
  cameraRotation.setFromRotationMatrix(lookMatrix);
  if (transition) {
    const progress = THREE.MathUtils.clamp(((time ?? performance.now()) - transition.start) / 410, 0, 1);
    const mix = progress * progress * (3 - 2 * progress);
    camera.position.lerpVectors(transition.eye, cameraPosition, mix);
    camera.quaternion.slerpQuaternions(transition.rotation, cameraRotation, mix);
    if (progress === 1) transition = null;
  } else {
    camera.position.copy(cameraPosition);
    camera.quaternion.copy(cameraRotation);
  }
  // Inspect from the aisle without looking through the generator. Keep
  // the near plane just ahead of the skid even on portrait screens.
  const near=cabinetLens && mode==='orbit' && active?.cooling?.mode!=='stock'
      ? Math.max(.003,distance-(cabinetLens==='cooling-receiver'?.112:.110)) : .003;
  if(Math.abs(camera.near-near)>1e-6){camera.near=near;camera.updateProjectionMatrix();}
  const bearing = (Math.round(THREE.MathUtils.radToDeg(yaw)) % 360 + 360) % 360;
  if (bearing !== previousBearing) {
    $('#bearing').value = `${String(bearing).padStart(3, '0')}°`;
    $('#compass-needle').style.rotate = `${bearing}deg`;
    previousBearing = bearing;
  }
  invalidate();
}

function getCenterAnchor(fallbackDistance,ndc=screenCenter) {
  camera.updateMatrixWorld();
  active.group.updateMatrixWorld(true);
  centerRay.near = 0.025;
  centerRay.far = 180;
  centerRay.setFromCamera(ndc, camera);
  const visibleMeshes = [];
  active.group.traverseVisible(object => {
    if (object.isMesh && !object.userData.ignoreCameraAnchor && object.material.visible !== false && object.material.opacity >= 0.15) visibleMeshes.push(object);
  });
  const hit = centerRay.intersectObjects(visibleMeshes, false)[0];
  return hit ? anchor.copy(hit.point) : ndc===screenCenter ? centerRay.ray.at(fallbackDistance, anchor) : null;
}

function fitDistance(points) {
  const backward = new THREE.Vector3().setFromSpherical(spherical.set(1, pitch, yaw));
  const right = new THREE.Vector3(0, 1, 0).cross(backward).normalize();
  const up = new THREE.Vector3().crossVectors(backward, right);
  const vertical = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.78;
  const horizontal = vertical * camera.aspect;
  const delta = new THREE.Vector3();
  let required = 0;
  for (const point of points) {
    delta.copy(point).sub(target);
    const plane = Math.max(Math.abs(delta.dot(right)) / horizontal, Math.abs(delta.dot(up)) / vertical);
    required = Math.max(required, plane + delta.dot(backward));
  }
  return required;
}

function reset() {
  goToView('overview');
}

function selectView(name) {
  if (currentView === name) return;
  currentView = name;
  if(name){
    circuitView(name==='cooling-loop');
    cabinetLens=isCabinetView(name)?name:null;
  }
  $('#skid-views').hidden=!(loopOnly||cabinetLens);
  if(name&&active?.junctions)setTransparency(active.junctions,name==='cooling-oil'?91:0);
  const oil=name==='cooling-oil'||(!name&&$('#viewport').classList.contains('top-return')), cabinet=isCabinetView(name);
  $('#viewport').classList.toggle('top-return',oil);
  $('[data-view="cooling-oil"]').textContent=oil?'返回总览':'上方油管';
  $('#cabinet-focus').setAttribute('aria-pressed',String(cabinet));
  if(active?.cooling)updateConcept();
  const direct = name==='cooling-direct';
  $('#oil-note').hidden=!(oil||cabinet||direct||loopOnly);
  $('#oil-note').textContent=loopOnly?'回路单看 · 蓝管从 B 供液，青管由冷凝排回 A。点击“返回机舱”恢复整机。':name==='cooling-a'?'A · DN25　冷凝器 → 沿舱壁回液 → 右上活接 → V4 → 30 L 卧罐顶部。':
    name==='cooling-b'?'B · DN25　泵出口 → V2 → F2 精滤桶 → 右下活接 → 板下管路 → 芯体底部。':
    direct?'软管外形参考现场照片，泵滤组件接口与油向为布置假设，实际接法待核。':
    oil?'接线盒已淡化。黄环为示意管端，未接入箱体。原模型该处无油孔，实际接点和油向待原厂图纸核对。':'上口 A 接冷凝回液，下口 B 经底座内侧供液。紫色管为泵尾逆循环。';
  active?.cooling?.setSaddleView(name==='cooling-saddle');
  $('#view-saddle').textContent=name==='cooling-saddle'?'返回芯体':'看支架';
  $('#view-fans').textContent=name==='cooling-condenser'?'返回舱内':'看舱外风机';
  $('#saddle-note').hidden=name!=='cooling-saddle';
  for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === name));
}

function syncMode() {
  for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  const locked = document.pointerLockElement === canvas;
  viewport.classList.toggle('is-locked', locked);
  $('#mouse-lock').hidden = mode !== 'walk' || !active;
  pointerButton.hidden = locked || !canvas.requestPointerLock;
  $('#lock-help').textContent = locked ? 'Esc 释放鼠标' : '拖动绕画面中心旋转';
  $('#crosshair').hidden = !active || (mode !== 'walk' && !pointerPositions.size);
}

function releasePointer() {
  if (document.pointerLockElement === canvas) document.exitPointerLock();
}

function exteriorView() {
  const key = location.hash.slice(1);
  return active?.cooling && (key === 'tower-name' || key === 'nacelle-name') ? key : null;
}

function goToView(name, animate = true) {
  if (!active) return;
  if(active.cooling?.inspecting && name!=='cooling-evaporator')exitIsolation();
  const stock = active.cooling?.mode === 'stock';
  if (stock && (isCabinetView(name)||name==='cooling-loop')) return;
  if(name==='cooling-loop')setOpenCore(true);
  const view = stock && name === 'cooling-evaporator'
    ? { eye:[.382,21.262,.624], at:[.266,21.127,.097],cutaway:true }
    : stock && name === 'cooling-condenser'
    ? { eye:[.384,21.54,.314], at:[.235,21.265,.027] } : (active.cooling?.layout==='inside' && insideViews[name]) || active.config.views[name];
  const isCoolingView = name.startsWith('cooling-');
  viewport.classList.toggle('roof-detail',isCoolingView);
  if (name !== 'overview' && (!view || (isCoolingView && !active.cooling?.group.visible))) return;
  releasePointer();
  clearMovement();
  transition = animate && !reducedMotion.matches
    ? { eye: camera.position.clone(), rotation: camera.quaternion.clone(), start: performance.now() }
    : null;
  selectView(name);
  tour.setStep(name);
  const isOverview = name === 'overview';
  const isExterior = name === 'tower-name' || name === 'nacelle-name';
  mode = (isOverview || isExterior || isCoolingView || name==='drive') ? 'orbit' : 'walk';
  dragDistance = 0; refocus = false;
  precision = !isOverview && !isExterior;
  camera.fov = wantedFov = (isOverview || isExterior) ? 48 : (name === 'nacelle' || name === 'tower' ? 76 : 62);
  camera.updateProjectionMatrix();
  if (isExterior) {
    nacelleSlider.value = towerSlider.value = '0';
    syncParts();
    target.fromArray(view.at);
    yaw = view.yaw;
    pitch = Math.PI / 2;
    distance = wantedDistance = .4 + Math.max(view.height, view.width / camera.aspect) /
      (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  } else if (isOverview) {
    target.set(0, active.height * 0.5, 0);
    ({ yaw, pitch } = active.config.overview);
    distance = wantedDistance = fitDistance(active.points);
  } else {
    eye.fromArray(view.eye);
    if (name === 'drive' || isCoolingView) {
      const center = new THREE.Vector3().fromArray(view.at);
      eye.sub(center).multiplyScalar(THREE.MathUtils.clamp((name==='cooling-oil'?1.13:name==='cooling-loop'?1.29:0.78) / camera.aspect, 1, 2)).add(center);
    }
    if(!stock && name==='cooling-evaporator'){
      eye.sub(new THREE.Vector3().fromArray(view.at)).multiplyScalar(THREE.MathUtils.clamp(1.16/Math.max(camera.aspect,.4),.89,1.55)).add(new THREE.Vector3().fromArray(view.at));
    }
    spherical.setFromVector3(offset.fromArray(view.at).negate().add(eye));
    yaw = spherical.theta;
    pitch = spherical.phi;
    focusDistance = spherical.radius;
    if(mode==='orbit'){target.fromArray(view.at);distance=wantedDistance=focusDistance;}
    if (name === 'drive' || view.cutaway) nacelleSlider.value = '100';
    else if (isCoolingView) nacelleSlider.value = '0';
    if(name==='cooling-evaporator'&&!stock&&active.cooling?.layout==='inside')nacelleSlider.value='89';
    if (name === 'door') towerSlider.value = '0';
    if ((name === 'door' || name === 'tower') && active.door) doorSwitch.checked = true;
    syncParts();
  }
  syncMode();
  updateCamera();
}

function setMode(next) {
  if (!active || next === mode || transition) return;
  transition = null;
  clearMovement();
  if (next === 'walk') {
    eye.copy(camera.position);
    focusDistance = distance;
    precision = eye.y > 16 && Math.hypot(eye.x, eye.z) < 5;
  } else {
    releasePointer();
    camera.getWorldDirection(offset);
    if(refocus)target.copy(getCenterAnchor(focusDistance));
    else target.copy(camera.position).addScaledVector(offset,focusDistance);
    refocus=false;
    distance = wantedDistance = target.distanceTo(camera.position);
  }
  mode = next;
  dragDistance=0;
  wantedFov = camera.fov;
  syncMode();
  updateCamera();
}

function syncParts() {
  if (!active) return;
  for (const { key, slider, value } of opacityControls) {
    setTransparency(active.cover[key], Number(slider.value));
    value.value = `${slider.value}%`;
    slider.setAttribute('aria-valuetext', value.value);
  }
  doorSwitch.disabled = towerSlider.valueAsNumber === 100 || !active.door;
  invalidate();
}

function syncCooling(mode, focus = false) {
  if (!active?.cooling) return;
  if(active.cooling.inspecting && active.cooling.mode!==mode)exitIsolation();
  const stock = mode === 'stock';
  if(stock)circuitView(false);
  active.cooling.setMode(mode);
  const inside=active.cooling.layout==='inside';
  active.cooling.showRoofPorts(!stock,inside);
  for (const b of coolingModes) b.setAttribute('aria-pressed',String(mode === b.dataset.cooling));
  $('#cooling-panel').dataset.mode = mode;
  $('#cooling-status').textContent = {
    stock:'舱外风扇直吹原油冷器，未安装氟冷组件。',
    start:'润滑油流经新油芯，温控尚未请求送风，氟泵待机。',
    low:'新总成风机为油芯散热，氟泵待机。',
    fault:'氟泵保护停机，新总成保留风冷。独立散热能力待验证。',
    high:'油管直连新总成，风冷与氟冷同时运行。',
  }[mode];
  $('[data-view="cooling-receiver"]').disabled = stock;
  $('[data-view="cooling-condenser"] span').textContent = stock ? '舱外风扇' : inside?'舱外风机':'舱顶冷凝器';
  $('[data-view="cooling-evaporator"] span').textContent = stock ? '原油冷器' : inside?'舱内芯体':'油氟芯体';
  coolingCovers.closest('label').hidden = stock;
  updateConcept();
  const view = focus && (!currentView?.startsWith('cooling-') || (stock && ['cooling-receiver','cooling-a','cooling-b','cooling-loop','cooling-saddle'].includes(currentView)))
    ? 'cooling-layout' : currentView;
  tour.setModel(active, view);
  if (focus && (view !== currentView || view === 'cooling-condenser' || view==='cooling-evaporator')) goToView(view);
  invalidate();
}

function setCoolingPlayback(playingCooling) {
  active?.cooling?.setPlayback(playingCooling);
  coolingPlay.setAttribute('aria-pressed', String(playingCooling));
  $('#quick-play').textContent=playingCooling?'暂停':'播放';
  $('#quick-play').setAttribute('aria-pressed',String(playingCooling));
  coolingPlay.textContent = playingCooling ? '暂停循环演示' : '播放循环演示';
  invalidate();
}

async function getModel(id, onProgress) {
  if (cache.has(id)) return await cache.get(id);
  const config = turbines[id];
  const base = new URL('./assets/', import.meta.url);
  const modelUrl = new URL(`${id}.glb`, base).href;
  let completed = 0;
  const file = config.parts
    ? Promise.all(config.parts.map(async name => {
      const response = await fetch(new URL(name + '?v=test-name1', base));
      if (!response.ok) throw new Error(`Model response ${response.status}`);
      const buffer = await response.arrayBuffer();
      onProgress({ loaded: ++completed, total: config.parts.length });
      return buffer;
    })).then(async parts => loader.parseAsync(await new Blob(parts).arrayBuffer(), base.href))
    : loader.loadAsync(modelUrl, onProgress);
  const result = file.then(gltf => prepareTurbine(gltf.scene, id));
  cache.set(id, result);
  try {
    return await result;
  } catch (error) {
    cache.delete(id);
    throw error;
  }
}

async function show(id) {
  requested = id;
  const ticket = ++pending;
  $('#current-title').textContent = turbines[id].title;
  choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.model === id)));
  coolingPanel.hidden = true;
  $('#variant-bar').hidden=true;
  if (!renderer) return;
  if (active) {
    if(active.cooling?.inspecting)exitIsolation();
    setCoolingPlayback(false);
    tour.setModel(null);
    circuitView(false);cabinetLens=null;viewport.classList.remove('skid-detail');stage.remove(active.group);
    active = null;
    invalidate();
  }
  releasePointer();
  clearMovement();
  syncMode();
  state('loading', '正在加载模型…');
  try {
    const model = await getModel(id, (event) => {
      if (ticket === pending && event.total > 0) {
        const percent = Math.min(100, Math.round(event.loaded / event.total * 100));
        $('#notice-text').textContent = percent < 100 ? `正在加载模型… ${percent}%` : '正在解析三维模型…';
      }
    });
    if (ticket !== pending) return;
    active = model;
    stage.add(active.group);
    coolingPanel.hidden = !model.cooling;
    if (model.cooling) {
      coolingCovers.checked = false;
      model.cooling.setLayout(location.hash.split('/')[2]==='roof'?'roof':'inside');
      model.cooling.setOpen(false);model.cooling.setCabinetOpen(false);
      model.cooling.setOilDirections($('#oil-direction').checked);
      syncCooling(coolingModes.find(button => button.getAttribute('aria-pressed') === 'true').dataset.cooling);
    } else {
      tour.setModel(model);
    }
    nacelleSlider.value = towerSlider.value = '0';
    doorSwitch.checked = false;
    doorAngle = phase = 0;
    if (active.door) active.door.pivot.quaternion.identity();
    active.drive.pivot.quaternion.identity();
    playing = false;
    syncPlayback();
    resize();
    state('ready');
    if (model.cooling) $('[data-view="cooling-receiver"]').disabled = model.cooling.mode === 'stock';
    $('#door-row').hidden = !active.door;
    for (const { key, slider } of opacityControls) slider.disabled = !active.cover[key].roots.length;
    playButton.disabled = active.drive.count === 0;
    syncParts();
    const detail=model.cooling && (location.hash === '#cooling'||location.hash.startsWith('#cooling/'));
    if(detail){
      const key=location.hash.split('/')[1];
      if(key)model.cooling.setDesign(key);
      syncCooling('high');setOpenCore(location.hash.split('/')[3]!=='direct');
      setCoolingPlayback(!reducedMotion.matches);
    }
    const detailView={direct:'cooling-direct',oil:'cooling-oil',pump:'cooling-receiver',loop:'cooling-loop',inlet:'cooling-a',outlet:'cooling-b',layout:'cooling-layout'}[location.hash.split('/')[3]];
    goToView(exteriorView() || (detail ? (detailView || 'cooling-evaporator') : 'overview'), false);
  } catch (error) {
    if (ticket !== pending) return;
    state('error', '模型加载失败，请重试。');
    console.error(error);
  }
}

function zoom(factor) {
  if (!active || transition) return;
  selectView(null);
  if (mode === 'orbit') wantedDistance = THREE.MathUtils.clamp(wantedDistance * factor, 0.014, 180);
  else wantedFov = THREE.MathUtils.clamp(wantedFov * factor, 30, 85);
  wake();
}

function rotate(dx, dy, drag = false) {
  if (!active || transition) return;
  // Keep the same world pivot across drags, including zoom and animated geometry.
  if (drag && mode==='walk' && !dragDistance) {
    if(refocus) {getCenterAnchor(focusDistance); refocus=false;}
    else {camera.getWorldDirection(offset);anchor.copy(camera.position).addScaledVector(offset,focusDistance);}
    dragDistance=camera.position.distanceTo(anchor);
  }
  if(!drag&&mode==='walk')refocus=true;
  const sensitivity = (mode==='walk' ? .0032 : .0048)*Math.min(1,camera.fov/48);
  yaw -= dx * sensitivity;
  pitch = THREE.MathUtils.clamp(pitch - dy * sensitivity, 0.05, Math.PI - 0.05);
  if (drag && mode === 'walk') {
    eye.setFromSpherical(spherical.set(dragDistance, pitch, yaw)).add(anchor);
    focusDistance = dragDistance;
  }
  selectView(null);
  updateCamera();
}

function markKey(code, down) {
  document.querySelectorAll(`[data-hint="${code}"], [data-key="${code}"]`).forEach(mark => mark.classList.toggle('is-active', down));
}

function setPressed(code, down) {
  if (down) pressed.add(code);
  else pressed.delete(code);
  markKey(code, down);
  wake();
}

function clearMovement() {
  pressed.forEach(code => markKey(code, false));
  pressed.clear();
  velocity.set(0, 0, 0);
}

function setMoveVector(vector, forward, right, vertical) {
  return vector.set(
    right * Math.cos(yaw) - forward * Math.sin(yaw),
    vertical,
    -right * Math.sin(yaw) - forward * Math.cos(yaw),
  ).normalize();
}

function moveBy(vector) {
  if(mode==='walk'){refocus=true;dragDistance=0;}
  const position = mode === 'walk' ? eye : target;
  position.add(vector);
  position.x = THREE.MathUtils.clamp(position.x, -104, 104);
  position.z = THREE.MathUtils.clamp(position.z, -104, 104);
  position.y = THREE.MathUtils.clamp(position.y, 0.08, 75);
  selectView(null);
  updateCamera();
}

function walkSpeed() {
  if (mode === 'orbit') return THREE.MathUtils.clamp(distance * 0.48, 0.045, 13);
  return precision ? 0.55 : 3.8;
}

function flightSpeed() {
  return mode === 'orbit' ? THREE.MathUtils.clamp(walkSpeed(), 3.8, 7) : (precision ? 2.1 : 3.8);
}

function step(code) {
  if (transition || code.startsWith('Shift')) return;
  const forward = Number(code === 'KeyW') - Number(code === 'KeyS');
  const right = Number(code === 'KeyD') - Number(code === 'KeyA');
  const vertical = Number(code === 'KeyE' || code === 'Space') - Number(code === 'KeyQ');
  const speed = code === 'Space' ? flightSpeed() : walkSpeed();
  moveBy(setMoveVector(displacement, forward, right, vertical).multiplyScalar(speed * 0.036));
}

function syncPlayback() {
  playButton.setAttribute('aria-pressed', String(playing));
  playButton.textContent = playing ? '暂停传动演示' : '播放传动演示';
}

function animateParts(dt) {
  if (playing) {
    phase = (phase + dt * (Math.PI * 2 * 8 / 60) * Number(speedSelect.value)) % (Math.PI * 2);
    active.drive.pivot.quaternion.setFromAxisAngle(active.drive.axis, phase);
    invalidate();
  }
  if (active.door) {
    const angle = doorSwitch.checked ? active.config.door.angle : 0;
    if (Math.abs(angle - doorAngle) > 0.001) {
      doorAngle = reducedMotion.matches ? angle : THREE.MathUtils.lerp(doorAngle, angle, 1 - Math.exp(-dt * 11));
      active.door.pivot.quaternion.setFromAxisAngle(active.door.axis, doorAngle);
      invalidate();
    }
  }
}

function tick(time) {
  const elapsed = previousTime ? time - previousTime : 16.7;
  const dt = Math.min(elapsed / 1000, 0.04);
  previousTime = time;
  if (active) {
    animateParts(dt);
    if (active.cooling?.playing) {
      active.cooling.animate(dt);
      invalidate();
    }
    if (transition) {
      updateCamera(time);
    } else {
      const forward = Number(pressed.has('KeyW')) - Number(pressed.has('KeyS'));
      const right = Number(pressed.has('KeyD')) - Number(pressed.has('KeyA'));
      const flying = pressed.has('Space');
      const vertical = Number(pressed.has('KeyE') || flying) - Number(pressed.has('KeyQ'));
      const boost = pressed.has('ShiftLeft') || pressed.has('ShiftRight') ? 2.8 : 1;
      setMoveVector(goal, forward, right, vertical).multiplyScalar(walkSpeed() * boost);
      if (flying && vertical > 0) goal.y = flightSpeed() * boost;
      velocity.lerp(goal, 1 - Math.exp(-dt * (goal.lengthSq() ? 22 : 30)));
      if (velocity.lengthSq() > 0.00001) moveBy(displacement.copy(velocity).multiplyScalar(dt));
      if (Math.abs(distance - wantedDistance) > 0.0005) {
        distance = THREE.MathUtils.lerp(distance, wantedDistance, 1 - Math.exp(-dt * 16));
        updateCamera();
      }
      if (Math.abs(camera.fov - wantedFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, wantedFov, 1 - Math.exp(-dt * 16));
        camera.updateProjectionMatrix();
        invalidate();
      }
    }
  }
  const movingKeys = [...pressed].some(code => !code.startsWith('Shift'));
  const pulse = tour.animate(time);
  const inMotion = Boolean(active && (playing || active.cooling?.playing || transition || movingKeys || pointerPositions.size ||
    velocity.lengthSq() > 0.00001 || Math.abs(distance - wantedDistance) > 0.0005 ||
    Math.abs(camera.fov - wantedFov) > 0.05 ||
    (active.door && Math.abs((doorSwitch.checked ? active.config.door.angle : 0) - doorAngle) > 0.001)));
  tuneQuality(time, elapsed, inMotion || pulse);
  if (needsRender) {
    renderer.render(stage, camera);
    tour.draw(camera);
    needsRender = false;
  }
  frame = inMotion || pulse ? requestAnimationFrame(tick) : 0;
}

function resize() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!renderer || !width || !height) return;
  const changedAspect = Math.abs(camera.aspect - width / height) > 0.01;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  if (changedAspect && active && currentView === 'overview' && !transition) {
    distance = wantedDistance = fitDistance(active.points);
    updateCamera();
  }
  invalidate();
}

canvas.addEventListener('wheel', event => {
  event.preventDefault();
  const steps = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * 120 : event.deltaY;
  zoom(Math.exp(THREE.MathUtils.clamp(steps, -230, 230) * 0.0023));
}, { passive: false });

canvas.addEventListener('dblclick',event=>{
  if(!active||transition||document.pointerLockElement)return;
  const b=canvas.getBoundingClientRect();
  const hit=getCenterAnchor(1,new THREE.Vector2(2*(event.clientX-b.left)/b.width-1,1-2*(event.clientY-b.top)/b.height));
  if(!hit)return;
  target.copy(hit);spherical.setFromVector3(offset.copy(camera.position).sub(target));
  yaw=spherical.theta;pitch=spherical.phi;distance=wantedDistance=spherical.radius;
  dragDistance=0;refocus=false;mode='orbit';clearMovement();selectView(null);syncMode();updateCamera();
});
canvas.addEventListener('pointerdown', event => {
  if (!active || document.pointerLockElement === canvas || (event.button !== 0 && event.pointerType === 'mouse')) return;
  canvas.setPointerCapture(event.pointerId);
  if (!pointerPositions.size) dragDistance = 0;
  pointerPositions.set(event.pointerId, new THREE.Vector2(event.clientX, event.clientY));
  canvas.classList.add('is-dragging');
  syncMode();
});
canvas.addEventListener('pointermove', event => {
  const point = pointerPositions.get(event.pointerId);
  if (!point) return;
  const x = event.clientX;
  const y = event.clientY;
  const other = [...pointerPositions.entries()].find(([id]) => id !== event.pointerId)?.[1];
  if (other) {
    const before = Math.max(12, point.distanceTo(other));
    const after = Math.max(12, Math.hypot(x - other.x, y - other.y));
    zoom(before / after);
  } else {
    rotate(x - point.x, y - point.y, true);
  }
  point.set(x, y);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(type, event => {
    pointerPositions.delete(event.pointerId);
    if (!pointerPositions.size) {
      canvas.classList.remove('is-dragging');
      syncMode();
    }
  });
}

window.addEventListener('keydown', event => {
  if (!active || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.target instanceof HTMLElement && event.target.matches('textarea, select, input:not([type="checkbox"]), [contenteditable]')) return;
  if(active.cooling&&['BracketLeft','BracketRight'].includes(event.code)){
    if(!event.repeat)advance(event.code==='BracketLeft'?-1:1);
    return;
  }
  if (shortcutViews[event.code]) {
    if (!event.repeat) goToView(shortcutViews[event.code]);
    return;
  }
  if (event.code === 'KeyH' || event.code === 'KeyP') {
    if (!event.repeat) {
      if (event.code === 'KeyH' && !nacelleSlider.disabled) {
        nacelleSlider.value = nacelleSlider.valueAsNumber === 100 ? '0' : '100';
        syncParts();
      } else if (event.code === 'KeyP' && !playButton.disabled) {
        playButton.click();
      }
    }
    return;
  }
  if (!directions.has(event.code)) return;
  if (event.code === 'Space' && event.target instanceof HTMLElement &&
    event.target.matches('input, button:focus-visible, a:focus-visible')) return;
  event.preventDefault();
  if (!pressed.has(event.code)) step(event.code);
  setPressed(event.code, true);
});
window.addEventListener('keyup', event => {
  if (pressed.has(event.code)) setPressed(event.code, false);
});
window.addEventListener('blur', clearMovement);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearMovement(); });
document.addEventListener('mousemove', event => {
  if (document.pointerLockElement === canvas) rotate(event.movementX, event.movementY);
});
document.addEventListener('pointerlockchange', () => {
  clearMovement();
  syncMode();
});
function pointerLockUnavailable() {
  $('#lock-help').textContent = '可拖动绕画面中心旋转';
}
pointerButton.addEventListener('click', () => {
  try {
    canvas.requestPointerLock()?.catch(pointerLockUnavailable);
  } catch {
    pointerLockUnavailable();
  }
});
document.addEventListener('pointerlockerror', pointerLockUnavailable);
document.querySelectorAll('[data-key]').forEach(button => {
  const code = button.dataset.key;
  button.addEventListener('pointerdown', event => {
    if (!active) return;
    button.setPointerCapture(event.pointerId);
    step(code);
    setPressed(code, true);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, () => setPressed(code, false));
  }
});

const fullButton = $('#fullscreen');
if (!viewport.requestFullscreen || !document.fullscreenEnabled) fullButton.hidden = true;
fullButton.addEventListener('click', () => viewport.requestFullscreen().catch(console.error));
$('#exit-fullscreen').addEventListener('click', () => document.exitFullscreen().catch(console.error));
document.addEventListener('fullscreenchange', resize);
$('#zoom-in').addEventListener('click', () => zoom(0.77));
$('#zoom-out').addEventListener('click', () => zoom(1.30));
$('#reset').addEventListener('click', reset);
$('#retry').addEventListener('click', () => show(requested));
for (const button of viewButtons) button.addEventListener('click', () => {
  const view = button.dataset.view;
  const restore = view === 'cooling-oil' && $('#viewport').classList.contains('top-return');
  goToView(restore ? 'cooling-layout' : view);
});
for (const button of modeButtons) button.addEventListener('click', () => setMode(button.dataset.mode));
for (const { slider } of opacityControls) slider.addEventListener('input', syncParts);
doorSwitch.addEventListener('change', () => invalidate());
$('#oil-direction').addEventListener('change',e=>{
  if(!active?.cooling)return;
  active.cooling.setOilDirections(e.target.checked);
  if(e.target.checked)setCoolingPlayback(true);
  invalidate();
});
function updateConcept(){
  const c=active?.cooling;if(!c)return;
  const item=concepts.find(k=>k.id===c.design);
  const link=$('#system-link');
  link.href='./systems/'+item.id+'.html?layout='+c.layout;
  $('#quick-system').href=link.href;$('#quick-system').hidden=c.mode==='stock';
  link.textContent='散热器结构与流道　'+item.no+' '+item.name+'　↗';
  const stock=c.mode==='stock';
  const inside=c.layout==='inside';
  for(const b of document.querySelectorAll('[data-install]'))b.setAttribute('aria-pressed',String(!stock&&b.dataset.install===c.layout));
  $('#inside-actions').hidden=stock||!inside;
  $('#cabinet-focus').disabled=stock;
  const detail=({'cooling-a':'inlet','cooling-b':'outlet','cooling-loop':'loop','cooling-layout':'layout','cooling-oil':'oil','cooling-direct':'direct'})[currentView]||'pump';
  const unitURL='./cabinet.html?design='+item.id+'&layout='+c.layout+'&view='+detail;
  $('#cabinet-link').href=unitURL;
  $('#chosen-design').textContent=item.no+' '+item.name;
  $('#chosen-mode').textContent=coolingModes.find(b=>b.dataset.cooling===c.mode)?.textContent||'';
  $('#open-cabinet').checked=c.cabinetOpen;
  if(stock)cabinetLens=null;
  $('#skid-views').hidden=stock||!(cabinetLens||loopOnly);
  $('#layout-note').textContent=stock?'原机对照中，选择安装方式查看改装。':inside?'芯体和冷凝排在齿轮箱上方。后侧引入室外空气，舱顶双风机向上排风。':'油氟芯体、冷凝排和风机共架安装在舱顶。';
  $('#variant-bar').hidden=false;
  $('#variant-focus').textContent=stock?'原机风冷':item.no+'  '+item.name;
  $('#quick-open').hidden=stock;
  const skidDetail=!stock&&!!(cabinetLens||loopOnly);
  viewport.classList.toggle('skid-detail',skidDetail);
  $('#quick-loop').hidden=!skidDetail;
  $('#quick-loop').textContent=loopOnly?'回机舱':'看回路';
  $('#quick-core').hidden=stock||skidDetail;
  $('#quick-core').textContent=c.inspecting?'看总成':'看油芯';
  $('#quick-core').setAttribute('aria-pressed',String(c.inspecting));
  $('#isolate-notice').hidden=!c.inspecting;
  $('#isolate-notice').textContent=c.design==='drawer'?'拆解示意 · 左盒前移，露出固定隔板和导漏槽。':'单看油氟芯体 · 冷凝排和外接管已隐藏。';
  $('#viewport').classList.toggle('core-only',c.inspecting);

  $('#quick-system').href=skidDetail?unitURL:link.href;
  $('#quick-system').textContent=skidDetail?'柜体内部 ↗':'散热器详图 ↗';
  $('#quick-open').textContent=cabinetLens?(c.cabinetOpen?'合柜':'开柜'):inside?(coolingCovers.checked?'合罩':'开罩'):(coolingCovers.checked?'合盖':'开盖');
  $('#quick-open').setAttribute('aria-pressed',String(cabinetLens?c.cabinetOpen:coolingCovers.checked));
  $('#variant-copy').hidden=stock;
  $('#variant-description').textContent=inside?({
    staged:'左侧油道先经翅片风冷，右侧蒸发段补冷。上层布置冷凝排，抽风机移至舱外。',
    ring:'中央为油氟筒，冷凝排沿外圈布置。上方集风腔接舱外双风机。',
    layers:'油板和蒸发板交替叠放，四根集管分别汇流。冷凝排位于后侧。'
  }[item.id]||item.description):item.description;
  $('#variant-check').textContent=item.check;
  for(const b of $('#variants').children)b.setAttribute('aria-pressed',String(!stock&&b.dataset.variant===item.id));
}
let resumeCooling=false;
function exitIsolation(resume=true){
  const c=active?.cooling;if(!c?.inspecting)return;
  c.setInspect(false);c.showRoofPorts(c.mode!=='stock',c.layout==='inside');updateConcept();
  if(resume && resumeCooling)setCoolingPlayback(true);
  invalidate();
}
$('#quick-core').onclick=()=>{
  const c=active?.cooling;if(!c)return;
  if(c.inspecting){exitIsolation();return;}
  resumeCooling=c.playing; setCoolingPlayback(false);setOpenCore(true);
  if(currentView!=='cooling-evaporator')goToView('cooling-evaporator');
  c.setInspect(true);c.showRoofPorts(true,c.layout==='inside');updateConcept();invalidate();
};
function setOpenCore(value){
  if(!value)exitIsolation();
  coolingCovers.checked=value;
  active?.cooling?.setOpen(value); updateConcept();invalidate();
}
function chooseConcept(id){
  const c=active?.cooling;if(!c)return;
  const fromStock=c.mode==='stock';
  if(loopOnly){c.setDesign(id);updateConcept();invalidate();return;}
  const closeView=currentView==='cooling-direct'||currentView==='cooling-oil'||currentView==='cooling-evaporator'||currentView==='cooling-saddle'||(currentView==='cooling-condenser'&&c.layout==='roof')||
     (currentView===null && camera.position.distanceTo(c.layout==='inside'?new THREE.Vector3(.26,21.146,.027):new THREE.Vector3(.367,21.321,.027))<.89);
  c.setDesign(id);
  syncCooling(fromStock?'high':c.mode);
  if(fromStock||!closeView){setOpenCore(true);goToView('cooling-evaporator');}
  history.replaceState(null,'','#cooling/'+id+'/'+c.layout);
  invalidate();
}
function installLayout(layout,id){
  const c=active?.cooling;if(!c)return;
  exitIsolation();
  if(id)c.setDesign(id);
  c.setLayout(layout);
  setOpenCore(layout==='inside');
  syncCooling(c.mode==='stock'?'high':c.mode);
  goToView('cooling-evaporator');
  history.replaceState(null,'','#cooling/'+c.design+'/'+c.layout);
}
for(const b of document.querySelectorAll('[data-install]'))b.onclick=()=>installLayout(b.dataset.install);
$('#cabinet-focus').onclick=()=>goToView('cooling-receiver');
$('#quick-loop').onclick=$('#loop-focus').onclick=()=>goToView(loopOnly?'cooling-layout':'cooling-loop');
$('#skid-reset').onclick=()=>goToView('cooling-receiver');
$('#view-saddle').onclick=()=>goToView(currentView==='cooling-saddle'?'cooling-evaporator':'cooling-saddle');
$('#view-fans').onclick=()=>goToView(currentView==='cooling-condenser'?'cooling-evaporator':'cooling-condenser');
window.addEventListener('hashchange',()=>{
  const exterior = exteriorView();
  if (exterior) return goToView(exterior, false);
  const [route,id,layout,detail]=location.hash.split('/');
  if(route==='#cooling'&&active?.cooling){
    installLayout(layout==='roof'?'roof':'inside',id);
    const name={direct:'cooling-direct',oil:'cooling-oil',pump:'cooling-receiver',loop:'cooling-loop',inlet:'cooling-a',outlet:'cooling-b',layout:'cooling-layout'}[detail];
    if(name){if(name==='cooling-direct')setOpenCore(false);goToView(name,false);history.replaceState(null,'','#cooling/'+active.cooling.design+'/'+active.cooling.layout+'/'+detail);}
  }
});
function advance(n){
  const i=concepts.findIndex(k=>k.id===active?.cooling?.design);
  chooseConcept(concepts[(i+n+concepts.length)%concepts.length].id);
}
for(const k of concepts){
  const b=document.createElement('button');b.type='button';b.dataset.variant=k.id;
  const number=document.createElement('i');number.textContent=k.no;
  b.append(number,k.name); b.addEventListener('click',()=>chooseConcept(k.id));
  $('#variants').append(b);
}
$('#prev-variant').onclick=()=>advance(-1);
$('#next-variant').onclick=()=>advance(1);
$('#variant-focus').onclick=()=>goToView('cooling-evaporator');
function openCabinet(value){
  active?.cooling?.setCabinetOpen(value); updateConcept(); invalidate();
}
$('#open-cabinet').onchange=event=>openCabinet(event.target.checked);
$('#quick-open').onclick=()=>cabinetLens?openCabinet(!active.cooling.cabinetOpen):setOpenCore(!coolingCovers.checked);
$('#quick-play').onclick=()=>coolingPlay.click();
for(const b of coolingModes)b.addEventListener('click',()=>syncCooling(b.dataset.cooling,true));
coolingCovers.addEventListener('change',()=>setOpenCore(coolingCovers.checked));
coolingPlay.addEventListener('click', () => {exitIsolation(false);setCoolingPlayback(!active?.cooling?.playing);});
playButton.addEventListener('click', () => {
  playing = !playing;
  syncPlayback();
  wake();
});
choices.forEach(button => button.addEventListener('click', () => {
  if (requested !== button.dataset.model) show(button.dataset.model);
}));

if (renderer) {
  resize();
  updateCamera();
  new ResizeObserver(resize).observe(viewport);
  show(requested);
}
