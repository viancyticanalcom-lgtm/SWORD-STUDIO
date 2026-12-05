const ASSET_BASE = 'https://cdn.jsdelivr.net/gh/abdulrehman043/humanforge@main/assets/human';

async function fetchGzip(path) {
  const response = await fetch(`${ASSET_BASE}/${path}`, { cache: 'force-cache' });
  if (!response.ok) throw new Error(`No se pudo descargar el recurso 3D (${response.status}).`);
  if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador no permite descomprimir el modelo. Actualiza Chrome e inténtalo de nuevo.');
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).arrayBuffer();
}

export async function loadHumanBase(GLTFLoader) {
  const manifestResponse = await fetch(`${ASSET_BASE}/manifest.json`, { cache: 'force-cache' });
  if (!manifestResponse.ok) throw new Error('No se pudo consultar el catálogo de la base humana.');
  const manifest = await manifestResponse.json();
  if (manifest.format !== 'humanforge-human' || !manifest.body?.file) {
    throw new Error('El paquete de personaje no tiene el formato esperado.');
  }
  const bytes = await fetchGzip(manifest.body.file);
  const gltf = await new Promise((resolve, reject) => {
    new GLTFLoader().parse(bytes, `${ASSET_BASE}/`, resolve, reject);
  });
  const root = gltf.scene;
  root.name = 'HumanForge · Base humana inicial';
  root.userData.assetSource = 'HumanForge / MakeHuman / MPFB2';
  root.userData.assetLicense = 'CC0-1.0';
  root.userData.assetStatus = 'Base anatómica neutra inicial; morphs y apariencia modular pendientes de conexión.';
  root.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material) continue;
      if (material.color) material.color.set('#c99f83');
      if ('roughness' in material) material.roughness = 0.86;
      if ('metalness' in material) material.metalness = 0;
      material.needsUpdate = true;
    }
  });
  return { root, manifest };
}
