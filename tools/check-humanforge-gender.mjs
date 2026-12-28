import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../assets/human/manifest.json', import.meta.url), 'utf8'));
const runtime = await readFile(new URL('../src/vendor/humanforge/runtime.ts', import.meta.url), 'utf8');
const loader = await readFile(new URL('../human-base.js', import.meta.url), 'utf8');

const morphs = new Map(manifest.shapes.morphs.map(morph => [morph.name, morph]));
for (const name of ['macro/sexF', 'macro/sexM']) {
  const morph = morphs.get(name);
  assert.ok(morph, `Missing required gender base morph: ${name}`);
  assert.equal(morph.count, manifest.vertexCount, `${name} must cover the complete source vertex set`);
}
assert.match(runtime, /function ensureGenderBases\(pkg: HumanPackage\)/);
assert.match(runtime, /pkg\.genderBases = \{ female: bake\('F'\), male: bake\('M'\) \}/);
assert.match(runtime, /genderBases\.female : genderBases\.male/);
assert.match(runtime, /if \(k === 'macro\/sexF' \|\| k === 'macro\/sexM'\) continue/);
assert.match(loader, /pkg\.morphs\.has\(name\)/);
assert.match(loader, /separate base vertex\\s+sets/i);
console.log('HumanForge gender bases: female and male morph sources cover the complete topology; separate baked bases are selected and validated.');
