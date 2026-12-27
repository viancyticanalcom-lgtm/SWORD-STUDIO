/**
 * Lightweight, action-aware secondary motion for female anatomy.
 * Deterministic spring-damper simulation. Outputs local control-point offsets;
 * actual skin deformation still requires weighted auxiliary bones in the asset.
 */
export const FEMALE_SECONDARY_MOTION_PRESET = Object.freeze({
  breastLeft:  { mass: 1.00, stiffness: 34, damping: 8.2, response: 0.92 },
  breastRight: { mass: 0.97, stiffness: 32, damping: 7.8, response: 0.90 },
  gluteLeft:   { mass: 1.18, stiffness: 46, damping: 10.5, response: 0.66 },
  gluteRight:  { mass: 1.16, stiffness: 45, damping: 10.2, response: 0.65 },
});

export const SECONDARY_MOTION_ACTIONS = Object.freeze({
  idle:   { cadence: 0.7, vertical: 0.001, lateral: 0.0005, depth: 0.0005, breast: 0.45, glute: 0.2 },
  walk:   { cadence: 2.35, vertical: 0.025, lateral: 0.012, depth: 0.009, breast: 0.9, glute: 0.7 },
  run:    { cadence: 7.2, vertical: 0.085, lateral: 0.032, depth: 0.024, breast: 1.35, glute: 1.1 },
  sneak:  { cadence: 2.0, vertical: 0.012, lateral: 0.006, depth: 0.005, breast: 0.58, glute: 0.48 },
  march:  { cadence: 3.3, vertical: 0.038, lateral: 0.016, depth: 0.012, breast: 1.0, glute: 0.82 },
  jump:   { cadence: 2.6, vertical: 0.12, lateral: 0.008, depth: 0.012, breast: 1.45, glute: 0.95 },
  land:   { cadence: 1.0, vertical: 0.2, lateral: 0.018, depth: 0.035, breast: 1.55, glute: 1.3 },
  crouch: { cadence: 0.8, vertical: 0.004, lateral: 0.002, depth: 0.018, breast: 0.42, glute: 0.62 },
  turn:   { cadence: 1.1, vertical: 0.003, lateral: 0.045, depth: 0.025, breast: 0.82, glute: 0.72 },
  sit:    { cadence: 0.45, vertical: 0.002, lateral: 0.001, depth: 0.004, breast: 0.24, glute: 0.3 },
  dance:  { cadence: 2.0, vertical: 0.045, lateral: 0.035, depth: 0.025, breast: 1.2, glute: 1.15 },
  stretch:{ cadence: 0.55, vertical: 0.004, lateral: 0.006, depth: 0.009, breast: 0.38, glute: 0.24 },
});

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const vector = () => ({ x: 0, y: 0, z: 0 });
const copyVector = value => ({ x: Number(value?.x) || 0, y: Number(value?.y) || 0, z: Number(value?.z) || 0 });

function validConfig(config) {
  return config && Number.isFinite(config.mass) && config.mass > 0 &&
    Number.isFinite(config.stiffness) && config.stiffness > 0 &&
    Number.isFinite(config.damping) && config.damping >= 0 &&
    Number.isFinite(config.response) && config.response >= 0 && config.response <= 2;
}

export function classifySecondaryMotionAction(value = '') {
  const name = String(value).toLowerCase().replace(/[^a-z]/g, '');
  if (/(land|landing|touchdown)/.test(name)) return 'land';
  if (/(jump|leap|hop)/.test(name)) return 'jump';
  if (/(run|sprint)/.test(name)) return 'run';
  if (/(walk|walking)/.test(name)) return 'walk';
  if (/(sneak|stealth)/.test(name)) return 'sneak';
  if (/(march)/.test(name)) return 'march';
  if (/(crouch|bend|squat)/.test(name)) return 'crouch';
  if (/(turn|twist|look)/.test(name)) return 'turn';
  if (/(sit|seated)/.test(name)) return 'sit';
  if (/(dance)/.test(name)) return 'dance';
  if (/(stretch|reach)/.test(name)) return 'stretch';
  return 'idle';
}

export class AnatomicalSecondaryMotion {
  constructor({ enabled = true, intensity = 1, preset = FEMALE_SECONDARY_MOTION_PRESET } = {}) {
    this.enabled = !!enabled;
    this.intensity = clamp(Number(intensity) || 0, 0, 1.5);
    this.zones = new Map();
    for (const [name, config] of Object.entries(preset)) {
      if (!validConfig(config)) throw new Error('Parámetros físicos inválidos en ' + name);
      this.zones.set(name, { config: { ...config }, offset: vector(), velocity: vector() });
    }
  }

  setEnabled(enabled) { this.enabled = !!enabled; }
  setIntensity(value) { this.intensity = clamp(Number(value) || 0, 0, 1.5); }

  setZoneConfig(name, config) {
    if (!this.zones.has(name) || !validConfig(config)) return false;
    this.zones.get(name).config = { ...config };
    return true;
  }

  buildActionInput({ action = 'idle', phase = 0, breathing = true, impact = 0, acceleration = vector(), motionSourceAvailable = false } = {}) {
    const profile = SECONDARY_MOTION_ACTIONS[classifySecondaryMotionAction(action)] || SECONDARY_MOTION_ACTIONS.idle;
    const t = Number(phase) || 0;
    const wave = Math.sin(t * profile.cadence);
    const doubleWave = Math.sin(t * profile.cadence * 2);
    const breath = breathing ? Math.sin(t * 0.72) * 0.0032 : 0;
    const drive = motionSourceAvailable
      ? { x: 0, y: breath, z: 0 }
      : {
          x: -Math.cos(t * profile.cadence) * profile.lateral,
          y: -doubleWave * profile.vertical + breath,
          z: wave * profile.depth,
        };
    const external = copyVector(acceleration);
    const impactPulse = clamp(Number(impact) || 0, 0, 1.5);
    drive.y -= impactPulse * 0.12;
    drive.z += impactPulse * 0.018;
    const scale = classifySecondaryMotionAction(action) === 'run' ? 1.0 : 0.82;
    return {
      acceleration: {
        x: external.x + drive.x * 80,
        y: external.y + drive.y * 80,
        z: external.z + drive.z * 80,
      },
      poseMotion: { x: 0, y: breath, z: 0 },
      zoneScale: { breast: profile.breast * scale, glute: profile.glute * scale },
    };
  }

  step({ acceleration = vector(), zoneAccelerations = null, motionSourceAvailable = false, poseMotion = vector(), dt = 1 / 60, action = 'idle', phase = 0, breathing = true, impact = 0 } = {}) {
    const safeDt = clamp(Number(dt) || 1 / 60, 1 / 240, 1 / 20);
    const actionInput = this.buildActionInput({ action, phase, breathing, impact, acceleration, motionSourceAvailable });
    const accel = actionInput.acceleration;
    const pose = copyVector(poseMotion);
    pose.x += actionInput.poseMotion.x;
    pose.y += actionInput.poseMotion.y;
    pose.z += actionInput.poseMotion.z;
    const result = {};
    for (const [name, state] of this.zones) {
      if (!this.enabled || this.intensity === 0) {
        state.offset = vector();
        state.velocity = vector();
        result[name] = { ...state.offset };
        continue;
      }
      const { mass, stiffness, damping, response } = state.config;
      const isBreast = name.startsWith('breast');
      const side = /Right$/.test(name) ? -1 : 1;
      const zoneScale = isBreast ? actionInput.zoneScale.breast : actionInput.zoneScale.glute;
      const phaseOffset = isBreast ? (side < 0 ? 0.16 : 0) : (side < 0 ? 0.08 : 0);
      const sideWave = Math.sin((Number(phase) || 0) * (isBreast ? 1.7 : 1.1) + phaseOffset);
      const zoneAccel = copyVector(zoneAccelerations?.[name] || accel);
      const target = {
        x: clamp((-zoneAccel.x * 0.012 + pose.x + sideWave * (isBreast ? 0.0008 : 0.00045)) * response * this.intensity * zoneScale, -0.12, 0.12),
        y: clamp((-zoneAccel.y * 0.010 + pose.y) * response * this.intensity * zoneScale, -0.12, 0.12),
        z: clamp((-zoneAccel.z * 0.010 + pose.z + sideWave * (isBreast ? 0.00065 : 0.00035)) * response * this.intensity * zoneScale, -0.12, 0.12),
      };
      const substeps = Math.max(1, Math.ceil(safeDt / (1 / 120)));
      const h = safeDt / substeps;
      for (let i = 0; i < substeps; i++) {
        for (const axis of ['x', 'y', 'z']) {
          const displacement = target[axis] - state.offset[axis];
          const force = displacement * stiffness - state.velocity[axis] * damping;
          state.velocity[axis] += (force / mass) * h;
          state.offset[axis] += state.velocity[axis] * h;
        }
      }
      result[name] = { ...state.offset };
    }
    return result;
  }

  reset() {
    for (const state of this.zones.values()) {
      state.offset = vector();
      state.velocity = vector();
    }
  }

  getZoneNames() { return [...this.zones.keys()]; }
}
