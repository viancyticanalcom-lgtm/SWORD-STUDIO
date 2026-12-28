import assert from 'node:assert/strict';
import { createSemihumanSelection } from '../semihuman-selection.js';

const body = {
  topologyId: 'humanforge-v1',
  skeletonId: 'mixamo-v1',
  morphSetId: 'humanforge-morphs-v1',
  uvSet: 'UVMap',
  bones: ['mixamorig:Hips','mixamorig:Spine','mixamorig:Head','tail_01','tail_02']
};
const readyTail = {
  id: 'fox-tail-v1', label: 'Cola de zorro', runtimeReady: true,
  runtimeAsset: './assets/semihuman/fox-tail.glb',
  integration: {
    mode: 'skinned-appendage', bodyTopology: body.topologyId,
    skeleton: body.skeletonId, morphSet: body.morphSetId,
    requiredBones: ['mixamorig:Hips','tail_01','tail_02'],
    skinWeights: 'normalized-four-influence',
    validation: { visualReview: true, deformationTest: true, seamTest: true }
  }
};
const notReadyEars = { id: 'cat-ears', label: 'Orejas felinas', runtimeReady: false };
const manifest = { schemaVersion: 1, categories: [
  { id: 'tails', label: 'Colas', items: [readyTail] },
  { id: 'ears', label: 'Orejas', items: [notReadyEars] }
]};
const selection = createSemihumanSelection(manifest, body, ['fox-tail-v1','cat-ears']);
assert.deepEqual(selection.selected(), ['fox-tail-v1']);
assert.equal(selection.catalog().find(x=>x.id==='cat-ears').selectable, false);
assert.equal(selection.select('cat-ears').ok, false);
assert.equal(selection.select('fox-tail-v1', false).ok, true);
assert.deepEqual(selection.selected(), []);
assert.equal(selection.select('fox-tail-v1').ok, true);
assert.deepEqual(selection.selected(), ['fox-tail-v1']);
assert.throws(() => createSemihumanSelection(manifest, { bones: [] }), /no declara/);
console.log('Semihuman opt-in selection and integration gate: PASS');
