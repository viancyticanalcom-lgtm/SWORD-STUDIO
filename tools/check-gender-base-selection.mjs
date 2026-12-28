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

console.log('Gender base selection checks passed.');
