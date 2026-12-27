import assert from 'node:assert/strict';
import { validateAnatomyModuleDescriptor, validateAnatomyModuleManifest } from '../anatomy-modules.js';

const valid = {
  id: 'female-anatomy-v1', gender: 'female', asset: './assets/anatomy/female.glb',
  requiredBones: ['mixamorig:Hips', 'mixamorig:Spine'],
  uvSet: 'UVMap', materialSet: 'skin-compatible',
  seam: { bodySocket: [1, 2, 3], moduleBoundary: [4, 5, 6], weldPairs: [[1, 4], [2, 5], [3, 6]], tolerance: 0.0005 }
};
assert.equal(validateAnatomyModuleDescriptor(valid).valid, true);
assert.equal(validateAnatomyModuleDescriptor({ ...valid, seam: { ...valid.seam, weldPairs: [[1, 4]] } }).valid, false);
assert.equal(validateAnatomyModuleDescriptor({ ...valid, requiredBones: [] }).valid, false);
const manifest = validateAnatomyModuleManifest({ schemaVersion: 1, modules: [valid] });
assert.equal(manifest.valid, true);
assert.equal(validateAnatomyModuleManifest({ schemaVersion: 1, modules: [valid, valid] }).valid, false);
console.log('Anatomy module contract: PASS');
