import assert from 'node:assert/strict';
import { normalizeWardrobeSelection, sortWardrobeLayers } from '../wardrobe-rules.js';

const proxies = [
  { id: 'bra', category: 'underwearTop' },
  { id: 'briefs', category: 'underwearBottom' },
  { id: 'top', category: 'tops' },
  { id: 'pants', category: 'pants' },
  { id: 'skirt', category: 'skirts' },
  { id: 'shoes', category: 'shoes' },
  { id: 'stockings', category: 'stockings' },
  { id: 'bikiniTop', category: 'underwearTop' },
  { id: 'bikiniBottom', category: 'underwearBottom' },
  { id: 'thong', category: 'underwearBottom' },
  { id: 'shorts', category: 'pants' },
  { id: 'shirt', category: 'tops' },
];

assert.deepEqual(
  sortWardrobeLayers(['shoes', 'top', 'briefs', 'bra', 'pants', 'stockings'], proxies),
  ['briefs', 'bra', 'stockings', 'top', 'pants', 'shoes'],
  'layers must be ordered from underwear to outerwear and footwear'
);
assert.deepEqual(
  normalizeWardrobeSelection(['top', 'bra', 'briefs', 'pants', 'shoes'], proxies),
  ['bra', 'briefs', 'top', 'pants', 'shoes'],
  'tops must remain over bras and pants over briefs without deleting underwear'
);
assert.deepEqual(
  normalizeWardrobeSelection(['pants', 'skirt'], proxies),
  ['skirt'],
  'a skirt and pants must not occupy the same outerwear slot'
);
assert.deepEqual(
  normalizeWardrobeSelection(['bra', 'top', 'top'], proxies),
  ['bra', 'top'],
  'only one outer top is allowed while the bra remains underneath'
);
assert.deepEqual(
  normalizeWardrobeSelection(['top', 'pants', 'skirt'], proxies),
  ['top', 'skirt'],
  'the last selected lower outer garment replaces the previous lower slot'
);
assert.deepEqual(
  normalizeWardrobeSelection(['pants', 'top', 'bra', 'pants'], proxies),
  ['bra', 'pants', 'top'],
  'duplicate garments are removed and underwear remains under outerwear'
);
assert.deepEqual(
  normalizeWardrobeSelection(['top', 'bra', 'jewelry-a', 'jewelry-b', 'bag-a', 'bag-b'], [
    ...proxies,
    { id: 'jewelry-a', category: 'jewelry' },
    { id: 'jewelry-b', category: 'jewelry' },
    { id: 'bag-a', category: 'accessory' },
    { id: 'bag-b', category: 'accessory' },
  ]),
  ['bra', 'top', 'jewelry-a', 'jewelry-b', 'bag-a', 'bag-b'],
  'independent jewelry and accessories must stack without replacing each other'
);
assert.deepEqual(
  normalizeWardrobeSelection(['bikiniTop', 'bikiniBottom', 'shorts', 'shirt'], proxies),
  ['bikiniTop', 'bikiniBottom', 'shorts', 'shirt'],
  'a bikini set may remain as an inner layer beneath a casual shirt and shorts for surface occlusion'
);
assert.deepEqual(
  normalizeWardrobeSelection(['thong', 'shorts'], proxies),
  ['thong', 'shorts'],
  'a thong may remain as an inner layer beneath shorts for surface occlusion'
);
assert.deepEqual(
  normalizeWardrobeSelection(['shorts', 'thong'], proxies),
  ['thong', 'shorts'],
  'selecting lingerie after shorts must preserve the shorts as the outer layer'
);
assert.deepEqual(
  normalizeWardrobeSelection(['bikiniTop', 'bikiniBottom'], proxies),
  ['bikiniTop', 'bikiniBottom'],
  'the two parts of a bikini must remain compatible with each other'
);
assert.deepEqual(
  normalizeWardrobeSelection(['stockings', 'shoes'], proxies),
  ['stockings', 'shoes'],
  'stockings must remain compatible with footwear so coverage can hide the part inside shoes'
);
console.log('Wardrobe layering checks passed.');
