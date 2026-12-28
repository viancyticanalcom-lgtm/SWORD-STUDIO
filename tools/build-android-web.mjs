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
// Convert compressed MakeHuman overlay GLBs to plain GLB files and keep
// their manifests in sync. This makes local wardrobe/hair/face-hair assets
// resilient to Android asset-packaging filename normalization.
for(const folder of ['wardrobe','hair','facehair']){
  const manifestPath=join(output,'assets',folder,'manifest.json');
  const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
  for(const proxy of manifest.proxies||[]){
    if(!proxy.file?.endsWith('.glb.gz'))continue;
    const compressedPath=join(output,'assets',proxy.file);
    const plainFile=proxy.file.slice(0,-3);
    const plainPath=join(output,'assets',plainFile);
    await writeFile(plainPath,gunzipSync(await readFile(compressedPath)));
    await unlink(compressedPath);
    proxy.file=plainFile;
  }
  await writeFile(manifestPath,JSON.stringify(manifest));
}
// Android's asset packaging can strip the .gz suffix from compressed assets.
// Store the base mesh and morph data uncompressed with matching manifest paths.
const humanManifestPath=join(output,'assets/human/manifest.json');
const humanManifest=JSON.parse(await readFile(humanManifestPath,'utf8'));
for(const key of ['body','shapes']){
  const asset=humanManifest[key];
  if(!asset?.file?.endsWith('.gz'))continue;
  const compressedPath=join(output,'assets/human',asset.file);
  const uncompressedPath=compressedPath.slice(0,-3);
  await writeFile(uncompressedPath,gunzipSync(await readFile(compressedPath)));
  await unlink(compressedPath);
  asset.file=asset.file.slice(0,-3);
}
await writeFile(humanManifestPath,JSON.stringify(humanManifest));
for(const file of [humanManifest.body.file,humanManifest.shapes.file]){
  const path=join(output,'assets/human',file);
  const data=await readFile(path);
  if(!data.length)throw new Error('Empty bundled HumanForge asset: '+file);
}
console.log('Android bundle prepared: Three.js and HumanForge runtime are local; HumanForge manifest points to the uncompressed body.glb and shapes.bin assets to avoid Android .gz filename rewriting.');
