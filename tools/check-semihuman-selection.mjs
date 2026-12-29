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
assert.throws(() => createSemihumanSelection(manifest, { topologyId: 'broken-body', bones: [] }), /no declara/);

const femaleBody = { topologyId:'human-female-v1', skeletonId:'mixamo-female-v1', morphSetId:'female-morphs-v1', uvSet:'UVMap', bones:['Hips','Spine','Head','tail_f_01'] };
const maleBody = { topologyId:'human-male-v1', skeletonId:'mixamo-male-v1', morphSetId:'male-morphs-v1', uvSet:'UVMap', bones:['Hips','Spine','Head','tail_m_01'] };
const genderedManifest = { schemaVersion:1, categories:[{ id:'tails', label:'Colas', items:[{
  id:'tail-pair', label:'Cola compatible por cuerpo', variants:{
    female:{ runtimeReady:true, runtimeAsset:'./assets/semihuman/female-tail.glb', integration:{
      mode:'skinned-appendage', bodyTopology:femaleBody.topologyId, skeleton:femaleBody.skeletonId, morphSet:femaleBody.morphSetId,
      requiredBones:['Hips','tail_f_01'], skinWeights:'normalized-four-influence',
      validation:{visualReview:true,deformationTest:true,seamTest:true}
    }},
    male:{ runtimeReady:true, runtimeAsset:'./assets/semihuman/male-tail.glb', integration:{
      mode:'skinned-appendage', bodyTopology:maleBody.topologyId, skeleton:maleBody.skeletonId, morphSet:maleBody.morphSetId,
      requiredBones:['Hips','tail_m_01'], skinWeights:'normalized-four-influence',
      validation:{visualReview:true,deformationTest:true,seamTest:true}
    }}
  }
}]}]};
const paired = createSemihumanSelection(genderedManifest,{female:femaleBody,male:maleBody},['tail-pair'],'female');
assert.deepEqual(paired.selected(),['tail-pair']);
assert.deepEqual(paired.catalog()[0].compatibleGenders,['female','male']);
assert.equal(paired.switchBody('male').ok,true);
assert.deepEqual(paired.selected(),['tail-pair']);
assert.equal(paired.bodyGender(),'male');
const femaleOnlyManifest = {schemaVersion:1,categories:[{id:'tails',label:'Colas',items:[{
  id:'female-only-tail',label:'Cola femenina',variants:{female:genderedManifest.categories[0].items[0].variants.female}
}]}]};
const femaleOnly = createSemihumanSelection(femaleOnlyManifest,{female:femaleBody,male:maleBody},[],'female');
assert.equal(femaleOnly.select('female-only-tail').ok,true);
femaleOnly.switchBody('male');
assert.deepEqual(femaleOnly.selected(),[]);
assert.equal(femaleOnly.select('female-only-tail').ok,false);

console.log('Semihuman opt-in selection and gender-specific compatibility gate: PASS');
