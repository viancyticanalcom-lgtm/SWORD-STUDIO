import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

const root=process.cwd();
const output=join(root,'www');
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
for(const name of ['index.html','styles.css']){
  await cp(join(root,name),join(output,name));
}
for(const entry of await (await import('node:fs/promises')).readdir(root,{withFileTypes:true})){
  if(entry.isFile()&&entry.name.endsWith('.js'))await cp(join(root,entry.name),join(output,entry.name));
}
const essentialAssets=[
  'assets/anatomy/manifest.json',
  'assets/human',
  'assets/human-female',
  'assets/vendor/three',
  'assets/vendor/humanforge',
  'assets/brand/sword-sexi-studio-logo.webp',
  'assets/brand/sword-studio-mark.svg',
  'assets/facehair',
  'assets/hair',
  'assets/wardrobe',
  'assets/anatomy',
  'assets/semihuman'
];
for(const relative of essentialAssets){
  const target=join(output,relative);
  await mkdir(dirname(target),{recursive:true});
  await cp(join(root,relative),target,{recursive:true});
}
// Keep overlay meshes compressed to reduce APK size, but rename .glb.gz to
// .glb.gzip so Android does not strip the suffix. HumanForge inflates these
// bytes at runtime with its bundled fflate implementation.
for(const folder of ['wardrobe','hair','facehair']){
  const manifestPath=join(output,'assets',folder,'manifest.json');
  const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
  for(const proxy of manifest.proxies||[]){
    if(!proxy.file?.endsWith('.glb.gz'))continue;
    const compressedPath=join(output,'assets',proxy.file);
    const packedFile=proxy.file.slice(0,-3)+'gzip';
    const packedPath=join(output,'assets',packedFile);
    await writeFile(packedPath,await readFile(compressedPath));
    await unlink(compressedPath);
    proxy.file=packedFile;
  }
  await writeFile(manifestPath,JSON.stringify(manifest));
}
// Android's asset packaging can strip the .gz suffix from compressed assets.
// Bundle and normalize both independent gender packages, not only the male base.
for(const genderFolder of ['human','human-female']){
  const folder=join(output,'assets',genderFolder);
  const manifestPath=join(folder,'manifest.json');
  const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
  for(const key of ['body','shapes']){
    const asset=manifest[key];
    if(!asset?.file?.endsWith('.gz'))continue;
    const compressedPath=join(folder,asset.file);
    const uncompressedPath=compressedPath.slice(0,-3);
    await writeFile(uncompressedPath,gunzipSync(await readFile(compressedPath)));
    await unlink(compressedPath);
    asset.file=asset.file.slice(0,-3);
  }
  if(manifest.baseGender!== (genderFolder==='human-female'?'female':'male')){
    throw new Error('Wrong HumanForge baseGender in '+genderFolder+': '+manifest.baseGender);
  }
  for(const file of [manifest.body.file,manifest.shapes.file]){
    const assetPath=join(folder,file);
    const data=await readFile(assetPath);
    if(!data.length)throw new Error('Empty bundled HumanForge asset: '+genderFolder+'/'+file);
  }
  // Parse the actual bundled body GLB. A non-empty file is not proof that it
  // contains a drawable, skinned humanoid mesh (the previous check missed this).
  const bodyBytes=await readFile(join(folder,manifest.body.file));
  if(bodyBytes.toString('ascii',0,4)!=='glTF'||bodyBytes.readUInt32LE(4)!==2){
    throw new Error('Invalid GLB header in '+genderFolder+'/'+manifest.body.file);
  }
  const jsonLength=bodyBytes.readUInt32LE(12);
  const jsonType=bodyBytes.readUInt32LE(16);
  if(jsonType!==0x4E4F534A||jsonLength<2||20+jsonLength>bodyBytes.length){
    throw new Error('Invalid GLB JSON chunk in '+genderFolder+'/'+manifest.body.file);
  }
  const bodyGltf=JSON.parse(bodyBytes.toString('utf8',20,20+jsonLength).trim());
  const drawable=(bodyGltf.meshes||[]).some(mesh=>(mesh.primitives||[]).some(primitive=>
    primitive.attributes?.POSITION!==undefined &&
    primitive.attributes?.JOINTS_0!==undefined &&
    primitive.attributes?.WEIGHTS_0!==undefined
  ));
  if(!drawable||(bodyGltf.skins||[]).length<1){
    throw new Error('No skinned drawable body mesh in '+genderFolder+'/'+manifest.body.file);
  }
  if((bodyGltf.nodes||[]).length<1){
    throw new Error('No scene nodes in '+genderFolder+'/'+manifest.body.file);
  }
  // Keep the original iris/pupil eye surface mesh inside the APK. Android can
  // strip the .gz suffix, so store the compressed bytes under .glb and let the
  // runtime detect gzip by its magic signature before parsing the GLB.
  for(const proxy of manifest.proxies||[]){
    if(proxy.kind!=='eyes'||!proxy.file?.endsWith('.glb.gz'))continue;
    const source=join(folder,proxy.file);
    const target=source.slice(0,-3);
    const packed=await readFile(source);
    if(packed[0]!==0x1f||packed[1]!==0x8b)throw new Error('Eye proxy is not gzip-compressed: '+genderFolder+'/'+proxy.file);
    await writeFile(target,packed);
    await unlink(source);
    proxy.file=proxy.file.slice(0,-3);
  }
  await writeFile(manifestPath,JSON.stringify(manifest));
}
console.log('Android bundle prepared: Three.js, HumanForge runtime, and separate male/female body, morph and eye-surface assets are local.');
