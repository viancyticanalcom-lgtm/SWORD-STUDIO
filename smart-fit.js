import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// Conservative, local-first garment correction. It works on existing garment meshes,
// preserves UVs/materials/skin weights and only moves vertices that penetrate the body.
export class SmartFitEngine {
  constructor(avatar) {
    this.avatar = avatar;
    this.originals = new WeakMap();
  }

  analyzeAndFit(clothes = [], proxies = [], options = {}) {
    const body = this.avatar.body;
    if (!body?.geometry?.attributes?.position) {
      return { status: 'unavailable', message: 'No se encontró la malla corporal para comparar.' };
    }
    this.avatar.group.updateMatrixWorld(true);
    body.updateMatrixWorld(true);
    const cellSize = Math.max(.01, Number(options.cellSize) || .02);
    const clearance = Math.max(.002, Math.min(.015, Number(options.clearance) || .006));
    const grid = new Map();
    const key = (x,y,z) => Math.floor(x/cellSize)+','+Math.floor(y/cellSize)+','+Math.floor(z/cellSize);
    const bodyPoint = new THREE.Vector3();
    const bodyBox = new THREE.Box3().setFromObject(body);
    const bodyHeight = Math.max(.001, bodyBox.max.y-bodyBox.min.y);
    const classifyRegion = point => {
      const y=(point.y-bodyBox.min.y)/bodyHeight;
      const ax=Math.abs(point.x-(bodyBox.min.x+bodyBox.max.x)*.5);
      const width=Math.max(.001,bodyBox.max.x-bodyBox.min.x);
      if(y>.88)return 'head';
      if(y<.08)return 'feet';
      // Classify the upper limbs before the pelvis/leg bands so outstretched
      // arms are not mistaken for hip or thigh surfaces.
      if(ax/width>.29 && y>.48 && y<.82)return 'arms';
      if(y<.43)return 'legs';
      if(y<.57)return 'pelvis';
      return 'torso';
    };
    const fitSurfaces = [body];
    this.avatar.group.traverse(object => {
      if (object !== body && object.isMesh && object.userData?.swordStudioIntegratedSkin === true) fitSurfaces.push(object);
    });
    let sampledVertices = 0;
    let fitSurfaceCount = 0;
    const addSurfaceSamples = (surface, maxSamples=5000) => {
      surface.updateMatrixWorld(true);
      const geometry = surface.geometry;
      const position = geometry?.attributes?.position;
      if (!position) return;
      if (!geometry.attributes.normal) geometry.computeVertexNormals();
      const normals = geometry.attributes.normal;
      const normalMatrix = new THREE.Matrix3().getNormalMatrix(surface.matrixWorld);
      const stride = Math.max(1, Math.ceil(position.count / maxSamples));
      for (let i=0;i<position.count;i+=stride) {
        if (surface.getVertexPosition) surface.getVertexPosition(i, bodyPoint);
        else bodyPoint.fromBufferAttribute(position,i);
        surface.localToWorld(bodyPoint);
        const normal = new THREE.Vector3().fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize();
        const sample={point:bodyPoint.clone(),normal,source:surface.name||'body',region:classifyRegion(bodyPoint)};
        const k=key(bodyPoint.x,bodyPoint.y,bodyPoint.z);
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(sample);
        sampledVertices++;
      }
      fitSurfaceCount++;
    };
    for (const surface of fitSurfaces) addSurfaceSamples(surface, surface===body ? 30000 : 5000);
    const proxyById = new Map(proxies.map(proxy => [proxy.id, proxy]));
    const meshById = new Map();
    this.avatar.group.traverse(object => {
      if(!object.isMesh || object===body || object.userData?.swordStudioIntegratedSkin===true || !object.geometry?.attributes?.position)return;
      const tags=[object.name,object.userData?.proxyId,object.userData?.assetId,object.userData?.id].filter(Boolean).map(String);
      for(const id of clothes) {
        if(tags.some(tag=>tag===id || tag.toLowerCase().includes(id.toLowerCase()))) meshById.set(id,object);
      }
    });
    const results=[];
    let movedVertices=0;
    let penetratingBefore=0;
    for(const id of clothes) {
      const mesh=meshById.get(id);
      if(!mesh){results.push({id,status:'not-found'});continue;}
      const proxy=proxyById.get(id)||{};
      const category=String(proxy.category||'').toLowerCase();
      const fabricTags=[proxy.fit,proxy.fitType,proxy.fabric,proxy.material,proxy.label,proxy.name].filter(Boolean).join(' ').toLowerCase();
      // Openwork is still fitted geometrically. SmartFit never creates faces or fills
      // alpha holes, so lace and fishnet keep their real openings while following the body.
      const lace=/(?:lace|encaje|openwork|guipure|fishnet|netting|netted|mesh[ _-]?(?:fabric|panel|top|dress)|tulle|embroider)/i;
      const intentionalOpenwork=mesh.userData?.swordStudioIntentionalOpenwork===true || lace.test(id+' '+fabricTags+' '+mesh.name);
      const elastic=/underweartop|underwearbottom|stockings|garters|swimwear|shapewear|leggings/.test(category)
        ||/(lycra|spandex|elastic|stretch|compression|tight|fitted|legging|shapewear|sport.?bra|panty|brief|thong|bikini|stocking|bodycon)/i.test(id+' '+fabricTags);
      const outerShell=['tops','pants','skirts','dresses','outfit','corsets'].includes(category);
      // Do not pull the entire garment toward isolated body vertices. That
      // nearest-vertex attraction collapses structured fabric and tears thin areas.
      // First-pass fitting is deliberately conservative: correct only clear
      // penetrations close to the body and preserve the garment's original volume.
      const footwear=category==='shoes';
      const maxContactDistance = intentionalOpenwork ? 0.045 : 0.065;
      // Outer garments must wrap around the actual inner garment surface, not
      // merely the naked body. Give shells enough correction travel to cover
      // a bra, briefs or hosiery without pulling the inner layer outward.
      const targetClearance=elastic?.004:(outerShell?.008:clearance);
      // Preserve authored footwear silhouettes: hosiery/body proximity must never
      // pull shoe vertices and collapse soles, toes or boot shafts.
      const maxCorrection=outerShell?.03:.012;
      if(!this.originals.has(mesh))this.originals.set(mesh,mesh.geometry.clone());
      mesh.geometry=this.originals.get(mesh).clone();
      mesh.updateMatrixWorld(true);
      const geometry=mesh.geometry;
      if(footwear){
        results.push({id,status:'preserved-footwear',category,vertices:geometry.attributes.position.count,corrected:0,penetrating:0,gapVertices:0,message:'Se conserva la geometría original del calzado para evitar deformaciones causadas por las medias.'});
        continue;
      }
      const position=geometry.attributes.position;
      if(!geometry.attributes.normal)geometry.computeVertexNormals();
      const garmentNormals=geometry.attributes.normal;
      const garmentNormalMatrix=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
      const world=new THREE.Vector3();
      const garmentNormal=new THREE.Vector3();
      const local=new THREE.Vector3();
      let corrected=0,penetrating=0,gapVertices=0,minDistance=Infinity;
      const regionCounts={};
      for(let i=0;i<position.count;i++) {
        if(mesh.getVertexPosition) mesh.getVertexPosition(i,world);
        else world.fromBufferAttribute(position,i);
        mesh.localToWorld(world);
        garmentNormal.fromBufferAttribute(garmentNormals,i).applyMatrix3(garmentNormalMatrix).normalize();
        const gx=Math.floor(world.x/cellSize),gy=Math.floor(world.y/cellSize),gz=Math.floor(world.z/cellSize);
        let nearest=null,best=Infinity;
        const searchRadius=radius=>{
          for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++)for(let dz=-radius;dz<=radius;dz++){
            const bucket=grid.get((gx+dx)+','+(gy+dy)+','+(gz+dz));
            if(!bucket)continue;
            for(const sample of bucket){
              const d=world.distanceToSquared(sample.point);
              // Prefer the same outward-facing body surface. Distance-only matching
              // can jump across a thigh fold or pelvis and pull fabric through the body.
              const facing=Math.max(-1,Math.min(1,garmentNormal.dot(sample.normal)));
              const score=d+(1-facing)*.000018;
              if(score<best){best=score;nearest=sample;}
            }
          }
        };
        // Most garment vertices find their contact surface in the 3x3x3
        // neighborhood. Expand to 5x5x5 only when that local neighborhood is
        // empty or too far away, reducing work on mobile without shrinking reach.
        searchRadius(1);
        if(!nearest || world.distanceToSquared(nearest.point)>.000625)searchRadius(3);
        if(!nearest)continue;
        const distance=world.distanceTo(nearest.point);
        minDistance=Math.min(minDistance,distance);
        const region=nearest.region||'unknown';
        regionCounts[region]=(regionCounts[region]||0)+1;
        const regionClearance=(region==='feet'||region==='head') ? .003 : (region==='pelvis' ? (outerShell?.009:.005) : targetClearance);
        // Signed distance against the anatomically matched surface normal detects
        // actual penetration; it does not mistake a nearby opposite limb surface
        // for the contact surface.
        const signedDepth=world.clone().sub(nearest.point).dot(nearest.normal);
        if(distance<=maxContactDistance && signedDepth < -0.003){
          penetrating++;
          const correction=Math.min(regionClearance-signedDepth,maxCorrection);
          world.addScaledVector(nearest.normal,correction);
          mesh.worldToLocal(world);
          position.setXYZ(i,world.x,world.y,world.z);
          corrected++;
        } else if(distance>maxContactDistance) gapVertices++;
      }
      if(corrected){
        position.needsUpdate=true;
        geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
      }
      movedVertices+=corrected;
      penetratingBefore+=penetrating;
      results.push({id,status:'fitted',fit:intentionalOpenwork?'openwork-preserved':(elastic?'elastic-contour':'anatomical-surface-conform'),category,vertices:position.count,corrected,penetrating,gapVertices,regionCounts,minDistance:Number.isFinite(minDistance)?minDistance:null});
      // Later layers collide against the already fitted inner layers. In particular,
      // footwear now checks stockings instead of fitting only against bare skin.
      addSurfaceSamples(mesh,5000);
    }
    return {
      status: results.some(item=>item.status==='fitted')?'completed':'no-meshes',
      garmentCount:results.filter(item=>item.status==='fitted').length,
      movedVertices,
      penetratingBefore,
      sampledBodyVertices:sampledVertices,
      fitSurfaceCount,
      results,
      message: results.some(item=>item.status==='fitted')
        ? 'Ajuste conservador completado: solo se corrigieron penetraciones claras sin atraer toda la prenda hacia la piel. Se conserva el volumen original; los huecos entre cuerpo y ropa requieren un ajuste de patrón/topología específico y no se falsean como corregidos.'
        : 'No se pudieron identificar las mallas de las prendas equipadas. Se necesita asociar sus nombres o identificadores del catálogo.'
    };
  }

  reset(clothes = []) {
    let restored=0;
    this.avatar.group.traverse(object=>{
      if(!object.isMesh || !this.originals.has(object))return;
      if(clothes.length && !clothes.some(id=>[object.name,object.userData?.proxyId,object.userData?.assetId,object.userData?.id].filter(Boolean).some(tag=>String(tag).toLowerCase().includes(id.toLowerCase()))))return;
      object.geometry=this.originals.get(object).clone();
      object.geometry.computeVertexNormals();
      restored++;
    });
    return restored;
  }
}
