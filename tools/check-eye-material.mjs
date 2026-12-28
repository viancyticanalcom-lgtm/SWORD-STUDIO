import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const runtime = await readFile(new URL('../src/vendor/humanforge/runtime.ts', import.meta.url), 'utf8');
assert.match(runtime, /vertexColors: meta\.kind === 'eyes' \? false : !!geo\.getAttribute\('color'\)/,
  'Eye meshes must not multiply their iris atlas by warm source vertex colors.');
assert.match(runtime, /if \(slot === 'eyes'\)[\s\S]*?m\.color\.set\('#ffffff'\)[\s\S]*?m\.map = eyeTex/,
  'Eye materials must stay neutral and apply the selected iris texture.');
console.log('Eye iris/pupil material checks passed.');
