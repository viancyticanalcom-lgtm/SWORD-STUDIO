import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [runtime, loader] = await Promise.all([
  readFile(new URL('../src/vendor/humanforge/runtime.ts', import.meta.url), 'utf8'),
  readFile(new URL('../human-base.js', import.meta.url), 'utf8'),
]);

assert.match(runtime, /genderBases\?: \{ female: Float32Array; male: Float32Array \}/,
  'HumanPackage must expose separate baked female and male vertex bases.');
assert.match(runtime, /pkg\.genderBases = \{ female: bake\('F'\), male: bake\('M'\) \}/,
  'Both gender bases must be baked from their own MakeHuman sex morph.');
assert.match(runtime, /out\.set\(clamp01\(c\.gender\) < 0\.5 \? genderBases\.female : genderBases\.male\)/,
  'Shape evaluation must start from the selected gender base.');
assert.match(runtime, /if \(k === 'macro\/sexF' \|\| k === 'macro\/sexM'\) continue/,
  'Sex morphs must not be applied twice after baking the gender base.');
assert.match(loader, /const initialConfig = \{ \.\.\.\(savedConfig \|\| editor\.initial\), gender: gender === 'male' \? 1 : 0 \}/,
  'The requested gender must override a conflicting gender stored in a saved project.');


assert.match(runtime, /baseGender\?: 'female' \| 'male'/,
  'HumanForge must recognize a gender-specific body package with its own rest-pose rig.');
assert.match(runtime, /pkg\.manifest\.baseGender === \(sex === 'F' \? 'female' : 'male'\)/,
  'A pre-baked gender-specific package must use its own mesh as the base.');
assert.match(loader, /gender === 'female' \? HUMAN_FEMALE_ASSET_BASE : HUMAN_ASSET_BASE/,
  'Female characters must load their dedicated local mesh and skeleton package.');

console.log('Gender base selection checks passed.');
