import * as THREE from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { buildCooling, coolingViews, fitAirIntake, prepareRoofPenetrations } from './cooling.js';
import { shellMaps } from './neutral.js?v=test-name1';

export const turbines = {
  '21344434': {
    title: '测试风机 A',
    parts: ['21344434.glb.0', '21344434.glb.1', '21344434.glb.2'],
    backdrop: 622,
    originalOilCooler: [30, 31, 32, 208],
    overview: { yaw: 0.65, pitch: 1.34 },
    nacelleCover: [382, 383, 384, 385, 472, 473, 474, 475],
    towerCover: [1],
    bearings: [9, 13],
    door: { part: 3, pivot: [-0.478, 0.253, -0.062], angle: -1.6 },
    drive: {
      rotorParts: Array.from({ length: 173 }, (_, i) => i + 209),
      shaftParts: [10],
      pivot: [-0.182795, 20.968612, 0.025263],
      axis: [0.996195, -0.087156, 0],
      rotorCenter: [-0.583927, 21.002221, 0.025407],
      shaftCenter: [-0.037643, 20.9559, 0.025265],
    },
    views: {
      door: { eye: [-0.94, 0.32, 0.025], at: [-0.20, 0.26, 0.025] },
      tower: { eye: [-0.36, 0.29, 0.025], at: [0.25, 0.24, 0.04] },
      nacelle: { eye: [0.19, 20.887, -0.212], at: [0.92, 20.923, -0.017] },
      drive: { eye: [0.68, 21.56, 1.60], at: [0.44, 20.95, 0.025] },
      'tower-name': { at: [0.17,18.405,0.025], width: 1.5, height: 3.65, yaw: 0 },
      'nacelle-name': { at: [0.66,20.997,0.025], width: 2.22, height: 1.24, yaw: Math.PI },
      ...coolingViews,
    },
  },
  '20588242': {
    title: '测试风机 B',
    overview: { yaw: 0.76, pitch: 1.43 },
    sharedCover: { part: 6, minHeight: 17.15 },
    bearings: [10],
    drive: {
      rotorParts: [72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85],
      shaftParts: [11],
      pivot: [2.226142, 17.935884, -0.141934],
      axis: [0, -0.087156, 0.996195],
      rotorCenter: [2.215565, 17.996977, -0.843877],
      shaftCenter: [2.226142, 17.933266, -0.112],
    },
    views: {
      door: { eye: [0.60, 2.83, 0.12], at: [1.58, 2.65, 0.14] },
      tower: { eye: [1.76, 2.73, 0.14], at: [2.39, 2.65, 0.14] },
      nacelle: { eye: [2.55, 17.74, -0.15], at: [2.23, 17.85, 0.95] },
      drive: { eye: [3.64, 18.58, 0.86], at: [2.22, 17.84, 0.60] },
    },
  },
};

const vector = (coordinates) => new THREE.Vector3().fromArray(coordinates);
const partName = (id, number) => `3d66-Editable_Poly-${id}-${String(number).padStart(3, '0')}`;

function batchOpaqueMeshes(root) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const center = new THREE.Vector3();
  const batches = new Map();
  root.traverse(object => {
    if (!object.isMesh || Array.isArray(object.material) || object.material.transparent || object.morphTargetInfluences) return;
    const transform = new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld);
    if (transform.determinant() <= 0) return;
    const geometry = object.geometry;
    const attributes = Object.keys(geometry.attributes).sort().map(name => {
      const attribute = geometry.attributes[name];
      return `${name}:${attribute.array.constructor.name}:${attribute.itemSize}:${attribute.normalized}`;
    });
    geometry.boundingBox.getCenter(center).applyMatrix4(object.matrixWorld);
    const cell = center.toArray().map(value => Math.floor(value / 1.25)).join(',');
    const key = `${object.material.id}|${cell}|${Boolean(geometry.index)}|${attributes.join('|')}`;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push({ object, transform });
  });
  for (const batch of batches.values()) {
    if (batch.length < 2) continue;
    const transformed = batch.map(({ object, transform }) => object.geometry.clone().applyMatrix4(transform));
    const geometry = mergeGeometries(transformed);
    if (!geometry) continue;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const combined = new THREE.Mesh(geometry, batch[0].object.material);
    root.add(combined);
    for (const { object } of batch) object.removeFromParent();
  }
}

function makePartGroup(group, objects) {
  if (!objects.length) return [];
  const section = new THREE.Group();
  group.add(section);
  for (const object of objects) section.attach(object);
  return [section];
}

function collectMaterials(roots, transform = value => value) {
  const materials = new Set();
  for (const root of roots) {
    root.traverse(object => {
      if (!object.isMesh) return;
      function collect(material) {
        const result = transform(material);
        materials.add(result);
        return result;
      }
      object.material = Array.isArray(object.material) ? object.material.map(collect) : collect(object.material);
    });
  }
  return [...materials];
}

function isolateMaterials(roots) {
  const materials = new Map();
  return collectMaterials(roots, source => {
    if (!materials.has(source)) materials.set(source, source.clone());
    return materials.get(source);
  });
}

function makeOpacityLayer(roots) {
  const isolated = isolateMaterials(roots);
  const mapFor = shellMaps(isolated);
  const materials = isolated.map(material => ({
    maps: mapFor(material),
    material, opacity: material.opacity, transparent: material.transparent,
    depthWrite: material.depthWrite, forceSinglePass: material.forceSinglePass,
  }));
  return { roots, materials };
}

export function setTransparency(layer, percent) {
  const fade = percent / 100;
  for (const object of layer.roots) object.visible = fade < 1;
  for (const original of layer.materials) {
    const { material, maps } = original;
    if (maps) material.map = fade > 0 ? maps.cutaway : maps.exterior;
    const transparent = original.transparent || fade > 0;
    if (transparent !== material.transparent) material.needsUpdate = true;
    material.transparent = transparent;
    material.depthWrite = original.depthWrite && fade === 0;
    material.forceSinglePass = original.forceSinglePass || fade > 0;
    material.opacity = original.opacity * (1 - fade);
  }
}

function makePivot(group, spec, findPart) {
  const pivot = new THREE.Group();
  pivot.position.copy(vector(spec.pivot));
  group.add(pivot);
  const objects = (spec.parts ?? [spec.part]).map(findPart).filter(Boolean);
  for (const object of objects) pivot.attach(object);
  return { pivot, axis: vector(spec.axis ?? [0, 1, 0]).normalize(), count: objects.length };
}

function makeDrive(group, spec, findPart) {
  const rotor = spec.rotorParts.map(findPart).filter(Boolean);
  const shaft = spec.shaftParts.map(findPart).filter(Boolean);
  const drive = makePivot(group, { ...spec, parts: [] }, findPart);
  // Align the modeled hub center to the shaft's measured cylindrical axis.
  const shift = drive.pivot.position.clone().sub(vector(spec.rotorCenter));
  shift.addScaledVector(drive.axis, -shift.dot(drive.axis));
  const rotorRoots = makePartGroup(drive.pivot, rotor);
  const shaftRoots = makePartGroup(drive.pivot, shaft);
  if (rotorRoots.length) rotorRoots[0].position.add(shift);
  for (const root of [...rotorRoots, ...shaftRoots]) batchOpaqueMeshes(root);
  return { ...drive, count: rotor.length + shaft.length, rotorRoots, shaftRoots };
}

// Model B combines the cover and the tower in one node. Use connected triangles
// rather than a horizontal cut so that the top of the tower stays intact.
function splitCover(part, minHeight) {
  const objects = [];
  part.traverse(object => { if (object.isMesh) objects.push(object); });
  const panels = [];
  const tower = [];
  const point = new THREE.Vector3();

  for (const object of objects) {
    const geometry = object.geometry;
    const position = geometry.getAttribute('position');
    const roots = new Int32Array(position.count);
    const heights = new Float32Array(position.count);
    const welded = new Map();
    const indices = geometry.index?.array ?? Array.from({ length: position.count }, (_, i) => i);
    const root = (vertex) => {
      while (vertex !== roots[vertex]) {
        roots[vertex] = roots[roots[vertex]];
        vertex = roots[vertex];
      }
      return vertex;
    };
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
      heights[i] = point.y;
      const key = `${Math.round(point.x * 1000)}|${Math.round(point.y * 1000)}|${Math.round(point.z * 1000)}`;
      if (!welded.has(key)) welded.set(key, i);
      roots[i] = welded.get(key);
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = root(indices[i]);
      roots[root(indices[i + 1])] = a;
      roots[root(indices[i + 2])] = a;
    }
    const lowest = new Map();
    for (let i = 0; i < position.count; i++) {
      const group = root(i);
      lowest.set(group, Math.min(lowest.get(group) ?? Infinity, heights[i]));
    }
    const coverIndices = [];
    const towerIndices = [];
    for (let i = 0; i < indices.length; i += 3) {
      const selection = lowest.get(root(indices[i])) > minHeight ? coverIndices : towerIndices;
      selection.push(indices[i], indices[i + 1], indices[i + 2]);
    }
    if (coverIndices.length === 0) {
      tower.push(object);
    } else if (towerIndices.length === 0) {
      panels.push(object);
    } else {
      const cover = object.clone();
      cover.geometry = geometry.clone();
      cover.geometry.setIndex(coverIndices);
      object.geometry = geometry.clone();
      object.geometry.setIndex(towerIndices);
      object.parent.add(cover);
      panels.push(cover);
      tower.push(object);
    }
  }
  return { panels, tower };
}

export function prepareTurbine(model, id) {
  const config = turbines[id];
  const findPart = (number) => model.getObjectByName(partName(id, number));
  if (config.backdrop) findPart(config.backdrop)?.removeFromParent();
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  if (bounds.isEmpty()) throw new Error('No renderable turbine geometry.');
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 26 / Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('Invalid scene dimensions.');
  const group = new THREE.Group();
  group.add(model);
  model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  model.scale.setScalar(scale);
  group.updateMatrixWorld(true);

  const points = [];
  model.traverse(object => {
    if (!object.isMesh) return;
    object.geometry.computeBoundingBox();
    const { min, max } = object.geometry.boundingBox;
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
      points.push(new THREE.Vector3(x, y, z).applyMatrix4(object.matrixWorld));
    }
  });
  const sharedPart = config.sharedCover && findPart(config.sharedCover.part);
  const cover = sharedPart
    ? splitCover(sharedPart, config.sharedCover.minHeight)
    : { panels: config.nacelleCover.map(findPart).filter(Boolean), tower: config.towerCover.map(findPart).filter(Boolean) };
  const drive = makeDrive(group, config.drive, findPart);
  const door = config.door ? makePivot(group, config.door, findPart) : null;
  if (config.originalOilCooler) {
    const shell = findPart(382);
    fitAirIntake(shell);
  }
  const panels = makePartGroup(group, cover.panels);
  const tower = makePartGroup(group, cover.tower);
  const bearings = makePartGroup(group, config.bearings.map(findPart).filter(Boolean));
  // Keep both obstructions independent of the drivetrain for the pipe cutaway.
  const bedplate=config.originalOilCooler ? makeOpacityLayer(makePartGroup(group,[findPart(8)].filter(Boolean))) : null;
  const serviceDeck=config.originalOilCooler?makePartGroup(group,[findPart(470)].filter(Boolean)):[];
  const originalCooling = config.originalOilCooler ? makePartGroup(group, config.originalOilCooler.map(findPart).filter(Boolean)) : [];
  const cooling = config.originalOilCooler ? buildCooling(originalCooling) : null;
  if (cooling) group.add(cooling.group);
  for (const root of [...panels, ...tower, ...bearings, ...originalCooling]) batchOpaqueMeshes(root);
  batchOpaqueMeshes(model);
  if (door) batchOpaqueMeshes(door.pivot);
  if (door) tower.push(door.pivot);
  const opacity = { nacelle: makeOpacityLayer(panels), tower: makeOpacityLayer(tower) };
  if (cooling) cooling.highlights.air.push(...isolateMaterials(originalCooling));
  if (cooling) cooling.showRoofPorts = prepareRoofPenetrations(opacity.nacelle.materials.map(item => item.material));
  const parts = {
    ...cooling?.highlights,
    rotor: isolateMaterials(drive.rotorRoots), shaft: isolateMaterials(drive.shaftRoots),
    bearings: isolateMaterials(bearings), nacelle: opacity.nacelle.materials.map(item => item.material),
    tower: opacity.tower.materials.map(item => item.material),
    door: door ? collectMaterials([door.pivot]) : [],
  };
  return { group, points, bedplate, serviceDeck, height: size.y * scale, config, drive, door, cover: opacity, parts, cooling, originalCooling };
}
