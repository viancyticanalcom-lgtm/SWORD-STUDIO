import assert from 'node:assert/strict';
import { computeClothingZoneWeight } from '../anatomical-clothing-binding.js';

assert.equal(computeClothingZoneWeight(-1), 0);
assert.equal(computeClothingZoneWeight(4), 0);
assert.equal(computeClothingZoneWeight(Number.NaN), 0);
assert.equal(computeClothingZoneWeight(0), 1);
assert.ok(computeClothingZoneWeight(0.5) > computeClothingZoneWeight(1.5));
assert.ok(computeClothingZoneWeight(1.5) > 0);
console.log('Anatomical clothing binding checks passed.');
