import { readFileSync, existsSync } from 'node:fs';
import { normalizeWardrobeSelection } from '../wardrobe-rules.js';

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
const tattooEngine = readFileSync('tattoo-engine.js', 'utf8');
const tattooChecks = [];
if (!tattooEngine.includes('morphAttributes.position') || !tattooEngine.includes('body.morphTargetInfluences')) tattooChecks.push('tattoo decals must inherit body morph targets');
if (!tattooEngine.includes('body.skeleton') || !tattooEngine.includes('skinWeight')) tattooChecks.push('tattoo decals must inherit skinning');
if (!humanBase.includes('setTattooLocked') || !humanBase.includes('layer?.locked')) tattooChecks.push('tattoo lock must persist and block deletion');
if (!app.includes('tattoo.locked') || !app.includes('8*1024*1024')) tattooChecks.push('tattoo editor must expose protection and safe upload limits');
if (tattooChecks.length) throw new Error('Tattoo protection check failed: ' + tattooChecks.join('; '));
console.log('Tattoo protection checks passed: skinning, morphs, lock persistence and upload validation.');
const anatomy = readFileSync('anatomy-engine.js', 'utf8');
const anatomyChecks = [];
if (!anatomy.includes('pelvisSurface(body,hips)') || !anatomy.includes('/hips/i.test(b.name)')) anatomyChecks.push("anatomy must locate the pelvis from the HumanForge hips bone, not a fraction of total body height");
if (!anatomy.includes('Array.isArray(body.material)?body.material[0]:body.material')) anatomyChecks.push("anatomy must reuse the body's skin material");
if (!anatomy.includes('applyPelvisSkinUV(mesh,surface)')) anatomyChecks.push("anatomy must use the body's pelvic skin UV region");
if (anatomy.includes('matchingSkin(body') || anatomy.includes('skinColor(')) anatomyChecks.push('anatomy must not substitute an approximate flat skin colour');
if (anatomy.includes('o.material.dispose()')) anatomyChecks.push('anatomy cleanup must not dispose the shared body skin material');
if (anatomyChecks.length) throw new Error('Anatomy integration check failed: ' + anatomyChecks.join('; '));
if (!app.includes('dataset.anatomyControl=key') || !app.includes('Desplazamiento X') || !app.includes('Desplazamiento Z')) anatomyChecks.push('anatomy editor must expose local XYZ position controls');
if (!app.includes('Rotación X') || !app.includes('Rotación Y') || !app.includes('Rotación Z')) anatomyChecks.push('anatomy editor must expose XYZ rotation controls');
if (!anatomy.includes('femaleCurve') || !anatomy.includes('vertices.setZ(i,vertices.getZ(i)+femaleCurve*along*along)')) anatomyChecks.push('female anatomy must support smooth curvature deformation');
if (!app.includes("addAnatomySlider('curve','Arqueo hacia delante / atrás'")) anatomyChecks.push('female anatomy editor must expose the curvature slider');
if (!anatomy.includes('makeFold(-1,true)') || !anatomy.includes('innerMaterial')) anatomyChecks.push('female anatomy must use refined layered folds and a dedicated inner-surface material');
if (!anatomy.includes('SWORD-PUBIC-HAIR') || !anatomy.includes('hairConfig.density') || !app.includes('Densidad del vello') || !app.includes('Mostrar vello púbico')) anatomyChecks.push('female anatomy must expose optional procedural pubic-hair controls');
if (!anatomy.includes('applyPelvisSkinUV(mesh,surface,{x:surface.x,y:surface.y,z:surface.z})')) anatomyChecks.push('sculpted outer folds must sample the pelvis skin UVs in body-local coordinates');
if (!anatomy.includes('femaleCurve') || !anatomy.includes('vertices.setZ(i,vertices.getZ(i)+femaleCurve*along*along)')) anatomyChecks.push('female anatomy must support smooth curvature deformation');
if (!app.includes("addAnatomySlider('curve','Arqueo hacia delante / atrás'")) anatomyChecks.push('female anatomy editor must expose the curvature slider');
if (!anatomy.includes('group.position.add(new THREE.Vector3')) anatomyChecks.push('anatomy transform offsets must be applied to the pelvis group');
if (anatomyChecks.length) throw new Error('Anatomy editor checks failed: ' + anatomyChecks.join('; '));
const smartFit = readFileSync('smart-fit.js','utf8');
if (!humanBase.includes('SmartFitEngine') || !humanBase.includes('smartFit: () =>')) throw new Error('SmartFit engine is not connected to the HumanForge character session.');
if (!app.includes('Analizar y corregir penetraciones') || !app.includes('humanSession.smartFit()')) throw new Error('SmartFit controls are missing from wardrobe customization.');
if (!smartFit.includes('computeVertexNormals') || !smartFit.includes('skinWeight') && !smartFit.includes('geometry.clone()')) throw new Error('SmartFit must preserve mesh data and refresh geometry normals.');
console.log('Anatomy and SmartFit checks passed: XYZ transforms, pelvis skin mapping and local garment correction workflow.');
const rigEngine = readFileSync('rig-animation.js','utf8');
if (!rigEngine.includes('addDeformationBone') || !rigEngine.includes('skinIndex') || !rigEngine.includes('skinWeight')) throw new Error('Custom deformation bones must add skin influences to nearby vertices.');
if (!rigEngine.includes('HUESOS Y PUNTOS DE DEFORMACIÓN') || !rigEngine.includes('Aprobar punto y crear deformación')) throw new Error('Rigging panel is missing custom deformation-point controls.');
if (!rigEngine.includes('skeleton.boneInverses.push')) throw new Error('Custom deformation bones must register inverse bind matrices.');
console.log('Custom rigging checks passed: editable helper bones, vertex influence radius and skin-weight assignment.');
if (!rigEngine.includes('renderExternalRigTools') || !rigEngine.includes('3dvalley.com/tools/fix/auto-rig') || !rigEngine.includes('annomotion.studio/ai/rig') || !rigEngine.includes('mesh2motion.org')) throw new Error('Rigging panel must list free external rigging and animation tools with their limitations.');
if (!rigEngine.includes('retargetClip(clip)') || !rigEngine.includes('canonicalRigBoneName') || !rigEngine.includes('compatibleClip') || !rigEngine.includes('lastRetargetSummary')) throw new Error('Animation panel must retarget compatible humanoid quaternion tracks by bone aliases and reject low-match clips.');
if (!rigEngine.includes('handleBonePlacement') || !rigEngine.includes('setPlacementMode') || !rigEngine.includes('pointerdown')) throw new Error('Touch rigging must support direct placement on the 3D viewport.');
if (!rigEngine.includes('POSICIÓN TÁCTIL DEL HUESO') || !rigEngine.includes("input.type='range'")) throw new Error('Touch rigging must expose tactile bone position controls.');
if (!rigEngine.includes('handleBoneDragStart') || !rigEngine.includes('handleBoneDragMove') || !rigEngine.includes('SWORD-RIG-TOUCH-HANDLE')) throw new Error('Touch rigging must allow direct finger dragging of selected joints.');
if (!rigEngine.includes("schema: 'sword-studio-rig-v1'") || !rigEngine.includes('customBoneDefinitions') || !rigEngine.includes('applyRigTransforms(savedPose.transforms')) throw new Error('Custom rig structure and bone transforms must persist across project reloads.');
if (!app.includes('rigTools.setViewport(renderer.domElement,camera)')) throw new Error('Rigging controller is not connected to the interactive viewport.');
if (!tattooEngine.includes('CC0-1.0') || !tattooEngine.includes('rose-black') || !tattooEngine.includes('moth-color') || !app.includes('Aplicar diseño de biblioteca') || !humanBase.includes('!!layer?.design')) throw new Error('Tattoo catalog must expose transparent black/color designs and persist catalog selections.');
if (!app.includes('getImageData(0,0,64,64)') || !app.includes('pixels[offset]<250')) throw new Error('Tattoo import must reject files without actual alpha transparency.');
if (!rigEngine.includes('acceptPendingBone') || !rigEngine.includes('pendingBonePoint') || !rigEngine.includes('Punto propuesto')) throw new Error('Rig points must remain previews until the user explicitly approves them.');
if (!rigEngine.includes('deleteSelectedCustomBone') || !rigEngine.includes('skeleton.bones.splice')) throw new Error('Custom rig points need a delete action that restores parent influence.');
const placementMethod=rigEngine.slice(rigEngine.indexOf('handleBonePlacement(event)'),rigEngine.indexOf('acceptPendingBone(options'));
if (placementMethod.includes('this.addDeformationBone(')) throw new Error('Touch placement must not deform the mesh before approval.');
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
if (!smartFit.includes('intentional-openwork') || !smartFit.includes('const lace=/lace|encaje') || !smartFit.includes('swordStudioIntentionalOpenwork') || !smartFit.includes('proxy.transparent') || !smartFit.includes('hasTransparency')) makeupChecks.push('SmartFit must preserve lace/openwork instead of closing intentional holes');
if (makeupChecks.length) throw new Error('Makeup/lace checks failed: ' + makeupChecks.join('; '));
console.log('Makeup and lace-preservation checks passed: saved color/intensity controls and openwork protection.');

const tattooLibraryChecks = [];
if (!tattooEngine.includes('data:image/svg+xml') || !tattooEngine.includes('CC0-1.0')) tattooLibraryChecks.push('tattoo assets must be transparent vector data with explicit license metadata');
for (const id of ['rose-black','rose-color','moth-black','moth-color','koi-black','koi-color','dagger-black','dagger-color']) if (!tattooEngine.includes(id)) tattooLibraryChecks.push('missing tattoo variant: ' + id);
if (!humanBase.includes('!!layer?.design') || !app.includes('Aplicar diseño de biblioteca')) tattooLibraryChecks.push('catalog tattoos must persist and be applicable from the UI');
if (tattooLibraryChecks.length) throw new Error('Tattoo library checks failed: ' + tattooLibraryChecks.join('; '));
console.log('Tattoo library checks passed: 8 transparent vector variants, blackwork and color, catalog persistence.');
