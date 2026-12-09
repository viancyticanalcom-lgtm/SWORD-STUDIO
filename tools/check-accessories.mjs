import { readFileSync, statSync, existsSync } from 'node:fs';

const manifestPath='assets/accessories/manifest.json';
if(!existsSync(manifestPath))throw new Error('Bag accessory manifest is missing.');
const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
if(manifest.license!=='CC0-1.0'||!Array.isArray(manifest.proxies)||manifest.proxies.length<4)throw new Error('Bag accessory manifest must contain at least four CC0 items.');
const ids=new Set();
for(const item of manifest.proxies){
  if(!item.id||ids.has(item.id))throw new Error('Missing or duplicate bag accessory id: '+item.id);
  ids.add(item.id);
  if(item.assetLicense!=='CC0-1.0')throw new Error('Unverified bag license: '+item.id);
  const path='assets/accessories/'+item.file;
  if(!existsSync(path))throw new Error('Missing downloaded accessory: '+path);
  if(statSync(path).size<50000)throw new Error('Accessory GLB is suspiciously small: '+path);
}
console.log('Bag accessory check passed: '+manifest.proxies.length+' CC0 GLB models and files verified.');
