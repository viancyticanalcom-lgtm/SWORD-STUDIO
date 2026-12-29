import { chromium } from 'playwright';

const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];const failed=[];const external=[];const human=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
page.on('request',r=>{const u=new URL(r.url());if(u.origin!=='http://127.0.0.1:4174')external.push(r.url());if(/^\/assets\/human(?:-female)?\//.test(u.pathname))human.push(u.pathname)});
page.on('response',r=>{if(r.status()>=400)failed.push({url:r.url(),status:r.status()})});
try{
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin==='http://127.0.0.1:4174')return route.continue();return route.abort('internetdisconnected')});
  const response=await page.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle',timeout:30000});
  if(!response?.ok())throw new Error('Android web bundle did not open: '+response?.status());
  await page.waitForTimeout(3000);
  if(!(await page.locator('#viewport canvas').count()))throw new Error('Offline app did not create its WebGL canvas. JS errors='+JSON.stringify(errors)+' failed='+JSON.stringify(failed)+' external='+JSON.stringify(external));

  await page.waitForFunction(()=>document.querySelector('#viewport')?.dataset.sceneReady==='true',null,{timeout:30000});
  const scene=await page.evaluate(()=>({canvas:document.querySelectorAll('#viewport canvas').length,grid:window.__SWORD_STUDIO_DIAGNOSTICS__?.grid?.visible,axes:window.__SWORD_STUDIO_DIAGNOSTICS__?.axes?.visible,drawCalls:window.__SWORD_STUDIO_DIAGNOSTICS__?.renderer?.info?.render?.calls||0,canvasSize:[document.querySelector('#viewport canvas')?.width,document.querySelector('#viewport canvas')?.height]}));
  if(scene.canvas!==1||!scene.grid||!scene.axes||!scene.drawCalls)throw new Error('Offline viewport/grid did not initialize: '+JSON.stringify(scene));
  const creation=await page.evaluate(async()=>{const button=document.querySelector('#createCharacterBtn');if(typeof button?.onclick!=='function')throw new Error('Character creation handler is missing.');await button.onclick();return {toast:document.querySelector('#toast')?.textContent||'',buttonDisabled:button.disabled,sceneReady:document.querySelector('#viewport')?.dataset.sceneReady||''};},{timeout:90000});
  if(!creation.toast.includes('Personaje listo'))throw new Error('Offline HumanForge character creation did not finish successfully: '+JSON.stringify(creation)+' | errors='+JSON.stringify(errors)+' | failed='+JSON.stringify(failed));
  const localCatalog=await page.evaluate(async()=>{
    const read=async path=>{const r=await fetch(path);if(!r.ok)throw new Error(path+' HTTP '+r.status);return r.json();};
    const [wardrobe,hair,facehair,semihuman]=await Promise.all([
      read('./assets/wardrobe/manifest.json'),read('./assets/hair/manifest.json'),
      read('./assets/facehair/manifest.json'),read('./assets/semihuman/manifest.json')
    ]);
    const sample=(wardrobe.proxies||[]).find(x=>x.category==='tops'&&x.file)||(wardrobe.proxies||[]).find(x=>x.file);
    if(!sample)throw new Error('Wardrobe manifest has no downloadable items.');
    const asset=await fetch('./assets/'+sample.file);
    if(!asset.ok)throw new Error('Local wardrobe mesh failed: '+sample.file+' HTTP '+asset.status);
    if(sample.texture){const texture=await fetch('./assets/'+sample.texture);if(!texture.ok)throw new Error('Local wardrobe texture failed: '+sample.texture);}
    const eye=await fetch('./assets/human/eyes/green.webp');
    if(!eye.ok)throw new Error('Local human eye texture missing.');
    return {wardrobeItems:wardrobe.proxies.length,hairItems:hair.proxies.length,faceHairItems:facehair.proxies.length,semihumanCategories:semihuman.categories.length,sampleWardrobe:sample.id,eyeTextureOk:eye.ok};
  });
  const toast=await page.locator('#toast').textContent();
  if(!toast.includes('Personaje listo'))throw new Error('Offline HumanForge failed: '+toast+' | errors='+JSON.stringify(errors)+' | failed='+JSON.stringify(failed));
  const meshes=Number(await page.locator('#objectCount').textContent());
  if(meshes<1)throw new Error('Offline character loaded without meshes.');
  if(localCatalog.wardrobeItems<1||localCatalog.hairItems<1||localCatalog.faceHairItems<1||localCatalog.semihumanCategories<6)throw new Error('Local appearance libraries are incomplete: '+JSON.stringify(localCatalog));
  if(external.length)throw new Error('Unexpected external requests while offline: '+JSON.stringify(external));
  if(failed.length)throw new Error('Offline bundle has HTTP failures: '+JSON.stringify(failed));
  if(errors.length)throw new Error('Offline JavaScript errors: '+JSON.stringify(errors));
  for(const base of ['/assets/human','/assets/human-female']){const manifest=await page.evaluate(async path=>{const r=await fetch(path+'/manifest.json');if(!r.ok)throw new Error(path+' manifest HTTP '+r.status);return r.json();},base);for(const file of [manifest.body.file,manifest.shapes.file]){const ok=await page.evaluate(async url=>{const r=await fetch(url);return r.ok&&Number(r.headers.get('content-length')||1)>0;},base+'/'+file);if(!ok)throw new Error('Offline gender package asset missing: '+base+'/'+file);}}
  await page.screenshot({path:'artifacts/sword-studio-android-offline.png',fullPage:true});
  console.log(JSON.stringify({status:'passed',offline:true,scene,meshCount:meshes,localCatalog,localHumanAssets:human,externalRequests:external,failedResponses:failed},null,2));
}finally{await browser.close()}
