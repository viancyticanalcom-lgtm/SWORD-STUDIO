/**
 * Lightweight anatomical secondary-motion solver for SWORD STUDIO.
 * Pure deterministic spring-damper simulation. It produces local offsets for
 * rig attachment points; it does not invent or rename bones in the base rig.
 */
export const FEMALE_SECONDARY_MOTION_PRESET = Object.freeze({
  breastLeft:  { mass: 1.00, stiffness: 34, damping: 8.2, response: 0.92 },
  breastRight: { mass: 0.97, stiffness: 32, damping: 7.8, response: 0.90 },
  gluteLeft:   { mass: 1.18, stiffness: 46, damping: 10.5, response: 0.66 },
  gluteRight:  { mass: 1.16, stiffness: 45, damping: 10.2, response: 0.65 },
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

  /**
   * input.acceleration is body acceleration in local character space (m/s²).
   * input.poseMotion is optional local motion from breathing/pose transitions.
   * dt is clamped and subdivided to avoid unstable jumps on slow Android frames.
   */
  step({ acceleration = vector(), poseMotion = vector(), dt = 1 / 60 } = {}) {
    const safeDt = clamp(Number(dt) || 1 / 60, 1 / 240, 1 / 20);
    const accel = copyVector(acceleration);
    const pose = copyVector(poseMotion);
    const result = {};
    for (const [name, state] of this.zones) {
      if (!this.enabled || this.intensity === 0) {
        state.offset = vector();
        state.velocity = vector();
        result[name] = { ...state.offset };
        continue;
      }
      const { mass, stiffness, damping, response } = state.config;
      const target = {
        x: clamp((-accel.x * 0.012 + pose.x) * response * this.intensity, -0.12, 0.12),
        y: clamp((-accel.y * 0.010 + pose.y) * response * this.intensity, -0.12, 0.12),
        z: clamp((-accel.z * 0.010 + pose.z) * response * this.intensity, -0.12, 0.12),
      };
      const substeps = Math.max(1, Math.ceil(safeDt / (1 / 120)));
      const h = safeDt / substeps;
      for (let i = 0; i < substeps; i++) {
        for (const axis of ['x', 'y', 'z']) {
          const displacement = target[axis] - state.offset[axis];
          const spring = displacement * stiffness;
          const drag = state.velocity[axis] * damping;
          const force = spring - drag;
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
