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
  pants: ['pants', 'skirts', 'outfit', 'dresses'],
  skirts: ['skirts', 'pants', 'outfit', 'dresses'],
  dresses: ['dresses', 'outfit', 'tops', 'pants', 'skirts'],
  outfit: ['outfit', 'dresses', 'tops', 'pants', 'skirts'],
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

export function normalizeWardrobeSelection(ids = [], proxies = []) {
  const result = [];
  for (const id of ids) {
    const category = wardrobeCategory(id, proxies);
    const conflicts = CONFLICTS[category] || [];
    for (let i = result.length - 1; i >= 0; i--) {
      if (conflicts.includes(wardrobeCategory(result[i], proxies))) result.splice(i, 1);
    }
    result.push(id);
  }
  return result;
}
