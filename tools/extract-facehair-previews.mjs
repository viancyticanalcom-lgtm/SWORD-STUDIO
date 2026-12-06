import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [builtAssets, overlayRoot] = process.argv.slice(2);
if (!builtAssets || !overlayRoot) throw new Error('Usage: node tools/extract-facehair-previews.mjs <built-assets> <overlay-root>');
const overlayPath = path.join(overlayRoot, 'manifest.json');
const overlay = JSON.parse(readFileSync(overlayPath, 'utf8'));
const built = JSON.parse(readFileSync(path.join(builtAssets, 'manifest.json'), 'utf8'));
let count = 0;
for (const proxy of overlay.proxies) {
  const builtProxy = built.proxies.find(item => item.kind === proxy.kind && item.id === proxy.id);
  if (!builtProxy?.preview) continue;
  const relative = builtProxy.preview;
  const from = path.join(builtAssets, relative);
  const to = path.join(overlayRoot, relative);
  if (!existsSync(from)) throw new Error('Missing generated preview: ' + relative);
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(from, to);
  proxy.preview = 'facehair/' + relative;
  count++;
}
writeFileSync(overlayPath, JSON.stringify(overlay, null, 2) + '\n');
console.log('Added ' + count + ' facial-hair preview thumbnails.');
