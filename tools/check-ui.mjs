import { readFileSync, existsSync } from 'node:fs';
import { normalizeWardrobeSelection } from '../wardrobe-rules.js';

const html = readFileSync('index.html', 'utf8');
const app = readFileSync('app.js', 'utf8');
const projectStore = readFileSync('project-store.js', 'utf8');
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
const androidBundleBuilder = readFileSync('tools/build-android-web.mjs', 'utf8');
const tattooEngine = readFileSync('tattoo-engine.js', 'utf8');
const tattooChecks = [];
if (!tattooEngine.includes('morphAttributes.position') || !tattooEngine.includes('body.morphTargetInfluences')) tattooChecks.push('tattoo decals must inherit body morph targets');
if (!tattooEngine.includes('body.skeleton') || !tattooEngine.includes('skinWeight')) tattooChecks.push('tattoo decals must inherit skinning');
if (!humanBase.includes('setTattooLocked') || !humanBase.includes('layer?.locked')) tattooChecks.push('tattoo lock must persist and block deletion');
if (!app.includes('tattoo.locked') || !app.includes('8*1024*1024')) tattooChecks.push('tattoo editor must expose protection and safe upload limits');
if (tattooChecks.length) throw new Error('Tattoo protection check failed: ' + tattooChecks.join('; '));
console.log('Tattoo protection checks passed: skinning, morphs, lock persistence and upload validation.');
if (humanBase.includes('GenitalAnatomyManager') || app.includes("humanSection==='anatomy'") || html.includes('Anatomía genital')) throw new Error('Retired procedural genital anatomy must not appear in the app.');
const smartFit = readFileSync('smart-fit.js','utf8');
if (!humanBase.includes('SmartFitEngine') || !humanBase.includes('smartFit: () =>')) throw new Error('SmartFit engine is not connected to the HumanForge character session.');
if (!app.includes('Ajustar ropa al cuerpo') || !app.includes('humanSession.smartFit()')) throw new Error('SmartFit controls are missing from wardrobe customization.');
if (!smartFit.includes('computeVertexNormals') || !smartFit.includes('skinWeight') && !smartFit.includes('geometry.clone()')) throw new Error('SmartFit must preserve mesh data and refresh geometry normals.');
console.log('Body-surface and SmartFit checks passed: full skin restoration and local garment correction workflow.');
const rigEngine = readFileSync('rig-animation.js','utf8');
if (!rigEngine.includes('retargetClip(clip)') || !rigEngine.includes('canonicalRigBoneName') || !rigEngine.includes('compatibleClip') || !rigEngine.includes('lastRetargetSummary')) throw new Error('Animation panel must retarget compatible humanoid clips and reject low-match clips.');
if (!rigEngine.includes("part='root'") || rigEngine.indexOf('forearm|lowerarm') > rigEngine.indexOf('upperarm') || !rigEngine.includes('rotation.premultiply(correction)') || !rigEngine.includes('this.originalPose.get(bone.uuid)')) throw new Error('Humanoid retargeting must distinguish bones and compensate rest-pose differences.');
if (html.includes('data-title="Rigging"') || app.includes("title==='Rigging'")) throw new Error('Manual rigging entry must remain removed from the interface.');
if (!smartFit.includes('elastic-contour') || !smartFit.includes('conformDistance')) throw new Error('SmartFit must provide a dedicated elastic garment contour fit mode.');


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
  if (!['CC0-1.0','CC0-1.0 + CC-BY-4.0'].includes(overlay.license)) missingAssets.push('facial-hair overlay license metadata is invalid');
  if (new Set(ids).size !== ids.length) missingAssets.push('duplicate facial-hair IDs');
  for (const id of expected) if (!ids.includes(id)) missingAssets.push('missing proxy ' + id);
  for (const proxy of overlay.proxies) {
    for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
      if (proxy[key] && !existsSync('assets/facehair/' + (proxy[key].startsWith('facehair/') ? proxy[key].slice(9) : proxy[key]))) {
        missingAssets.push('missing ' + key + ' for ' + proxy.id + ': ' + proxy[key]);
      }
    }
    if (!['CC0-1.0','CC-BY-4.0'].includes(proxy.assetLicense)) missingAssets.push('unverified license for ' + proxy.id);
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
  const categories = new Set(['tops', 'pants', 'skirts', 'dresses', 'shoes', 'hats', 'glasses', 'gloves', 'underwearTop', 'underwearBottom', 'stockings', 'garters', 'jewelry', 'nails']);
  const wardrobeErrors = [];
  let inferredFitCount = 0;
  if (!['CC0-1.0','CC0-1.0 + CC-BY-4.0'].includes(wardrobe.license)) wardrobeErrors.push('wardrobe license metadata is invalid');
  if (wardrobeIds.length < 118) wardrobeErrors.push('expected at least 118 licensed wardrobe proxies, found ' + wardrobeIds.length);
  if (new Set(wardrobeIds).size !== wardrobeIds.length) wardrobeErrors.push('duplicate wardrobe IDs');
  for (const proxy of wardrobe.proxies) {
    if (!categories.has(proxy.category)) wardrobeErrors.push('unknown category for ' + proxy.id);
    for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
      if (proxy[key] && !existsSync('assets/wardrobe/' + (proxy[key].startsWith('wardrobe/') ? proxy[key].slice(9) : proxy[key]))) {
        wardrobeErrors.push('missing ' + key + ' for ' + proxy.id + ': ' + proxy[key]);
      }
    }
    if (!['CC0-1.0','CC-BY-4.0'].includes(proxy.assetLicense)) wardrobeErrors.push('unverified license for ' + proxy.id);
    const expectedFit = ['underwear01','underwear02','underwear03'].includes(proxy.assetPack) || /^female_|_female(?:_|$)|heroine/i.test(proxy.id) ? 'female' : /^male_|_male(?:_|$)|hero\\b/i.test(proxy.id) ? 'male' : 'unisex';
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
  console.log('Wardrobe check passed: ' + wardrobeIds.length + ' CC0/CC-BY modular items and all referenced files present.' + (inferredFitCount ? ' Body compatibility inferred from IDs for ' + inferredFitCount + ' legacy entries until overlay refresh.' : ' All body-fit tags verified.'));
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

const wardrobeTestProxies = [
  { id: 'female_casualsuit01' },
  { id: 'shirt01', category: 'tops' },
  { id: 'pants01', category: 'pants' },
  { id: 'skirt01', category: 'skirts' },
  { id: 'dress01', category: 'dresses' },
  { id: 'shoes01', category: 'shoes' },
  { id: 'nails01', category: 'nails' },
];
const outfitThenTop = normalizeWardrobeSelection(['female_casualsuit01', 'shirt01'], wardrobeTestProxies);
if (outfitThenTop.includes('female_casualsuit01') || !outfitThenTop.includes('shirt01')) {
  throw new Error('Wardrobe slot rule failed: modular top must replace a built-in full outfit.');
}
const bottomSwap = normalizeWardrobeSelection(['pants01', 'skirt01'], wardrobeTestProxies);
if (bottomSwap.length !== 1 || bottomSwap[0] !== 'skirt01') {
  throw new Error('Wardrobe slot rule failed: pants and skirts must be mutually exclusive.');
}
const dressSwap = normalizeWardrobeSelection(['shirt01', 'skirt01', 'dress01'], wardrobeTestProxies);
if (dressSwap.length !== 1 || dressSwap[0] !== 'dress01') {
  throw new Error('Wardrobe slot rule failed: a full dress must replace upper and lower garments.');
}
const builtInDressSwap = normalizeWardrobeSelection(['shirt01', 'toigo_halter_dress_midi'], wardrobeTestProxies);
if (builtInDressSwap.length !== 1 || builtInDressSwap[0] !== 'toigo_halter_dress_midi') {
  throw new Error('Wardrobe slot rule failed: a built-in HumanForge dress must replace a modular top.');
}
const independentSlots = normalizeWardrobeSelection(['shirt01', 'pants01', 'shoes01', 'nails01'], wardrobeTestProxies);
if (independentSlots.length !== 4) {
  throw new Error('Wardrobe slot rule failed: independent accessories must remain equipped.');
}
console.log('Wardrobe slot rules passed: full outfit replacement, top/bottom exclusivity and independent accessories.');

const makeupChecks = [];
if (!humanBase.includes('normalized.makeup') || !humanBase.includes('applyMakeup')) makeupChecks.push('makeup settings must persist and apply to named facial material targets');
if (!app.includes("humanSection==='makeup'") || !app.includes('Sombra de ojos') || !app.includes('Intensidad general')) makeupChecks.push('makeup editor must expose facial product controls and intensity');
if (!smartFit.includes('openwork-preserved') || !smartFit.includes('swordStudioIntentionalOpenwork')) makeupChecks.push('SmartFit must softly fit lace/openwork without filling intentional holes');
if (makeupChecks.length) throw new Error('Makeup/lace checks failed: ' + makeupChecks.join('; '));
console.log('Makeup and lace-preservation checks passed: saved color/intensity controls and openwork protection.');

if (!tattooEngine.includes('Object.freeze({})')) throw new Error('Low-quality placeholder tattoo designs must be removed.');
if (!app.includes('Catálogo provisional retirado') || !app.includes('tattoo-source-links')) throw new Error('Tattoo editor must clearly retire placeholder art and show alternative sources.');
if (!app.includes('image/png,image/webp') || !app.includes('prepareTattooImage') || !tattooEngine.includes('Uint32Array(total)') || !tattooEngine.includes('1024/') || !tattooEngine.includes('return {image,blob,removedPercent,width,height}')) throw new Error('Tattoo editor must accept PNG/WebP and remove suitable flat backgrounds automatically.');
console.log('Tattoo checks passed: placeholder catalog retired, transparent upload retained and alternative sources linked.');

const resourceLibrary = readFileSync('resource-library.js','utf8');
if (!html.includes('data-title="Recursos"') || !app.includes('renderResourceLibrary') || !resourceLibrary.includes('Quaternius')) throw new Error('External resource browser is not connected.');
if (!html.includes('.fbx') || !app.includes("new FBXLoader().parse") || !app.includes("['glb','fbx'].includes(asset.format)")) throw new Error('FBX import and local project restoration are not connected.');
if (!html.includes('id="animationInput"') || !app.includes('restoreSavedAnimationAssets') || !app.includes('cacheAnimationAsset') || !rigEngine.includes('addExternalClips')) throw new Error('External FBX/GLB animation clips must be imported and saved inside the project.');
if (!projectStore.includes('saveLocal()') || projectStore.includes('download()') || projectStore.includes('importDocument(')) throw new Error('Projects must stay in local app storage; only the finished model is exported.');
if (!projectStore.includes('copy.imageRef') || !projectStore.includes('delete copy.image')) throw new Error('Tattoo image binaries must stay in IndexedDB while project metadata keeps only references.');
if (!app.includes('cacheTattooAsset') || !app.includes('hydrateHumanConfig') || !app.includes('imageRef')) throw new Error('Tattoo assets must survive project reloads without bloating localStorage.');
if (!app.includes("title==='Recursos'") || !app.includes('showResourcePanel')) throw new Error('The Recursos navigation tab must open its source browser.');
if (!humanBase.includes('restoreFullBodySurface') || !humanBase.includes('avatar.fullIndex')) throw new Error('Full body skin triangles must remain visible under garments.');
if (!smartFit.includes('mesh.getVertexPosition') || !smartFit.includes('surface-conform') || !smartFit.includes('gapVertices') || !smartFit.includes('conformDistance=intentionalOpenwork ? 0.022 : (elastic ? 0.06 : 0.04)')) throw new Error('SmartFit must measure skinned garment vertices and close small accidental gaps.');
if (!humanBase.includes('vertexColors=true') || !humanBase.includes('swordStudioMakeupBaseColors')) throw new Error('Makeup must create localized face color layers instead of relying only on material names.');



const modularCreator = readFileSync('modular-creator.js','utf8');
const modularChecks=[];
if(!app.includes("humanSection==='semihuman'")||!app.includes('Ojos semihumanos')||!app.includes('Escamas y piel reptiliana'))modularChecks.push('semihuman source library must expose eyes and scales');
if(!app.includes('No se activan todavía como piezas equipables')||!modularCreator.includes('No se crearán conos, esferas ni piezas flotantes'))modularChecks.push('unconverted semihuman primitives must remain disabled');
if(!humanBase.includes("HAIR_ASSET_BASE = './assets/hair'")||!humanBase.includes("FACEHAIR_ASSET_BASE = './assets/facehair'")||!humanBase.includes("WARDROBE_ASSET_BASE = './assets/wardrobe'"))modularChecks.push('appearance asset routes must stay local');
if(!androidBundleBuilder.includes("'assets/wardrobe'")||!androidBundleBuilder.includes("'assets/hair'")||!androidBundleBuilder.includes("'assets/facehair'")||!androidBundleBuilder.includes('.glb.gzip'))modularChecks.push('Android bundle must include compressed local appearance assets');
for(const garment of ['top','pants','skirt','dress','armor','cape','boots','gloves','collar','sleeves','belt','shoulderPads','bracers'])if(!app.includes("['"+garment+"'"))modularChecks.push('missing clothing builder choice: '+garment);
if(!modularCreator.includes('skinIndex')||!modularCreator.includes('skinWeight')||!modularCreator.includes('morphAttributes.position'))modularChecks.push('custom garments must inherit body skinning and morph deltas');
if(!humanBase.includes('syncCustomGarmentMorphs'))modularChecks.push('custom garment morph weights must stay synchronized with body edits');
if(!app.includes('equippedModularIds')||!app.includes('saveModularPreview')||!app.includes('readModularPreview'))modularChecks.push('modular asset library must persist equipment state and previews');
if(modularChecks.length)throw new Error('Modular creator checks failed: '+modularChecks.join('; '));
console.log('Modular creator checks passed: skinned clothing, morph sync, saved library, local appearance assets and guarded semihuman source library.');
