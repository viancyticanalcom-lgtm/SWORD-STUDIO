// Minimal GLB geometry reader for browsers and React Native.
// A glTF mesh may contain several primitives (often split by material). The
// previous reader silently kept only primitives[0], which could discard most
// of a character while still producing a valid-looking SkinnedMesh.
export interface GlbAttribute {
  array: Float32Array | Uint8Array | Uint16Array | Uint32Array | Int8Array | Int16Array;
  itemSize: number;
  normalized: boolean;
}
export interface GlbPrimitive {
  attributes: Record<string, GlbAttribute>;
  index: Uint16Array | Uint32Array;
}

const TYPES: Record<number, any> = {
  5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array,
};
const SIZES: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function ascii(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return s;
}

export function readGlb(buffer: ArrayBuffer): GlbPrimitive {
  const dv = new DataView(buffer);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB');
  const jsonLen = dv.getUint32(12, true);
  const json = JSON.parse(decodeURIComponent(escape(ascii(new Uint8Array(buffer, 20, jsonLen)))));
  const binStart = 20 + jsonLen + 8;
  const read = (i: number): GlbAttribute => {
    const acc = json.accessors[i];
    const view = json.bufferViews[acc.bufferView];
    const T = TYPES[acc.componentType];
    const size = SIZES[acc.type];
    const out = new T(acc.count * size);
    const start = binStart + (view.byteOffset ?? 0) + (acc.byteOffset ?? 0);
    const stride = view.byteStride ?? size * T.BYTES_PER_ELEMENT;
    if (stride === size * T.BYTES_PER_ELEMENT && start % T.BYTES_PER_ELEMENT === 0) {
      out.set(new T(buffer, start, acc.count * size));
    } else {
      const getter = ({ 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' } as any)[acc.componentType];
      for (let e = 0; e < acc.count; e++) for (let k = 0; k < size; k++) {
        out[e * size + k] = (dv as any)[getter](start + e * stride + k * T.BYTES_PER_ELEMENT, true);
      }
    }
    return { array: out, itemSize: size, normalized: !!acc.normalized };
  };

  const primitives = (json.meshes?.[0]?.primitives || []).filter((p: any) => p.mode === undefined || p.mode === 4);
  if (!primitives.length) throw new Error('GLB mesh has no triangle primitives.');

  const parsed = primitives.map((primitive: any) => {
    const attributes: Record<string, GlbAttribute> = {};
    for (const [name, accessor] of Object.entries(primitive.attributes || {})) attributes[name] = read(accessor as number);
    const vertexCount = attributes.POSITION?.array.length ? attributes.POSITION.array.length / 3 : 0;
    if (!vertexCount) throw new Error('GLB primitive has no POSITION vertices.');
    const index = primitive.indices === undefined
      ? Uint32Array.from({ length: vertexCount }, (_, i) => i)
      : read(primitive.indices).array;
    return { attributes, index, vertexCount, accessorLayout: JSON.stringify(Object.entries(primitive.attributes || {}).sort(([a], [b]) => a.localeCompare(b))) };
  });

  const first = parsed[0];
  const sameVertexLayout = parsed.every(p => p.accessorLayout === first.accessorLayout);
  const attributeNames = Object.keys(first.attributes).sort();
  if (!sameVertexLayout) {
    for (const primitive of parsed) {
      const names = Object.keys(primitive.attributes).sort();
      if (JSON.stringify(names) !== JSON.stringify(attributeNames)) {
        throw new Error('GLB primitives use incompatible vertex attributes; refusing to drop character geometry.');
      }
      for (const name of attributeNames) {
        const a = first.attributes[name], b = primitive.attributes[name];
        if (a.itemSize !== b.itemSize || a.normalized !== b.normalized || a.array.constructor !== b.array.constructor) {
          throw new Error('GLB primitives use incompatible ' + name + ' attributes.');
        }
      }
    }
  }

  const attributes: Record<string, GlbAttribute> = {};
  if (sameVertexLayout) {
    for (const name of attributeNames) attributes[name] = first.attributes[name];
  } else {
    for (const name of attributeNames) {
      const source = first.attributes[name];
      const total = parsed.reduce((sum, p) => sum + p.attributes[name].array.length, 0);
      const merged = new (source.array.constructor as any)(total);
      let at = 0;
      for (const p of parsed) { merged.set(p.attributes[name].array, at); at += p.attributes[name].array.length; }
      attributes[name] = { array: merged, itemSize: source.itemSize, normalized: source.normalized };
    }
  }

  const totalIndices = parsed.reduce((sum, p) => sum + p.index.length, 0);
  let maxIndex = 0;
  for (const p of parsed) for (let i = 0; i < p.index.length; i++) {
    const value = Number(p.index[i]) + (sameVertexLayout ? 0 : parsed.slice(0, parsed.indexOf(p)).reduce((sum, prior) => sum + prior.vertexCount, 0));
    if (value > maxIndex) maxIndex = value;
  }
  const IndexType = maxIndex > 65535 ? Uint32Array : Uint16Array;
  const index = new IndexType(totalIndices);
  let indexAt = 0, vertexOffset = 0;
  for (const p of parsed) {
    for (let i = 0; i < p.index.length; i++) index[indexAt++] = Number(p.index[i]) + (sameVertexLayout ? 0 : vertexOffset);
    if (!sameVertexLayout) vertexOffset += p.vertexCount;
  }
  return { attributes, index };
}

/** Convert a (possibly normalized integer) attribute to float values. */
export function toFloat(a: GlbAttribute): Float32Array {
  if (a.array instanceof Float32Array) return a.array;
  const out = new Float32Array(a.array.length);
  const max = a.normalized
    ? a.array instanceof Uint8Array ? 255 : a.array instanceof Uint16Array ? 65535 : a.array instanceof Int8Array ? 127 : a.array instanceof Int16Array ? 32767 : 1
    : 1;
  for (let i = 0; i < out.length; i++) out[i] = a.normalized && max !== 1 ? Math.max(-1, a.array[i] / max) : a.array[i];
  return out;
}
