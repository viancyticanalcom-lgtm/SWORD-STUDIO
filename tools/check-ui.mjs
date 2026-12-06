import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const app = readFileSync('app.js', 'utf8');
const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]));
const selectors = [...app.matchAll(/document\.querySelector\(['"]#([^'"]+)['"]\)/g)].map(match => match[1]);
const missing = [...new Set(selectors.filter(id => !ids.has(id)))];
const imports = [...app.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)].map(match => match[1]);
const missingImports = imports.filter(path => !existsSync(path));
if (missing.length || missingImports.length) {
  console.error('UI consistency check failed.');
  if (missing.length) console.error('Missing HTML ids:', missing.join(', '));
  if (missingImports.length) console.error('Missing local modules:', missingImports.join(', '));
  process.exit(1);
}
console.log('UI consistency check passed: ' + selectors.length + ' selectors and ' + imports.length + ' local imports resolved.');

const humanBase = readFileSync('human-base.js', 'utf8');
const overlayPath = 'assets/facehair/manifest.json';
if (existsSync(overlayPath)) {
  const overlay = JSON.parse(readFileSync(overlayPath, 'utf8'));
  const ids = overlay.proxies.map(proxy => proxy.id);
  const expected = [
    'culturalibre_faun_beard',
    'grinsegold_beard_sigmund_wip',
    'rehmanpolanski_beard_viking',
    'rehmanpolanski_moustache_viking',
    'wdg_scruffy_beard',
  ];
  const missingAssets = [];
  if (overlay.license !== 'CC0-1.0') missingAssets.push('overlay license must be CC0-1.0');
  if (new Set(ids).size !== ids.length) missingAssets.push('duplicate facial-hair IDs');
  for (const id of expected) if (!ids.includes(id)) missingAssets.push('missing proxy ' + id);
  for (const proxy of overlay.proxies) {
    for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
      if (proxy[key] && !existsSync('assets/facehair/' + (proxy[key].startsWith('facehair/') ? proxy[key].slice(9) : proxy[key]))) {
        missingAssets.push('missing ' + key + ' for ' + proxy.id + ': ' + proxy[key]);
      }
    }
    if (proxy.assetLicense !== 'CC0-1.0') missingAssets.push('unverified license for ' + proxy.id);
  }
  if (!humanBase.includes('getFacialHair') || !app.includes("humanSection==='facialHair'")) {
    missingAssets.push('facial-hair overlay is not connected to the character editor');
  }
  if (missingAssets.length) {
    console.error('Facial-hair asset check failed:', missingAssets.join('; '));
    process.exit(1);
  }
  console.log('Facial-hair check passed: ' + ids.length + ' CC0 proxies and all referenced files present.');
} else {
  console.error('Facial-hair manifest is missing.');
  process.exit(1);
}


const wardrobePath = 'assets/wardrobe/manifest.json';
if (existsSync(wardrobePath)) {
  const wardrobe = JSON.parse(readFileSync(wardrobePath, 'utf8'));
  const wardrobeIds = wardrobe.proxies.map(proxy => proxy.id);
  const categories = new Set(['tops', 'pants', 'skirts', 'dresses', 'shoes', 'hats', 'glasses', 'gloves']);
  const wardrobeErrors = [];
  let inferredFitCount = 0;
  if (wardrobe.license !== 'CC0-1.0') wardrobeErrors.push('wardrobe license must be CC0-1.0');
  if (wardrobeIds.length !== 81) wardrobeErrors.push('expected 81 wardrobe proxies, found ' + wardrobeIds.length);
  if (new Set(wardrobeIds).size !== wardrobeIds.length) wardrobeErrors.push('duplicate wardrobe IDs');
  for (const proxy of wardrobe.proxies) {
    if (!categories.has(proxy.category)) wardrobeErrors.push('unknown category for ' + proxy.id);
    for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
      if (proxy[key] && !existsSync('assets/wardrobe/' + (proxy[key].startsWith('wardrobe/') ? proxy[key].slice(9) : proxy[key]))) {
        wardrobeErrors.push('missing ' + key + ' for ' + proxy.id + ': ' + proxy[key]);
      }
    }
    if (proxy.assetLicense !== 'CC0-1.0') wardrobeErrors.push('unverified license for ' + proxy.id);
    const expectedFit = /^female_|_female(?:_|$)/i.test(proxy.id) ? 'female' : /^male_|_male(?:_|$)/i.test(proxy.id) ? 'male' : 'unisex';
    if (!proxy.assetFit) inferredFitCount++;
    else if (proxy.assetFit !== expectedFit) wardrobeErrors.push('incorrect body compatibility for ' + proxy.id);
  }
  if (!humanBase.includes('getWardrobe') || !app.includes("humanSection.startsWith('wardrobe:')")) {
    wardrobeErrors.push('wardrobe overlay is not connected to the character editor');
  }
  if (wardrobeErrors.length) {
    console.error('Wardrobe asset check failed:', wardrobeErrors.join('; '));
    process.exit(1);
  }
  console.log('Wardrobe check passed: ' + wardrobeIds.length + ' CC0 modular items and all referenced files present.' + (inferredFitCount ? ' Body compatibility inferred from IDs for ' + inferredFitCount + ' legacy entries until overlay refresh.' : ' All body-fit tags verified.'));
}


const hairPath = 'assets/hair/manifest.json';
if (existsSync(hairPath)) {
  const hair = JSON.parse(readFileSync(hairPath, 'utf8'));
  const hairIds = hair.proxies.map(proxy => proxy.id);
  const hairErrors = [];
  if (hair.license !== 'CC0-1.0') hairErrors.push('hair overlay license must be CC0-1.0');
  if (hairIds.length !== 16) hairErrors.push('expected 16 additional CC0 hairstyles, found ' + hairIds.length);
  if (new Set(hairIds).size !== hairIds.length) hairErrors.push('duplicate hairstyle IDs');
  for (const proxy of hair.proxies) {
    if (proxy.kind !== 'hair') hairErrors.push('wrong proxy kind for ' + proxy.id);
    for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
      if (proxy[key] && !existsSync('assets/hair/' + (proxy[key].startsWith('hair/') ? proxy[key].slice(5) : proxy[key]))) {
        hairErrors.push('missing ' + key + ' for ' + proxy.id + ': ' + proxy[key]);
      }
    }
    if (proxy.assetLicense !== 'CC0-1.0') hairErrors.push('unverified license for ' + proxy.id);
  }
  if (!humanBase.includes('HAIR_ASSET_BASE') || !humanBase.includes('hairIds')) {
    hairErrors.push('hairstyle overlay is not connected to the character editor');
  }
  if (hairErrors.length) {
    console.error('Hairstyle check failed:', hairErrors.join('; '));
    process.exit(1);
  }
  console.log('Hairstyle check passed: ' + hairIds.length + ' additional CC0 styles and all referenced files present.');
} else {
  console.log('Hairstyle overlay check pending: the CC0 hair build workflow has not committed its output yet.');
}
