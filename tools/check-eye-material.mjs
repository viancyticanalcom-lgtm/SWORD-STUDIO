import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const runtime = await readFile(new URL('../src/vendor/humanforge/runtime.ts', import.meta.url), 'utf8');
const base = await readFile(new URL('../human-base.js', import.meta.url), 'utf8');
const bundle = await readFile(new URL('./build-android-web.mjs', import.meta.url), 'utf8');
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');

assert.match(runtime, /vertexColors: meta\\.kind === 'eyes' \\? false : !!geo\\.getAttribute\\('color'\\)/,
  'Eye meshes must not multiply their iris atlas by warm source vertex colors.');
assert.match(runtime, /if \\(slot === 'eyes'\\)[\\s\\S]*?m\\.color\\.set\\('#ffffff'\\)[\\s\\S]*?m\\.map = eyeTex/,
  'Eye materials must stay neutral and apply the selected iris texture.');
assert.match(runtime, /buf\\[0\\] === 0x1f && buf\\[1\\] === 0x8b/,
  'Compressed eye proxy bytes must be inflated even if Android changes the filename suffix.');
assert.match(base, /bundledOverlayIds = new Set\\(\\[[\\s\\S]*?'eyes-high-poly'/,
  'The original skinned eye surface proxy must survive the local package allowlist.');
assert.match(base, /getEyeStatus: \\(\\) =>[\\s\\S]*?meshFound: !!mesh[\\s\\S]*?textureReady:[\\s\\S]*?vertexColorsDisabled:/,
  'The runtime must expose actual eye mesh and iris texture readiness, not only a static material check.');
assert.match(bundle, /proxy\\.kind!=='eyes'[\\s\\S]*?proxy\\.file=proxy\\.file\\.slice\\(0,-3\\)/,
  'Both Android body packages must preserve the compressed eye mesh while normalizing its filename.');
assert.match(app, /dataset\\.eyeMeshReady=String\\(eyeStatus\\.meshFound===true\\)/,
  'The editor must expose real eye mesh readiness for the browser smoke test.');
console.log('Eye surface mesh, iris texture, neutral material and Android packaging checks passed.');
