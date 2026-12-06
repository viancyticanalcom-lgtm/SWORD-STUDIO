import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
if (!root) throw new Error('Pass the checked-out HumanForge repository path.');
const file = path.join(root, 'tools/extra-assets.json');
const data = JSON.parse(readFileSync(file, 'utf8'));
data.packs.hair01 = {
  url: 'https://files2.makehumancommunity.org/asset_packs/hair01/hair01_cc0.zip',
  license: 'CC0-1.0',
};
const assets = {
  cortu_shaggy_green_hair: ['Cortu', 2811],
  cortu_short_messy_hair: ['Cortu', 2809],
  cortu_strawberry_cloud_hair: ['Cortu', 2808],
  culturalibre_hair_05: ['culturalibre', 2445],
  culturalibre_hair_06: ['culturalibre', 2479],
  elvs_double_mh_braid: ['Elvaerwyn', 1336],
  elvs_french_braid_variation: ['Elvaerwyn', 1335],
  elvs_reverse_french_braid_bun: ['Elvaerwyn', 1337],
  elvs_unkempt_french_braid: ['Elvaerwyn', 1334],
  faydaen_hair_1: ['Faydaen', 2667],
  learning_anime_hair: ['learning', 253],
  littleright_bobcut_hair: ['littleright', 936],
  o4saken_long01: ['punkduck', 1471],
  sonntag78_blond_with_headband: ['sonntag78', 207],
  toigo_curled_under_bob_with_bangs: ['MargaretToigo', 1689],
  toigo_inverted_bob: ['MargaretToigo', 1673],
};
data.hair ??= {};
for (const [id, [author, node]] of Object.entries(assets)) {
  data.hair[id] = {
    pack: 'hair01',
    author,
    license: 'CC0-1.0',
    source: `https://www.makehumancommunity.org/node/${node}`,
  };
}
writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
console.log('Registered ' + Object.keys(assets).length + ' additional CC0 hair assets from MakeHuman Community Hair 01.');
