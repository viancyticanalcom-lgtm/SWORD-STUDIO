import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const root=process.cwd();
const output=join(root,'www');
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
const entries=await readdir(root,{withFileTypes:true});
for(const entry of entries){
  if(entry.isFile() && (entry.name.endsWith('.html')||entry.name.endsWith('.js')||entry.name.endsWith('.css')||entry.name.endsWith('.json'))){
    if(entry.name==='capacitor.config.json')continue;
    await cp(join(root,entry.name),join(output,entry.name));
  }else if(entry.isDirectory() && entry.name==='assets'){
    await cp(join(root,'assets'),join(output,'assets'),{recursive:true});
  }
}
console.log('Android web bundle prepared in www/.');
