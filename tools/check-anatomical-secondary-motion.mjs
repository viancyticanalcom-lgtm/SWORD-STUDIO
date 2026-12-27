import assert from 'node:assert/strict';
import { AnatomicalSecondaryMotion, FEMALE_SECONDARY_MOTION_PRESET } from '../anatomical-secondary-motion.js';

const physics = new AnatomicalSecondaryMotion();
assert.deepEqual(physics.getZoneNames(), ['breastLeft', 'breastRight', 'gluteLeft', 'gluteRight']);
const first = physics.step({ acceleration: { x: 0, y: -9.8, z: 0 }, dt: 1 / 60 });
for (const name of physics.getZoneNames()) {
  assert.ok(Number.isFinite(first[name].y));
}
assert.notEqual(FEMALE_SECONDARY_MOTION_PRESET.breastLeft.stiffness, FEMALE_SECONDARY_MOTION_PRESET.gluteLeft.stiffness);
assert.equal(physics.setZoneConfig('breastLeft', { mass: 0, stiffness: 1, damping: 1, response: 1 }), false);
physics.setIntensity(0);
const still = physics.step({ acceleration: { x: 4, y: 2, z: 1 } });
assert.deepEqual(still.breastLeft, { x: 0, y: 0, z: 0 });
physics.setIntensity(1);
physics.step({ acceleration: { x: 8, y: -15, z: 3 }, dt: 1 / 30 });
physics.reset();
const reset = physics.step({ dt: 1 / 60 });
for (const name of physics.getZoneNames()) assert.deepEqual(reset[name], { x: 0, y: 0, z: 0 });
physics.setEnabled(false);
const disabled = physics.step({ acceleration: { y: -30 } });
for (const name of physics.getZoneNames()) assert.deepEqual(disabled[name], { x: 0, y: 0, z: 0 });
console.log('Anatomical secondary-motion solver: PASS');
