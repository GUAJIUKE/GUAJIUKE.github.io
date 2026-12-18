// Keep the exterior lettering on solid shells. Use matching unlettered paint
// for cutaways, so lettering on the far side never reads backwards over the equipment.
export function shellMaps(materials) {
  const paint = materials.find(m => m.name.endsWith('21344434-files-069'))?.map;
  return material => {
    const labeled = /21344434-files-07[02]$/.test(material.name);
    return labeled && paint ? { exterior: material.map, cutaway: paint } : null;
  };
}
