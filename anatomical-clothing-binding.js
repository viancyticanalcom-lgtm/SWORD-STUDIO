/**
 * Secondary-motion binding for equipped garments.
 * Applies the same four anatomical anchor offsets to nearby garment vertices.
 * Geometry is cloned once per equipped mesh, preserving UVs, skin indices,
 * skin weights, morph attributes and the original source geometry.
 */
const ZONES = ['breastLeft', 'breastRight', 'gluteLeft', 'gluteRight'];
const RADII = {
  breastLeft: [0.235, 0.22, 0.205],
  breastRight: [0.235, 0.22, 0.205],
  gluteLeft: [0.27, 0.235, 0.24],
  gluteRight: [0.27, 0.235, 0.24],
};
const BASES = {
  breastLeft: [-0.075, 0.015, 0.055],
  breastRight: [0.075, 0.015, 0.055],
  gluteLeft: [-0.075, -0.055, -0.045],
  gluteRight: [0.075, -0.055, -0.045],
};

export function computeClothingZoneWeight(normalizedDistanceSquared) {
  const d2 = Number(normalizedDistanceSquared);
  return Number.isFinite(d2) && d2 >= 0 && d2 < 4 ? Math.exp(-d2 * 1.15) : 0;
}

export function createAnatomicalClothingBinding(THREE, root, anchors, getMeshes = () => []) {
  if (!THREE || !root || typeof getMeshes !== 'function') {
    return { available: false, reason: 'Faltan dependencias para enlazar las prendas.' };
  }
  const bindings = new Map();
  const inverseMesh = new THREE.Matrix4();
  const map = new THREE.Matrix4();
  const map3 = new THREE.Matrix3();
  const vertex = new THREE.Vector3();
  const center = new THREE.Vector3();
  const temp = new THREE.Vector3();
  let elapsed = 0;
  let disposed = false;

  function build(mesh) {
    if (!mesh?.geometry?.attributes?.position || mesh === root) return null;
    const source = mesh.geometry;
    const geometry = source.clone();
    const position = geometry.attributes.position;
    const base = new Float32Array(position.array);
    const weights = {};
    root.updateMatrixWorld(true);
    mesh.updateMatrixWorld(true);
    for (const zone of ZONES) {
      const anchor = anchors?.[zone];
      if (!anchor?.parent) return null;
      center.copy(anchor.getWorldPosition(new THREE.Vector3()));
      root.worldToLocal(center);
      const radius = RADII[zone];
      const values = new Float32Array(position.count);
      let affected = 0;
      for (let i = 0; i < position.count; i++) {
        vertex.fromBufferAttribute(position, i);
        mesh.localToWorld(vertex);
        root.worldToLocal(vertex);
        const dx = (vertex.x - center.x) / radius[0];
        const dy = (vertex.y - center.y) / radius[1];
        const dz = (vertex.z - center.z) / radius[2];
        const weight = computeClothingZoneWeight(dx * dx + dy * dy + dz * dz);
        values[i] = weight;
        if (weight > 0.025) affected++;
      }
      weights[zone] = values;
      if (affected < 3) return null;
    }
    mesh.geometry = geometry;
    return { mesh, source, geometry, base, weights, vertexCount: position.count };
  }

  function refresh() {
    if (disposed) return { garmentCount: 0, affectedVertices: 0 };
    const next = new Set((getMeshes() || []).filter(mesh => mesh?.isMesh && mesh.geometry?.attributes?.position));
    for (const [mesh, binding] of bindings) {
      if (!next.has(mesh) || mesh.geometry !== binding.geometry) {
        if (mesh.geometry === binding.geometry) mesh.geometry = binding.source;
        binding.geometry.dispose?.();
        bindings.delete(mesh);
      }
    }
    for (const mesh of next) {
      if (bindings.has(mesh)) continue;
      const binding = build(mesh);
      if (binding) bindings.set(mesh, binding);
    }
    let affectedVertices = 0;
    for (const binding of bindings.values()) {
      for (const values of Object.values(binding.weights)) {
        for (const weight of values) if (weight > 0.025) affectedVertices++;
      }
    }
    return { garmentCount: bindings.size, affectedVertices };
  }

  function update(delta = 1 / 60) {
    if (disposed) return false;
    elapsed += Math.max(0, Number(delta) || 0);
    if (elapsed < 1 / 30) return false;
    elapsed = 0;
    root.updateMatrixWorld(true);
    for (const binding of bindings.values()) {
      const { mesh, geometry, base, weights } = binding;
      if (mesh.geometry !== geometry) continue;
      mesh.updateMatrixWorld(true);
      inverseMesh.copy(mesh.matrixWorld).invert();
      const position = geometry.attributes.position;
      position.array.set(base);
      for (const zone of ZONES) {
        const anchor = anchors[zone];
        const baseAnchor = BASES[zone];
        temp.copy(anchor.position).sub(new THREE.Vector3(...baseAnchor));
        map.copy(inverseMesh).multiply(anchor.parent.matrixWorld);
        map3.setFromMatrix4(map);
        temp.applyMatrix3(map3);
        const influence = weights[zone];
        for (let i = 0; i < position.count; i++) {
          const weight = influence[i];
          if (weight < 0.001) continue;
          const offset = i * 3;
          position.array[offset] += temp.x * weight;
          position.array[offset + 1] += temp.y * weight;
          position.array[offset + 2] += temp.z * weight;
        }
      }
      position.needsUpdate = true;
      if (geometry.attributes.normal) {
        geometry.computeVertexNormals();
        geometry.attributes.normal.needsUpdate = true;
      }
      geometry.computeBoundingSphere();
    }
    return true;
  }

  function dispose() {
    disposed = true;
    for (const [mesh, binding] of bindings) {
      if (mesh.geometry === binding.geometry) mesh.geometry = binding.source;
      binding.geometry.dispose?.();
    }
    bindings.clear();
  }

  return {
    available: true,
    refresh,
    update,
    dispose,
    getStatus: () => {
      let affectedVertices = 0;
      for (const binding of bindings.values()) {
        for (const values of Object.values(binding.weights)) {
          for (const weight of values) if (weight > 0.025) affectedVertices++;
        }
      }
      return { garmentCount: bindings.size, affectedVertices, zones: [...ZONES] };
    },
  };
}
