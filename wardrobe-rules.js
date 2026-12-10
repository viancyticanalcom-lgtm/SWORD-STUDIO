const BUILTIN_CLOTHING = [
  [/^(female|male)_(casualsuit|elegantsuit|sportsuit|worksuit)/i, 'outfit'],
  [/^toigo_.*(suit|dress)/i, 'outfit'],
  [/(casualsuit|elegantsuit|sportsuit|worksuit|dress|gown|abaya|jalabiya|kimono|tunic)/i, 'outfit'],
  [/^shoes\d+/i, 'shoes'],
  [/^(fedora|hat|cap)/i, 'hats'],
  [/^(hijab|amira)/i, 'headwear'],
  [/(beard|moustache)/i, 'facialHair'],
  [/nails/i, 'nails'],
];

export function wardrobeCategory(id, proxies = []) {
  const proxy = proxies.find(item => item.id === id);
  if (proxy?.category) return proxy.category;
  return BUILTIN_CLOTHING.find(([pattern]) => pattern.test(id))?.[1] || 'accessory';
}

const CONFLICTS = {
  tops: ['tops', 'outfit', 'dresses'],
  corsets: ['corsets', 'outfit', 'dresses'],
  pants: ['pants', 'skirts', 'outfit', 'dresses'],
  skirts: ['skirts', 'pants', 'outfit', 'dresses'],
  dresses: ['dresses', 'outfit', 'tops', 'pants', 'skirts', 'corsets'],
  outfit: ['outfit', 'dresses', 'tops', 'pants', 'skirts', 'corsets'],
  shoes: ['shoes'],
  hats: ['hats'],
  glasses: ['glasses'],
  gloves: ['gloves'],
  headwear: ['headwear'],
  facialHair: ['facialHair'],
  nails: ['nails'],
  underwearTop: ['underwearTop'],
  underwearBottom: ['underwearBottom'],
  stockings: ['stockings'],
  garters: ['garters'],
  jewelry: [],
};

// Lower layers are applied first. Outer garments and footwear are always later in the
// config so the renderer receives a stable inside-to-outside wardrobe stack.
const LAYER_PRIORITY = {
  underwearBottom: 10,
  underwearTop: 10,
  stockings: 20,
  garters: 25,
  corsets: 25,
  tops: 30,
  pants: 30,
  skirts: 30,
  dresses: 30,
  outfit: 30,
  shoes: 40,
  gloves: 45,
  hats: 50,
  headwear: 50,
  glasses: 60,
  facialHair: 60,
  jewelry: 70,
  nails: 80,
  accessory: 70,
};

// Garments that look like underwear but are actually swimwear or lingerie need
// outfit-level compatibility, not just a generic category slot.
export function wardrobeRole(id, proxies = []) {
  const category = wardrobeCategory(id, proxies);
  const key = String(id || '').toLowerCase();
  if (category === 'underwearTop' && /bikini|swimwear|swimsuit|bathing/.test(key)) return 'swimwearTop';
  if (category === 'underwearBottom' && /bikini|swimwear|swimsuit|bathing/.test(key)) return 'swimwearBottom';
  if (category === 'underwearBottom' && /thong|tanga|string/.test(key)) return 'lingerieThong';
  if ((category === 'dresses' || category === 'outfit') && /bikini|swimwear|swimsuit|bathing/.test(key)) return 'onePieceSwimwear';
  return category;
}

function garmentsConflict(a, b, proxies) {
  const categoryA = wardrobeCategory(a, proxies);
  const categoryB = wardrobeCategory(b, proxies);
  const roleA = wardrobeRole(a, proxies);
  const roleB = wardrobeRole(b, proxies);
  const outerTop = new Set(['tops', 'corsets', 'dresses', 'outfit']);
  const outerBottom = new Set(['pants', 'skirts', 'dresses', 'outfit']);
  const completeOutfit = new Set(['underwearTop', 'underwearBottom', 'tops', 'corsets', 'pants', 'skirts', 'dresses', 'outfit']);

  if (roleA === 'onePieceSwimwear' && completeOutfit.has(categoryB)) return true;
  if (roleB === 'onePieceSwimwear' && completeOutfit.has(categoryA)) return true;
  if (roleA === 'swimwearTop' && outerTop.has(categoryB)) return true;
  if (roleB === 'swimwearTop' && outerTop.has(categoryA)) return true;
  if (roleA === 'swimwearBottom' && outerBottom.has(categoryB)) return true;
  if (roleB === 'swimwearBottom' && outerBottom.has(categoryA)) return true;
  // A thong/string is a lingerie choice, not an outer short. Do not allow it
  // to sit visibly over shorts, trousers, skirts or a complete outfit.
  if (roleA === 'lingerieThong' && outerBottom.has(categoryB)) return true;
  if (roleB === 'lingerieThong' && outerBottom.has(categoryA)) return true;

  const conflictsA = CONFLICTS[categoryA] || [];
  const conflictsB = CONFLICTS[categoryB] || [];
  return conflictsA.includes(categoryB) || conflictsB.includes(categoryA);
}

export function sortWardrobeLayers(ids = [], proxies = []) {
  return [...ids].sort((a, b) => {
    const pa = LAYER_PRIORITY[wardrobeCategory(a, proxies)] ?? 70;
    const pb = LAYER_PRIORITY[wardrobeCategory(b, proxies)] ?? 70;
    return pa - pb;
  });
}

export function normalizeWardrobeSelection(ids = [], proxies = []) {
  const result = [];
  const seen = new Set();
  for (const id of ids) {
    if (!id || seen.has(id)) continue;
    const category = wardrobeCategory(id, proxies);
    const conflicts = CONFLICTS[category] || [];
    for (let i = result.length - 1; i >= 0; i--) {
      const previousCategory = wardrobeCategory(result[i], proxies);
      const previousConflicts = CONFLICTS[previousCategory] || [];
      // Resolve conflicts in both directions. This makes saved outfits deterministic
      // even when their original IDs were serialized in a different order.
      if (conflicts.includes(previousCategory) || previousConflicts.includes(category)) {
        seen.delete(result[i]);
        result.splice(i, 1);
      }
    }
    result.push(id);
    seen.add(id);
  }
  return sortWardrobeLayers(result, proxies);
}
