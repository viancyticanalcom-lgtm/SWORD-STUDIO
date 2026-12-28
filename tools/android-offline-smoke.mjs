import { chromium } from 'playwright';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];const failed=[];const external=[];const human=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('request',r=>{const u=new URL(r.url());if(u.origin!=='http://127.0.0.1:4174')external.push(r.url());if(u.pathname.includes('/assets/human/'))human.push(u.pathname)});
page.on('response',r=>{if(r.status()>=400)failed.push({url:r.url(),status:r.status()})});
try{
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin==='http://127.0.0.1:4174')return route.continue();return route.abort('internetdisconnected')});
  const response=await page.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle',timeout:30000});
  if(!response?.ok())throw new Error('Android web bundle did not open: '+response?.status());
  await page.locator('#viewport canvas').waitFor({state:'attached',timeout:30000});
  await page.waitForFunction(()=>document.querySelector('#viewport')?.dataset.sceneReady==='true',null,{timeout:30000});
  const scene=await page.evaluate(()=>({canvas:document.querySelectorAll('#viewport canvas').length,grid:window.__SWORD_STUDIO_DIAGNOSTICS__?.grid?.visible,axes:window.__SWORD_STUDIO_DIAGNOSTICS__?.axes?.visible,drawCalls:window.__SWORD_STUDIO_DIAGNOSTICS__?.renderer?.info?.render?.calls||0,canvasSize:[document.querySelector('#viewport canvas')?.width,document.querySelector('#viewport canvas')?.height]}));
  if(scene.canvas!==1||!scene.grid||!scene.axes||!scene.drawCalls)throw new Error('Offline viewport/grid did not initialize: '+JSON.stringify(scene));
  await page.locator('#createCharacterBtn').click();
  await page.waitForFunction(()=>{const s=document.querySelector('#toast')?.textContent||'';return s.includes('Personaje listo')||s.includes('No se pudo')||s.includes('Error')},null,{timeout:60000});
  const toast=await page.locator('#toast').textContent();
  if(!toast.includes('Personaje listo'))throw new Error('Offline HumanForge failed: '+toast+' | errors='+JSON.stringify(errors)+' | failed='+JSON.stringify(failed));
  const meshes=Number(await page.locator('#objectCount').textContent());
  if(meshes<1)throw new Error('Offline character loaded without meshes.');
  if(external.length)throw new Error('Unexpected external requests while offline: '+JSON.stringify(external));
  if(failed.length)throw new Error('Offline bundle has HTTP failures: '+JSON.stringify(failed));
  if(errors.length)throw new Error('Offline JavaScript errors: '+JSON.stringify(errors));
  if(!human.some(p=>p.endsWith('/manifest.json'))||!human.some(p=>p.endsWith('/body.glb'))||!human.some(p=>p.endsWith('/shapes.bin')))throw new Error('HumanForge offline base assets not all requested: '+JSON.stringify(human));
  await page.screenshot({path:'artifacts/sword-studio-android-offline.png',fullPage:true});
  console.log(JSON.stringify({status:'passed',offline:true,scene,meshCount:meshes,localHumanAssets:human,externalRequests:external,failedResponses:failed},null,2));
}finally{await browser.close()}
