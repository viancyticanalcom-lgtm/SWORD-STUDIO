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
    const fitSurfaces = [body];
    this.avatar.group.traverse(object => {
      if (object !== body && object.isMesh && object.userData?.swordStudioIntegratedSkin === true) fitSurfaces.push(object);
    });
    let sampledVertices = 0;
    for (const surface of fitSurfaces) {
      surface.updateMatrixWorld(true);
      const geometry = surface.geometry;
      const position = geometry?.attributes?.position;
      if (!position) continue;
      if (!geometry.attributes.normal) geometry.computeVertexNormals();
      const normals = geometry.attributes.normal;
      const normalMatrix = new THREE.Matrix3().getNormalMatrix(surface.matrixWorld);
      const stride = Math.max(1, Math.ceil(position.count / (surface === body ? 30000 : 5000)));
      for (let i=0;i<position.count;i+=stride) {
        if (surface.getVertexPosition) surface.getVertexPosition(i, bodyPoint);
        else bodyPoint.fromBufferAttribute(position,i);
        surface.localToWorld(bodyPoint);
        const normal = new THREE.Vector3().fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize();
        const sample={point:bodyPoint.clone(),normal,source:surface.name||'body'};
        const k=key(bodyPoint.x,bodyPoint.y,bodyPoint.z);
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(sample);
        sampledVertices++;
      }
    }
    const proxyById = new Map(proxies.map(proxy => [proxy.id, proxy]));
    // A single catalog garment may be split into several meshes (fabric panels,
    // trims, lining, buttons). Keep every matching mesh instead of overwriting the
    // previous match: fitting only the last mesh leaves visible parts penetrating.
    const meshesById = new Map(clothes.map(id => [id, new Set()]));
    this.avatar.group.traverse(object => {
      if(!object.isMesh || object===body || object.userData?.swordStudioIntegratedSkin===true || !object.geometry?.attributes?.position)return;
      const tags=[object.name,object.userData?.proxyId,object.userData?.assetId,object.userData?.id].filter(Boolean).map(String);
      for(const id of clothes) {
        if(tags.some(tag=>tag===id || tag.toLowerCase().includes(id.toLowerCase()))) meshesById.get(id)?.add(object);
      }
    });
    const results=[];
    let movedVertices=0;
    let penetratingBefore=0;
    for(const id of clothes) {
      const meshes=[...(meshesById.get(id)||[])];
      if(!meshes.length){results.push({id,status:'not-found',meshCount:0});continue;}
      const proxy=proxyById.get(id)||{};
      const category=String(proxy.category||'').toLowerCase();
      const fabricTags=[proxy.fit,proxy.fitType,proxy.fabric,proxy.material,proxy.label,proxy.name].filter(Boolean).join(' ').toLowerCase();
      // Openwork is still fitted geometrically. SmartFit never creates faces or fills
      // alpha holes, so lace and fishnet keep their real openings while following the body.
      const lace=/(?:lace|encaje|openwork|guipure|fishnet|netting|netted|mesh[ _-]?(?:fabric|panel|top|dress)|tulle|embroider)/i;
      const elastic=/underweartop|underwearbottom|stockings|garters|swimwear|shapewear|leggings/.test(category)
        ||/(lycra|spandex|elastic|stretch|compression|tight|fitted|legging|shapewear|sport.?bra|panty|brief|thong|bikini|stocking|bodycon)/i.test(id+' '+fabricTags);
      let totalVertices=0,totalCorrected=0,totalPenetrating=0,totalGapVertices=0,minDistance=Infinity;
      const fitModes=new Set();
      for(const mesh of meshes){
        const intentionalOpenwork=mesh.userData?.swordStudioIntentionalOpenwork===true || lace.test(id+' '+fabricTags+' '+mesh.name);
        fitModes.add(intentionalOpenwork?'openwork-preserved':(elastic?'elastic-contour':'surface-conform'));
        const conformDistance=intentionalOpenwork ? 0.022 : (elastic ? 0.06 : 0.04);
        const targetClearance=elastic?.004:clearance;
        if(!this.originals.has(mesh))this.originals.set(mesh,mesh.geometry.clone());
        mesh.geometry=this.originals.get(mesh).clone();
        mesh.updateMatrixWorld(true);
        const geometry=mesh.geometry;
        const position=geometry.attributes.position;
        const world=new THREE.Vector3();
        let corrected=0,penetrating=0,gapVertices=0,meshMinDistance=Infinity;
      for(let i=0;i<position.count;i++) {
        if(mesh.getVertexPosition) mesh.getVertexPosition(i,world);
        else world.fromBufferAttribute(position,i);
        mesh.localToWorld(world);
        const gx=Math.floor(world.x/cellSize),gy=Math.floor(world.y/cellSize),gz=Math.floor(world.z/cellSize);
        let nearest=null,best=Infinity;
        for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++)for(let dz=-2;dz<=2;dz++){
          const bucket=grid.get((gx+dx)+','+(gy+dy)+','+(gz+dz));
          if(!bucket)continue;
          for(const sample of bucket){const d=world.distanceToSquared(sample.point);if(d<best){best=d;nearest=sample;}}
        }
        if(!nearest)continue;
        const distance=Math.sqrt(best);
        meshMinDistance=Math.min(meshMinDistance,distance);
        // Use the body's outward surface normal, not the vector to the nearest
        // vertex. That vector is often tangential and can push fabric sideways.
        const signedDepth=world.clone().sub(nearest.point).dot(nearest.normal);
        if(signedDepth<targetClearance){
          penetrating++;
          const correction=Math.min(targetClearance-signedDepth,.025);
          world.addScaledVector(nearest.normal,correction);
          mesh.worldToLocal(world);
          position.setXYZ(i,world.x,world.y,world.z);
          corrected++;
        } else if(signedDepth<targetClearance+conformDistance){
          // Close accidental body-to-garment gaps for ordinary fabrics too. Elastic
          // garments receive a stronger pull; structured clothes keep more of their shape.
          const gap=signedDepth-targetClearance;
          const influence=Math.pow(1-gap/conformDistance,2)*(intentionalOpenwork ? 0.2 : (elastic ? 0.72 : 0.34));
          gapVertices++;
          const target=nearest.point.clone().addScaledVector(nearest.normal,targetClearance);
          world.lerp(target,influence);
          mesh.worldToLocal(world);
          position.setXYZ(i,world.x,world.y,world.z);
          corrected++;
        }
      }
      if(corrected){
        position.needsUpdate=true;
        geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
      }
        totalVertices+=position.count;
        totalCorrected+=corrected;
        totalPenetrating+=penetrating;
        totalGapVertices+=gapVertices;
        if(Number.isFinite(meshMinDistance))minDistance=Math.min(minDistance,meshMinDistance);
      }
      movedVertices+=totalCorrected;
      penetratingBefore+=totalPenetrating;
      results.push({id,status:'fitted',fit:[...fitModes].join('+'),category,meshCount:meshes.length,vertices:totalVertices,corrected:totalCorrected,penetrating:totalPenetrating,gapVertices:totalGapVertices,minDistance:Number.isFinite(minDistance)?minDistance:null});
    }
    return {
      status: results.some(item=>item.status==='fitted')?'completed':'no-meshes',
      garmentCount:results.filter(item=>item.status==='fitted').length,
      movedVertices,
      penetratingBefore,
      sampledBodyVertices:sampledVertices,
      fitSurfaceCount:fitSurfaces.length,
      results,
      message: results.some(item=>item.status==='fitted')
        ? 'Ajuste completado: se corrigieron penetraciones y se redujeron separaciones entre piel y prenda. Las telas elásticas reciben un ajuste más fuerte; las prendas estructuradas conservan más volumen. Encajes y calados se preservan. Los agujeros reales de una malla requieren reparación topológica aparte.'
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
