/**
 * SWORD STUDIO anatomical module contract.
 *
 * Genital anatomy is authored as a separate module because the humanoid body
 * remains one shared mesh driven by gender morphs. A module is not accepted
 * merely because it has a matching name: it must declare a compatible rig,
 * UV/material data and a continuous seam contract.
 */
const REQUIRED_SEAM_FIELDS = ['bodySocket', 'moduleBoundary', 'weldPairs'];

export function validateAnatomyModuleDescriptor(module) {
  const errors = [];
  if (!module || typeof module !== 'object') return { valid: false, errors: ['Descriptor ausente.'] };
  if (!/^[a-z0-9][a-z0-9_-]{2,63}$/i.test(module.id || '')) errors.push('Identificador de módulo inválido.');
  if (!['male', 'female', 'unisex'].includes(module.gender)) errors.push('El módulo debe declarar male, female o unisex.');
  if (typeof module.asset !== 'string' || !module.asset.trim()) errors.push('Falta la ruta del modelo 3D.');
  if (!Array.isArray(module.requiredBones) || !module.requiredBones.length) errors.push('Falta la lista de huesos compatibles.');
  if (!module.uvSet || typeof module.uvSet !== 'string') errors.push('Falta la declaración UV.');
  if (!module.materialSet || typeof module.materialSet !== 'string') errors.push('Falta la declaración del conjunto de materiales.');
  const seam = module.seam;
  if (!seam || REQUIRED_SEAM_FIELDS.some(key => !Array.isArray(seam[key]) || seam[key].length === 0)) {
    errors.push('La unión debe declarar socket corporal, borde del módulo y pares de soldadura.');
  } else {
    if (seam.bodySocket.length !== seam.moduleBoundary.length || seam.bodySocket.length !== seam.weldPairs.length) {
      errors.push('Los índices de la unión no tienen correspondencia uno a uno.');
    }
    if (!Number.isFinite(seam.tolerance) || seam.tolerance <= 0 || seam.tolerance > 0.001) {
      errors.push('La tolerancia de soldadura debe ser positiva y no superar 0.001 unidades.');
    }
    for (const pair of seam.weldPairs) {
      if (!Array.isArray(pair) || pair.length !== 2 || pair.some(index => !Number.isInteger(index) || index < 0)) {
        errors.push('Hay pares de soldadura con índices inválidos.');
        break;
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateAnatomyModuleManifest(manifest) {
  if (!manifest || manifest.schemaVersion !== 1 || !Array.isArray(manifest.modules)) {
    return { valid: false, modules: [], errors: ['Manifiesto anatómico ausente o incompatible.'] };
  }
  const ids = new Set();
  const errors = [];
  for (const module of manifest.modules) {
    const result = validateAnatomyModuleDescriptor(module);
    if (ids.has(module?.id)) errors.push('Identificador duplicado: ' + module.id);
    ids.add(module?.id);
    for (const error of result.errors) errors.push((module?.id || 'módulo') + ': ' + error);
  }
  return { valid: errors.length === 0, modules: manifest.modules, errors };
}
