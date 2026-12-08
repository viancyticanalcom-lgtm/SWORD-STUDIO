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
console.log('Wardrobe layering checks passed.');
