import { BufferAttribute } from 'three';

const readShape = (pkg, config, evaluateShape) => {
  const P = evaluateShape(pkg, config, new Float32Array(pkg.base.length));
  let ground = 0;
  for (const index of pkg.manifest.groundVerts || []) ground += P[index * 3 + 1];
  ground /= Math.max(1, pkg.manifest.groundVerts?.length || 0);
  for (let i = 1; i < P.length; i += 3) P[i] -= ground;
  return P;
};

const scaleFor = (P, box) => [box.x, box.y, box.z].map((axis, k) => {
  const distance = Math.abs(P[axis[0] * 3 + k] - P[axis[1] * 3 + k]);
  return distance / Math.max(1e-5, Math.abs(axis[2]));
});

const fittedPositions = (model, P) => {
  const fitting = model.proxy.fitting;
  const scale = scaleFor(P, model.proxy.bounding_box);
  const result = new Float32Array(fitting.length * 3);
  for (let i = 0; i < fitting.length; i++) {
    const [refs, weights, offset] = fitting[i];
    for (let k = 0; k < 3; k++) {
      result[i * 3 + k] =
        P[refs[0] * 3 + k] * weights[0] +
        P[refs[1] * 3 + k] * weights[1] +
        P[refs[2] * 3 + k] * weights[2] +
        offset[k] * scale[k];
    }
  }
  return result;
};

const faceTriangles = face => {
  if (face.length === 3) return [[0, 1, 2]];
  const triangles = [];
  for (let i = 1; i < face.length - 1; i++) triangles.push([0, i, i + 1]);
  return triangles;
};

const smoothNormals = (faces, positions, vertexCount) => {
  const sums = new Float32Array(vertexCount * 3);
  for (const face of faces) {
    for (const tri of faceTriangles(face)) {
      const a = face[tri[0]], b = face[tri[1]], c = face[tri[2]];
      const ax = positions[a * 3], ay = positions[a * 3 + 1], az = positions[a * 3 + 2];
      const ux = positions[b * 3] - ax, uy = positions[b * 3 + 1] - ay, uz = positions[b * 3 + 2] - az;
      const vx = positions[c * 3] - ax, vy = positions[c * 3 + 1] - ay, vz = positions[c * 3 + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const id of [a, b, c]) {
        sums[id * 3] += nx; sums[id * 3 + 1] += ny; sums[id * 3 + 2] += nz;
      }
    }
  }
  for (let i = 0; i < vertexCount; i++) {
    const o = i * 3, length = Math.hypot(sums[o], sums[o + 1], sums[o + 2]) || 1;
    sums[o] /= length; sums[o + 1] /= length; sums[o + 2] /= length;
  }
  return sums;
};

const makeTemplate = (model, start) => {
  const sources = [], uvs = [], indices = [];
  const vertexMap = new Map();
  const faces = model.mesh.faces;
  const uvFaces = model.mesh.uv_faces || faces;
  for (let f = 0; f < faces.length; f++) {
    const face = faces[f], uvFace = uvFaces[f] || face;
    for (const tri of faceTriangles(face)) {
      for (const corner of tri) {
        const source = face[corner];
        const uvIndex = uvFace[corner] ?? source;
        // Donor UVs are replaced by live body UVs after fitting, so keep one
        // actual mesh vertex per source vertex. This also closes UV seams on the rim.
        const key = String(source);
        let local = vertexMap.get(key);
        if (local === undefined) {
          local = sources.length;
          vertexMap.set(key, local);
          const uv = model.mesh.uv_coordinates[uvIndex];
          sources.push(source);
          uvs.push(uv[0], uv[1]);
        }
        indices.push(start + local);
      }
    }
  }
  return { model, start, sources: Uint32Array.from(sources), uvs: Float32Array.from(uvs), indices, deleteVerts: model.proxy.delete_verts || [] };
};

const boundaryVerticesFromFaces = faces => {
  const edges = new Map();
  const add = (a,b) => {
    const key = a < b ? a + ',' + b : b + ',' + a;
    const item = edges.get(key);
    if (item) item.count++;
    else edges.set(key,{a,b,count:1});
  };
  for (const face of faces) {
    for (let i=0;i<face.length;i++) add(face[i],face[(i+1)%face.length]);
  }
  const boundary = new Set();
  for (const edge of edges.values()) if(edge.count===1){boundary.add(edge.a);boundary.add(edge.b);}
  return [...boundary];
};

const boundaryLoopsFromIndex = indexArray => {
  const edges = new Map();
  for (let i = 0; i + 2 < indexArray.length; i += 3) {
    const tri = [indexArray[i], indexArray[i + 1], indexArray[i + 2]];
    for (let e = 0; e < 3; e++) {
      const a = tri[e], b = tri[(e + 1) % 3];
      const key = a < b ? a + ',' + b : b + ',' + a;
      const edge = edges.get(key);
      if (edge) edge.count++;
      else edges.set(key, { a, b, count: 1 });
    }
  }
  const adjacency = new Map();
  for (const edge of edges.values()) if (edge.count === 1) {
    if (!adjacency.has(edge.a)) adjacency.set(edge.a, []);
    if (!adjacency.has(edge.b)) adjacency.set(edge.b, []);
    adjacency.get(edge.a).push(edge.b);
    adjacency.get(edge.b).push(edge.a);
  }
  const unused = new Set(adjacency.keys()), loops = [];
  while (unused.size) {
    const start = unused.values().next().value;
    const loop = [start];
    unused.delete(start);
    let previous = -1, current = start, closed = false;
    for (let guard = 0; guard < adjacency.size + 2; guard++) {
      const next = (adjacency.get(current) || []).find(id => id !== previous && (unused.has(id) || id === start));
      if (next === undefined) break;
      if (next === start) { closed = true; break; }
      loop.push(next);
      unused.delete(next);
      previous = current;
      current = next;
    }
    if (closed && loop.length >= 3 && loop.every(id => (adjacency.get(id) || []).length === 2)) loops.push(loop);
  }
  return loops;
};

const cutoutBoundaryLoops = (indexArray, mh, hidden) => {
  // HumanForge can expose multiple render vertices for one hm08 source vertex
  // (for example, at UV/material seams). Build the cutout in source topology,
  // not render-index topology, then return one representative render vertex
  // for each welded source vertex so the bridge uses the actual body geometry.
  const edges = new Map();
  const representatives = new Map();
  let keptFaces = 0, removedFaces = 0, mappedHiddenVertices = 0;
  const seenMapped = new Set();
  for (let i = 0; i < mh.length; i++) {
    if (hidden[mh[i]]) { mappedHiddenVertices++; seenMapped.add(mh[i]); }
  }
  const add = (renderA, renderB, removed) => {
    const a = mh[renderA], b = mh[renderB];
    if (a === b) return;
    if (!representatives.has(a)) representatives.set(a, renderA);
    if (!representatives.has(b)) representatives.set(b, renderB);
    const key = a < b ? a + ',' + b : b + ',' + a;
    let edge = edges.get(key);
    if (!edge) {
      edge = { a, b, kept: 0, removed: 0 };
      edges.set(key, edge);
    }
    if (removed) edge.removed++; else edge.kept++;
  };
  for (let i = 0; i + 2 < indexArray.length; i += 3) {
    const a = indexArray[i], b = indexArray[i + 1], c = indexArray[i + 2];
    const removed = !!(hidden[mh[a]] || hidden[mh[b]] || hidden[mh[c]]);
    if (removed) removedFaces++; else keptFaces++;
    add(a, b, removed);
    add(b, c, removed);
    add(c, a, removed);
  }
  const adjacency = new Map();
  let mixedEdges = 0;
  for (const edge of edges.values()) {
    if (!edge.kept || !edge.removed) continue;
    mixedEdges++;
    if (!adjacency.has(edge.a)) adjacency.set(edge.a, []);
    if (!adjacency.has(edge.b)) adjacency.set(edge.b, []);
    adjacency.get(edge.a).push(edge.b);
    adjacency.get(edge.b).push(edge.a);
  }
  const degreeCounts = {};
  for (const neighbors of adjacency.values()) {
    const degree = String(neighbors.length);
    degreeCounts[degree] = (degreeCounts[degree] || 0) + 1;
  }
  const unused = new Set(adjacency.keys()), loops = [];
  while (unused.size) {
    const start = unused.values().next().value;
    const loop = [start];
    unused.delete(start);
    let previous = -1, current = start, closed = false;
    for (let guard = 0; guard < adjacency.size + 2; guard++) {
      const next = (adjacency.get(current) || []).find(id => id !== previous && (unused.has(id) || id === start));
      if (next === undefined) break;
      if (next === start) { closed = true; break; }
      loop.push(next);
      unused.delete(next);
      previous = current;
      current = next;
    }
    if (closed && loop.length >= 3 && loop.every(id => (adjacency.get(id) || []).length === 2)) {
      loops.push(loop.map(source => representatives.get(source)));
    }
  }
  return { loops, stats: { mappedHiddenVertices, uniqueHiddenSources: seenMapped.size, keptFaces, removedFaces, mixedEdges, cutoutVertices: adjacency.size, degreeCounts, weldedSourceVertices: true } };
};

const loopCoordinates = (loop, position) => loop.map(id => [position.getX(id), position.getY(id), position.getZ(id)]);
const distance3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sampleClosedLoop = (points, fraction) => {
  const lengths = [];
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const length = distance3(points[i], points[(i + 1) % points.length]);
    lengths.push(length); total += length;
  }
  if (total < 1e-8) return points[0];
  let target = ((fraction % 1) + 1) % 1 * total;
  for (let i = 0; i < points.length; i++) {
    if (target <= lengths[i] || i === points.length - 1) {
      const t = lengths[i] > 1e-8 ? Math.min(1, target / lengths[i]) : 0;
      const a = points[i], b = points[(i + 1) % points.length];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
    target -= lengths[i];
  }
  return points[0];
};

const alignBoundaryLoops = (donorLoop, bodyLoop, position) => {
  const donorPoints = loopCoordinates(donorLoop, position);
  const rawBody = loopCoordinates(bodyLoop, position);
  let best = null;
  for (const reverse of [false, true]) {
    const sourceIds = reverse ? [...bodyLoop].reverse() : bodyLoop;
    const points = reverse ? [...rawBody].reverse() : rawBody;
    for (let shift = 0; shift < points.length; shift++) {
      const candidatePoints = points.slice(shift).concat(points.slice(0, shift));
      let sum = 0, max = 0;
      for (let sample = 0; sample < 48; sample++) {
        const delta = distance3(sampleClosedLoop(donorPoints, sample / 48), sampleClosedLoop(candidatePoints, sample / 48));
        sum += delta; max = Math.max(max, delta);
      }
      const mean = sum / 48;
      if (!best || mean < best.mean) best = {
        loop: sourceIds.slice(shift).concat(sourceIds.slice(0, shift)),
        mean, max, reverse, shift
      };
    }
  }
  return best;
};

const bridgeBoundaryLoops = (donorLoop, bodyLoop, position, normal) => {
  const donorPoints = loopCoordinates(donorLoop, position);
  const bodyPoints = loopCoordinates(bodyLoop, position);
  const cumulative = points => {
    const values = [0]; let total = 0;
    for (let i = 0; i < points.length; i++) {
      total += distance3(points[i], points[(i + 1) % points.length]);
      values.push(total);
    }
    return { values: values.map(value => total > 1e-8 ? value / total : 0) };
  };
  const d = cumulative(donorPoints), b = cumulative(bodyPoints);
  const triangles = [];
  let i = 0, j = 0;
  const add = (a, c, e) => {
    const ax=position.getX(a),ay=position.getY(a),az=position.getZ(a);
    const bx=position.getX(c),by=position.getY(c),bz=position.getZ(c);
    const cx=position.getX(e),cy=position.getY(e),cz=position.getZ(e);
    const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const refX=normal.getX(a)+normal.getX(c)+normal.getX(e);
    const refY=normal.getY(a)+normal.getY(c)+normal.getY(e);
    const refZ=normal.getZ(a)+normal.getZ(c)+normal.getZ(e);
    if (nx*refX+ny*refY+nz*refZ < 0) triangles.push(a,e,c);
    else triangles.push(a,c,e);
  };
  while (i < donorLoop.length || j < bodyLoop.length) {
    const nextD = i < donorLoop.length ? d.values[i + 1] : Infinity;
    const nextB = j < bodyLoop.length ? b.values[j + 1] : Infinity;
    const donor = donorLoop[i % donorLoop.length], body = bodyLoop[j % bodyLoop.length];
    if (nextD <= nextB) { add(donor, donorLoop[(i + 1) % donorLoop.length], body); i++; }
    else { add(donor, bodyLoop[(j + 1) % bodyLoop.length], body); j++; }
  }
  return triangles;
};

const seamDistanceReport = (donorPoints, bodyPoints) => {
  if(!donorPoints.length || !bodyPoints.length) return {
    donorBoundaryVertices:donorPoints.length,
    bodyBoundaryVertices:bodyPoints.length,
    matched:0,mean:null,max:null
  };
  let total=0,max=0,matched=0;
  for(const point of donorPoints){
    let best=Infinity;
    for(const candidate of bodyPoints) best=Math.min(best,point.distanceTo(candidate));
    if(Number.isFinite(best)){total+=best;max=Math.max(max,best);matched++;}
  }
  return {
    donorBoundaryVertices:donorPoints.length,
    bodyBoundaryVertices:bodyPoints.length,
    matched,
    mean:Number((total/Math.max(1,matched)).toFixed(5)),
    max:Number(max.toFixed(5))
  };
};

const appendAttribute = (geometry, name, extraCount, itemSize, Type = Float32Array) => {
  const old = geometry.getAttribute(name);
  const oldArray = old?.array;
  const ArrayType = oldArray?.constructor || Type;
  const next = new ArrayType(((old?.count || 0) + extraCount) * itemSize);
  if (oldArray) next.set(oldArray);
  geometry.setAttribute(name, new BufferAttribute(next, itemSize, !!old?.normalized));
};

const buildSpatialGrid = (position, count, cellSize = 0.035) => {
  const grid = new Map();
  const key = (x, y, z) => Math.floor(x / cellSize) + ',' + Math.floor(y / cellSize) + ',' + Math.floor(z / cellSize);
  for (let i = 0; i < count; i++) {
    const k = key(position.getX(i), position.getY(i), position.getZ(i));
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(i);
  }
  return { grid, key, cellSize };
};

const nearestBodyVertex = (x, y, z, expectedNormal, spatial, position, bodyNormals) => {
  const gx = Math.floor(x / spatial.cellSize), gy = Math.floor(y / spatial.cellSize), gz = Math.floor(z / spatial.cellSize);
  let nearest = -1, best = Infinity;
  for (let radius = 1; radius <= 2; radius++) {
    for (let dx = -radius; dx <= radius; dx++) for (let dy = -radius; dy <= radius; dy++) for (let dz = -radius; dz <= radius; dz++) {
      const bucket = spatial.grid.get(spatial.key((gx + dx) * spatial.cellSize, (gy + dy) * spatial.cellSize, (gz + dz) * spatial.cellSize));
      if (!bucket) continue;
      for (const i of bucket) {
        const ax = position.getX(i) - x, ay = position.getY(i) - y, az = position.getZ(i) - z;
        const distance2 = ax * ax + ay * ay + az * az;
        const nx=bodyNormals.getX(i),ny=bodyNormals.getY(i),nz=bodyNormals.getZ(i);
        const alignment=Math.abs(nx*expectedNormal[0]+ny*expectedNormal[1]+nz*expectedNormal[2]);
        // Prefer the same local skin surface, not a nearby vertex on the opposite
        // side of a thin fold. A small normal penalty prevents atlas UVs jumping
        // to the back/inner pelvis and producing dark texture islands.
        const score=distance2+(1-alignment)*0.000025;
        if (score < best) { best = score; nearest = i; }
      }
    }
    if (nearest >= 0) break;
  }
  return nearest >= 0 ? nearest : 0;
};

/**
 * Merge the MHX2 hm08 anatomy meshes into the avatar's existing body geometry.
 * The fitted vertices follow the live MakeHuman shape; body faces marked by the
 * original delete_verts masks are removed so there is no second floating proxy.
 */
export function installIntegratedAnatomy({ avatar, pkg, config, gender, models, evaluateShape }) {
  const body = avatar.body;
  const geometry = body?.geometry;
  const mh = avatar.mh;
  const fullIndex = avatar.fullIndex;
  if (!geometry || !mh?.length || !fullIndex?.length || !evaluateShape) {
    throw new Error('La malla base no expone los datos hm08 necesarios para integrar la anatomía.');
  }
  if (pkg.manifest.vertexCount !== 19158 || pkg.manifest.body?.vertexCount !== 14517) {
    throw new Error('La anatomía MHX2 requiere la topología hm08 exacta (19158 vértices base / 14517 visibles).');
  }
  for (const model of [models.male, models.female]) {
    const maxReference = model.proxy.fitting.reduce((max, item) => Math.max(max, ...item[0]), 0);
    if (maxReference >= pkg.manifest.vertexCount) throw new Error('La malla anatómica no coincide con la topología hm08 cargada.');
  }
  const bodyVertexCount = geometry.getAttribute('position').count;
  if (bodyVertexCount !== mh.length || fullIndex.length % 3 !== 0) throw new Error('La geometría visible no coincide con el índice hm08.');
  const maleTemplate = makeTemplate(models.male, bodyVertexCount);
  const femaleTemplate = makeTemplate(models.female, bodyVertexCount + maleTemplate.sources.length);
  const templates = [maleTemplate, femaleTemplate];
  // Keep the exact body index generated by HumanForge for the current outfit.
  // Reuse it on every update instead of filtering the previously appended anatomy
  // triangles again, which progressively duplicated geometry and removed body faces.
  let lastInstalledIndexAttribute = null;
  let lastInstalledIndexHash = null;
  let currentBodyIndex = geometry.index?.array ? Array.from(geometry.index.array).filter(index => index < bodyVertexCount) : Array.from(fullIndex);
  const hashIndex = array => {
    let hash=2166136261;
    for(let i=0;i<array.length;i++){hash^=array[i];hash=Math.imul(hash,16777619);}
    return hash>>>0;
  };
  const extraCount = templates.reduce((sum, item) => sum + item.sources.length, 0);

  appendAttribute(geometry, 'position', extraCount, 3);
  appendAttribute(geometry, 'normal', extraCount, 3);
  appendAttribute(geometry, 'uv', extraCount, 2);
  appendAttribute(geometry, 'skinIndex', extraCount, 4, Uint16Array);
  appendAttribute(geometry, 'skinWeight', extraCount, 4);
  if (geometry.getAttribute('color')) {
    const oldColorCount = geometry.getAttribute('color').count;
    appendAttribute(geometry, 'color', extraCount, 3);
    const color = geometry.getAttribute('color');
    color.array.fill(1, oldColorCount * 3);
    color.needsUpdate = true;
  }
  if (geometry.morphAttributes.position?.length) {
    geometry.morphAttributes.position = geometry.morphAttributes.position.map(attribute => {
      const Type = attribute.array.constructor;
      const next = new Type((bodyVertexCount + extraCount) * 3);
      next.set(attribute.array);
      return new BufferAttribute(next, 3, !!attribute.normalized);
    });
  }

  const uvAttribute = geometry.getAttribute('uv');
  for (const template of templates) {
    for (let i = 0; i < template.uvs.length; i++) uvAttribute.array[(template.start * 2) + i] = template.uvs[i];
  }
  uvAttribute.needsUpdate = true;

  const update = (nextConfig = config, nextGender = gender) => {
    const P = readShape(pkg, nextConfig, evaluateShape);
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const skinIndex = geometry.getAttribute('skinIndex');
    const skinWeight = geometry.getAttribute('skinWeight');
    // Refresh HumanForge's outfit mask after garment changes, excluding appended anatomy vertices.
    const liveIndexAttribute = geometry.index;
    const liveIndexArray = liveIndexAttribute?.array;
    const liveIndexHash = liveIndexArray ? hashIndex(liveIndexArray) : null;
    if (liveIndexArray && (liveIndexAttribute !== lastInstalledIndexAttribute || liveIndexHash !== lastInstalledIndexHash)) {
      const bodyOnly = [];
      for (let i = 0; i + 2 < liveIndexArray.length; i += 3) {
        const a = liveIndexArray[i], b = liveIndexArray[i + 1], c = liveIndexArray[i + 2];
        if (a < bodyVertexCount && b < bodyVertexCount && c < bodyVertexCount) bodyOnly.push(a, b, c);
      }
      if (bodyOnly.length) currentBodyIndex = bodyOnly;
    }
    const bodySpatial = buildSpatialGrid(position, bodyVertexCount);
    const skinIndexArray = skinIndex.array;
    const skinWeightArray = skinWeight.array;

    const mode = ['female','male','both','none'].includes(nextConfig.anatomyMode) ? nextConfig.anatomyMode : (nextGender === 'male' ? 'male' : 'female');
    for (const template of templates) {
      const modelPositions = fittedPositions(template.model, P);
      const modelNormals = smoothNormals(template.model.mesh.faces, modelPositions, template.model.mesh.vertices.length);
      const donorBoundaryLoops = boundaryLoopsFromIndex(template.indices);
      const donorBoundary = new Set(donorBoundaryLoops.flat().map(target => template.sources[target - template.start]));
      for (let i = 0; i < template.sources.length; i++) {
        const source = template.sources[i];
        const target = template.start + i;
        const x = modelPositions[source * 3], y = modelPositions[source * 3 + 1], z = modelPositions[source * 3 + 2];
        let combinedLift = 0;
        if (mode === 'both' && template === maleTemplate && donorBoundary.size) {
          let rimDistance = Infinity;
          for (const rimSource of donorBoundary) {
            const dx=modelPositions[source*3]-modelPositions[rimSource*3];
            const dy=modelPositions[source*3+1]-modelPositions[rimSource*3+1];
            const dz=modelPositions[source*3+2]-modelPositions[rimSource*3+2];
            rimDistance=Math.min(rimDistance,Math.hypot(dx,dy,dz));
          }
          const t=Math.max(0,Math.min(1,rimDistance/.12));
          combinedLift=.045*t*t*(3-2*t);
        }
        const expectedNormal=[modelNormals[source*3],modelNormals[source*3+1],modelNormals[source*3+2]];
        const nearest = nearestBodyVertex(x, y + combinedLift, z, expectedNormal, bodySpatial, position, normal);
        const skinSources=geometry.userData.swordStudioAnatomySkinSource || (geometry.userData.swordStudioAnatomySkinSource=new Uint32Array(position.count));
        skinSources[target]=nearest;
        const bodyNx=normal.getX(nearest),bodyNy=normal.getY(nearest),bodyNz=normal.getZ(nearest);
        // Lift the fitted donor surface a few millimetres along the live skin
        // normal. This prevents coplanar overlap/z-fighting with the retained
        // body surface, especially on the male template's irregular pelvis seam.
        const surfaceOffset = 0.0035;
        position.setXYZ(target,
          x + bodyNx * surfaceOffset,
          y + combinedLift + bodyNy * surfaceOffset,
          z + bodyNz * surfaceOffset
        );
        // Donor genital atlases are not guaranteed to match the active HumanForge
        // skin atlas. Sample the nearest live body UV for BOTH templates.
        {
          const bodyUv=geometry.getAttribute('uv');
          uvAttribute.setXY(target,bodyUv.getX(nearest),bodyUv.getY(nearest));
        }
        let nx=modelNormals[source * 3],ny=modelNormals[source * 3 + 1],nz=modelNormals[source * 3 + 2];
        if(nx*bodyNx+ny*bodyNy+nz*bodyNz<0){nx=-nx;ny=-ny;nz=-nz;}
        // Ease the shading transition only along the open donor rim. Geometry
        // remains untouched until seam diagnostics can guide a true weld.
        if (donorBoundary.has(source)) {
          nx=nx*.72+bodyNx*.28; ny=ny*.72+bodyNy*.28; nz=nz*.72+bodyNz*.28;
          const length=Math.hypot(nx,ny,nz)||1; nx/=length; ny/=length; nz/=length;
        }
        normal.setXYZ(target,nx,ny,nz);
        let weightTotal = 0;
        for (let slot = 0; slot < 4; slot++) {
          skinIndexArray[target * 4 + slot] = skinIndex.array[nearest * 4 + slot] || 0;
          const weight = skinWeight.array[nearest * 4 + slot] || 0;
          skinWeightArray[target * 4 + slot] = weight;
          weightTotal += weight;
        }
        if (weightTotal <= 1e-6) skinWeightArray[target * 4] = 1;
        else for (let slot = 0; slot < 4; slot++) skinWeightArray[target * 4 + slot] /= weightTotal;
      }
    }

    const activeTemplates = mode === 'none' ? [] : mode === 'both' ? [maleTemplate, femaleTemplate] : [mode === 'male' ? maleTemplate : femaleTemplate];
    const hidden = new Uint8Array(pkg.manifest.vertexCount);
    for (const template of activeTemplates) {
      for (let i = 0; i < hidden.length; i++) if (template.deleteVerts[i]) hidden[i] = 1;
    }
    const indices = [];
    for (let i = 0; i < currentBodyIndex.length; i += 3) {
      const a = mh[currentBodyIndex[i]], b = mh[currentBodyIndex[i + 1]], c = mh[currentBodyIndex[i + 2]];
      if (!(hidden[a] || hidden[b] || hidden[c])) indices.push(currentBodyIndex[i], currentBodyIndex[i + 1], currentBodyIndex[i + 2]);
    }
    const keptBodyIndexCount = indices.length;
    // Find each real cutout loop and stitch it to the corresponding donor rim.
    // The bridge reuses existing indexed vertices, connecting the two surfaces
    // into one shell instead of hiding the gap with color or surface offsets.
    const cutout = cutoutBoundaryLoops(currentBodyIndex, mh, hidden);
    const bodyBoundaryLoops = cutout.loops;
    // Diagnose each donor's cutout independently. In combined mode the union
    // mask can merge adjacent/overlapping deletion regions into one rim, so
    // report whether each original mask still defines its own closed rim.
    const templateCutouts = new Map();
    for (const template of activeTemplates) {
      const ownHidden = new Uint8Array(pkg.manifest.vertexCount);
      for (let i = 0; i < ownHidden.length; i++) if (template.deleteVerts[i]) ownHidden[i] = 1;
      const ownCutout = cutoutBoundaryLoops(currentBodyIndex, mh, ownHidden);
      templateCutouts.set(template, ownCutout);
    }
    const usedBodyLoops = new Set();
    const seamReports = [];
    for (const template of activeTemplates) {
      const donorLoops = boundaryLoopsFromIndex(template.indices);
      for (const donorLoop of donorLoops) {
        let best = null, bestIndex = -1;
        for (let candidateIndex = 0; candidateIndex < bodyBoundaryLoops.length; candidateIndex++) {
          if (usedBodyLoops.has(candidateIndex)) continue;
          const match = alignBoundaryLoops(donorLoop, bodyBoundaryLoops[candidateIndex], position);
          if (!best || match.mean < best.mean) { best = match; bestIndex = candidateIndex; }
        }
        const report = {
          name: template.model.proxy?.name || 'donor',
          donorBoundaryVertices: donorLoop.length,
          bodyBoundaryVertices: bestIndex >= 0 ? bodyBoundaryLoops[bestIndex].length : 0,
          mean: best ? Number(best.mean.toFixed(5)) : null,
          max: best ? Number(best.max.toFixed(5)) : null,
          bridged: false,
          bridgeTriangles: 0,
          topology: cutout.stats,
          donorCutoutTopology: templateCutouts.get(template)?.stats || null,
          donorCutoutLoopSizes: (templateCutouts.get(template)?.loops || []).map(loop => loop.length)
        };
        // Never stretch a bridge across an unrelated body opening. If the fitted
        // loops do not physically meet, report the mismatch instead of faking it.
        if (best && best.mean <= 0.045 && best.max <= 0.12) {
          const bridge = bridgeBoundaryLoops(donorLoop, best.loop, position, normal);
          if (bridge.length) {
            indices.push(...bridge);
            usedBodyLoops.add(bestIndex);
            report.bridged = true;
            report.bridgeTriangles = bridge.length / 3;
          }
        }
        seamReports.push(report);
      }
    }
    for (const template of activeTemplates) {
      const activeIndices = template.indices.slice();
      for (let i = 0; i < activeIndices.length; i += 3) {
        const a=activeIndices[i], b=activeIndices[i+1], c=activeIndices[i+2];
        const abx=position.getX(b)-position.getX(a), aby=position.getY(b)-position.getY(a), abz=position.getZ(b)-position.getZ(a);
        const acx=position.getX(c)-position.getX(a), acy=position.getY(c)-position.getY(a), acz=position.getZ(c)-position.getZ(a);
        const crossX=aby*acz-abz*acy, crossY=abz*acx-abx*acz, crossZ=abx*acy-aby*acx;
        const normalX=normal.getX(a)+normal.getX(b)+normal.getX(c);
        const normalY=normal.getY(a)+normal.getY(b)+normal.getY(c);
        const normalZ=normal.getZ(a)+normal.getZ(b)+normal.getZ(c);
        if (crossX*normalX+crossY*normalY+crossZ*normalZ<0) {
          activeIndices[i+1]=c; activeIndices[i+2]=b;
        }
      }
      indices.push(...activeIndices);
    }
    geometry.setIndex(indices);
    lastInstalledIndexAttribute = geometry.index;
    lastInstalledIndexHash = hashIndex(geometry.index.array);
    position.needsUpdate = true;
    normal.needsUpdate = true;
    uvAttribute.needsUpdate = true;
    skinIndex.needsUpdate = true;
    skinWeight.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    body.frustumCulled = false;
    return { gender: nextGender, anatomyMode: mode, mergedVertices: activeTemplates.reduce((sum, item) => sum + item.sources.length, 0), removedBodyTriangles: (currentBodyIndex.length - keptBodyIndexCount) / 3, seamReports };
  };

  return { update, result: null, bodyVertexCount, addedVertices: extraCount };
}

export async function loadIntegratedAnatomy({ avatar, pkg, config, gender, evaluateShape }) {
  const load = async path => {
    const response = await fetch(path, { cache: 'force-cache' });
    if (!response.ok) throw new Error('No se pudo cargar anatomía integrada (' + response.status + '): ' + path);
    return response.json();
  };
  const [male, female] = await Promise.all([
    load('./assets/anatomy/penis2.mxa'),
    load('./assets/anatomy/vulva2.mxa'),
  ]);
  return installIntegratedAnatomy({ avatar, pkg, config, gender, models: { male, female }, evaluateShape });
}
