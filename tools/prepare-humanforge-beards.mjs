// Build metadata for the compact MakeHuman Community bodyparts05 overlay.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
if (!root) throw new Error('Pass the checked-out HumanForge repository path.');
const file = path.join(root, 'tools/extra-assets.json');
const data = JSON.parse(readFileSync(file, 'utf8'));
data.packs.bodyparts05 = {
  url: 'https://files2.makehumancommunity.org/asset_packs/bodyparts05/bodyparts05_cc0.zip',
  license: 'CC0-1.0',
};
data.packs.bodyparts06 = {
  url: 'https://files2.makehumancommunity.org/asset_packs/bodyparts06/bodyparts06_cc_by.zip',
  license: 'CC-BY-4.0',
};
const assets = {
  culturalibre_faun_beard: ['culturalibre', 'https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html'],
  grinsegold_beard_sigmund_wip: ['grinsegold', 'https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html'],
  rehmanpolanski_beard_viking: ['RehmanPolanski', 'https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html'],
  rehmanpolanski_moustache_viking: ['RehmanPolanski', 'https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html'],
  wdg_scruffy_beard: ['WDG', 'https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html'],
  culturalibre_dal_moustache: ['culturalibre', 'https://static.makehumancommunity.org/assets/assetpacks/bodyparts06.html', 'CC-BY-4.0'],
  elvs_scruffy_beard1: ['Elvaerwyn', 'https://static.makehumancommunity.org/assets/assetpacks/bodyparts06.html', 'CC-BY-4.0'],
  grinsegold_full_beard: ['grinsegold', 'https://static.makehumancommunity.org/assets/assetpacks/bodyparts06.html', 'CC-BY-4.0'],
  grinsegold_moustache: ['grinsegold', 'https://static.makehumancommunity.org/assets/assetpacks/bodyparts06.html', 'CC-BY-4.0'],
};
for (const [id, [author, source, license]] of Object.entries(assets)) {
  const pack = license ? 'bodyparts06' : 'bodyparts05';
  data.clothes[id] = { pack, author, license: license || 'CC0-1.0', source };
}
writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
const previewBuilder = path.join(root, 'tools/build-previews.mts');
let previewSource = readFileSync(previewBuilder, 'utf8');
previewSource = previewSource.replace(
  "if (only && !key.startsWith(only)) { continue; }",
  "if (only === 'facehair' ? !/beard|moustache/i.test(p.id) : only && !key.startsWith(only)) { continue; }",
);
previewSource = previewSource.replace(
  "if (info.slot === 'outfit') spec = { config: { ...neutral, ...base, clothes: [p.id, base.clothes[1]] }, shot: 'body', yaw: 0.3 };",
  "if (/beard|moustache/i.test(p.id)) spec = { config: { ...neutral, ...BODY.male, clothes: [...BODY.male.clothes, p.id] }, shot: 'head', yaw: 0.3 };\n    else if (info.slot === 'outfit') spec = { config: { ...neutral, ...base, clothes: [p.id, base.clothes[1]] }, shot: 'body', yaw: 0.3 };",
);
writeFileSync(previewBuilder, previewSource);

console.log('Registered nine CC0/CC-BY beard/moustache proxies in HumanForge build metadata.');
