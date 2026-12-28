import { chromium } from 'playwright';
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1280,height:900}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
 const response=await page.goto('http://127.0.0.1:4173/engine-lab/',{waitUntil:'networkidle',timeout:60000});
 if(!response?.ok())throw new Error('Engine Lab HTTP '+response?.status());
 await page.locator('#loadModel').click();
 try { await page.waitForFunction(()=>document.querySelector('#modelStatus')?.textContent==='CARGADO'||document.querySelector('#runState')?.textContent==='ERROR',null,{timeout:45000}); } catch(e) { throw new Error('Timeout esperando carga. Estado: '+await page.locator('#runState').textContent()+'. Mensaje: '+await page.locator('#canvasMessage').textContent()+'. Browser errors: '+JSON.stringify(errors)); }
 const status=await page.locator('#modelStatus').textContent();
 if(status!=='CARGADO')throw new Error('Babylon GLB import failed: '+await page.locator('#canvasMessage').textContent());
 const rig=await page.locator('#rigMetrics').innerText();
 if(!rig.includes('Huesos cargados')||!rig.includes('Mallas con skin'))throw new Error('Rig diagnostics missing.');
 await page.locator('#showRig').click();
 await page.screenshot({path:'artifacts/babylon-character-lab.png',fullPage:true});
 if(errors.length)throw new Error('Browser errors: '+JSON.stringify(errors));
 console.log(JSON.stringify({status:'PASS',rig}));
}finally{await browser.close();}
