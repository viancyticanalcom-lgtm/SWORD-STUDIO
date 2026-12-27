import assert from 'node:assert/strict';
import { parseMakeHumanProxy, retargetMakeHumanProxy, assessMakeHumanProxyForHumanForge } from '../makehuman-proxy-adapter.js';

const sample = [
  '# license AGPL',
  'name test anatomical proxy',
  'basemesh hm08',
  'obj_file test.obj',
  'tag genitals',
  'verts 2',
  '100 101 102 0.2 0.3 0.5 0.0 0.01 0.0',
  '103'
].join('\\n');
const parsed = parseMakeHumanProxy(sample);
assert.equal(parsed.license, 'AGPL');
assert.equal(parsed.baseMesh, 'hm08');
assert.equal(parsed.vertexCount, 2);
assert.equal(parsed.maxReference, 103);
assert.equal(assessMakeHumanProxyForHumanForge(parsed).directlyCompatible, false);
assert.throws(() => retargetMakeHumanProxy(parsed, {100:0,101:1,102:2}, 10), /correspondencia válida/);
const map = Array.from({length:104}, (_, index) => index % 10);
const retargeted = retargetMakeHumanProxy(parsed, map, 10);
assert.equal(retargeted.retargeted, true);
assert.deepEqual(retargeted.vertices[0].refs, [0,1,2]);
assert.deepEqual(retargeted.vertices[0].weights, [0.2,0.3,0.5]);
assert.deepEqual(retargeted.vertices[1].refs, [3]);
assert.throws(() => parseMakeHumanProxy('name empty\\nverts 0'), /no contiene/);
console.log('MakeHuman proxy adapter: OK');
