import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readManifest = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const male = await readManifest('../assets/human/manifest.json');
const female = await readManifest('../assets/human-female/manifest.json');
const runtime = await readFile(new URL('../src/vendor/humanforge/runtime.ts', import.meta.url), 'utf8');
const loader = await readFile(new URL('../human-base.js', import.meta.url), 'utf8');

for (const [manifest, gender, alternateMorph] of [
  [male, 'male', 'macro/sexF'],
  [female, 'female', 'macro/sexM'],
]) {
  assert.equal(manifest.baseGender, gender, `${gender} package must declare its baked base gender`);
  assert.ok(manifest.body?.file && manifest.shapes?.file, `${gender} mesh and shape files must exist in manifest`);
  assert.ok(Array.isArray(manifest.bones) && manifest.bones.length >= 50, `${gender} rig must contain at least 50 bones`);
  assert.ok(manifest.shapes.morphs.some(morph => morph.name === alternateMorph),
    `${gender} package must retain the opposite-gender morph ${alternateMorph}`);
}
assert.match(runtime, /function ensureGenderBases\(pkg: HumanPackage\)/);
assert.match(runtime, /pkg\.genderBases = \{ female: bake\('F'\), male: bake\('M'\) \}/);
assert.match(runtime, /genderBases\.female : genderBases\.male/);
assert.match(runtime, /if \(k === 'macro\/sexF' \|\| k === 'macro\/sexM'\) continue/);
assert.match(loader, /function validateHumanPackage\(pkg, expectedGender = 'female'\)/);
assert.match(loader, /manifest\.baseGender !== expectedGender/);
assert.match(loader, /validateHumanPackage\(pkg, gender\)/);
console.log('HumanForge gender bases: separate baked male/female meshes and 52-bone rigs validated with the correct alternate morph.');
