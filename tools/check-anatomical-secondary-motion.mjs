import assert from 'node:assert/strict';
import {
  AnatomicalSecondaryMotion, FEMALE_SECONDARY_MOTION_PRESET,
  SECONDARY_MOTION_ACTIONS, classifySecondaryMotionAction
} from '../anatomical-secondary-motion.js';

const physics = new AnatomicalSecondaryMotion();
assert.deepEqual(physics.getZoneNames(), ['breastLeft', 'breastRight', 'gluteLeft', 'gluteRight']);
assert.equal(classifySecondaryMotionAction('female_run_cycle'), 'run');
assert.equal(classifySecondaryMotionAction('Jump_Land'), 'land');
assert.equal(classifySecondaryMotionAction('walk_forward'), 'walk');
assert.ok(Object.keys(SECONDARY_MOTION_ACTIONS).includes('breath') === false);
assert.notEqual(FEMALE_SECONDARY_MOTION_PRESET.breastLeft.stiffness, FEMALE_SECONDARY_MOTION_PRESET.gluteLeft.stiffness);
assert.equal(physics.setZoneConfig('breastLeft', { mass: 0, stiffness: 1, damping: 1, response: 1 }), false);

const walk = physics.step({ action: 'walk', phase: 1.1, dt: 1 / 60 });
physics.reset();
const run = physics.step({ action: 'run', phase: 1.1, dt: 1 / 60 });
assert.notDeepEqual(walk.breastLeft, run.breastLeft, 'correr y caminar deben generar respuestas diferentes');
assert.notDeepEqual(walk.gluteLeft, run.gluteLeft, 'glúteos deben responder a la intensidad de la acción');

physics.reset();
const breathA = physics.step({ action: 'idle', phase: 0.5, breathing: true });
physics.reset();
const breathB = physics.step({ action: 'idle', phase: 0.5, breathing: false });
assert.notDeepEqual(breathA.breastLeft, breathB.breastLeft, 'la respiración debe aportar movimiento sutil');

physics.setIntensity(0);
const still = physics.step({ acceleration: { x: 4, y: 2, z: 1 }, action: 'run' });
assert.deepEqual(still.breastLeft, { x: 0, y: 0, z: 0 });
physics.setIntensity(1);
physics.step({ action: 'land', impact: 1, phase: 2, dt: 1 / 30 });
physics.setIntensity(0);
physics.reset();
const reset = physics.step({ dt: 1 / 60, action: 'idle', phase: 0, breathing: false });
for (const name of physics.getZoneNames()) assert.deepEqual(reset[name], { x: 0, y: 0, z: 0 });
physics.setEnabled(false);
const disabled = physics.step({ action: 'jump', phase: 2 });
for (const name of physics.getZoneNames()) assert.deepEqual(disabled[name], { x: 0, y: 0, z: 0 });
console.log('Action-aware anatomical secondary-motion solver: PASS');
