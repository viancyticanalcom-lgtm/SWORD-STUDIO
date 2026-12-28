import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';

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
  'assets/facehair/manifest.json',
  'assets/hair/manifest.json',
  'assets/wardrobe/manifest.json'
];
for(const relative of essentialAssets){
  const target=join(output,relative);
  await mkdir(dirname(target),{recursive:true});
  await cp(join(root,relative),target,{recursive:true});
}
console.log('Android bundle prepared: app modules, Three.js runtime, HumanForge body, morph data, eyes and 1K skin textures are packaged locally; environment packs remain deferred.');
