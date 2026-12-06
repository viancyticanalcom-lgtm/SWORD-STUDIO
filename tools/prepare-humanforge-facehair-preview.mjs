import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const humanRoot = process.argv[2];
if (!humanRoot) throw new Error('Pass the checked-out HumanForge repository path.');
const overlayRoot = path.resolve('assets/facehair');
const overlayManifest = JSON.parse(readFileSync(path.join(overlayRoot, 'manifest.json'), 'utf8'));
const humanAssets = path.join(humanRoot, 'assets/human');
const humanManifestPath = path.join(humanAssets, 'manifest.json');
const humanManifest = JSON.parse(readFileSync(humanManifestPath, 'utf8'));
const ids = new Set(overlayManifest.proxies.map(proxy => proxy.id));

for (const proxy of overlayManifest.proxies) {
  const existing = humanManifest.proxies.find(item => item.kind === proxy.kind && item.id === proxy.id);
  if (existing) continue;
  const item = { ...proxy };
  for (const key of ['file', 'texture', 'normalTexture']) {
    if (!item[key]) continue;
    const relative = item[key].startsWith('facehair/') ? item[key].slice(9) : item[key];
    const from = path.join(overlayRoot, relative);
    const to = path.join(humanAssets, relative);
    if (!existsSync(from)) throw new Error('Missing overlay asset: ' + from);
    mkdirSync(path.dirname(to), { recursive: true });
    copyFileSync(from, to);
    item[key] = relative;
  }
  delete item.preview;
  humanManifest.proxies.push(item);
}
writeFileSync(humanManifestPath, JSON.stringify(humanManifest));

const previewBuilder = path.join(humanRoot, 'tools/build-previews.mts');
let source = readFileSync(previewBuilder, 'utf8');
source = source.replace(
  "if (only && !key.startsWith(only)) { continue; }",
  "if (only === 'facehair' ? !/beard|moustache/i.test(p.id) : only && !key.startsWith(only)) { continue; }",
);
source = source.replace(
  "if (info.slot === 'outfit') spec = { config: { ...neutral, ...base, clothes: [p.id, base.clothes[1]] }, shot: 'body', yaw: 0.3 };",
  "if (/beard|moustache/i.test(p.id)) spec = { config: { ...neutral, ...BODY.male, clothes: [...BODY.male.clothes, p.id] }, shot: 'head', yaw: 0.3 };\n    else if (info.slot === 'outfit') spec = { config: { ...neutral, ...base, clothes: [p.id, base.clothes[1]] }, shot: 'body', yaw: 0.3 };",
);
writeFileSync(previewBuilder, source);
console.log('Prepared HumanForge preview scene with ' + ids.size + ' facial-hair proxies.');
