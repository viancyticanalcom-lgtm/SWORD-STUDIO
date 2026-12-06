import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [builtAssets, output] = process.argv.slice(2);
if (!builtAssets || !output) throw new Error('Usage: node tools/extract-wardrobe-overlay.mjs <built-assets> <output>');
const manifest = JSON.parse(readFileSync(path.join(builtAssets, 'manifest.json'), 'utf8'));
const categories = {
  "culturalibre_doc_ock_glasses": "glasses",
  "ews_3d_glasses": "glasses",
  "frankyaye_glasses_library_male": "glasses",
  "kwnet_at_optical_glasses": "glasses",
  "spamrakuen_sagerfrogs_glasses_01": "glasses",
  "spamrakuen_sagerfrogs_glasses_02": "glasses",
  "spamrakuen_sagerfrogs_glasses_03": "glasses",
  "spamrakuen_sagerfrogs_glasses_04": "glasses",
  "spamrakuen_tbm_glasses_frames_01": "glasses",
  "toigo_round_glasses_leopard": "glasses",
  "aethelraed_unraed_cloche_hat": "hats",
  "grinsegold_uncle_joshis_hat": "hats",
  "joepal_xmas_cap": "hats",
  "jujube_bag_on_head": "hats",
  "jujube_newsboy_cap": "hats",
  "toigo_maga_hat": "hats",
  "culturalibre_hero-heroine_gloves_1": "gloves",
  "culturalibre_hero-heroine_gloves_2": "gloves",
  "culturalibre_hero-heroine_gloves_3": "gloves",
  "culturalibre_hero-heroine_gloves_4": "gloves",
  "culturalibre_hero-heroine_gloves_5": "gloves",
  "learning_mma_fighting_gloves": "gloves",
  "toigo_gloves_long": "gloves",
  "toigo_gloves_medium": "gloves",
  "toigo_gloves_short": "gloves",
  "cortu_cargo_pants": "pants",
  "cortu_jeans_shorts": "pants",
  "toigo_harem_pants": "pants",
  "toigo_wool_pants": "pants",
  "elvs_crude_t-shirt_male": "tops",
  "joepal_crude_t-shirt_female": "tops",
  "namuhekam_male_polo_shirt": "tops",
  "skalldyrssuppe_tube_top_funky_colors": "tops",
  "toigo_basic_tucked_t-shirt": "tops",
  "toigo_bodice-style_top": "tops",
  "toigo_camisole_top": "tops",
  "toigo_fisherman_sweater": "tops",
  "toigo_keyhole_tank_top": "tops",
  "toigo_turtleneck_halter_top": "tops",
  "frankyaye_mini_skirt_01": "skirts",
  "frankyaye_mini_skirt_02": "skirts",
  "toigo_long_full_skirt": "skirts",
  "toigo_skirt_with_lace_ruffle": "skirts",
  "toigo_tiered_mini_skirt": "skirts",
  "toigo_tiered_skirt": "skirts",
  "aethelraed_flapper_dress": "dresses",
  "mindfront_kimono": "dresses",
  "toigo_bodice_dress_with_lace_ruffle_skirt": "dresses",
  "toigo_camisole_dress_with_full_skirt": "dresses",
  "toigo_cut_out_dress": "dresses",
  "toigo_dress_with_tiered_skirt": "dresses",
  "toigo_halter_dress_knee_length": "dresses",
  "toigo_halter_dress_midi": "dresses",
  "toigo_halter_dress_with_fluted_skirt": "dresses",
  "toigo_keyhole_neck_dress": "dresses",
  "toigo_shift_dress": "dresses",
  "toigo_strapless_ruffle_top_dress": "dresses",
  "wdg_mycenaean_tunic": "dresses",
  "cortu_floppy_overknee_shoes": "shoes",
  "cortu_t-bar": "shoes",
  "culturalibre_hero_boots_1": "shoes",
  "culturalibre_hero_boots_2": "shoes",
  "culturalibre_hero_boots_3": "shoes",
  "culturalibre_hero_boots_4": "shoes",
  "culturalibre_hero_boots_5": "shoes",
  "culturalibre_heroine_boots_1": "shoes",
  "culturalibre_heroine_boots_2": "shoes",
  "culturalibre_heroine_boots_3": "shoes",
  "culturalibre_heroine_boots_4": "shoes",
  "culturalibre_male_boots": "shoes",
  "grinsegold_female_pirate_boots": "shoes",
  "scailman_gogo_platform_boots": "shoes",
  "scailman_semitransparent_water_boots": "shoes",
  "toigo_ankle_boots_female": "shoes",
  "toigo_ankle_boots_male": "shoes",
  "toigo_ballet_flats": "shoes",
  "toigo_ballet_flats_with_bows": "shoes",
  "toigo_ballet_flats_with_flowers": "shoes",
  "toigo_flats": "shoes",
  "toigo_mj_cloth_shoes": "shoes",
  "toigo_stiletto_booties": "shoes"
};
const ids = Object.keys(categories);
const selected = manifest.proxies.filter(proxy => proxy.kind === 'clothes' && ids.includes(proxy.id));
const missing = ids.filter(id => !selected.some(proxy => proxy.id === id));
if (missing.length) throw new Error('HumanForge did not build these wardrobe proxies: ' + missing.join(', '));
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
const labelFor = id => id.replace(/[_-]+/g, ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase());
const proxies = selected.map(proxy => {
  const item = { ...proxy, category: categories[proxy.id], label: labelFor(proxy.id), assetLicense: 'CC0-1.0' };
  for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
    if (!item[key]) continue;
    copyAsset(item[key]);
    item[key] = 'wardrobe/' + item[key];
  }
  return item;
});
writeFileSync(path.join(output, 'manifest.json'), JSON.stringify({
  format: 'sword-wardrobe-overlay',
  version: 1,
  source: 'Selected MakeHuman Community CC0 asset packs',
  license: 'CC0-1.0',
  proxies,
}, null, 2) + '\n');
writeFileSync(path.join(output, 'LICENSE.txt'),
  'Selected MakeHuman Community clothing, footwear and accessories. CC0 1.0 Universal. ' +
  'Individual asset authors and pack sources are recorded in manifest.json.\n');
console.log('Extracted ' + proxies.length + ' CC0 wardrobe proxies and ' + copied.size + ' generated files.');
