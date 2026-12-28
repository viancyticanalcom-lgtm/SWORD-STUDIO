/**
 * SWORD STUDIO semihuman selection gate.
 *
 * A library entry is selectable only when its asset has passed the complete
 * HumanForge integration contract. Source archives and previews never count
 * as runtime anatomy. Selection is explicit and opt-in; loading a character
 * does not auto-equip racial features.
 */
const CATEGORIES = new Set(['ears','horns','tails','wings','scales','eyes','claws','fur']);
const MODES = new Set(['surface-weld','body-material-layer','skinned-appendage','eye-surface-variant']);

function validRuntimeAsset(item, body) {
  if (!item || item.runtimeReady !== true || !item.runtimeAsset) return false;
  const integration = item.integration;
  if (!integration || !MODES.has(integration.mode)) return false;
  if (integration.bodyTopology !== body.topologyId) return false;
  if (integration.skeleton !== body.skeletonId) return false;
  if (integration.morphSet !== body.morphSetId) return false;
  if (!integration.validation || integration.validation.visualReview !== true ||
      integration.validation.deformationTest !== true ||
      integration.validation.seamTest !== true) return false;
  if (integration.mode === 'skinned-appendage') {
    return Array.isArray(integration.requiredBones) && integration.requiredBones.length > 0 &&
      integration.requiredBones.every(name => body.bones.has(name)) &&
      integration.skinWeights === 'normalized-four-influence';
  }
  if (integration.mode === 'surface-weld') {
    return Number.isInteger(integration.weldedVertexCount) && integration.weldedVertexCount > 0 &&
      Number.isFinite(integration.maxSeamError) && integration.maxSeamError <= 0.0005;
  }
  if (integration.mode === 'body-material-layer') {
    return integration.uvSet === body.uvSet && integration.materialBlend === 'seamless';
  }
  return integration.eyeSurface === 'existing-eye-mesh' && integration.morphAware === true;
}

export function createSemihumanSelection(manifest, bodyDescriptor, initialSelection = []) {
  if (!manifest || manifest.schemaVersion !== 1 || !Array.isArray(manifest.categories)) {
    throw new Error('La biblioteca semihumana no tiene un manifiesto compatible.');
  }
  if (!bodyDescriptor?.topologyId || !bodyDescriptor?.skeletonId || !bodyDescriptor?.morphSetId ||
      !bodyDescriptor?.uvSet || !Array.isArray(bodyDescriptor.bones)) {
    throw new Error('La base del personaje no declara topología, esqueleto, morphs, UV y huesos.');
  }
  const body = { ...bodyDescriptor, bones: new Set(bodyDescriptor.bones) };
  const entries = new Map();
  for (const category of manifest.categories) {
    if (!CATEGORIES.has(category.id)) continue;
    for (const item of category.items || []) {
      if (!item?.id || entries.has(item.id)) throw new Error('ID semihumano vacío o duplicado.');
      entries.set(item.id, { ...item, category: category.id, label: item.label || category.label });
    }
  }
  const selected = new Set();
  const unavailable = id => {
    const item = entries.get(id);
    return !item || !validRuntimeAsset(item, body);
  };
  for (const id of initialSelection) {
    if (!unavailable(id)) selected.add(id);
  }
  return Object.freeze({
    catalog() {
      return [...entries.values()].map(item => ({
        id: item.id,
        category: item.category,
        label: item.label,
        selectable: !unavailable(item.id),
        selected: selected.has(item.id),
        reason: unavailable(item.id) ? 'Pendiente de integración anatómica y validación 3D.' : null,
      }));
    },
    select(id, enabled = true) {
      if (!entries.has(id)) return { ok: false, reason: 'La pieza no existe en la biblioteca.' };
      if (enabled && unavailable(id)) return { ok: false, reason: 'La pieza aún no supera las pruebas de integración del cuerpo.' };
      if (enabled) selected.add(id);
      else selected.delete(id);
      return { ok: true, selected: [...selected] };
    },
    selected() { return [...selected]; },
    isSelected(id) { return selected.has(id); },
  });
}
