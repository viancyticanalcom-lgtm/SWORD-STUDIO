import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
if (!root) throw new Error('Pass the checked-out HumanForge repository path.');
const file = path.join(root, 'tools/extra-assets.json');
const data = JSON.parse(readFileSync(file, 'utf8'));
data.packs ??= {};
data.packs.bodyparts04 = { url: 'https://files.makehumancommunity.org/asset_packs/bodyparts04/bodyparts04_cc0.zip', license: 'CC0-1.0' };
data.packs.underwear01 = { url: 'https://files.makehumancommunity.org/asset_packs/underwear01/underwear01_cc0.zip', license: 'CC0-1.0' };
data.packs.underwear02 = { url: 'https://files.makehumancommunity.org/asset_packs/underwear02/underwear02_cc-by.zip', license: 'CC-BY-4.0' };
data.packs.underwear03 = { url: 'https://files.makehumancommunity.org/asset_packs/underwear03/underwear03_cc-by.zip', license: 'CC-BY-4.0' };
data.packs.jewelry01 = { url: 'https://files.makehumancommunity.org/asset_packs/jewelry01/jewelry01_cc0.zip', license: 'CC0-1.0' };
data.packs.jewelry02 = { url: 'https://files.makehumancommunity.org/asset_packs/jewelry02/jewelry02_cc-by.zip', license: 'CC-BY-4.0' };
data.packs.suits05 = { url: 'https://files.makehumancommunity.org/asset_packs/suits05/suits05_cc0.zip', license: 'CC0-1.0' };
data.packs.pants02 = { url: 'https://files.makehumancommunity.org/asset_packs/pants02/pants02_cc-by.zip', license: 'CC-BY-4.0' };
data.packs.pants03 = { url: 'https://files.makehumancommunity.org/asset_packs/pants03/pants03_cc-by.zip', license: 'CC-BY-4.0' };
data.packs.shirts02 = { url: 'https://files.makehumancommunity.org/asset_packs/shirts02/shirts02_cc-by.zip', license: 'CC-BY-4.0' };
data.packs.shirts03 = { url: 'https://files.makehumancommunity.org/asset_packs/shirts03/shirts03_cc-by.zip', license: 'CC-BY-4.0' };
data.packs.shoes02 = { url: 'https://files.makehumancommunity.org/asset_packs/shoes02/shoes02_cc-by.zip', license: 'CC-BY-4.0' };
data.packs.shoes03 = { url: 'https://files.makehumancommunity.org/asset_packs/shoes03/shoes03_cc-by.zip', license: 'CC-BY-4.0' };
data.packs.underwear04 = { url: 'https://files.makehumancommunity.org/asset_packs/underwear04/underwear04_cc0.zip', license: 'CC0-1.0' };
const items = {
  "elvs_bow_bottom_panty": ["underwear02", "Elvaerwyn", "underwearBottom"],
  "elvs_bow_front_bra": ["underwear02", "Elvaerwyn", "underwearTop"],
  "elvs_crude_bootyshorts": ["underwear02", "Elvaerwyn", "underwearBottom"],
  "elvs_lace_panty": ["underwear02", "Elvaerwyn", "underwearBottom"],
  "jaldmic_stockings": ["underwear02", "JALdMIC", "stockings"],
  "mindfront_bikini_01": ["underwear02", "Mindfront", "underwearTop"],
  "punkduck_babydoll": ["underwear02", "punkduck", "dresses"],
  "punkduck_bandeau_bikini_bra": ["underwear02", "punkduck", "underwearTop"],
  "punkduck_bandeau_bikini_slip": ["underwear02", "punkduck", "underwearBottom"],
  "punkduck_bandeau_bra": ["underwear02", "punkduck", "underwearTop"],
  "punkduck_bikini02_bra": ["underwear02", "punkduck", "underwearTop"],
  "punkduck_bikini02_slip": ["underwear02", "punkduck", "underwearBottom"],
  "punkduck_brazilian_bikini_bra": ["underwear02", "punkduck", "underwearTop"],
  "punkduck_brazilian_bikini_slip": ["underwear02", "punkduck", "underwearBottom"],
  "punkduck_french_lingerie_bra": ["underwear02", "punkduck", "underwearTop"],
  "punkduck_french_lingerie_mini_briefs": ["underwear02", "punkduck", "underwearBottom"],
  "punkduck_french_lingerie_stockings": ["underwear02", "punkduck", "stockings"],
  "punkduck_french_lingerie_suspender_belt": ["underwear02", "punkduck", "garters"],
  "punkduck_french_lingerie_thong": ["underwear02", "punkduck", "underwearBottom"],
  "punkduck_frill_bikini_bottom": ["underwear02", "punkduck", "underwearBottom"],
  "punkduck_frill_bikini_top": ["underwear02", "punkduck", "underwearTop"],
  "punkduck_sport_bra": ["underwear02", "punkduck", "underwearTop"],
  "punkduck_sport_briefs": ["underwear02", "punkduck", "underwearBottom"],
  "punkduck_string_2": ["underwear02", "punkduck", "underwearBottom"],
  "punkduck_string_4": ["underwear02", "punkduck", "underwearBottom"],
  "punkduck_string_5": ["underwear02", "punkduck", "underwearBottom"],
  "punkduck_teddy_erotic_lingerie": ["underwear02", "punkduck", "underwearTop"],
  "punkduck_transparent_bra": ["underwear02", "punkduck", "underwearTop"],
  "elvs_all_tied_up_bikini": ["underwear03", "Elvaerwyn", "underwearTop"],
  "elvs_bandeau_swimwear_top_1": ["underwear03", "Elvaerwyn", "underwearTop"],
  "elvs_camisole1": ["underwear03", "Elvaerwyn", "underwearTop"],
  "elvs_swimwear_micro_shorts": ["underwear03", "Elvaerwyn", "underwearBottom"],
  "elvs_vintage_swimwear1_50s_strapless": ["underwear03", "Elvaerwyn", "underwearTop"],
  "joepal_plain_bra": ["underwear03", "Joel Palmius", "underwearTop"],
  "mindfront_f_one-piece_swimsuit_01": ["underwear03", "Mindfront", "dresses"],
  "punkduck_female_strapless_bodysuit": ["underwear03", "punkduck", "dresses"],
  "punkduck_halterneck_romper": ["underwear03", "punkduck", "dresses"],
  "punkduck_one_piece_bikini01": ["underwear03", "punkduck", "dresses"],
  "punkduck_shapewear": ["underwear03", "punkduck", "underwearTop"],
  "grinsegold_fingernails_female_natural": [
    "bodyparts04",
    "grinsegold"
  ],
  "mindfront_nails_01_short": [
    "bodyparts04",
    "Mindfront"
  ],
  "mindfront_nails_02_medium": [
    "bodyparts04",
    "Mindfront"
  ],
  "mindfront_nails_03_long": [
    "bodyparts04",
    "Mindfront"
  ],
  "mindfront_nails_toes_01": [
    "bodyparts04",
    "Mindfront"
  ],
  "toigo_long_fingernails_blue_butterfly": [
    "bodyparts04",
    "MargaretToigo"
  ],
  "wolgade_female_fingernails": [
    "bodyparts04",
    "wolgade"
  ],
  "wolgade_female_panties_01": [
    "underwear01",
    "wolgade"
  ],
  "wolgade_female_top_01": [
    "underwear01",
    "wolgade"
  ],
  "culturalibre_doc_ock_glasses": [
    "glasses01",
    "culturalibre",
    "glasses"
  ],
  "ews_3d_glasses": [
    "glasses01",
    "EWS",
    "glasses"
  ],
  "frankyaye_glasses_library_male": [
    "glasses01",
    "frankyaye",
    "glasses"
  ],
  "kwnet_at_optical_glasses": [
    "glasses01",
    "kwnet_at",
    "glasses"
  ],
  "spamrakuen_sagerfrogs_glasses_01": [
    "glasses01",
    "spamrakuen",
    "glasses"
  ],
  "spamrakuen_sagerfrogs_glasses_02": [
    "glasses01",
    "spamrakuen",
    "glasses"
  ],
  "spamrakuen_sagerfrogs_glasses_03": [
    "glasses01",
    "spamrakuen",
    "glasses"
  ],
  "spamrakuen_sagerfrogs_glasses_04": [
    "glasses01",
    "spamrakuen",
    "glasses"
  ],
  "spamrakuen_tbm_glasses_frames_01": [
    "glasses01",
    "spamrakuen",
    "glasses"
  ],
  "toigo_round_glasses_leopard": [
    "glasses01",
    "MargaretToigo",
    "glasses"
  ],
  "aethelraed_unraed_cloche_hat": [
    "hats01",
    "Aethelraed_Unraed",
    "hats"
  ],
  "grinsegold_uncle_joshis_hat": [
    "hats01",
    "grinsegold",
    "hats"
  ],
  "joepal_xmas_cap": [
    "hats01",
    "Joel Palmius",
    "hats"
  ],
  "jujube_bag_on_head": [
    "hats01",
    "jujube",
    "hats"
  ],
  "jujube_newsboy_cap": [
    "hats01",
    "jujube",
    "hats"
  ],
  "toigo_maga_hat": [
    "hats01",
    "MargaretToigo",
    "hats"
  ],
  "culturalibre_hero-heroine_gloves_1": [
    "gloves01",
    "culturalibre",
    "gloves"
  ],
  "culturalibre_hero-heroine_gloves_2": [
    "gloves01",
    "culturalibre",
    "gloves"
  ],
  "culturalibre_hero-heroine_gloves_3": [
    "gloves01",
    "culturalibre",
    "gloves"
  ],
  "culturalibre_hero-heroine_gloves_4": [
    "gloves01",
    "culturalibre",
    "gloves"
  ],
  "culturalibre_hero-heroine_gloves_5": [
    "gloves01",
    "culturalibre",
    "gloves"
  ],
  "learning_mma_fighting_gloves": [
    "gloves01",
    "learning",
    "gloves"
  ],
  "toigo_gloves_long": [
    "gloves01",
    "MargaretToigo",
    "gloves"
  ],
  "toigo_gloves_medium": [
    "gloves01",
    "MargaretToigo",
    "gloves"
  ],
  "toigo_gloves_short": [
    "gloves01",
    "MargaretToigo",
    "gloves"
  ],
  "cortu_cargo_pants": [
    "pants01",
    "Cortu",
    "pants"
  ],
  "cortu_jeans_shorts": [
    "pants01",
    "Cortu",
    "pants"
  ],
  "toigo_harem_pants": [
    "pants01",
    "MargaretToigo",
    "pants"
  ],
  "toigo_wool_pants": [
    "pants01",
    "MargaretToigo",
    "pants"
  ],
  "elvs_crude_t-shirt_male": [
    "shirts01",
    "Elvaerwyn",
    "tops"
  ],
  "joepal_crude_t-shirt_female": [
    "shirts01",
    "Joel Palmius",
    "tops"
  ],
  "namuhekam_male_polo_shirt": [
    "shirts01",
    "namuhekam",
    "tops"
  ],
  "skalldyrssuppe_tube_top_funky_colors": [
    "shirts01",
    "skalldyrssuppe",
    "tops"
  ],
  "toigo_basic_tucked_t-shirt": [
    "shirts01",
    "MargaretToigo",
    "tops"
  ],
  "toigo_bodice-style_top": [
    "shirts01",
    "MargaretToigo",
    "corsets"
  ],
  "toigo_camisole_top": [
    "shirts01",
    "MargaretToigo",
    "tops"
  ],
  "toigo_fisherman_sweater": [
    "shirts01",
    "MargaretToigo",
    "tops"
  ],
  "toigo_keyhole_tank_top": [
    "shirts01",
    "MargaretToigo",
    "tops"
  ],
  "toigo_turtleneck_halter_top": [
    "shirts01",
    "MargaretToigo",
    "tops"
  ],
  "frankyaye_mini_skirt_01": [
    "skirts01",
    "frankyaye",
    "skirts"
  ],
  "frankyaye_mini_skirt_02": [
    "skirts01",
    "frankyaye",
    "skirts"
  ],
  "toigo_long_full_skirt": [
    "skirts01",
    "MargaretToigo",
    "skirts"
  ],
  "toigo_skirt_with_lace_ruffle": [
    "skirts01",
    "MargaretToigo",
    "skirts"
  ],
  "toigo_tiered_mini_skirt": [
    "skirts01",
    "MargaretToigo",
    "skirts"
  ],
  "toigo_tiered_skirt": [
    "skirts01",
    "MargaretToigo",
    "skirts"
  ],
  "aethelraed_flapper_dress": [
    "dress01",
    "Aethelraed_Unraed",
    "dresses"
  ],
  "mindfront_kimono": [
    "dress01",
    "Mindfront",
    "dresses"
  ],
  "toigo_bodice_dress_with_lace_ruffle_skirt": [
    "dress01",
    "MargaretToigo",
    "dresses"
  ],
  "toigo_camisole_dress_with_full_skirt": [
    "dress01",
    "MargaretToigo",
    "dresses"
  ],
  "toigo_cut_out_dress": [
    "dress01",
    "MargaretToigo",
    "dresses"
  ],
  "toigo_dress_with_tiered_skirt": [
    "dress01",
    "MargaretToigo",
    "dresses"
  ],
  "toigo_halter_dress_knee_length": [
    "dress01",
    "MargaretToigo",
    "dresses"
  ],
  "toigo_halter_dress_midi": [
    "dress01",
    "MargaretToigo",
    "dresses"
  ],
  "toigo_halter_dress_with_fluted_skirt": [
    "dress01",
    "MargaretToigo",
    "dresses"
  ],
  "toigo_keyhole_neck_dress": [
    "dress01",
    "MargaretToigo",
    "dresses"
  ],
  "toigo_shift_dress": [
    "dress01",
    "MargaretToigo",
    "dresses"
  ],
  "toigo_strapless_ruffle_top_dress": [
    "dress01",
    "MargaretToigo",
    "dresses"
  ],
  "wdg_mycenaean_tunic": [
    "dress01",
    "WDG",
    "dresses"
  ],
  "cortu_floppy_overknee_shoes": [
    "shoes01",
    "Cortu",
    "shoes"
  ],
  "cortu_t-bar": [
    "shoes01",
    "Cortu",
    "shoes"
  ],
  "culturalibre_hero_boots_1": [
    "shoes01",
    "culturalibre",
    "shoes"
  ],
  "culturalibre_hero_boots_2": [
    "shoes01",
    "culturalibre",
    "shoes"
  ],
  "culturalibre_hero_boots_3": [
    "shoes01",
    "culturalibre",
    "shoes"
  ],
  "culturalibre_hero_boots_4": [
    "shoes01",
    "culturalibre",
    "shoes"
  ],
  "culturalibre_hero_boots_5": [
    "shoes01",
    "culturalibre",
    "shoes"
  ],
  "culturalibre_heroine_boots_1": [
    "shoes01",
    "culturalibre",
    "shoes"
  ],
  "culturalibre_heroine_boots_2": [
    "shoes01",
    "culturalibre",
    "shoes"
  ],
  "culturalibre_heroine_boots_3": [
    "shoes01",
    "culturalibre",
    "shoes"
  ],
  "culturalibre_heroine_boots_4": [
    "shoes01",
    "culturalibre",
    "shoes"
  ],
  "culturalibre_male_boots": [
    "shoes01",
    "culturalibre",
    "shoes"
  ],
  "grinsegold_female_pirate_boots": [
    "shoes01",
    "grinsegold",
    "shoes"
  ],
  "scailman_gogo_platform_boots": [
    "shoes01",
    "scailman",
    "shoes"
  ],
  "scailman_semitransparent_water_boots": [
    "shoes01",
    "scailman",
    "shoes"
  ],
  "toigo_ankle_boots_female": [
    "shoes01",
    "MargaretToigo",
    "shoes"
  ],
  "toigo_ankle_boots_male": [
    "shoes01",
    "MargaretToigo",
    "shoes"
  ],
  "toigo_ballet_flats": [
    "shoes01",
    "MargaretToigo",
    "shoes"
  ],
  "toigo_ballet_flats_with_bows": [
    "shoes01",
    "MargaretToigo",
    "shoes"
  ],
  "toigo_ballet_flats_with_flowers": [
    "shoes01",
    "MargaretToigo",
    "shoes"
  ],
  "toigo_flats": [
    "shoes01",
    "MargaretToigo",
    "shoes"
  ],
  "toigo_mj_cloth_shoes": [
    "shoes01",
    "MargaretToigo",
    "shoes"
  ],
  "toigo_stiletto_booties": [
    "shoes01",
    "MargaretToigo",
    "shoes"
  ],
  "culturalibre_heroine_suit_1": ["suits05", "culturalibre", "CC0-1.0", "dresses"],
  "culturalibre_heroine_suit_3": ["suits05", "culturalibre", "CC0-1.0", "dresses"],
  "culturalibre_heroine_suit_4": ["suits05", "culturalibre", "CC0-1.0", "dresses"],
  "culturalibre_hero_gem": ["jewelry01", "culturalibre", "CC0-1.0", "jewelry"],
  "culturalibre_heroine_lightning_earrings": ["jewelry01", "culturalibre", "CC0-1.0", "jewelry"],
  "ews_hoop_earrings": ["jewelry01", "EWS", "CC0-1.0", "jewelry"],
  "ews_industrial_piercing_left_ear_": ["jewelry01", "EWS", "CC0-1.0", "jewelry"],
  "ews_industrial_piercing_right_ear_": ["jewelry01", "EWS", "CC0-1.0", "jewelry"],
  "ews_septum_ring": ["jewelry01", "EWS", "CC0-1.0", "jewelry"],
  "joachip_ring_1": ["jewelry01", "joachip", "CC0-1.0", "jewelry"],
  "learning_slave_collar_chain": ["jewelry01", "learning", "CC0-1.0", "jewelry"],
  "punkduck_lace-choker": ["jewelry01", "punkduck", "CC0-1.0", "jewelry"],
  "toigo_diamond_ring_and_wedding_band": ["jewelry01", "MargaretToigo", "CC0-1.0", "jewelry"],
  "toigo_pearl_earrings": ["jewelry01", "MargaretToigo", "CC0-1.0", "jewelry"],
  "toigo_pearl_necklace": ["jewelry01", "MargaretToigo", "CC0-1.0", "jewelry"],
  "toigo_wedding_ring": ["jewelry01", "MargaretToigo", "CC0-1.0", "jewelry"],
  "wolgade_diamond_ring_01": ["jewelry01", "wolgade", "CC0-1.0", "jewelry"],
  "culturalibre_cl_spiral_bracelets": ["jewelry02", "culturalibre", "CC-BY-4.0", "jewelry"],
  "culturalibre_leather_bracelet": ["jewelry02", "culturalibre", "CC-BY-4.0", "jewelry"],
  "elvs_bangle_bracelet1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_bracelet_pearls-l1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_braided_anklet1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_candy_cane_necklace": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_chunky_chain_anklet": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_chunky_chain~heart_necklace": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_circle_chain_anklet1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_double_hoops": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_f_earring_array1_l": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_goth_statement_necklace1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_heart_belly_jewel": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_interlocking_rings_anklet1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_m_facial_jewel_array1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_multi_bangle_bracelet1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_navel_ring_heartfob": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_pearl_anklet_1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_pumpkin_hallows_earrings1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_stars_belly_circlet": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "elvs_twisty_hoops1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0", "jewelry"],
  "jaldmic_ankh_collar": ["jewelry02", "JALdMIC", "CC-BY-4.0", "jewelry"],
  "jaldmic_no_heart_enchanted_gemstone": ["jewelry02", "JALdMIC", "CC-BY-4.0", "jewelry"],
  "punkduck_bracelet_infinity_love": ["jewelry02", "punkduck", "CC-BY-4.0", "jewelry"],
  "punkduck_brass_circlet_crown": ["jewelry02", "punkduck", "CC-BY-4.0", "jewelry"],
  "punkduck_makehuman_medal": ["jewelry02", "punkduck", "CC-BY-4.0", "jewelry"],
  "punkduck_necklace_native_american_fashion_": ["jewelry02", "punkduck", "CC-BY-4.0", "jewelry"],
  "punkduck_pearl-chain_earrings": ["jewelry02", "punkduck", "CC-BY-4.0", "jewelry"],
  "punkduck_spike_collar": ["jewelry02", "punkduck", "CC-BY-4.0", "jewelry"],
  "punkduck_twisted_pearl_necklace": ["jewelry02", "punkduck", "CC-BY-4.0", "jewelry"],
  "wojackowl_belly_piercing": ["jewelry02", "WojackOWL", "CC-BY-4.0", "jewelry"]
,
  "elvs_hooded_sweat_jacket1": ["shirts02", "Elvaerwyn", "CC-BY-4.0", "tops"],
  "elvs_male_boho_top1": ["shirts02", "Elvaerwyn", "CC-BY-4.0", "tops"],
  "elvs_male_shirt_tie_tucked1": ["shirts02", "Elvaerwyn", "CC-BY-4.0", "tops"],
  "elvs_male_shirt_untucked_bd1": ["shirts02", "Elvaerwyn", "CC-BY-4.0", "tops"],
  "ews_striped_shirt": ["shirts02", "EWS", "CC-BY-4.0", "tops"],
  "mindfront_cardigan_long_open_front": ["shirts02", "Mindfront", "CC-BY-4.0", "tops"],
  "mindfront_knitted_sweater_01": ["shirts02", "Mindfront", "CC-BY-4.0", "tops"],
  "mindfront_knitted_sweater_02": ["shirts02", "Mindfront", "CC-BY-4.0", "tops"],
  "punkduck_lace_up_blouse": ["shirts02", "punkduck", "CC-BY-4.0", "tops"],
  "punkduck_off-shoulder_long-sleeve_top": ["shirts02", "punkduck", "CC-BY-4.0", "tops"],
  "drednicolson_short-tail_camo_tee": ["shirts03", "DredNicolson", "CC-BY-4.0", "tops"],
  "elvs_ladies_tank1": ["shirts03", "Elvaerwyn", "CC-BY-4.0", "tops"],
  "elvs_lara_tank1": ["shirts03", "Elvaerwyn", "CC-BY-4.0", "tops"],
  "elvs_male_athletic_tank1": ["shirts03", "Elvaerwyn", "CC-BY-4.0", "tops"],
  "elvs_male_logo_tshirt1": ["shirts03", "Elvaerwyn", "CC-BY-4.0", "tops"],
  "elvs_male_muscle_shirt1": ["shirts03", "Elvaerwyn", "CC-BY-4.0", "tops"],
  "elvs_male_tankshirt1": ["shirts03", "Elvaerwyn", "CC-BY-4.0", "tops"],
  "mindfront_tank_top_01": ["shirts03", "Mindfront", "CC-BY-4.0", "tops"],
  "punkduck_high_neck_crop_top": ["shirts03", "punkduck", "CC-BY-4.0", "tops"],
  "punkduck_retro_top": ["shirts03", "punkduck", "CC-BY-4.0", "tops"],
  "punkduck_sleeveless_crop_top": ["shirts03", "punkduck", "CC-BY-4.0", "tops"],
  "punkduck_sleeveless_shirt": ["shirts03", "punkduck", "CC-BY-4.0", "tops"],
  "punkduck_spaghetti_strap_tank_top": ["shirts03", "punkduck", "CC-BY-4.0", "tops"],
  "punkduck_tube_top": ["shirts03", "punkduck", "CC-BY-4.0", "tops"],
  "punkduck_v_neck_top": ["shirts03", "punkduck", "CC-BY-4.0", "tops"],
  "elvs_jeans_bootcut": ["pants02", "Elvaerwyn", "CC-BY-4.0", "pants"],
  "elvs_jeans_straight_leg": ["pants02", "Elvaerwyn", "CC-BY-4.0", "pants"],
  "elvs_male_trouser": ["pants02", "Elvaerwyn", "CC-BY-4.0", "pants"],
  "elvs_male_trouser_with_chain": ["pants02", "Elvaerwyn", "CC-BY-4.0", "pants"],
  "mindfront_female_trousers_1": ["pants02", "Mindfront", "CC-BY-4.0", "pants"],
  "mindfront_male_trousers_1": ["pants02", "Mindfront", "CC-BY-4.0", "pants"],
  "mindfront_male_trousers_2": ["pants02", "Mindfront", "CC-BY-4.0", "pants"],
  "punkduck_female_tight_jeans": ["pants02", "punkduck", "CC-BY-4.0", "pants"],
  "punkduck_male_classic_jeans": ["pants02", "punkduck", "CC-BY-4.0", "pants"],
  "elvs_male_swim_shorts1": ["pants03", "Elvaerwyn", "CC-BY-4.0", "pants"],
  "elvs_male_trouser_short_1": ["pants03", "Elvaerwyn", "CC-BY-4.0", "pants"],
  "elvs_male_trouser_short_2": ["pants03", "Elvaerwyn", "CC-BY-4.0", "pants"],
  "elvs_retro_girly_shorts1": ["pants03", "Elvaerwyn", "CC-BY-4.0", "pants"],
  "mindfront_male_swimming_trunks_01": ["pants03", "Mindfront", "CC-BY-4.0", "pants"],
  "mindfront_male_swimming_trunks_02": ["pants03", "Mindfront", "CC-BY-4.0", "pants"],
  "mindfront_male_swimming_trunks_03": ["pants03", "Mindfront", "CC-BY-4.0", "pants"],
  "punkduck_female_short_jeans": ["pants03", "punkduck", "CC-BY-4.0", "pants"],
  "culturalibre_sneakers": ["shoes02", "culturalibre", "CC-BY-4.0", "shoes"],
  "dressupdoc_maryjane1": ["shoes02", "DressUpDoc", "CC-BY-4.0", "shoes"],
  "dressupdoc_sandals1": ["shoes02", "DressUpDoc", "CC-BY-4.0", "shoes"],
  "elvs_male_flip_flop_sandals1": ["shoes02", "Elvaerwyn", "CC-BY-4.0", "shoes"],
  "mindfront_shoes_oxford_female": ["shoes02", "Mindfront", "CC-BY-4.0", "shoes"],
  "mindfront_shoes_oxford_male": ["shoes02", "Mindfront", "CC-BY-4.0", "shoes"],
  "punkduck_comfortable_sneakers": ["shoes02", "punkduck", "CC-BY-4.0", "shoes"],
  "punkduck_running_shoes_01": ["shoes02", "punkduck", "CC-BY-4.0", "shoes"],
  "punkduck_tennis_shoes": ["shoes02", "punkduck", "CC-BY-4.0", "shoes"],
  "maciekg_leather_boots": ["shoes03", "MaciekG", "CC-BY-4.0", "shoes"],
  "madmanny_tight_leather_boots": ["shoes03", "madmanny", "CC-BY-4.0", "shoes"],
  "mindfront_shoes_biker_boots_female": ["shoes03", "Mindfront", "CC-BY-4.0", "shoes"],
  "mindfront_shoes_biker_boots_male": ["shoes03", "Mindfront", "CC-BY-4.0", "shoes"],
  "punkduck_female_half-boots": ["shoes03", "punkduck", "CC-BY-4.0", "shoes"],
  "punkduck_female_knee_boots": ["shoes03", "punkduck", "CC-BY-4.0", "shoes"],
  "punkduck_riding_boots": ["shoes03", "punkduck", "CC-BY-4.0", "shoes"],
  "punkduck_winter_boots": ["shoes03", "punkduck", "CC-BY-4.0", "shoes"],
  "scailman_low-heeled_boots": ["shoes03", "scailman", "CC-BY-4.0", "shoes"],
  "joepal_crude_high_socks": ["underwear04", "Joel Palmius", "CC0-1.0", "stockings"],
  "joepal_crude_low_socks": ["underwear04", "Joel Palmius", "CC0-1.0", "stockings"],
  "toigo_lace_frill_socks": ["underwear04", "MargaretToigo", "CC0-1.0", "stockings"],
  "toigo_leg_warmer_socks": ["underwear04", "MargaretToigo", "CC0-1.0", "stockings"],
  "elvs_crochet_baby_doll": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_double_handkerchief_halter_dress": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_frilled_party_dress": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_fringe_leather_dress": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_fringe_off_shoulder_dress": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_halter_dress_knee_length": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_halter_dress_mini": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_ladies_apron": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_sarong_cover_up": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_simple_60s_dress": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_simple_fashion_dress_1": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "elvs_simple_fashion_dress_2": ["dress02", "Elvaerwyn", "CC-BY-4.0", "dresses"],
  "callharvey3d_harvey_pskirt01": ["skirts02", "callharvey3d", "CC-BY-4.0", "skirts"],
  "elvs_asymmetrical_skirt": ["skirts02", "Elvaerwyn", "CC-BY-4.0", "skirts"],
  "elvs_gored_midi_skirt": ["skirts02", "Elvaerwyn", "CC-BY-4.0", "skirts"],
  "elvs_pencil_skirt": ["skirts02", "Elvaerwyn", "CC-BY-4.0", "skirts"],
  "elvs_pleated_plaid_mini_skirt": ["skirts02", "Elvaerwyn", "CC-BY-4.0", "skirts"],
  "mtknife_low_mini_skirt": ["skirts02", "MTKnife", "CC-BY-4.0", "skirts"],
  "mtknife_pleated_mini_skirt": ["skirts02", "MTKnife", "CC-BY-4.0", "skirts"],
  "punkduck_black_mini_skirt": ["skirts02", "punkduck", "CC-BY-4.0", "skirts"],
  "punkduck_jeans_skirt": ["skirts02", "punkduck", "CC-BY-4.0", "skirts"],
  "scsouza_mini_denin_skirt": ["skirts02", "scsouza", "CC-BY-4.0", "skirts"]
};
const sources = {
  "bodyparts04": "https://www.makehumancommunity.org/assets/assetpacks/bodyparts04.html",
  "underwear01": "https://www.makehumancommunity.org/assets/assetpacks/underwear01.html",
  "underwear02": "https://static.makehumancommunity.org/assets/assetpacks/underwear02.html",
  "underwear03": "https://static.makehumancommunity.org/assets/assetpacks/underwear03.html",
  "shirts01": "https://www.makehumancommunity.org/assets/assetpacks/shirts01.html",
  "pants01": "https://www.makehumancommunity.org/assets/assetpacks/pants01.html",
  "shoes01": "https://www.makehumancommunity.org/assets/assetpacks/shoes01.html",
  "hats01": "https://www.makehumancommunity.org/assets/assetpacks/hats01.html",
  "glasses01": "https://www.makehumancommunity.org/assets/assetpacks/glasses01.html",
  "gloves01": "https://www.makehumancommunity.org/assets/assetpacks/gloves01.html",
  "skirts01": "https://www.makehumancommunity.org/assets/assetpacks/skirts01.html",
  "dress01": "https://www.makehumancommunity.org/assets/assetpacks/dress01.html",
  "suits05": "https://static.makehumancommunity.org/assets/assetpacks/suits05.html",
  "jewelry01": "https://static.makehumancommunity.org/assets/assetpacks/jewelry01.html",
  "jewelry02": "https://static.makehumancommunity.org/assets/assetpacks/jewelry02.html",
  "pants02": "https://www.makehumancommunity.org/assets/assetpacks/pants02.html",
  "pants03": "https://www.makehumancommunity.org/assets/assetpacks/pants03.html",
  "shirts02": "https://www.makehumancommunity.org/assets/assetpacks/shirts02.html",
  "shirts03": "https://www.makehumancommunity.org/assets/assetpacks/shirts03.html",
  "shoes02": "https://www.makehumancommunity.org/assets/assetpacks/shoes02.html",
  "shoes03": "https://www.makehumancommunity.org/assets/assetpacks/shoes03.html",
  "underwear04": "https://www.makehumancommunity.org/assets/assetpacks/underwear04.html",
  "dress02": "https://www.makehumancommunity.org/assets/assetpacks/dress02.html",
  "skirts02": "https://www.makehumancommunity.org/assets/assetpacks/skirts02.html"
};
const knownCategories = new Set(['glasses', 'hats', 'gloves', 'underwearTop', 'underwearBottom', 'stockings', 'garters', 'corsets', 'tops', 'pants', 'skirts', 'dresses', 'shoes', 'jewelry']);
for (const [id, [pack, author, third, fourth]] of Object.entries(items)) {
  const category = fourth || (knownCategories.has(third) ? third : undefined);
  const license = fourth ? third : (knownCategories.has(third) ? undefined : third);
  data.clothes[id] = { pack, author, license: license || (pack === 'underwear02' || pack === 'jewelry02' ? 'CC-BY-4.0' : 'CC0-1.0'), source: sources[pack], ...(category ? { category } : {}) };
}
writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
console.log('Registered ' + Object.keys(items).length + ' selected wardrobe proxies with per-item licenses and categories.');


const builderPath = path.join(root, 'tools/build-human.ts');
let builder = readFileSync(builderPath, 'utf8');
builder = builder.replace(
  "import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';",
  "import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';",
);
const oldMaterial = "  const mhmat = parseMhmat(path.join(dir, opts.mat ?? meta.material ?? ''));";
const newMaterial = [
  "  const matRef = opts.mat ?? meta.material ?? '';",
  "  const matPath = path.join(dir, matRef);",
  "  const matFiles = existsSync(matPath) && statSync(matPath).isFile()",
  "    ? [matPath]",
  "    : existsSync(matPath) && statSync(matPath).isDirectory()",
  "      ? readdirSync(matPath).filter((file) => file.endsWith('.mhmat')).sort().map((file) => path.join(matPath, file))",
  "      : readdirSync(dir).filter((file) => file.endsWith('.mhmat')).sort().map((file) => path.join(dir, file));",
  "  const matFile = matFiles.find((file) => path.basename(file, '.mhmat') === id)",
  "    ?? matFiles.find((file) => path.basename(file) === 'default.mhmat')",
  "    ?? matFiles[0];",
  "  if (!matFile) { console.warn('  skipping ' + kind + '/' + id + ': no .mhmat material file'); return null; }",
  "  const mhmat = parseMhmat(matFile);",
].join('\n');
if (!builder.includes(oldMaterial)) throw new Error('HumanForge material parser insertion point missing.');
builder = builder.replace(oldMaterial, newMaterial);
builder = builder.replace(
  "const diffuse = mhmat.diffuseTexture && path.join(path.dirname(path.join(dir, opts.mat ?? meta.material ?? '')), mhmat.diffuseTexture);",
  "const diffuse = mhmat.diffuseTexture && [path.join(path.dirname(matFile), mhmat.diffuseTexture), path.join(dir, mhmat.diffuseTexture)].find(existsSync);",
);
builder = builder.replace(
  "const normalMap = mhmat.normalmapTexture && path.join(dir, mhmat.normalmapTexture);",
  "const normalMap = mhmat.normalmapTexture && [path.join(dir, mhmat.normalmapTexture), path.join(path.dirname(matFile), mhmat.normalmapTexture)].find(existsSync);",
);
writeFileSync(builderPath, builder);
console.log('Patched HumanForge material path resolution for nested pack folders.');
