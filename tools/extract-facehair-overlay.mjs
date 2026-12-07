import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [builtAssets, output] = process.argv.slice(2);
if (!builtAssets || !output) throw new Error('Usage: node tools/extract-facehair-overlay.mjs <built-assets> <output>');
const manifest = JSON.parse(readFileSync(path.join(builtAssets, 'manifest.json'), 'utf8'));
const ids = [
  'culturalibre_faun_beard',
  'grinsegold_beard_sigmund_wip',
  'rehmanpolanski_beard_viking',
  'rehmanpolanski_moustache_viking',
  'wdg_scruffy_beard',
  'culturalibre_dal_moustache',
  'elvs_scruffy_beard1',
  'grinsegold_full_beard',
  'grinsegold_moustache',
];
const selected = manifest.proxies.filter(proxy => proxy.kind === 'clothes' && ids.includes(proxy.id));
const missing = ids.filter(id => !selected.some(proxy => proxy.id === id));
if (missing.length) throw new Error('HumanForge did not build these proxies: ' + missing.join(', '));
mkdirSync(output, { recursive: true });
const copied = new Set();
const copyAsset = relative => {
  if (!relative || copied.has(relative)) return;
  const from = path.join(builtAssets, relative);
  if (!existsSync(from)) throw new Error('Missing generated asset: ' + relative);
  const to = path.join(output, relative);
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(from, to);
  copied.add(relative);
};
const proxies = selected.map(proxy => {
  const isBy = ['culturalibre_dal_moustache','elvs_scruffy_beard1','grinsegold_full_beard','grinsegold_moustache'].includes(proxy.id);
  const author = proxy.id.startsWith('culturalibre') ? 'culturalibre' : proxy.id.startsWith('elvs_') ? 'Elvaerwyn' : proxy.id.startsWith('grinsegold') ? 'grinsegold' : proxy.id.startsWith('rehmanpolanski') ? 'RehmanPolanski' : 'WDG';
  const item = { ...proxy, assetLicense: isBy ? 'CC-BY-4.0' : 'CC0-1.0', assetAuthor: author, assetPack: isBy ? 'bodyparts06' : 'bodyparts05' };
  for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
    if (!item[key]) continue;
    copyAsset(item[key]);
    item[key] = 'facehair/' + item[key];
  }
  return item;
});
writeFileSync(path.join(output, 'manifest.json'), JSON.stringify({
  format: 'sword-facehair-overlay',
  version: 1,
  source: 'MakeHuman Community bodyparts05 and bodyparts06',
  license: 'CC0-1.0 + CC-BY-4.0',
  sourceUrl: 'https://static.makehumancommunity.org/assets/assetpacks/bodyparts06.html',
  proxies,
}, null, 2) + '\n');
writeFileSync(path.join(output, 'LICENSE.txt'),
  'MakeHuman Community bodyparts05 CC0 and bodyparts06 CC-BY beard and moustache proxies. ' +
  'Each item carries its license and author in manifest.json. ' +
  'Sources: https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html and https://static.makehumancommunity.org/assets/assetpacks/bodyparts06.html\n');
console.log('Extracted ' + proxies.length + ' licensed facial-hair proxies and ' + copied.size + ' asset files.');
