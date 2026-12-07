import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root=process.argv[2];
if(!root)throw new Error('Usage: node tools/patch-humanforge-fit.mjs <humanforge-root>');
const file=path.join(root,'tools/build-human.ts');
let source=readFileSync(file,'utf8');
const oldScale='  const { refs, scale, meta, del } = parseMhclo(path.join(dir, mhclo));';
const newScale=`  const { refs, scale: parsedScale, meta, del } = parseMhclo(path.join(dir, mhclo));
  // Some community underwear proxies omit x/y/z_scale. A zero divisor makes every
  // offset explode during morphing, so reuse stable body landmark pairs from the
  // HumanForge base mesh instead of silently generating broken garments.
  const DEFAULT_PROXY_SCALE: [number, number, number][] = [
    [5399, 11998, 0.1398], [791, 881, 0.22048], [962, 5320, 0.18461],
  ];
  const scale = parsedScale.some(([a,b,d]) => !Number.isFinite(d) || d <= 0 || a === b) ? DEFAULT_PROXY_SCALE : parsedScale;`;
if(!source.includes(oldScale))throw new Error('Could not locate proxy scale parsing block.');
source=source.replace(oldScale,newScale);
const oldFit='  const fitted = fitProxy(refs, scale, P0);\n  const n = pv.length;';
const newFit=`  const fitted = fitProxy(refs, scale, P0);
  const proxyScaleFactors = scale.map(([a,b,d],k) => Math.abs(P0[a*3+k]-P0[b*3+k])/d);
  let bodyCenterX=0, bodyCenterY=0, bodyCenterZ=0;
  for(let i=0;i<P0.length;i+=3){bodyCenterX+=P0[i];bodyCenterY+=P0[i+1];bodyCenterZ+=P0[i+2];}
  const bodyVertexCount=P0.length/3; bodyCenterX/=bodyVertexCount; bodyCenterY/=bodyVertexCount; bodyCenterZ/=bodyVertexCount;
  const n = pv.length;`;
if(!source.includes(oldFit))throw new Error('Could not locate proxy fit preparation block.');
source=source.replace(oldFit,newFit);
const oldRefs='    rIdx.set([a, b, c], i * 3); rW.set([wa, wb, wc], i * 3); rO.set([ox * UNIT, oy * UNIT, oz * UNIT], i * 3);';
const newRefs=`    rIdx.set([a, b, c], i * 3); rW.set([wa, wb, wc], i * 3);
    // Add a tiny outward clearance along the referenced body triangle normal.
    // This prevents skin poking through narrow garments after morph scaling.
    const ax=P0[a*3], ay=P0[a*3+1], az=P0[a*3+2];
    const ux=P0[b*3]-ax, uy=P0[b*3+1]-ay, uz=P0[b*3+2]-az;
    const vx=P0[c*3]-ax, vy=P0[c*3+1]-ay, vz=P0[c*3+2]-az;
    let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    const nl=Math.hypot(nx,ny,nz)||1; nx/=nl; ny/=nl; nz/=nl;
    const sx=wa*ax+wb*P0[b*3]+wc*P0[c*3], sy=wa*ay+wb*P0[b*3+1]+wc*P0[c*3+1], sz=wa*az+wb*P0[b*3+2]+wc*P0[c*3+2];
    if(nx*(sx-bodyCenterX)+ny*(sy-bodyCenterY)+nz*(sz-bodyCenterZ) < 0){nx=-nx;ny=-ny;nz=-nz;}
    const clearance=kind==='clothes' ? (/bra|underwear|bikini|lingerie|panty|brief|thong|stocking/i.test(id)?0.0025:0.0015) : 0;
    rO.set([
      ox*UNIT + nx*clearance/proxyScaleFactors[0],
      oy*UNIT + ny*clearance/proxyScaleFactors[1],
      oz*UNIT + nz*clearance/proxyScaleFactors[2],
    ], i * 3);`;
if(!source.includes(oldRefs))throw new Error('Could not locate proxy reference/offset assignment.');
source=source.replace(oldRefs,newRefs);
source=source.replace('deleteVerts: del.length ? toRanges(del) : undefined, scale, texture, normalTexture, textureSize: texSize,','deleteVerts: del.length ? toRanges(del) : undefined, scale, texture, normalTexture, textureSize: texSize,');
writeFileSync(file,source);
console.log('HumanForge fit patch applied: safe fallback scales + 1.5/2.5 mm outward garment clearance.');
