const CATEGORY_PROFILES = {
  underwearBottom:{layer:10,slot:"underwear-bottom",anchor:"pelvis",multi:false},
  underwearTop:{layer:10,slot:"underwear-top",anchor:"chest",multi:false},
  stockings:{layer:20,slot:"legs",anchor:"legs",multi:false},
  garters:{layer:25,slot:"waist",anchor:"pelvis",multi:false},
  tops:{layer:30,slot:"upper-body",anchor:"torso",multi:false},
  pants:{layer:30,slot:"lower-body",anchor:"pelvis",multi:false},
  skirts:{layer:30,slot:"lower-body",anchor:"pelvis",multi:false},
  dresses:{layer:30,slot:"full-body",anchor:"torso",multi:false},
  outfit:{layer:30,slot:"full-body",anchor:"torso",multi:false},
  shoes:{layer:40,slot:"feet",anchor:"feet",multi:false,accessory:true},
  gloves:{layer:45,slot:"hands",anchor:"hands",multi:false,accessory:true},
  hats:{layer:50,slot:"headwear",anchor:"head",multi:false,accessory:true},
  headwear:{layer:50,slot:"headwear",anchor:"head",multi:false,accessory:true},
  glasses:{layer:60,slot:"eyewear",anchor:"head",multi:false,accessory:true},
  facialHair:{layer:60,slot:"facial-hair",anchor:"head",multi:false},
  jewelry:{layer:70,slot:"jewelry",anchor:"body-points",multi:true,accessory:true},
  accessory:{layer:70,slot:"accessory",anchor:"body-points",multi:true,accessory:true},
  nails:{layer:80,slot:"nails",anchor:"fingers",multi:false,accessory:true},
};
const BUILTIN_CLOTHING = [
  [/^(female|male)_(casualsuit|elegantsuit|sportsuit|worksuit)/i, 'outfit'],
  [/^toigo_.*(suit|dress)/i, 'outfit'],
  [/(casualsuit|elegantsuit|sportsuit|worksuit|dress|gown|abaya|jalabiya|kimono|tunic)/i, 'outfit'],
  [/^shoes\\d+/i, 'shoes'],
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

export function wardrobeProfile(item, proxies = []) {
  const category = typeof item === 'string'
    ? (CATEGORY_PROFILES[item] ? item : wardrobeCategory(item, proxies))
    : (item?.category || wardrobeCategory(item?.id || '', proxies));
  const profile = CATEGORY_PROFILES[category] || CATEGORY_PROFILES.accessory;
  const id = typeof item === 'string' ? item : (item?.id || '');
  let anchor = profile.anchor;
  if (category === 'jewelry') {
    if (/ear|pierc/i.test(id)) anchor='ears';
    else if (/bracelet|watch|wrist/i.test(id)) anchor='wrists';
    else if (/anklet|ankle/i.test(id)) anchor='ankles';
    else if (/ring/i.test(id)) anchor='fingers';
    else if (/necklace|choker/i.test(id)) anchor='neck';
    else if (/belly|navel/i.test(id)) anchor='abdomen';
  }
  return { category, layer:profile.layer, slot:profile.slot, anchor, multi:!!profile.multi, accessory:!!profile.accessory };
}

const CONFLICTS = {
  underwearTop:['underwearTop'], underwearBottom:['underwearBottom'],
  stockings:['stockings'], garters:['garters'],
  tops:['tops','outfit','dresses'], pants:['pants','skirts','outfit','dresses'],
  skirts:['skirts','pants','outfit','dresses'], dresses:['dresses','outfit','tops','pants','skirts'],
  outfit:['outfit','dresses','tops','pants','skirts'], shoes:['shoes'],
  hats:['hats','headwear'], headwear:['hats','headwear'], glasses:['glasses'],
  gloves:['gloves'], facialHair:['facialHair'], nails:['nails'],
  jewelry:[], accessory:[],
};

export function sortWardrobeLayers(ids = [], proxies = []) {
  return [...ids].sort((a,b)=>wardrobeProfile(a,proxies).layer-wardrobeProfile(b,proxies).layer);
}

export function normalizeWardrobeSelection(ids = [], proxies = []) {
  const result=[],seen=new Set();
  for(const id of ids){
    if(!id||seen.has(id))continue;
    const category=wardrobeCategory(id,proxies);
    const profile=wardrobeProfile(id,proxies);
    const conflicts=CONFLICTS[category]||[];
    for(let i=result.length-1;i>=0;i--){
      const previous=result[i],previousCategory=wardrobeCategory(previous,proxies);
      const previousConflicts=CONFLICTS[previousCategory]||[];
      const sameExclusiveSlot=profile.slot===wardrobeProfile(previous,proxies).slot&&!profile.multi;
      if(conflicts.includes(previousCategory)||previousConflicts.includes(category)||sameExclusiveSlot){
        seen.delete(previous);result.splice(i,1);
      }
    }
    result.push(id);seen.add(id);
  }
  return sortWardrobeLayers(result,proxies);
}
