import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
const pageErrors = [];
const failedRequests = [];
page.on('pageerror', error => pageErrors.push(error.message));
page.on('requestfailed', request => {
  const url = request.url();
  if (!url.includes('fonts.googleapis.com') && !url.includes('fonts.gstatic.com')) {
    failedRequests.push({ url, error: request.failure()?.errorText || 'request failed' });
  }
});

try {
  const response = await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle', timeout: 60000 });
  if (!response?.ok()) throw new Error(`App returned HTTP ${response?.status()}`);
  await page.locator('#createCharacterBtn').waitFor({ state: 'visible' });
  await page.locator('#createCharacterBtn').click();

  await page.waitForFunction(() => {
    const toast = document.querySelector('#toast')?.textContent || '';
    return toast.includes('Personaje listo') || toast.includes('No se pudo cargar');
  }, null, { timeout: 120000 });

  const result = await page.locator('#toast').textContent();
  if (!result?.includes('Personaje listo')) {
    throw new Error('HumanForge runtime did not finish: ' + result);
  }

  const meshCount = Number(await page.locator('#objectCount').textContent());
  if (!meshCount || meshCount < 1) throw new Error('HumanForge loaded without visible mesh objects.');
  if (await page.locator('#importedModelSection').isHidden()) throw new Error('Imported model editing inspector did not activate.');
  if (!(await page.locator('#importedModelEditor select').count())) throw new Error('Imported GLB mesh selector is missing.');
  if (!(await page.locator('#importedModelEditor input[type="color"]').count())) throw new Error('Imported model material color editor is missing.');
  if (!(await page.locator('#importedModelEditor input[type="range"]').count())) throw new Error('Imported model transform/material controls are missing.');
  if (!(await page.locator('#fileInput').getAttribute('accept')).includes('.glb')) throw new Error('GLB import is not enabled.');
  await page.locator('#autoRotateBtn').click();
  if (await page.locator('#autoRotateBtn').getAttribute('aria-pressed') !== 'true') throw new Error('Automatic 360-degree orbit did not activate.');
  await page.locator('#autoRotateBtn').click();
  await page.screenshot({ path: 'artifacts/sword-studio-initial.png', fullPage: true });

  const sectionSelect = page.locator('#humanSectionSelect');
  const genderSelect = page.locator('#humanGenderSelect');
  await sectionSelect.selectOption('outfit');
  const initialOutfitTitles = await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items => items.map(item => item.title));
  if (initialOutfitTitles.some(title => !/^(Sin|None)\b/i.test(title))) {
    throw new Error('A full outfit is still equipped on the new character: ' + initialOutfitTitles.join(', '));
  }
  await sectionSelect.selectOption('shoes');
  const initialShoeTitles = await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items => items.map(item => item.title));
  if (initialShoeTitles.some(title => !/^Sin /i.test(title))) {
    throw new Error('Shoes are still equipped on the new character: ' + initialShoeTitles.join(', '));
  }
  const initialSections = await sectionSelect.locator('option').evaluateAll(items => items.map(item => item.value));
  if (initialSections.includes('wardrobe:underwearTop') && initialSections.includes('wardrobe:underwearBottom')) {
    await sectionSelect.selectOption('wardrobe:underwearTop');
    const underwearTopTitles = await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items => items.map(item => item.title));
    if (!underwearTopTitles.some(title => title.includes('Sujetador deportivo'))) {
      throw new Error('Female base model did not start with the removable underwear top.');
    }
    await sectionSelect.selectOption('wardrobe:underwearBottom');
    const underwearBottomTitles = await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items => items.map(item => item.title));
    if (!underwearBottomTitles.some(title => title.includes('Braguita deportiva'))) {
      throw new Error('Female base model did not start with the removable underwear bottom.');
    }
  } else {
    console.log('Underwear overlay is not installed in this build yet; skipping underwear-default assertion.');
  }
  // Inspect the actual anatomy with the lower underwear removed; the default screenshot
  // keeps the model clothed and cannot prove pelvis placement or skin-texture continuity.
  if (initialSections.includes('wardrobe:underwearBottom')) {
    await sectionSelect.selectOption('wardrobe:underwearBottom');
    await page.locator('#humanEditorControls .human-choice').first().click();
    await page.waitForFunction(() => [...document.querySelectorAll('#humanEditorControls .human-choice')].some(el => el.classList.contains('selected') && /^(Sin|None)/i.test(el.title)), null, { timeout: 20000 });
    await page.screenshot({ path: 'artifacts/sword-studio-anatomy-female.png', fullPage: true });
  }
  await genderSelect.selectOption('male');
  await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Tipo de cuerpo actualizado'), null, { timeout: 30000 });
  await sectionSelect.selectOption('anatomy');
  for (const key of ['position-x','position-y','position-z','rotation-x','rotation-y','rotation-z']) {
    if (!(await page.locator('[data-anatomy-control="'+key+'"]').count())) throw new Error('Missing anatomy transform control: '+key);
  }
  const posX=page.locator('[data-anatomy-control="position-x"]');
  await posX.evaluate(el=>{el.value='0.025';el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.waitForFunction(() => {
    const config=JSON.parse(localStorage.getItem('sword-studio.project.v1')||'{}').character?.humanConfig;
    return Math.abs((config?.anatomy?.position?.x||0)-.025)<.0001;
  }, null, { timeout: 10000 });
  await page.screenshot({ path: 'artifacts/sword-studio-anatomy-male.png', fullPage: true });
  await genderSelect.selectOption('female');
  await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Tipo de cuerpo actualizado'), null, { timeout: 30000 });
  await sectionSelect.selectOption('anatomy');
  const curveControl=page.locator('[data-anatomy-control="curve"]');
  if(!(await curveControl.count()))throw new Error('Female anatomy curvature slider is missing.');
  await curveControl.evaluate(el=>{el.value='0.012';el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.waitForFunction(() => {
    const config=JSON.parse(localStorage.getItem('sword-studio.project.v1')||'{}').character?.humanConfig;
    return Math.abs((config?.anatomy?.curve||0)-.012)<.0001;
  }, null, {timeout:10000});

  await sectionSelect.selectOption('hair');
  const hairChoices = page.locator('#humanEditorControls .human-choice');
  await hairChoices.first().waitFor({ state: 'visible' });
  const hairChoiceCount = await hairChoices.count();
  if (hairChoiceCount < 16) throw new Error('Expected at least 16 gender-compatible built-in hair styles, found ' + hairChoiceCount);
  const extraHair = page.locator('#humanEditorControls button[title*="Cortu Shaggy Green Hair"]');
  const extraHairAvailable = await extraHair.count() > 0;
  if (extraHairAvailable) {
    await extraHair.click();
    await page.waitForFunction(() => [...document.querySelectorAll('#humanEditorControls .human-choice')].some(el => el.title.includes('Cortu Shaggy Green Hair') && el.classList.contains('selected')), null, { timeout: 30000 });
  }
  const hairSwatches = page.locator('#humanEditorControls .human-swatch');
  if (await hairSwatches.count() < 4) throw new Error('Hair colour palette is missing.');
  await hairSwatches.last().click();
  await page.screenshot({ path: 'artifacts/sword-studio-hair-tint.png', fullPage: true });

  await page.locator('.module[data-title="Rigging"]').click();
  await page.locator('#toolPanel').waitFor({ state: 'visible' });
  const rigSummary = await page.locator('#toolPanel .rig-summary').textContent();
  if (!rigSummary) throw new Error('Rigging panel did not report skeleton inspection.');
  if (!(await page.locator('#toolPanel button').filter({hasText:'Crear hueso / punto de deformación'}).count())) throw new Error('Custom deformation bone controls are missing.');
  const deformName=page.locator('#toolPanel input[type="text"]').last();
  await deformName.fill('SmokeDeform');
  const optionsBeforePlacement=await page.locator('#toolPanel select option').count();
  await page.locator('#toolPanel button').filter({hasText:'Colocar punto tocando el modelo'}).click();
  const viewportBox=await page.locator('#viewport canvas').boundingBox();
  if(!viewportBox)throw new Error('3D viewport canvas is unavailable for touch placement.');
  await page.mouse.click(viewportBox.x+viewportBox.width*.5,viewportBox.y+viewportBox.height*.48);
  await page.waitForFunction(() => (document.querySelector('#toolPanel')?.textContent||'').includes('sin deformación aplicada'), null, {timeout:10000});
  const pendingOptions=await page.locator('#toolPanel select option').count();
  if(pendingOptions!==optionsBeforePlacement)throw new Error('A touch point created a bone before explicit approval.');
  await page.locator('#toolPanel button').filter({hasText:'Aprobar punto y crear deformación'}).click();
  await page.waitForFunction(() => [...document.querySelectorAll('#toolPanel select option')].some(option=>option.textContent.includes('SmokeDeform')), null, {timeout:10000});
  const customBoneVisible=await page.locator('#toolPanel select option').evaluateAll(options=>options.some(option=>option.textContent.includes('SmokeDeform')));
  if(!customBoneVisible)throw new Error('Approved custom deformation bone was not added to the skeleton.');
  await page.locator('#toolPanel button').filter({hasText:'Borrar punto seleccionado'}).click();
  await page.waitForFunction(() => ![...document.querySelectorAll('#toolPanel select option')].some(option=>option.textContent.includes('SmokeDeform')), null, {timeout:10000});
  const customBoneDeleted=!(await page.locator('#toolPanel select option').evaluateAll(options=>options.some(option=>option.textContent.includes('SmokeDeform'))));
  if(!customBoneDeleted)throw new Error('Custom deformation bone could not be deleted.');
  const detectedBones = Number(rigSummary.match(/(\d+) huesos/)?.[1] || 0);
  const boneNames = await page.locator('#toolPanel select option').allTextContents();
  if (detectedBones > 0 && !(await page.locator('#toolPanel select').count())) {
    throw new Error('Rigging panel did not expose the bone selector.');
  }
  await page.locator('.module[data-title="Animación"]').click();
  if (!(await page.locator('#toolPanel').isVisible())) throw new Error('Animation panel did not open.');
  const animationSummary = await page.locator('#toolPanel .rig-summary').textContent();
  const animationChoices = await page.locator('#toolPanel select option').allTextContents();
  if (!animationSummary) throw new Error('Animation panel did not report imported clips or procedural rig options.');
  if (!['Reposo y respiración','Caminar · pasos alternos','Baile suave coordinado'].every(name => animationChoices.includes(name))) {
    throw new Error('Expected procedural cycles were not offered for the 52-bone HumanForge rig: ' + animationChoices.join(', '));
  }
  await page.locator('.module[data-title="Escena"]').click();
  const sceneNames = await page.locator('#toolPanel .scene-card strong').allTextContents();
  if (!(await page.locator('#toolPanel button').filter({hasText:'Importar escenario GLB desde el dispositivo'}).count())) throw new Error('Local GLB scene import control is missing.');
  if (!['Dormitorio','Baño','Sala de estar','Cocina','Dormitorio juvenil','Club nocturno y cabina DJ'].every(name => sceneNames.includes(name))) {
    throw new Error('Scene panel is missing one or more environment choices: ' + sceneNames.join(', '));
  }
  await page.locator('#toolPanel .scene-card').nth(5).locator('button').click();
  await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Escenario cargado'), null, { timeout: 60000 });
  const loadedScene = await page.locator('#toast').textContent();
  if (!loadedScene.includes('Club nocturno')) throw new Error('Nightclub environment did not load: ' + loadedScene);
  await page.locator('#toolPanel button').filter({ hasText: 'Quitar escenario' }).click();

  const wardrobeSelect = page.locator('#humanSectionSelect');
  await wardrobeSelect.selectOption('wardrobe:tops');
  const choices = page.locator('#humanEditorControls .human-choice');
  await choices.first().waitFor({ state: 'visible' });
  const choiceCount = await choices.count();
  if (choiceCount < 2) throw new Error('Wardrobe tops category did not expose an item and clear option.');
  const femaleTitles = await choices.evaluateAll(items => items.slice(1).map(item => item.title));
  if (femaleTitles.some(title => /\bMale\b/i.test(title))) throw new Error('Male-only tops are visible on the female body.');
  if (!femaleTitles.some(title => /Female/i.test(title))) throw new Error('Female wardrobe item is missing from the female body catalog.');
  const femaleTop = page.locator('#humanEditorControls button[title*="Joepal Crude"]');
  if (!(await femaleTop.count())) throw new Error('Expected female CC0 top was not found.');
  await femaleTop.click();
  await page.waitForFunction(() => [...document.querySelectorAll('#humanEditorControls .human-choice')].some(item => item.title.includes('Joepal Crude') && item.classList.contains('selected')), null, { timeout: 20000 });
  if (!(await page.locator('#humanEditorControls button').filter({hasText:'Analizar y corregir penetraciones'}).count())) throw new Error('SmartFit wardrobe action is missing.');
  await page.locator('#humanEditorControls button').filter({hasText:'Analizar y corregir penetraciones'}).click();
  const smartFitReport=await page.locator('[data-smartfit-report]').textContent();
  if (!smartFitReport || !/Prendas procesadas: [1-9]\d*/.test(smartFitReport)) throw new Error('SmartFit did not identify and process the selected wardrobe mesh: '+smartFitReport);
  await page.screenshot({ path: 'artifacts/sword-studio-browser.png', fullPage: true });
  const exported = page.waitForEvent('download');
  await page.locator('#exportBtn').click();
  const download = await exported;
  const exportedPath = await download.path();
  if (!exportedPath) throw new Error('Could not retrieve exported Sword Studio GLB for round-trip test.');
  await page.locator('#fileInput').setInputFiles(exportedPath);
  await page.waitForFunction(() => {
    const gender=document.querySelector('#humanGenderSelect');
    const sections=document.querySelector('#humanSectionSelect');
    return !!gender && !gender.disabled && !!sections && !sections.disabled;
  }, null, { timeout: 60000 });
  if (await page.locator('#humanGenderSelect').isDisabled()) throw new Error('Reimported Sword Studio GLB did not restore body editing.');
  if (await page.locator('#humanSectionSelect').isDisabled()) throw new Error('Reimported Sword Studio GLB did not restore wardrobe categories.');
  await sectionSelect.selectOption('wardrobe:tops');
  await page.locator('#humanEditorControls .human-choice').first().click();
  await page.waitForFunction(() => document.querySelector('#humanEditorControls .human-choice')?.classList.contains('selected'), null, { timeout: 20000 });
  const selectedCount = await page.locator('#humanEditorControls .human-choice.selected').count();
  if (selectedCount !== 1) throw new Error('Clearing the tops slot did not leave exactly one selected clear option.');

  await genderSelect.selectOption('male');
  await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Tipo de cuerpo actualizado'), null, { timeout: 30000 });
  await sectionSelect.selectOption('wardrobe:tops');
  const maleTitles = await page.locator('#humanEditorControls .human-choice').evaluateAll(items => items.slice(1).map(item => item.title));
  if (maleTitles.some(title => /Female/i.test(title))) throw new Error('Female-only tops are visible on the male body.');
  if (!maleTitles.some(title => /Male/i.test(title))) throw new Error('Male-specific tops are missing from the male body catalog.');
  await genderSelect.selectOption('female');
  await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Tipo de cuerpo actualizado'), null, { timeout: 30000 });


  await sectionSelect.selectOption('tattoos');
  await page.locator('#humanEditorControls button').filter({ hasText: 'Aplicar tatuaje' }).click();
  await page.locator('#humanEditorControls .human-choice-grid .human-choice').first().waitFor({ state: 'visible' });
  if (await page.locator('#humanEditorControls .human-choice-grid .human-choice').count() !== 1) throw new Error('Tattoo layer did not appear in the character editor.');
  const protectTattoo = page.locator('#humanEditorControls .human-choice-grid .human-choice button').filter({ hasText: 'Proteger' });
  await protectTattoo.click();
  if (!(await page.locator('#humanEditorControls .human-choice-grid .human-choice button').filter({ hasText: 'Desproteger' }).count())) throw new Error('Tattoo protection toggle did not activate.');
  if (!(await page.locator('#humanEditorControls .human-choice-grid .human-choice button').filter({ hasText: 'Protegido' }).isDisabled())) throw new Error('Protected tattoo can still be deleted.');
  await genderSelect.selectOption('male');
  await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Tipo de cuerpo actualizado'), null, { timeout: 30000 });
  await genderSelect.selectOption('female');
  await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Tipo de cuerpo actualizado'), null, { timeout: 30000 });
  await sectionSelect.selectOption('tattoos');
  if (await page.locator('#humanEditorControls .human-choice-grid .human-choice').count() !== 1) throw new Error('Tattoo disappeared after body configuration changes.');
  if (!(await page.locator('#humanEditorControls .human-choice-grid .human-choice button').filter({ hasText: 'Desproteger' }).count())) throw new Error('Tattoo lock state was not preserved after body configuration changes.');

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  if (mobileWidth > 390) throw new Error('Mobile layout overflows horizontally: ' + mobileWidth + 'px at 390px viewport.');
  const headerOverlap = await page.evaluate(() => {
    const a = document.querySelector('.brand').getBoundingClientRect();
    const b = document.querySelector('.top-actions').getBoundingClientRect();
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  });
  if (headerOverlap) throw new Error('Mobile brand and action strip overlap.');
  await page.locator('#toggleInspectorMobile').click();
  if (!(await page.locator('#inspector').evaluate(el => el.classList.contains('mobile-open')))) {
    throw new Error('Mobile inspector drawer did not open.');
  }
  const viewportRect = await page.locator('#viewport').boundingBox();
  if (!viewportRect || viewportRect.width < 250 || viewportRect.height < 180) throw new Error('The 3D model viewport is not remaining visible beside the mobile editor.');
  if (await page.locator('#importedModelSection').isHidden()) throw new Error('Imported-model editing tools disappeared on mobile.');
  await page.screenshot({ path: 'artifacts/sword-studio-mobile.png', fullPage: true });

  if (pageErrors.length) throw new Error('Browser JavaScript errors: ' + pageErrors.join(' | '));
  console.log(JSON.stringify({
    status: 'passed',
    humanforge: 'loaded',
    meshCount,
    hairChoices: hairChoiceCount,
    extraHairApplied: extraHairAvailable,
    wardrobeTopChoices: choiceCount - 1,
    smartFitReport,
    initialOutfit: 'clear',
    initialShoes: 'clear',
    femaleWardrobeFilter: 'passed',
    maleWardrobeFilter: 'passed',
    clearSlot: 'passed',
    mobileWidth,
    mobileInspector: 'passed',
    detectedBones,
    customBoneVisible,
    customBoneDeleted,
    boneNames,
    rigSummary,
    animationSummary,
    animationChoices,
    sceneNames,
    loadedScene: 'nightclub passed',
    failedRequests,
  }, null, 2));
} finally {
  await browser.close();
}
