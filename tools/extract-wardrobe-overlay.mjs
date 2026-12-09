import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [builtAssets, output] = process.argv.slice(2);
if (!builtAssets || !output) throw new Error('Usage: node tools/extract-wardrobe-overlay.mjs <built-assets> <output>');
const manifest = JSON.parse(readFileSync(path.join(builtAssets, 'manifest.json'), 'utf8'));
const metadata = {
  "joepal_crude_high_socks": ["underwear04", "Joel Palmius", "CC0-1.0"],
  "joepal_crude_low_socks": ["underwear04", "Joel Palmius", "CC0-1.0"],
  "toigo_lace_frill_socks": ["underwear04", "MargaretToigo", "CC0-1.0"],
  "toigo_leg_warmer_socks": ["underwear04", "MargaretToigo", "CC0-1.0"],
  "elvs_hooded_sweat_jacket1": ["shirts02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_boho_top1": ["shirts02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_shirt_tie_tucked1": ["shirts02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_shirt_untucked_bd1": ["shirts02", "Elvaerwyn", "CC-BY-4.0"],
  "ews_striped_shirt": ["shirts02", "EWS", "CC-BY-4.0"],
  "mindfront_cardigan_long_open_front": ["shirts02", "Mindfront", "CC-BY-4.0"],
  "mindfront_knitted_sweater_01": ["shirts02", "Mindfront", "CC-BY-4.0"],
  "mindfront_knitted_sweater_02": ["shirts02", "Mindfront", "CC-BY-4.0"],
  "punkduck_lace_up_blouse": ["shirts02", "punkduck", "CC-BY-4.0"],
  "punkduck_off-shoulder_long-sleeve_top": ["shirts02", "punkduck", "CC-BY-4.0"],
  "drednicolson_short-tail_camo_tee": ["shirts03", "DredNicolson", "CC-BY-4.0"],
  "elvs_ladies_tank1": ["shirts03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_lara_tank1": ["shirts03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_athletic_tank1": ["shirts03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_logo_tshirt1": ["shirts03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_muscle_shirt1": ["shirts03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_tankshirt1": ["shirts03", "Elvaerwyn", "CC-BY-4.0"],
  "mindfront_tank_top_01": ["shirts03", "Mindfront", "CC-BY-4.0"],
  "punkduck_high_neck_crop_top": ["shirts03", "punkduck", "CC-BY-4.0"],
  "punkduck_retro_top": ["shirts03", "punkduck", "CC-BY-4.0"],
  "punkduck_sleeveless_crop_top": ["shirts03", "punkduck", "CC-BY-4.0"],
  "punkduck_sleeveless_shirt": ["shirts03", "punkduck", "CC-BY-4.0"],
  "punkduck_spaghetti_strap_tank_top": ["shirts03", "punkduck", "CC-BY-4.0"],
  "punkduck_tube_top": ["shirts03", "punkduck", "CC-BY-4.0"],
  "punkduck_v_neck_top": ["shirts03", "punkduck", "CC-BY-4.0"],
  "elvs_jeans_bootcut": ["pants02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_jeans_straight_leg": ["pants02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_trouser": ["pants02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_trouser_with_chain": ["pants02", "Elvaerwyn", "CC-BY-4.0"],
  "mindfront_female_trousers_1": ["pants02", "Mindfront", "CC-BY-4.0"],
  "mindfront_male_trousers_1": ["pants02", "Mindfront", "CC-BY-4.0"],
  "mindfront_male_trousers_2": ["pants02", "Mindfront", "CC-BY-4.0"],
  "punkduck_female_tight_jeans": ["pants02", "punkduck", "CC-BY-4.0"],
  "punkduck_male_classic_jeans": ["pants02", "punkduck", "CC-BY-4.0"],
  "elvs_male_swim_shorts1": ["pants03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_trouser_short_1": ["pants03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_male_trouser_short_2": ["pants03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_retro_girly_shorts1": ["pants03", "Elvaerwyn", "CC-BY-4.0"],
  "mindfront_male_swimming_trunks_01": ["pants03", "Mindfront", "CC-BY-4.0"],
  "mindfront_male_swimming_trunks_02": ["pants03", "Mindfront", "CC-BY-4.0"],
  "mindfront_male_swimming_trunks_03": ["pants03", "Mindfront", "CC-BY-4.0"],
  "punkduck_female_short_jeans": ["pants03", "punkduck", "CC-BY-4.0"],
  "culturalibre_sneakers": ["shoes02", "culturalibre", "CC-BY-4.0"],
  "dressupdoc_maryjane1": ["shoes02", "DressUpDoc", "CC-BY-4.0"],
  "dressupdoc_sandals1": ["shoes02", "DressUpDoc", "CC-BY-4.0"],
  "elvs_male_flip_flop_sandals1": ["shoes02", "Elvaerwyn", "CC-BY-4.0"],
  "mindfront_shoes_oxford_female": ["shoes02", "Mindfront", "CC-BY-4.0"],
  "mindfront_shoes_oxford_male": ["shoes02", "Mindfront", "CC-BY-4.0"],
  "punkduck_comfortable_sneakers": ["shoes02", "punkduck", "CC-BY-4.0"],
  "punkduck_running_shoes_01": ["shoes02", "punkduck", "CC-BY-4.0"],
  "punkduck_tennis_shoes": ["shoes02", "punkduck", "CC-BY-4.0"],
  "maciekg_leather_boots": ["shoes03", "MaciekG", "CC-BY-4.0"],
  "madmanny_tight_leather_boots": ["shoes03", "madmanny", "CC-BY-4.0"],
  "mindfront_shoes_biker_boots_female": ["shoes03", "Mindfront", "CC-BY-4.0"],
  "mindfront_shoes_biker_boots_male": ["shoes03", "Mindfront", "CC-BY-4.0"],
  "punkduck_female_half-boots": ["shoes03", "punkduck", "CC-BY-4.0"],
  "punkduck_female_knee_boots": ["shoes03", "punkduck", "CC-BY-4.0"],
  "punkduck_riding_boots": ["shoes03", "punkduck", "CC-BY-4.0"],
  "punkduck_winter_boots": ["shoes03", "punkduck", "CC-BY-4.0"],
  "scailman_low-heeled_boots": ["shoes03", "scailman", "CC-BY-4.0"],
  "elvs_bow_bottom_panty": ["underwear02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_bow_front_bra": ["underwear02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_crude_bootyshorts": ["underwear02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_lace_panty": ["underwear02", "Elvaerwyn", "CC-BY-4.0"],
  "jaldmic_stockings": ["underwear02", "JALdMIC", "CC-BY-4.0"],
  "mindfront_bikini_01": ["underwear02", "Mindfront", "CC-BY-4.0"],
  "punkduck_babydoll": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_bandeau_bikini_bra": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_bandeau_bikini_slip": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_bandeau_bra": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_bikini02_bra": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_bikini02_slip": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_brazilian_bikini_bra": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_brazilian_bikini_slip": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_french_lingerie_bra": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_french_lingerie_mini_briefs": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_french_lingerie_stockings": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_french_lingerie_suspender_belt": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_french_lingerie_thong": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_frill_bikini_bottom": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_frill_bikini_top": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_sport_bra": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_sport_briefs": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_string_2": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_string_4": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_string_5": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_teddy_erotic_lingerie": ["underwear02", "punkduck", "CC-BY-4.0"],
  "punkduck_transparent_bra": ["underwear02", "punkduck", "CC-BY-4.0"],
  "elvs_all_tied_up_bikini": ["underwear03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_bandeau_swimwear_top_1": ["underwear03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_camisole1": ["underwear03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_swimwear_micro_shorts": ["underwear03", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_vintage_swimwear1_50s_strapless": ["underwear03", "Elvaerwyn", "CC-BY-4.0"],
  "joepal_plain_bra": ["underwear03", "Joel Palmius", "CC-BY-4.0"],
  "mindfront_f_one-piece_swimsuit_01": ["underwear03", "Mindfront", "CC-BY-4.0"],
  "punkduck_female_strapless_bodysuit": ["underwear03", "punkduck", "CC-BY-4.0"],
  "punkduck_halterneck_romper": ["underwear03", "punkduck", "CC-BY-4.0"],
  "punkduck_one_piece_bikini01": ["underwear03", "punkduck", "CC-BY-4.0"],
  "punkduck_shapewear": ["underwear03", "punkduck", "CC-BY-4.0"],
  "grinsegold_fingernails_female_natural": ["bodyparts04", "grinsegold"],
  "mindfront_nails_01_short": ["bodyparts04", "Mindfront"],
  "mindfront_nails_02_medium": ["bodyparts04", "Mindfront"],
  "mindfront_nails_03_long": ["bodyparts04", "Mindfront"],
  "mindfront_nails_toes_01": ["bodyparts04", "Mindfront"],
  "toigo_long_fingernails_blue_butterfly": ["bodyparts04", "MargaretToigo"],
  "wolgade_female_fingernails": ["bodyparts04", "wolgade"],
  "wolgade_female_panties_01": ["underwear01", "wolgade"],
  "wolgade_female_top_01": ["underwear01", "wolgade"],
  "culturalibre_doc_ock_glasses": [
    "glasses01",
    "culturalibre"
  ],
  "ews_3d_glasses": [
    "glasses01",
    "EWS"
  ],
  "frankyaye_glasses_library_male": [
    "glasses01",
    "frankyaye"
  ],
  "kwnet_at_optical_glasses": [
    "glasses01",
    "kwnet_at"
  ],
  "spamrakuen_sagerfrogs_glasses_01": [
    "glasses01",
    "spamrakuen"
  ],
  "spamrakuen_sagerfrogs_glasses_02": [
    "glasses01",
    "spamrakuen"
  ],
  "spamrakuen_sagerfrogs_glasses_03": [
    "glasses01",
    "spamrakuen"
  ],
  "spamrakuen_sagerfrogs_glasses_04": [
    "glasses01",
    "spamrakuen"
  ],
  "spamrakuen_tbm_glasses_frames_01": [
    "glasses01",
    "spamrakuen"
  ],
  "toigo_round_glasses_leopard": [
    "glasses01",
    "MargaretToigo"
  ],
  "aethelraed_unraed_cloche_hat": [
    "hats01",
    "Aethelraed_Unraed"
  ],
  "grinsegold_uncle_joshis_hat": [
    "hats01",
    "grinsegold"
  ],
  "joepal_xmas_cap": [
    "hats01",
    "Joel Palmius"
  ],
  "jujube_bag_on_head": [
    "hats01",
    "jujube"
  ],
  "jujube_newsboy_cap": [
    "hats01",
    "jujube"
  ],
  "toigo_maga_hat": [
    "hats01",
    "MargaretToigo"
  ],
  "culturalibre_hero-heroine_gloves_1": [
    "gloves01",
    "culturalibre"
  ],
  "culturalibre_hero-heroine_gloves_2": [
    "gloves01",
    "culturalibre"
  ],
  "culturalibre_hero-heroine_gloves_3": [
    "gloves01",
    "culturalibre"
  ],
  "culturalibre_hero-heroine_gloves_4": [
    "gloves01",
    "culturalibre"
  ],
  "culturalibre_hero-heroine_gloves_5": [
    "gloves01",
    "culturalibre"
  ],
  "learning_mma_fighting_gloves": [
    "gloves01",
    "learning"
  ],
  "toigo_gloves_long": [
    "gloves01",
    "MargaretToigo"
  ],
  "toigo_gloves_medium": [
    "gloves01",
    "MargaretToigo"
  ],
  "toigo_gloves_short": [
    "gloves01",
    "MargaretToigo"
  ],
  "cortu_cargo_pants": [
    "pants01",
    "Cortu"
  ],
  "cortu_jeans_shorts": [
    "pants01",
    "Cortu"
  ],
  "toigo_harem_pants": [
    "pants01",
    "MargaretToigo"
  ],
  "toigo_wool_pants": [
    "pants01",
    "MargaretToigo"
  ],
  "elvs_crude_t-shirt_male": [
    "shirts01",
    "Elvaerwyn"
  ],
  "joepal_crude_t-shirt_female": [
    "shirts01",
    "Joel Palmius"
  ],
  "namuhekam_male_polo_shirt": [
    "shirts01",
    "namuhekam"
  ],
  "skalldyrssuppe_tube_top_funky_colors": [
    "shirts01",
    "skalldyrssuppe"
  ],
  "toigo_basic_tucked_t-shirt": [
    "shirts01",
    "MargaretToigo"
  ],
  "toigo_bodice-style_top": [
    "shirts01",
    "MargaretToigo"
  ],
  "toigo_camisole_top": [
    "shirts01",
    "MargaretToigo"
  ],
  "toigo_fisherman_sweater": [
    "shirts01",
    "MargaretToigo"
  ],
  "toigo_keyhole_tank_top": [
    "shirts01",
    "MargaretToigo"
  ],
  "toigo_turtleneck_halter_top": [
    "shirts01",
    "MargaretToigo"
  ],
  "frankyaye_mini_skirt_01": [
    "skirts01",
    "frankyaye"
  ],
  "frankyaye_mini_skirt_02": [
    "skirts01",
    "frankyaye"
  ],
  "toigo_long_full_skirt": [
    "skirts01",
    "MargaretToigo"
  ],
  "toigo_skirt_with_lace_ruffle": [
    "skirts01",
    "MargaretToigo"
  ],
  "toigo_tiered_mini_skirt": [
    "skirts01",
    "MargaretToigo"
  ],
  "toigo_tiered_skirt": [
    "skirts01",
    "MargaretToigo"
  ],
  "aethelraed_flapper_dress": [
    "dress01",
    "Aethelraed_Unraed"
  ],
  "mindfront_kimono": [
    "dress01",
    "Mindfront"
  ],
  "toigo_bodice_dress_with_lace_ruffle_skirt": [
    "dress01",
    "MargaretToigo"
  ],
  "toigo_camisole_dress_with_full_skirt": [
    "dress01",
    "MargaretToigo"
  ],
  "toigo_cut_out_dress": [
    "dress01",
    "MargaretToigo"
  ],
  "toigo_dress_with_tiered_skirt": [
    "dress01",
    "MargaretToigo"
  ],
  "toigo_halter_dress_knee_length": [
    "dress01",
    "MargaretToigo"
  ],
  "toigo_halter_dress_midi": [
    "dress01",
    "MargaretToigo"
  ],
  "toigo_halter_dress_with_fluted_skirt": [
    "dress01",
    "MargaretToigo"
  ],
  "toigo_keyhole_neck_dress": [
    "dress01",
    "MargaretToigo"
  ],
  "toigo_shift_dress": [
    "dress01",
    "MargaretToigo"
  ],
  "toigo_strapless_ruffle_top_dress": [
    "dress01",
    "MargaretToigo"
  ],
  "wdg_mycenaean_tunic": [
    "dress01",
    "WDG"
  ],
  "cortu_floppy_overknee_shoes": [
    "shoes01",
    "Cortu"
  ],
  "cortu_t-bar": [
    "shoes01",
    "Cortu"
  ],
  "culturalibre_hero_boots_1": [
    "shoes01",
    "culturalibre"
  ],
  "culturalibre_hero_boots_2": [
    "shoes01",
    "culturalibre"
  ],
  "culturalibre_hero_boots_3": [
    "shoes01",
    "culturalibre"
  ],
  "culturalibre_hero_boots_4": [
    "shoes01",
    "culturalibre"
  ],
  "culturalibre_hero_boots_5": [
    "shoes01",
    "culturalibre"
  ],
  "culturalibre_heroine_boots_1": [
    "shoes01",
    "culturalibre"
  ],
  "culturalibre_heroine_boots_2": [
    "shoes01",
    "culturalibre"
  ],
  "culturalibre_heroine_boots_3": [
    "shoes01",
    "culturalibre"
  ],
  "culturalibre_heroine_boots_4": [
    "shoes01",
    "culturalibre"
  ],
  "culturalibre_male_boots": [
    "shoes01",
    "culturalibre"
  ],
  "grinsegold_female_pirate_boots": [
    "shoes01",
    "grinsegold"
  ],
  "scailman_gogo_platform_boots": [
    "shoes01",
    "scailman"
  ],
  "scailman_semitransparent_water_boots": [
    "shoes01",
    "scailman"
  ],
  "toigo_ankle_boots_female": [
    "shoes01",
    "MargaretToigo"
  ],
  "toigo_ankle_boots_male": [
    "shoes01",
    "MargaretToigo"
  ],
  "toigo_ballet_flats": [
    "shoes01",
    "MargaretToigo"
  ],
  "toigo_ballet_flats_with_bows": [
    "shoes01",
    "MargaretToigo"
  ],
  "toigo_ballet_flats_with_flowers": [
    "shoes01",
    "MargaretToigo"
  ],
  "toigo_flats": [
    "shoes01",
    "MargaretToigo"
  ],
  "toigo_mj_cloth_shoes": [
    "shoes01",
    "MargaretToigo"
  ],
  "toigo_stiletto_booties": [
    "shoes01",
    "MargaretToigo"
  ],
  "culturalibre_hero_gem": ["jewelry01", "culturalibre", "CC0-1.0"],
  "culturalibre_heroine_lightning_earrings": ["jewelry01", "culturalibre", "CC0-1.0"],
  "ews_hoop_earrings": ["jewelry01", "EWS", "CC0-1.0"],
  "ews_industrial_piercing_left_ear_": ["jewelry01", "EWS", "CC0-1.0"],
  "ews_industrial_piercing_right_ear_": ["jewelry01", "EWS", "CC0-1.0"],
  "ews_septum_ring": ["jewelry01", "EWS", "CC0-1.0"],
  "joachip_ring_1": ["jewelry01", "joachip", "CC0-1.0"],
  "learning_slave_collar_chain": ["jewelry01", "learning", "CC0-1.0"],
  "punkduck_lace-choker": ["jewelry01", "punkduck", "CC0-1.0"],
  "toigo_diamond_ring_and_wedding_band": ["jewelry01", "MargaretToigo", "CC0-1.0"],
  "toigo_pearl_earrings": ["jewelry01", "MargaretToigo", "CC0-1.0"],
  "toigo_pearl_necklace": ["jewelry01", "MargaretToigo", "CC0-1.0"],
  "toigo_wedding_ring": ["jewelry01", "MargaretToigo", "CC0-1.0"],
  "wolgade_diamond_ring_01": ["jewelry01", "wolgade", "CC0-1.0"],
  "culturalibre_cl_spiral_bracelets": ["jewelry02", "culturalibre", "CC-BY-4.0"],
  "culturalibre_leather_bracelet": ["jewelry02", "culturalibre", "CC-BY-4.0"],
  "elvs_bangle_bracelet1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_bracelet_pearls-l1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_braided_anklet1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_candy_cane_necklace": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_chunky_chain_anklet": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_chunky_chain~heart_necklace": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_circle_chain_anklet1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_double_hoops": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_f_earring_array1_l": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_goth_statement_necklace1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_heart_belly_jewel": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_interlocking_rings_anklet1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_m_facial_jewel_array1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_multi_bangle_bracelet1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_navel_ring_heartfob": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_pearl_anklet_1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_pumpkin_hallows_earrings1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_stars_belly_circlet": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_twisty_hoops1": ["jewelry02", "Elvaerwyn", "CC-BY-4.0"],
  "jaldmic_ankh_collar": ["jewelry02", "JALdMIC", "CC-BY-4.0"],
  "jaldmic_no_heart_enchanted_gemstone": ["jewelry02", "JALdMIC", "CC-BY-4.0"],
  "punkduck_bracelet_infinity_love": ["jewelry02", "punkduck", "CC-BY-4.0"],
  "punkduck_brass_circlet_crown": ["jewelry02", "punkduck", "CC-BY-4.0"],
  "punkduck_makehuman_medal": ["jewelry02", "punkduck", "CC-BY-4.0"],
  "punkduck_necklace_native_american_fashion_": ["jewelry02", "punkduck", "CC-BY-4.0"],
  "punkduck_pearl-chain_earrings": ["jewelry02", "punkduck", "CC-BY-4.0"],
  "punkduck_spike_collar": ["jewelry02", "punkduck", "CC-BY-4.0"],
  "punkduck_twisted_pearl_necklace": ["jewelry02", "punkduck", "CC-BY-4.0"],
  "wojackowl_belly_piercing": ["jewelry02", "WojackOWL", "CC-BY-4.0"],
  "culturalibre_heroine_suit_1": ["suits05", "culturalibre", "CC0-1.0"],
  "culturalibre_heroine_suit_3": ["suits05", "culturalibre", "CC0-1.0"],
  "culturalibre_heroine_suit_4": ["suits05", "culturalibre", "CC0-1.0"],
};
Object.assign(metadata, {
  "elvs_crochet_baby_doll": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_double_handkerchief_halter_dress": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_frilled_party_dress": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_fringe_leather_dress": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_fringe_off_shoulder_dress": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_halter_dress_knee_length": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_halter_dress_mini": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_ladies_apron": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_sarong_cover_up": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_simple_60s_dress": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_simple_fashion_dress_1": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_simple_fashion_dress_2": ["dress02", "Elvaerwyn", "CC-BY-4.0"],
  "callharvey3d_harvey_pskirt01": ["skirts02", "callharvey3d", "CC-BY-4.0"],
  "elvs_asymmetrical_skirt": ["skirts02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_gored_midi_skirt": ["skirts02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_pencil_skirt": ["skirts02", "Elvaerwyn", "CC-BY-4.0"],
  "elvs_pleated_plaid_mini_skirt": ["skirts02", "Elvaerwyn", "CC-BY-4.0"],
  "mtknife_low_mini_skirt": ["skirts02", "mtknife", "CC-BY-4.0"],
  "mtknife_pleated_mini_skirt": ["skirts02", "mtknife", "CC-BY-4.0"],
  "punkduck_black_mini_skirt": ["skirts02", "punkduck", "CC-BY-4.0"],
  "punkduck_jeans_skirt": ["skirts02", "punkduck", "CC-BY-4.0"],
  "scsouza_mini_denin_skirt": ["skirts02", "scsouza", "CC-BY-4.0"]
});
const fitFor = id => {
  const pack = metadata[id]?.[0];
  if (['underwear01','underwear02','underwear03','dress02','skirts02'].includes(pack) || /toigo_bodice-style_top|^female_|_female(?:_|$)|heroine/i.test(id)) return 'female';
  if (/^male_|_male(?:_|$)|hero\\b/i.test(id)) return 'male';
  return 'unisex';
};
const categories = {
  "elvs_bow_bottom_panty": "underwearBottom",
  "elvs_bow_front_bra": "underwearTop",
  "elvs_crude_bootyshorts": "underwearBottom",
  "elvs_lace_panty": "underwearBottom",
  "jaldmic_stockings": "stockings",
  "mindfront_bikini_01": "underwearTop",
  "punkduck_babydoll": "dresses",
  "punkduck_bandeau_bikini_bra": "underwearTop",
  "punkduck_bandeau_bikini_slip": "underwearBottom",
  "punkduck_bandeau_bra": "underwearTop",
  "punkduck_bikini02_bra": "underwearTop",
  "punkduck_bikini02_slip": "underwearBottom",
  "punkduck_brazilian_bikini_bra": "underwearTop",
  "punkduck_brazilian_bikini_slip": "underwearBottom",
  "punkduck_french_lingerie_bra": "underwearTop",
  "punkduck_french_lingerie_mini_briefs": "underwearBottom",
  "punkduck_french_lingerie_stockings": "stockings",
  "punkduck_french_lingerie_suspender_belt": "garters",
  "punkduck_french_lingerie_thong": "underwearBottom",
  "punkduck_frill_bikini_bottom": "underwearBottom",
  "punkduck_frill_bikini_top": "underwearTop",
  "punkduck_sport_bra": "underwearTop",
  "punkduck_sport_briefs": "underwearBottom",
  "punkduck_string_2": "underwearBottom",
  "punkduck_string_4": "underwearBottom",
  "punkduck_string_5": "underwearBottom",
  "punkduck_teddy_erotic_lingerie": "underwearTop",
  "punkduck_transparent_bra": "underwearTop",
  "elvs_all_tied_up_bikini": "underwearTop",
  "elvs_bandeau_swimwear_top_1": "underwearTop",
  "elvs_camisole1": "underwearTop",
  "elvs_swimwear_micro_shorts": "underwearBottom",
  "elvs_vintage_swimwear1_50s_strapless": "underwearTop",
  "joepal_plain_bra": "underwearTop",
  "mindfront_f_one-piece_swimsuit_01": "dresses",
  "punkduck_female_strapless_bodysuit": "dresses",
  "punkduck_halterneck_romper": "dresses",
  "punkduck_one_piece_bikini01": "dresses",
  "punkduck_shapewear": "underwearTop",
  "grinsegold_fingernails_female_natural": "nails",
  "mindfront_nails_01_short": "nails",
  "mindfront_nails_02_medium": "nails",
  "mindfront_nails_03_long": "nails",
  "mindfront_nails_toes_01": "nails",
  "toigo_long_fingernails_blue_butterfly": "nails",
  "wolgade_female_fingernails": "nails",
  "wolgade_female_panties_01": "underwearBottom",
  "wolgade_female_top_01": "underwearTop",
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
  "toigo_bodice-style_top": "corsets",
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
  "toigo_stiletto_booties": "shoes",
  "culturalibre_heroine_suit_1": "dresses",
  "culturalibre_heroine_suit_3": "dresses",
  "culturalibre_heroine_suit_4": "dresses",
  "culturalibre_hero_gem": "jewelry",
  "culturalibre_heroine_lightning_earrings": "jewelry",
  "ews_hoop_earrings": "jewelry",
  "ews_industrial_piercing_left_ear_": "jewelry",
  "ews_industrial_piercing_right_ear_": "jewelry",
  "ews_septum_ring": "jewelry",
  "joachip_ring_1": "jewelry",
  "learning_slave_collar_chain": "jewelry",
  "punkduck_lace-choker": "jewelry",
  "toigo_diamond_ring_and_wedding_band": "jewelry",
  "toigo_pearl_earrings": "jewelry",
  "toigo_pearl_necklace": "jewelry",
  "toigo_wedding_ring": "jewelry",
  "wolgade_diamond_ring_01": "jewelry",
  "culturalibre_cl_spiral_bracelets": "jewelry",
  "culturalibre_leather_bracelet": "jewelry",
  "elvs_bangle_bracelet1": "jewelry",
  "elvs_bracelet_pearls-l1": "jewelry",
  "elvs_braided_anklet1": "jewelry",
  "elvs_candy_cane_necklace": "jewelry",
  "elvs_chunky_chain_anklet": "jewelry",
  "elvs_chunky_chain~heart_necklace": "jewelry",
  "elvs_circle_chain_anklet1": "jewelry",
  "elvs_double_hoops": "jewelry",
  "elvs_f_earring_array1_l": "jewelry",
  "elvs_goth_statement_necklace1": "jewelry",
  "elvs_heart_belly_jewel": "jewelry",
  "elvs_interlocking_rings_anklet1": "jewelry",
  "elvs_m_facial_jewel_array1": "jewelry",
  "elvs_multi_bangle_bracelet1": "jewelry",
  "elvs_navel_ring_heartfob": "jewelry",
  "elvs_pearl_anklet_1": "jewelry",
  "elvs_pumpkin_hallows_earrings1": "jewelry",
  "elvs_stars_belly_circlet": "jewelry",
  "elvs_twisty_hoops1": "jewelry",
  "jaldmic_ankh_collar": "jewelry",
  "jaldmic_no_heart_enchanted_gemstone": "jewelry",
  "punkduck_bracelet_infinity_love": "jewelry",
  "punkduck_brass_circlet_crown": "jewelry",
  "punkduck_makehuman_medal": "jewelry",
  "punkduck_necklace_native_american_fashion_": "jewelry",
  "punkduck_pearl-chain_earrings": "jewelry",
  "punkduck_spike_collar": "jewelry",
  "punkduck_twisted_pearl_necklace": "jewelry",
  "wojackowl_belly_piercing": "jewelry",
};
categories["elvs_hooded_sweat_jacket1"] = "tops";
categories["elvs_male_boho_top1"] = "tops";
categories["elvs_male_shirt_tie_tucked1"] = "tops";
categories["elvs_male_shirt_untucked_bd1"] = "tops";
categories["ews_striped_shirt"] = "tops";
categories["mindfront_cardigan_long_open_front"] = "tops";
categories["mindfront_knitted_sweater_01"] = "tops";
categories["mindfront_knitted_sweater_02"] = "tops";
categories["punkduck_lace_up_blouse"] = "tops";
categories["punkduck_off-shoulder_long-sleeve_top"] = "tops";
categories["drednicolson_short-tail_camo_tee"] = "tops";
categories["elvs_ladies_tank1"] = "tops";
categories["elvs_lara_tank1"] = "tops";
categories["elvs_male_athletic_tank1"] = "tops";
categories["elvs_male_logo_tshirt1"] = "tops";
categories["elvs_male_muscle_shirt1"] = "tops";
categories["elvs_male_tankshirt1"] = "tops";
categories["mindfront_tank_top_01"] = "tops";
categories["punkduck_high_neck_crop_top"] = "tops";
categories["punkduck_retro_top"] = "tops";
categories["punkduck_sleeveless_crop_top"] = "tops";
categories["punkduck_sleeveless_shirt"] = "tops";
categories["punkduck_spaghetti_strap_tank_top"] = "tops";
categories["punkduck_tube_top"] = "tops";
categories["punkduck_v_neck_top"] = "tops";
categories["elvs_jeans_bootcut"] = "pants";
categories["elvs_jeans_straight_leg"] = "pants";
categories["elvs_male_trouser"] = "pants";
categories["elvs_male_trouser_with_chain"] = "pants";
categories["mindfront_female_trousers_1"] = "pants";
categories["mindfront_male_trousers_1"] = "pants";
categories["mindfront_male_trousers_2"] = "pants";
categories["punkduck_female_tight_jeans"] = "pants";
categories["punkduck_male_classic_jeans"] = "pants";
categories["elvs_male_swim_shorts1"] = "pants";
categories["elvs_male_trouser_short_1"] = "pants";
categories["elvs_male_trouser_short_2"] = "pants";
categories["elvs_retro_girly_shorts1"] = "pants";
categories["mindfront_male_swimming_trunks_01"] = "pants";
categories["mindfront_male_swimming_trunks_02"] = "pants";
categories["mindfront_male_swimming_trunks_03"] = "pants";
categories["punkduck_female_short_jeans"] = "pants";
categories["culturalibre_sneakers"] = "shoes";
categories["dressupdoc_maryjane1"] = "shoes";
categories["dressupdoc_sandals1"] = "shoes";
categories["elvs_male_flip_flop_sandals1"] = "shoes";
categories["mindfront_shoes_oxford_female"] = "shoes";
categories["mindfront_shoes_oxford_male"] = "shoes";
categories["punkduck_comfortable_sneakers"] = "shoes";
categories["punkduck_running_shoes_01"] = "shoes";
categories["punkduck_tennis_shoes"] = "shoes";
categories["maciekg_leather_boots"] = "shoes";
categories["madmanny_tight_leather_boots"] = "shoes";
categories["mindfront_shoes_biker_boots_female"] = "shoes";
categories["mindfront_shoes_biker_boots_male"] = "shoes";
categories["punkduck_female_half-boots"] = "shoes";
categories["punkduck_female_knee_boots"] = "shoes";
categories["punkduck_riding_boots"] = "shoes";
categories["punkduck_winter_boots"] = "shoes";
categories["scailman_low-heeled_boots"] = "shoes";
categories.joepal_crude_high_socks = 'stockings';
categories.joepal_crude_low_socks = 'stockings';
categories.toigo_lace_frill_socks = 'stockings';
categories.toigo_leg_warmer_socks = 'stockings';
categories['elvs_crochet_baby_doll'] = 'dresses';
categories['elvs_double_handkerchief_halter_dress'] = 'dresses';
categories['elvs_frilled_party_dress'] = 'dresses';
categories['elvs_fringe_leather_dress'] = 'dresses';
categories['elvs_fringe_off_shoulder_dress'] = 'dresses';
categories['elvs_halter_dress_knee_length'] = 'dresses';
categories['elvs_halter_dress_mini'] = 'dresses';
categories['elvs_ladies_apron'] = 'dresses';
categories['elvs_sarong_cover_up'] = 'dresses';
categories['elvs_simple_60s_dress'] = 'dresses';
categories['elvs_simple_fashion_dress_1'] = 'dresses';
categories['elvs_simple_fashion_dress_2'] = 'dresses';
categories['callharvey3d_harvey_pskirt01'] = 'skirts';
categories['elvs_asymmetrical_skirt'] = 'skirts';
categories['elvs_gored_midi_skirt'] = 'skirts';
categories['elvs_pencil_skirt'] = 'skirts';
categories['elvs_pleated_plaid_mini_skirt'] = 'skirts';
categories['mtknife_low_mini_skirt'] = 'skirts';
categories['mtknife_pleated_mini_skirt'] = 'skirts';
categories['punkduck_black_mini_skirt'] = 'skirts';
categories['punkduck_jeans_skirt'] = 'skirts';
categories['scsouza_mini_denin_skirt'] = 'skirts';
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
const labels = {
  "culturalibre_hero_gem": "Gema heroica",
  "culturalibre_heroine_lightning_earrings": "Pendientes relámpago",
  "ews_hoop_earrings": "Aros",
  "ews_industrial_piercing_left_ear_": "Piercing industrial izquierdo",
  "ews_industrial_piercing_right_ear_": "Piercing industrial derecho",
  "ews_septum_ring": "Aro de septum",
  "joachip_ring_1": "Anillo clásico",
  "learning_slave_collar_chain": "Collar de cadena",
  "punkduck_lace-choker": "Choker de encaje",
  "toigo_diamond_ring_and_wedding_band": "Anillo de diamante y alianza",
  "toigo_pearl_earrings": "Pendientes de perlas",
  "toigo_pearl_necklace": "Collar de perlas",
  "toigo_wedding_ring": "Anillo de boda",
  "wolgade_diamond_ring_01": "Anillo de diamante",
  "culturalibre_cl_spiral_bracelets": "Brazaletes espirales",
  "culturalibre_leather_bracelet": "Pulsera de cuero",
  "elvs_bangle_bracelet1": "Brazalete metálico",
  "elvs_bracelet_pearls_l1": "Pulsera de perlas",
  "elvs_braided_anklet1": "Tobillera trenzada",
  "elvs_candy_cane_necklace": "Collar festivo",
  "elvs_chunky_chain_anklet": "Tobillera de cadena gruesa",
  "elvs_chunky_chain~heart_necklace": "Collar de cadena con corazón",
  "elvs_circle_chain_anklet1": "Tobillera de eslabones",
  "elvs_double_hoops": "Aros dobles",
  "elvs_f_earring_array1_l": "Pendientes múltiples",
  "elvs_goth_statement_necklace1": "Collar gótico",
  "elvs_heart_belly_jewel": "Joya de ombligo corazón",
  "elvs_interlocking_rings_anklet1": "Tobillera de anillos",
  "elvs_m_facial_jewel_array1": "Joyas faciales",
  "elvs_multi_bangle_bracelet1": "Brazaletes apilados",
  "elvs_navel_ring_heartfob": "Piercing de ombligo con corazón",
  "elvs_pearl_anklet_1": "Tobillera de perlas",
  "elvs_pumpkin_hallows_earrings1": "Pendientes de calabaza",
  "elvs_stars_belly_circlet": "Cadena de cintura con estrellas",
  "elvs_twisty_hoops1": "Aros retorcidos",
  "jaldmic_ankh_collar": "Collar Ankh",
  "jaldmic_no_heart_enchanted_gemstone": "Gema encantada",
  "punkduck_bracelet_infinity_love": "Pulsera infinito",
  "punkduck_brass_circlet_crown": "Corona de latón",
  "punkduck_makehuman_medal": "Medallón",
  "punkduck_necklace_native_american_fashion_": "Collar artesanal",
  "punkduck_pearl-chain_earrings": "Pendientes de cadena y perlas",
  "punkduck_spike_collar": "Collar de pinchos",
  "punkduck_twisted_pearl_necklace": "Collar de perlas retorcido",
  "wojackowl_belly_piercing": "Piercing de ombligo",
  punkduck_babydoll: 'Babydoll',
  elvs_all_tied_up_bikini: 'Bikini de lazos',
  elvs_bandeau_swimwear_top_1: 'Top bandeau de baño',
  elvs_camisole1: 'Camisola',
  elvs_swimwear_micro_shorts: 'Short de baño',
  elvs_vintage_swimwear1_50s_strapless: 'Traje de baño vintage',
  joepal_plain_bra: 'Sujetador clásico',
  'mindfront_f_one-piece_swimsuit_01': 'Bañador completo',
  punkduck_female_strapless_bodysuit: 'Body sin tirantes',
  punkduck_halterneck_romper: 'Mono halter',
  punkduck_one_piece_bikini01: 'Bikini de una pieza',
  punkduck_shapewear: 'Faja moldeadora',
  punkduck_french_lingerie_thong: 'Tanga de encaje',
  punkduck_french_lingerie_suspender_belt: 'Cinturón de liguero',
  punkduck_french_lingerie_stockings: 'Medias de liguero',
  wolgade_female_panties_01: 'Braguita básica',
  wolgade_female_top_01: 'Top interior básico',
  grinsegold_fingernails_female_natural: 'Uñas naturales',
  mindfront_nails_01_short: 'Uñas cortas',
  mindfront_nails_02_medium: 'Uñas medianas',
  mindfront_nails_03_long: 'Uñas largas',
  mindfront_nails_toes_01: 'Uñas de los pies',
  toigo_long_fingernails_blue_butterfly: 'Uñas largas con mariposa',
  wolgade_female_fingernails: 'Uñas femeninas',
};
Object.assign(labels, {
  "elvs_hooded_sweat_jacket1": "Chaqueta deportiva con capucha",
  "elvs_male_boho_top1": "Top bohemio masculino",
  "elvs_male_shirt_tie_tucked1": "Camisa masculina con corbata",
  "elvs_male_shirt_untucked_bd1": "Camisa masculina informal",
  "ews_striped_shirt": "Camisa de rayas",
  "mindfront_cardigan_long_open_front": "Cárdigan largo abierto",
  "mindfront_knitted_sweater_01": "Suéter tejido 01",
  "mindfront_knitted_sweater_02": "Suéter tejido 02",
  "punkduck_lace_up_blouse": "Blusa con cordones",
  "punkduck_off-shoulder_long-sleeve_top": "Top de hombros descubiertos",
  "drednicolson_short-tail_camo_tee": "Camiseta camuflaje",
  "elvs_ladies_tank1": "Camiseta de tirantes femenina",
  "elvs_lara_tank1": "Top Lara",
  "elvs_male_athletic_tank1": "Camiseta atlética masculina",
  "elvs_male_logo_tshirt1": "Camiseta masculina con logo",
  "elvs_male_muscle_shirt1": "Camiseta muscular masculina",
  "elvs_male_tankshirt1": "Camiseta sin mangas masculina",
  "mindfront_tank_top_01": "Top de tirantes 01",
  "punkduck_high_neck_crop_top": "Crop top de cuello alto",
  "punkduck_retro_top": "Top retro",
  "punkduck_sleeveless_crop_top": "Crop top sin mangas",
  "punkduck_sleeveless_shirt": "Camisa sin mangas",
  "punkduck_spaghetti_strap_tank_top": "Top de tirantes finos",
  "punkduck_tube_top": "Top palabra de honor",
  "punkduck_v_neck_top": "Top de escote en V",
  "elvs_jeans_bootcut": "Vaqueros bootcut",
  "elvs_jeans_straight_leg": "Vaqueros rectos",
  "elvs_male_trouser": "Pantalón de vestir masculino",
  "elvs_male_trouser_with_chain": "Pantalón masculino con cadena",
  "mindfront_female_trousers_1": "Pantalón femenino 01",
  "mindfront_male_trousers_1": "Pantalón masculino 01",
  "mindfront_male_trousers_2": "Pantalón masculino 02",
  "punkduck_female_tight_jeans": "Vaqueros ajustados femeninos",
  "punkduck_male_classic_jeans": "Vaqueros clásicos masculinos",
  "elvs_male_swim_shorts1": "Short de baño masculino",
  "elvs_male_trouser_short_1": "Pantalón corto masculino 01",
  "elvs_male_trouser_short_2": "Pantalón corto masculino 02",
  "elvs_retro_girly_shorts1": "Short retro femenino",
  "mindfront_male_swimming_trunks_01": "Bañador masculino 01",
  "mindfront_male_swimming_trunks_02": "Bañador masculino 02",
  "mindfront_male_swimming_trunks_03": "Bañador masculino 03",
  "punkduck_female_short_jeans": "Short vaquero femenino",
  "culturalibre_sneakers": "Zapatillas deportivas",
  "dressupdoc_maryjane1": "Zapatos Mary Jane",
  "dressupdoc_sandals1": "Sandalias",
  "elvs_male_flip_flop_sandals1": "Chanclas masculinas",
  "mindfront_shoes_oxford_female": "Zapatos Oxford femeninos",
  "mindfront_shoes_oxford_male": "Zapatos Oxford masculinos",
  "punkduck_comfortable_sneakers": "Zapatillas cómodas",
  "punkduck_running_shoes_01": "Zapatillas para correr",
  "punkduck_tennis_shoes": "Zapatillas de tenis",
  "maciekg_leather_boots": "Botas de cuero",
  "madmanny_tight_leather_boots": "Botas altas ajustadas",
  "mindfront_shoes_biker_boots_female": "Botas moteras femeninas",
  "mindfront_shoes_biker_boots_male": "Botas moteras masculinas",
  "punkduck_female_half-boots": "Botines femeninos",
  "punkduck_female_knee_boots": "Botas femeninas hasta la rodilla",
  "punkduck_riding_boots": "Botas de montar",
  "punkduck_winter_boots": "Botas de invierno",
  "scailman_low-heeled_boots": "Botas de tacón bajo"
});
Object.assign(labels, {
  joepal_crude_high_socks: 'Medias altas',
  joepal_crude_low_socks: 'Medias cortas',
  toigo_lace_frill_socks: 'Medias con volantes de encaje',
  toigo_leg_warmer_socks: 'Calentadores de piernas'
});
Object.assign(labels, { 'toigo_bodice-style_top': 'Corpiño estructurado tipo corsé',
  'elvs_crochet_baby_doll': 'Vestido lencero de crochet',
  'elvs_double_handkerchief_halter_dress': 'Vestido halter de pañuelo',
  'elvs_frilled_party_dress': 'Vestido de fiesta con volantes',
  'elvs_fringe_leather_dress': 'Vestido de cuero con flecos',
  'elvs_fringe_off_shoulder_dress': 'Vestido de hombros descubiertos con flecos',
  'elvs_halter_dress_knee_length': 'Vestido halter hasta la rodilla',
  'elvs_halter_dress_mini': 'Vestido halter corto',
  'elvs_ladies_apron': 'Delantal femenino',
  'elvs_sarong_cover_up': 'Pareo de playa',
  'elvs_simple_60s_dress': 'Vestido sencillo estilo años 60',
  'elvs_simple_fashion_dress_1': 'Vestido moderno 01',
  'elvs_simple_fashion_dress_2': 'Vestido moderno 02',
  'callharvey3d_harvey_pskirt01': 'Falda casual Harvey',
  'elvs_asymmetrical_skirt': 'Falda asimétrica',
  'elvs_gored_midi_skirt': 'Falda midi acampanada',
  'elvs_pencil_skirt': 'Falda lápiz',
  'elvs_pleated_plaid_mini_skirt': 'Minifalda plisada a cuadros',
  'mtknife_low_mini_skirt': 'Minifalda de cintura baja',
  'mtknife_pleated_mini_skirt': 'Minifalda plisada',
  'punkduck_black_mini_skirt': 'Minifalda negra',
  'punkduck_jeans_skirt': 'Falda vaquera',
  'scsouza_mini_denin_skirt': 'Minifalda vaquera corta'
});
const labelFor = id => labels[id] || id.replace(/[_-]+/g, ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase());
const proxies = selected.map(proxy => {
  const item = { ...proxy, category: categories[proxy.id], label: labelFor(proxy.id), assetLicense: metadata[proxy.id][2] || 'CC0-1.0', assetAuthor: metadata[proxy.id][1], assetPack: metadata[proxy.id][0], assetFit: fitFor(proxy.id) };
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
  source: 'Selected MakeHuman Community CC0 and CC-BY asset packs',
  license: 'CC0-1.0 + CC-BY-4.0',
  proxies,
}, null, 2) + '\n');
writeFileSync(path.join(output, 'LICENSE.txt'),
  'Selected MakeHuman Community clothing, footwear, jewelry and accessories. Each item retains its own license and author in manifest.json. Licenses: CC0-1.0 and CC-BY-4.0.\n');
console.log('Extracted ' + proxies.length + ' licensed wardrobe proxies and ' + copied.size + ' generated files.');
