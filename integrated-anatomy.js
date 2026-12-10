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
  const sources = [];
  const uvs = [];
  const indices = [];
  const faces = model.mesh.faces;
  const uvFaces = model.mesh.uv_faces || faces;
  for (let f = 0; f < faces.length; f++) {
    const face = faces[f], uvFace = uvFaces[f] || face;
    for (const tri of faceTriangles(face)) {
      for (const corner of tri) {
        sources.push(face[corner]);
        const uv = model.mesh.uv_coordinates[uvFace[corner]];
        uvs.push(uv[0], uv[1]);
        indices.push(start + sources.length - 1);
      }
    }
  }
  return {
    model,
    start,
    sources: Uint32Array.from(sources),
    uvs: Float32Array.from(uvs),
    indices,
    deleteVerts: model.proxy.delete_verts || [],
  };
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

    for (const template of templates) {
      const modelPositions = fittedPositions(template.model, P);
      const modelNormals = smoothNormals(template.model.mesh.faces, modelPositions, template.model.mesh.vertices.length);
      const donorBoundary = new Set(boundaryVerticesFromFaces(template.model.mesh.faces));
      for (let i = 0; i < template.sources.length; i++) {
        const source = template.sources[i];
        const target = template.start + i;
        const x = modelPositions[source * 3], y = modelPositions[source * 3 + 1], z = modelPositions[source * 3 + 2];
        const combinedLift = nextConfig.anatomyMode === 'both' && template === maleTemplate ? 0.045 : 0;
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

    const mode = ['female','male','both','none'].includes(nextConfig.anatomyMode) ? nextConfig.anatomyMode : (nextGender === 'male' ? 'male' : 'female');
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
    // Diagnose the actual open boundary left by the body cutout against each
    // donor's open edge. This measures the seam instead of assuming that matching
    // vertex UVs or adding a small surface offset has welded the two surfaces.
    const bodyEdgeUse = new Map();
    for(let i=0;i<indices.length;i+=3){
      const tri=[indices[i],indices[i+1],indices[i+2]];
      for(let e=0;e<3;e++){
        const a=tri[e],b=tri[(e+1)%3],key=a<b?a+','+b:b+','+a;
        bodyEdgeUse.set(key,(bodyEdgeUse.get(key)||0)+1);
      }
    }
    const bodyBoundaryIds=new Set();
    for(const [key,count] of bodyEdgeUse)if(count===1){
      const [a,b]=key.split(',').map(Number);bodyBoundaryIds.add(a);bodyBoundaryIds.add(b);
    }
    const bodyBoundaryVectors=[...bodyBoundaryIds].map(id=>({x:position.getX(id),y:position.getY(id),z:position.getZ(id)}));
    const seamReports=activeTemplates.map(template=>{
      const ids=boundaryVerticesFromFaces(template.model.mesh.faces);
      const donorPositions=fittedPositions(template.model,P);
      const lift=mode==='both' && template===maleTemplate ? .045 : 0;
      const points=ids.map(id=>({
        x:donorPositions[id*3],
        y:donorPositions[id*3+1]+lift,
        z:donorPositions[id*3+2],
        distanceTo(q){return Math.hypot(this.x-q.x,this.y-q.y,this.z-q.z);}
      }));
      const bounds=points.reduce((box,p)=>({
        minX:Math.min(box.minX,p.x),maxX:Math.max(box.maxX,p.x),
        minY:Math.min(box.minY,p.y),maxY:Math.max(box.maxY,p.y),
        minZ:Math.min(box.minZ,p.z),maxZ:Math.max(box.maxZ,p.z)
      }),{minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity,minZ:Infinity,maxZ:-Infinity});
      const margin=.09;
      const candidates=bodyBoundaryVectors
        .filter(p=>p.x>=bounds.minX-margin&&p.x<=bounds.maxX+margin
          &&p.y>=bounds.minY-margin&&p.y<=bounds.maxY+margin
          &&p.z>=bounds.minZ-margin&&p.z<=bounds.maxZ+margin)
        .map(p=>({
          x:p.x,y:p.y,z:p.z,
          distanceTo(q){return Math.hypot(this.x-q.x,this.y-q.y,this.z-q.z);}
        }));
      return {name:template.model.proxy?.name||'donor',...seamDistanceReport(points,candidates)};
    });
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
