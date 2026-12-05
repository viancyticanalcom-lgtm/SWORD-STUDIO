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
  const item = { ...proxy, assetLicense: 'CC0-1.0', assetAuthor: proxy.id.startsWith('culturalibre') ? 'culturalibre' : proxy.id.startsWith('grinsegold') ? 'grinsegold' : proxy.id.startsWith('rehmanpolanski') ? 'RehmanPolanski' : 'WDG' };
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
  source: 'MakeHuman Community bodyparts05',
  license: 'CC0-1.0',
  sourceUrl: 'https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html',
  proxies,
}, null, 2) + '\n');
writeFileSync(path.join(output, 'LICENSE.txt'),
  'MakeHuman Community bodyparts05 beard and moustache proxies. CC0 1.0 Universal. ' +
  'Authors: culturalibre, grinsegold, RehmanPolanski and WDG. ' +
  'Source: https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html\n');
console.log('Extracted ' + proxies.length + ' CC0 facial-hair proxies and ' + copied.size + ' asset files.');
