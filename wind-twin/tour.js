import { Color, Vector3 } from 'three';
import { coolingTour } from './cooling.js?v=rad3';

const mainSteps = [
  { view: 'overview', title: '整机外观', marker: '轮毂', hint: '拖动查看整机。按住空格可保持朝向并上升。' },
  { view: 'door', title: '塔筒门口', marker: '塔筒入口', hint: '观察入口。下一步可直接进入塔筒内部。' },
  { view: 'tower', title: '塔筒内部', marker: '塔筒内部', hint: '用 WASD 移动，空格上升，Q 下降。' },
  { view: 'nacelle', title: '机舱入口', marker: '机舱内部', hint: '沿机舱通道观察，可通过透明度滑块透视外壳。' },
  { view: 'drive', title: '传动系统', marker: '主轴', hint: '按 P 播放或暂停传动演示，可单独高亮部件。' },
];

const mainParts = [
  { id: 'rotor', label: '叶片与轮毂', view: 'overview' },
  { id: 'shaft', label: '主轴', view: 'drive' },
  { id: 'bearings', label: '轴承座', view: 'drive' },
  { id: 'nacelle', label: '机舱外壳', view: 'drive', shell: 'nacelle' },
  { id: 'tower', label: '塔筒外壳', view: 'overview', shell: 'tower' },
  { id: 'door', label: '塔筒门', view: 'door' },
];

export function createTour({ goToView, onLocate, invalidate, reducedMotion }) {
  const get = id => document.getElementById(id);
  const card = get('tour-card');
  const marker = get('tour-marker');
  const toggle = get('show-tour');
  const restore = get('restore-tour');
  const previous = get('tour-previous');
  const next = get('tour-next');
  const select = get('highlight-part');
  const locate = get('locate-part');
  const position = new Vector3();
  const glow = new Color(0xffb74e);
  let model;
  let steps = mainSteps;
  let parts = mainParts;
  let index = 0;
  let selected = [];
  let pulseStart = 0;
  let lastGlow;

  function setGlow(strength) {
    lastGlow = strength;
    for (const { material, emissive, intensity } of selected) {
      material.emissive.copy(emissive).lerp(glow, strength);
      material.emissiveIntensity = intensity * (1 - strength) + strength * 1.65;
    }
  }

  function selectPart() {
    setGlow(0);
    const materials = model?.parts[select.value] ?? [];
    selected = materials.filter(material => material.emissive).map(material => ({
      material, emissive: material.emissive.clone(), intensity: material.emissiveIntensity,
    }));
    locate.disabled = !select.value;
    pulseStart = performance.now();
    lastGlow = undefined;
    invalidate();
  }

  function setStep(view) {
    index = Math.max(0, steps.findIndex(step => step.view === view));
    const step = steps[index];
    get('tour-progress').textContent = `${index + 1} / ${steps.length}`;
    get('tour-title').textContent = step.title;
    get('tour-hint').textContent = step.hint;
    get('tour-marker-label').textContent = step.marker;
    previous.disabled = index === 0;
    next.disabled = index === steps.length - 1;
  }

  function setModel(nextModel, view = 'overview') {
    select.value = '';
    selectPart();
    model = nextModel;
    const extra = model?.cooling ? coolingTour(model.cooling.mode,model.cooling.design,model.cooling.layout) : { steps: [], parts: [] };
    steps = [...mainSteps, ...extra.steps];
    parts = [...mainParts, ...extra.parts];
    select.replaceChildren(new Option('不高亮', ''));
    for (const part of parts) {
      if (model?.parts[part.id]?.some(material => material.emissive)) select.add(new Option(part.label, part.id));
    }
    select.disabled = !model;
    setStep(view);
    syncVisibility();
  }

  function draw(camera) {
    if (!model || !toggle.checked) return;
    const { view, anchor } = steps[index];
    const coordinates = anchor ?? (view === 'overview' ? model.config.drive.rotorCenter
      : view === 'drive' ? model.config.drive.shaftCenter : model.config.views[view].at);
    camera.updateMatrixWorld();
    position.fromArray(coordinates).project(camera);
    marker.hidden = !Number.isFinite(position.z) || position.z < -1 || position.z > 1 ||
      Math.abs(position.x) > 0.86 || Math.abs(position.y) > 0.88;
    if (marker.hidden) return;
    marker.style.left = `${(position.x + 1) * 50}%`;
    marker.style.top = `${(1 - position.y) * 50}%`;
    marker.classList.toggle('label-left', position.x > 0.30);
  }

  function animate(time) {
    if (!selected.some(({ material }) => material.visible && material.opacity > 0)) return false;
    const pulsing = !reducedMotion.matches;
    const strength = pulsing ? 0.36 - 0.29 * Math.cos((time - pulseStart) * Math.PI * 2 / 1350) : 0.52;
    if (lastGlow === undefined || Math.abs(lastGlow - strength) > 0.025) {
      setGlow(strength);
      invalidate();
    }
    return pulsing;
  }

  function syncVisibility() {
    card.hidden = !toggle.checked || !model;
    restore.hidden = toggle.checked || !model;
    marker.hidden = true;
    invalidate();
  }

  toggle.addEventListener('change', syncVisibility);
  get('close-tour').addEventListener('click', () => {
    toggle.checked = false;
    syncVisibility();
    restore.focus();
  });
  restore.addEventListener('click', () => {
    toggle.checked = true;
    syncVisibility();
    get('close-tour').focus();
  });
  previous.addEventListener('click', () => goToView(steps[index - 1].view));
  next.addEventListener('click', () => goToView(steps[index + 1].view));
  select.addEventListener('change', selectPart);
  locate.addEventListener('click', () => {
    const part = parts.find(item => item.id === select.value);
    if (part) onLocate(part);
  });
  reducedMotion.addEventListener('change', () => { lastGlow = undefined; invalidate(); });
  return { setModel, setStep, draw, animate };
}
