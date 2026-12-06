import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [builtAssets, output] = process.argv.slice(2);
if (!builtAssets || !output) throw new Error('Usage: node tools/extract-hair-overlay.mjs <built-assets> <output>');
const ids = [
  'cortu_shaggy_green_hair',
  'cortu_short_messy_hair',
  'cortu_strawberry_cloud_hair',
  'culturalibre_hair_05',
  'culturalibre_hair_06',
  'elvs_double_mh_braid',
  'elvs_french_braid_variation',
  'elvs_reverse_french_braid_bun',
  'elvs_unkempt_french_braid',
  'faydaen_hair_1',
  'learning_anime_hair',
  'littleright_bobcut_hair',
  'o4saken_long01',
  'sonntag78_blond_with_headband',
  'toigo_curled_under_bob_with_bangs',
  'toigo_inverted_bob',
];
const authors = {
  cortu_shaggy_green_hair: 'Cortu',
  cortu_short_messy_hair: 'Cortu',
  cortu_strawberry_cloud_hair: 'Cortu',
  culturalibre_hair_05: 'culturalibre',
  culturalibre_hair_06: 'culturalibre',
  elvs_double_mh_braid: 'Elvaerwyn',
  elvs_french_braid_variation: 'Elvaerwyn',
  elvs_reverse_french_braid_bun: 'Elvaerwyn',
  elvs_unkempt_french_braid: 'Elvaerwyn',
  faydaen_hair_1: 'Faydaen',
  learning_anime_hair: 'learning',
  littleright_bobcut_hair: 'littleright',
  o4saken_long01: 'punkduck',
  sonntag78_blond_with_headband: 'sonntag78',
  toigo_curled_under_bob_with_bangs: 'MargaretToigo',
  toigo_inverted_bob: 'MargaretToigo',
};
const manifest = JSON.parse(readFileSync(path.join(builtAssets, 'manifest.json'), 'utf8'));
const selected = manifest.proxies.filter(proxy => proxy.kind === 'hair' && ids.includes(proxy.id));
const missing = ids.filter(id => !selected.some(proxy => proxy.id === id));
if (missing.length) throw new Error('HumanForge did not build these CC0 hair proxies: ' + missing.join(', '));
mkdirSync(output, { recursive: true });
const copied = new Set();
const copyAsset = relative => {
  if (!relative || copied.has(relative)) return;
  const from = path.join(builtAssets, relative);
  if (!existsSync(from)) throw new Error('Missing generated hair asset: ' + relative);
  const to = path.join(output, relative);
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(from, to);
  copied.add(relative);
};
const proxies = selected.map(proxy => {
  const item = { ...proxy, assetLicense: 'CC0-1.0', assetAuthor: authors[proxy.id], assetPack: 'hair01' };
  for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
    if (!item[key]) continue;
    copyAsset(item[key]);
    item[key] = 'hair/' + item[key];
  }
  return item;
});
writeFileSync(path.join(output, 'manifest.json'), JSON.stringify({
  format: 'sword-hair-overlay',
  version: 1,
  source: 'MakeHuman Community Hair 01',
  sourceUrl: 'https://www.makehumancommunity.org/assets/assetpacks/hair01.html',
  license: 'CC0-1.0',
  proxies,
}, null, 2) + '\n');
writeFileSync(path.join(output, 'LICENSE.txt'),
  'Selected MakeHuman Community Hair 01 hairstyle proxies. CC0 1.0 Universal. ' +
  'Individual authors and asset source URLs are recorded in manifest.json.\n');
console.log('Extracted ' + proxies.length + ' additional CC0 hairstyles and ' + copied.size + ' generated files.');
