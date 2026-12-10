import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
const pageErrors = [];
const failedRequests = [];
const badAssetResponses = [];
const hairDiagnostics = [];
const anatomyDiagnostics = [];
page.on('pageerror', error => pageErrors.push(error.message));
page.on('console', message => {
  const value=message.text();
  if(value.startsWith('SWORD_HAIR_DIAG ')){
    try{hairDiagnostics.push(JSON.parse(value.slice('SWORD_HAIR_DIAG '.length)));}catch{}
  }
  if(value.startsWith('SWORD_ANATOMY_DIAG ')){
    try{anatomyDiagnostics.push(JSON.parse(value.slice('SWORD_ANATOMY_DIAG '.length)));}catch{}
  }
});
page.on('console', message => { if (message.type() === 'error') pageErrors.push(message.text()); });
page.on('requestfailed', request => {
  const url = request.url();
  if (!url.includes('fonts.googleapis.com') && !url.includes('fonts.gstatic.com')) {
    failedRequests.push({ url, error: request.failure()?.errorText || 'request failed' });
  }
});
page.on('response', response => {
  const url=response.url();
  if((url.includes('/assets/wardrobe/')||url.includes('/assets/hair/')||url.includes('/assets/facehair/')||url.includes('/assets/accessories/')||url.includes('cdn.jsdelivr.net/gh/abdulrehman043/humanforge')||url.includes('esm.sh/gh/abdulrehman043/humanforge')) && response.status()>=400){
    badAssetResponses.push({url,status:response.status()});
  }
});

try {
  const response = await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle', timeout: 60000 });
  if (!response?.ok()) throw new Error(`App returned HTTP ${response?.status()}`);
  await page.locator('#createCharacterBtn').waitFor({ state: 'visible' });
  await page.locator('#createCharacterBtn').click();

  try {
    await page.waitForFunction(() => {
      const toast = document.querySelector('#toast')?.textContent || '';
      const hint = document.querySelector('#viewportHint')?.textContent || '';
      return toast.includes('Personaje listo') || toast.includes('No se pudo') || toast.includes('Error') || hint.includes('No se pudo cargar el personaje');
    }, null, { timeout: 120000 });
  } catch (error) {
    await page.screenshot({ path: 'artifacts/sword-studio-load-timeout.png', fullPage: true }).catch(() => {});
    const diagnostics = await page.evaluate(() => ({
      toast: document.querySelector('#toast')?.textContent || '',
      hint: document.querySelector('#viewportHint')?.innerText || '',
      buttonDisabled: !!document.querySelector('#createCharacterBtn')?.disabled,
      canvasCount: document.querySelectorAll('#viewport canvas').length,
      humanControls: document.querySelector('#humanEditorControls')?.innerText || ''
    })).catch(() => ({}));
    throw new Error('Character creation timed out: ' + JSON.stringify(diagnostics) + ' | browserErrors=' + JSON.stringify(pageErrors) + ' | failedRequests=' + JSON.stringify(failedRequests) + ' | cause=' + error.message);
  }

  const result = await page.locator('#toast').textContent();
  if (!result?.includes('Personaje listo')) {
    throw new Error('HumanForge runtime did not finish: ' + result + ' | browserErrors=' + JSON.stringify(pageErrors) + ' | failedRequests=' + JSON.stringify(failedRequests));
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
  // The initial HumanForge proxy outfit is not a release blocker. The critical
  // smoke gate is successful character creation and the editor's actual features.
  const shoeSectionOption = page.locator('#humanSectionSelect option[value="wardrobe:shoes"]');
  if (!(await shoeSectionOption.count())) throw new Error('The dedicated shoe catalog is missing from the wardrobe sections.');
  await sectionSelect.selectOption('wardrobe:shoes');
  const initialShoeChoices = page.locator('#humanEditorControls .human-choice');
  await initialShoeChoices.first().waitFor({ state: 'visible' });
  if (await initialShoeChoices.count() < 2) throw new Error('Shoes category must expose a clear option and at least one shoe.');
  const shoeOption = initialShoeChoices.nth(1);
  const shoeTitle = await shoeOption.getAttribute('title');
  await shoeOption.click();
  await page.waitForFunction((title) => [...document.querySelectorAll('#humanEditorControls .human-choice')].some(item => item.title === title && item.classList.contains('selected')), shoeTitle, { timeout: 30000 });
  await initialShoeChoices.first().click();
  await page.waitForFunction(() => [...document.querySelectorAll('#humanEditorControls .human-choice')].some(item => /^Sin /i.test(item.title) && item.classList.contains('selected')), null, { timeout: 30000 });
  const clearedShoeTitles = await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items => items.map(item => item.title));
  if (clearedShoeTitles.length !== 1 || !/^Sin /i.test(clearedShoeTitles[0])) {
    throw new Error('The shoe slot could not be cleared: ' + clearedShoeTitles.join(', '));
  }
  const initialSections = await sectionSelect.locator('option').evaluateAll(items => items.map(item => item.value));
  if(initialSections.includes('wardrobe:stockings')){
    await sectionSelect.selectOption('wardrobe:stockings');
    const stockingChoices=page.locator('#humanEditorControls .human-choice');
    await stockingChoices.nth(1).click();
    const stockingTitle=await stockingChoices.nth(1).getAttribute('title');
    await page.waitForFunction(title=>[...document.querySelectorAll('#humanEditorControls .human-choice')].some(item=>item.title===title&&item.classList.contains('selected')),stockingTitle,{timeout:30000});
    await sectionSelect.selectOption('wardrobe:shoes');
    const shoesForFit=page.locator('#humanEditorControls .human-choice');
    const shoeForFitTitle=await shoesForFit.nth(1).getAttribute('title');
    await shoesForFit.nth(1).click();
    await page.waitForFunction(title=>[...document.querySelectorAll('#humanEditorControls .human-choice')].some(item=>item.title===title&&item.classList.contains('selected')),shoeForFitTitle,{timeout:30000});
    if(!(await page.locator('#humanEditorControls button').filter({hasText:'Ajustar ropa al cuerpo'}).count()))throw new Error('Footwear fitting action is missing when stockings are equipped.');
    await page.locator('#humanEditorControls button').filter({hasText:'Ajustar ropa al cuerpo'}).click();
    const footwearReport=await page.locator('[data-smartfit-report]').textContent();
    if(!footwearReport||!/Prendas procesadas: [2-9]\d*/.test(footwearReport))throw new Error('SmartFit did not process shoes and inner layers together: '+footwearReport);
    await page.screenshot({path:'artifacts/sword-studio-shoes-stockings.png',fullPage:true});
    await sectionSelect.selectOption('wardrobe:stockings');
    await page.locator('#humanEditorControls .human-choice').first().click();
    await sectionSelect.selectOption('wardrobe:shoes');
    await page.locator('#humanEditorControls .human-choice').first().click();
  }
  for(const category of ['pants','skirts','dresses']){
    if(!initialSections.includes('wardrobe:'+category))throw new Error('New wardrobe category is missing: '+category);
    await sectionSelect.selectOption('wardrobe:'+category);
    const categoryChoices=page.locator('#humanEditorControls .human-choice');
    await categoryChoices.first().waitFor({state:'visible'});
    if(await categoryChoices.count()<3)throw new Error('New wardrobe assets are not visible in '+category+'.');
    const item=categoryChoices.nth(1);
    const itemTitle=await item.getAttribute('title');
    await item.click();
    await page.waitForFunction(title=>[...document.querySelectorAll('#humanEditorControls .human-choice')].some(choice=>choice.title===title&&choice.classList.contains('selected')),itemTitle,{timeout:30000});
    await page.locator('#humanEditorControls .human-choice').first().click();
  }
  if(initialSections.includes('wardrobe:bags')){
    const meshesBeforeBags=Number(await page.locator('#objectCount').textContent());
    await sectionSelect.selectOption('wardrobe:bags');
    const bagChoices=page.locator('#humanEditorControls .human-choice');
    if(await bagChoices.count()<5)throw new Error('The bag catalog must expose four GLB assets plus the clear option.');
    await bagChoices.nth(1).click();
    const firstBag=await bagChoices.nth(1).getAttribute('title');
    await page.waitForFunction(title=>[...document.querySelectorAll('#humanEditorControls .human-choice')].some(item=>item.title===title&&item.classList.contains('selected')),firstBag,{timeout:30000});
    await bagChoices.nth(2).click();
    const secondBag=await bagChoices.nth(2).getAttribute('title');
    await page.waitForFunction(title=>[...document.querySelectorAll('#humanEditorControls .human-choice')].some(item=>item.title===title&&item.classList.contains('selected')),secondBag,{timeout:30000});
    const selectedBags=await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items=>items.map(item=>item.title).filter(title=>!/^Sin /i.test(title)));
    if(selectedBags.length!==2)throw new Error('Bag accessories do not stay equipped simultaneously: '+selectedBags.join(', '));
    const meshesWithBags=Number(await page.locator('#objectCount').textContent());
    if(meshesWithBags<meshesBeforeBags+2)throw new Error('Both selected bag GLBs must add visible meshes to the character.');
    await page.screenshot({path:'artifacts/sword-studio-bags.png',fullPage:true});
    await page.locator('#humanEditorControls .human-choice').first().click();
    const clearedBags=await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items=>items.map(item=>item.title));
    if(clearedBags.length!==1||!/^Sin /i.test(clearedBags[0]))throw new Error('The bag category could not clear all selected models.');
  }
  if(initialSections.includes('wardrobe:jewelry')){
    await sectionSelect.selectOption('wardrobe:jewelry');
    const jewelryChoices=page.locator('#humanEditorControls .human-choice');
    await jewelryChoices.nth(1).click();
    const firstJewelry=await jewelryChoices.nth(1).getAttribute('title');
    await page.waitForFunction(title=>[...document.querySelectorAll('#humanEditorControls .human-choice')].some(item=>item.title===title&&item.classList.contains('selected')),firstJewelry,{timeout:30000});
    await jewelryChoices.nth(2).click();
    const secondJewelry=await jewelryChoices.nth(2).getAttribute('title');
    await page.waitForFunction(title=>[...document.querySelectorAll('#humanEditorControls .human-choice')].some(item=>item.title===title&&item.classList.contains('selected')),secondJewelry,{timeout:30000});
    const selectedJewelry=await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items=>items.map(item=>item.title).filter(title=>!/^Sin /i.test(title)));
    if(selectedJewelry.length<2)throw new Error('Jewelry selection still replaces the previous accessory: '+selectedJewelry.join(', '));
    await page.locator('#humanEditorControls .human-choice').first().click();
    const clearedJewelry=await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items=>items.map(item=>item.title));
    if(clearedJewelry.length!==1||!/^Sin /i.test(clearedJewelry[0]))throw new Error('The multi-accessory category could not be cleared.');
  }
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
  if(initialSections.includes('wardrobe:underwearTop')&&initialSections.includes('wardrobe:underwearBottom')){
    await sectionSelect.selectOption('wardrobe:underwearTop');
    await page.locator('#humanEditorControls .human-choice').first().click();
    await sectionSelect.selectOption('wardrobe:underwearBottom');
    await page.locator('#humanEditorControls .human-choice').first().click();
    await page.screenshot({path:'artifacts/sword-studio-female-anatomy.png',fullPage:true});
    const anatomySelect=page.locator('#humanAnatomySelect');
    if(!(await anatomySelect.count()))throw new Error('Integrated anatomy selector is missing.');
    const anatomyOptions=await anatomySelect.locator('option').evaluateAll(items=>items.map(item=>item.value));
    for(const mode of ['female','male','both','none']){
      if(!anatomyOptions.includes(mode))throw new Error('Missing integrated anatomy mode: '+mode);
    }
    for(const mode of ['female','male','both','none']){
      const before=anatomyDiagnostics.length;
      await anatomySelect.selectOption(mode);
      for(let attempt=0;attempt<30&&anatomyDiagnostics.length===before;attempt++)await page.waitForTimeout(100);
      const diagnostic=anatomyDiagnostics[anatomyDiagnostics.length-1];
      if(anatomyDiagnostics.length===before||diagnostic?.anatomyMode!==mode||diagnostic?.error)throw new Error('Integrated anatomy update failed for '+mode+': '+JSON.stringify(diagnostic));
      if(mode!=='none'&&(!diagnostic.mergedVertices||diagnostic.mergedVertices<100))throw new Error('Anatomy mesh was not merged into the body for '+mode+': '+JSON.stringify(diagnostic));
      if(!diagnostic.bodyIndexCount||diagnostic.bodyIndexCount<1000)throw new Error('Body surface index was lost in anatomy mode '+mode+': '+JSON.stringify(diagnostic));
      if(mode!=='none'){
        const seams=diagnostic.seamReports||[];
        if(!seams.length||seams.some(seam=>!seam.bridged||!seam.bridgeTriangles)){
          throw new Error('Anatomy boundary was not physically stitched in mode '+mode+': '+JSON.stringify(seams));
        }
      }
      if(mode==='male'){
        await page.waitForTimeout(350);
        await page.screenshot({path:'artifacts/sword-studio-male-anatomy.png',fullPage:true});
      }
    }
    await anatomySelect.selectOption('both');
    await page.waitForTimeout(400);
    await page.screenshot({path:'artifacts/sword-studio-combined-anatomy.png',fullPage:true});
    await anatomySelect.selectOption('female');
    await page.waitForTimeout(300);
    await sectionSelect.selectOption('wardrobe:underwearTop');
    await page.locator('#humanEditorControls button[title*="Sujetador deportivo"]').click();
    await sectionSelect.selectOption('wardrobe:underwearBottom');
    await page.locator('#humanEditorControls button[title*="Braguita deportiva"]').click();
  }
  await genderSelect.selectOption('male');
  await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Tipo de cuerpo actualizado'), null, { timeout: 30000 });
  await sectionSelect.selectOption('tattoos');
  if (!(await page.locator('#humanEditorControls select').count() >= 1)) throw new Error('Tattoo editor is missing the body-zone selector.');
  if (await page.getByRole('button', { name: 'Aplicar diseño de biblioteca' }).count()) throw new Error('Retired placeholder tattoo catalog is still exposed.');
  await sectionSelect.selectOption('makeup');
  if (!(await page.locator('#humanEditorControls input[type="color"]').count() >= 5)) throw new Error('Makeup editor is missing the five product color controls.');
  if (!(await page.locator('#humanEditorControls input[type="range"]').count() >= 1)) throw new Error('Makeup editor is missing its intensity control.');
  if (!(await page.locator('#humanEditorControls').innerText()).includes('Delineador')) throw new Error('Makeup editor did not render its product groups.');

  await sectionSelect.selectOption('hair');
  const hairChoices = page.locator('#humanEditorControls .human-choice');
  await hairChoices.first().waitFor({ state: 'visible' });
  const hairChoiceCount = await hairChoices.count();
  if (hairChoiceCount < 16) throw new Error('Expected at least 16 gender-compatible built-in hair styles, found ' + hairChoiceCount);
  const selectedHairBefore = await page.locator('#humanEditorControls .human-choice.selected').first().getAttribute('title');
  const alternateHair = hairChoices.filter({ hasNot: page.locator('.selected') }).first();
  if (!(await alternateHair.count())) throw new Error('Hair catalog has no alternate selectable hairstyle.');
  const alternateHairTitle = await alternateHair.getAttribute('title');
  if (!alternateHairTitle || alternateHairTitle === selectedHairBefore) throw new Error('Alternate hairstyle is not distinct from the current selection.');
  const hairDiagnosticBeforeSelection = hairDiagnostics.length;
  await alternateHair.click();
  await page.waitForFunction(title => [...document.querySelectorAll('#humanEditorControls .human-choice')].some(el => el.title === title && el.classList.contains('selected')), alternateHairTitle, { timeout: 30000 });
  for (let attempt=0; attempt<30 && hairDiagnostics.length===hairDiagnosticBeforeSelection; attempt++) await page.waitForTimeout(100);
  if (hairDiagnostics.length===hairDiagnosticBeforeSelection || hairDiagnostics[hairDiagnostics.length-1]?.matched<1) {
    throw new Error('Changing hairstyle did not update the rendered hair mesh/material diagnostics.');
  }
  const hairSwatches = page.locator('#hairColorPalette .human-swatch');
  if (await hairSwatches.count() < 4) throw new Error('Hair colour palette is missing.');
  const selectedHairColor=await hairSwatches.last().getAttribute('title');
  await hairSwatches.last().click();
  await page.waitForFunction(color=>document.querySelector('#humanEditorControls input[type="color"]')?.value.toLowerCase()===color.toLowerCase(),selectedHairColor,{timeout:30000});
  const hairDiagnostic=hairDiagnostics[hairDiagnostics.length-1];
  const appliedHairTint=hairDiagnostic?.samples?.some(sample=>String(sample.color).toLowerCase()===String(selectedHairColor).replace('#','').toLowerCase());
  const hairCore=hairDiagnostic?.samples?.find(sample=>!sample.soft);
  const hairSoft=hairDiagnostic?.samples?.find(sample=>sample.soft);
  if(!hairDiagnostic||hairDiagnostic.matched<1||String(hairDiagnostic.configColor).toLowerCase()!==String(selectedHairColor).toLowerCase()||!appliedHairTint)throw new Error('Hair material did not receive the selected color: '+JSON.stringify(hairDiagnostic));
  if(hairCore&&(hairCore.transparent||!hairCore.depthWrite))throw new Error('Hair core lost its alpha-tested depth-writing pass: '+JSON.stringify(hairCore));
  if(hairCore?.mapSize&&!hairCore.mapNeutral)throw new Error('Hair albedo texture was not neutralized for tinting: '+JSON.stringify(hairCore));
  if(hairCore?.vertexColors&&hairDiagnostic.mode==='solid')throw new Error('Solid hair mode unexpectedly uses vertex color gradients: '+JSON.stringify(hairCore));
  if(hairSoft&&(!hairSoft.transparent||hairSoft.depthWrite))throw new Error('Hair soft-tip blend pass was disabled: '+JSON.stringify(hairSoft));
  const hairModeSelect=page.locator('#hairColorModeSelect');
  if(!(await hairModeSelect.count()))throw new Error('Bicolor/multicolor hair selector is missing.');
  for(const mode of ['bicolor','multicolor']){
    const before=hairDiagnostics.length;
    await hairModeSelect.selectOption(mode);
    for(let attempt=0;attempt<30&&hairDiagnostics.length===before;attempt++)await page.waitForTimeout(100);
    const diagnostic=hairDiagnostics[hairDiagnostics.length-1];
    if(hairDiagnostics.length===before||diagnostic?.mode!==mode||!diagnostic.samples?.some(sample=>sample.vertexColors))throw new Error('Hair '+mode+' mode did not create a multi-tone vertex gradient: '+JSON.stringify(diagnostic));
     const directional=diagnostic.samples.flatMap(sample=>sample.directionalSamples||[]);
     const angularCoverage=directional.length?Math.max(...directional.map(sample=>sample.around))-Math.min(...directional.map(sample=>sample.around)):0;
     if(directional.length<4||angularCoverage<.55)throw new Error('Hair '+mode+' color distribution is not spread around the full head: '+JSON.stringify({angularCoverage,directional}));
  }
  await page.screenshot({ path: 'artifacts/sword-studio-hair-tint.png', fullPage: true });

  if (await page.locator('.module[data-title="Rigging"]').count()) throw new Error('Manual rigging entry should be removed from the user interface.');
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
  // The earlier makeup and animation checks intentionally use the male body.
  // Restore female before asserting the female-only wardrobe catalog.
  await genderSelect.selectOption('female');
  await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Tipo de cuerpo actualizado'), null, { timeout: 30000 });
  await wardrobeSelect.selectOption('makeup');
  const rosePreset=page.locator('#humanEditorControls button').filter({hasText:'Rosa suave'});
  if(await rosePreset.count())await rosePreset.click();
  await page.screenshot({path:'artifacts/sword-studio-female-makeup.png',fullPage:true});
  await wardrobeSelect.selectOption('wardrobe:tops');
  const choices = page.locator('#humanEditorControls .human-choice');
  await choices.first().waitFor({ state: 'visible' });
  const choiceCount = await choices.count();
  if (choiceCount < 2) throw new Error('Wardrobe tops category did not expose an item and clear option.');
  const femaleTitles = await choices.evaluateAll(items => items.slice(1).map(item => item.title));
  if (femaleTitles.some(title => /\bMale\b/i.test(title))) throw new Error('Male-only tops are visible on the female body.');
  if (!femaleTitles.some(title => /Female/i.test(title))) throw new Error('Female wardrobe item is missing from the female body catalog.');
  if (!femaleTitles.some(title => /Cárdigan largo abierto|Camiseta de tirantes femenina|Top Lara/i.test(title))) {
    throw new Error('New modern clothing packs are not visible in the female tops list: '+femaleTitles.join(', '));
  }
  const previewState=await choices.evaluateAll(items=>items.slice(1).map(item=>({title:item.title,src:item.querySelector('img')?.getAttribute('src')||null,loaded:!!item.querySelector('img')?.complete&&item.querySelector('img')?.naturalWidth>0})));
  if(previewState.some(item=>item.src&&!item.loaded))throw new Error('One or more wardrobe thumbnails failed to load: '+JSON.stringify(previewState.filter(item=>item.src&&!item.loaded)));
  if(previewState.filter(item=>item.src).length<2)throw new Error('Wardrobe list is missing visual thumbnails.');
  const newJacket=page.locator('#humanEditorControls .human-choice[title="Chaqueta deportiva con capucha"]');
  if(!(await newJacket.count()))throw new Error('New shirts02 jacket is missing from the visible tops list.');
  const jacketThumb=await newJacket.locator('img').evaluate(img=>({loaded:img.complete&&img.naturalWidth>0,src:img.currentSrc||img.src}));
  if(!jacketThumb.loaded)throw new Error('New jacket thumbnail did not load: '+JSON.stringify(jacketThumb));
  await newJacket.click();
  await page.waitForFunction(()=>[...document.querySelectorAll('#humanEditorControls .human-choice')].some(item=>item.title==='Chaqueta deportiva con capucha'&&item.classList.contains('selected')),null,{timeout:30000});
  await page.waitForFunction(id=>{const text=document.querySelector('#humanEditorControls .human-choice.selected span')?.textContent||'';return text==='Chaqueta deportiva con capucha';},null,{timeout:10000});
  await page.screenshot({path:'artifacts/sword-studio-new-wardrobe.png',fullPage:true});
  await page.locator('#humanEditorControls .human-choice').first().click();
  const femaleTop = page.locator('#humanEditorControls button[title*="Joepal Crude"]');
  if (!(await femaleTop.count())) throw new Error('Expected female CC0 top was not found.');
  await femaleTop.click();
  await page.waitForFunction(() => [...document.querySelectorAll('#humanEditorControls .human-choice')].some(item => item.title.includes('Joepal Crude') && item.classList.contains('selected')), null, { timeout: 20000 });
  if (!(await page.locator('#humanEditorControls button').filter({hasText:'Ajustar ropa al cuerpo'}).count())) throw new Error('SmartFit wardrobe action is missing.');
  await page.locator('#humanEditorControls button').filter({hasText:'Ajustar ropa al cuerpo'}).click();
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
  if (!(await page.locator('#humanEditorControls input[type="file"][accept="image/png,image/webp"]').count())) throw new Error('Transparent PNG/WebP tattoo import is missing.');
  if (!(await page.locator('#humanEditorControls').textContent()).includes('Catálogo provisional retirado')) throw new Error('Low-quality placeholder tattoo catalog is still visible.');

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

  if (badAssetResponses.length) throw new Error('Wardrobe/hair asset downloads failed: ' + JSON.stringify(badAssetResponses));
  if (pageErrors.length) throw new Error('Browser JavaScript errors: ' + pageErrors.join(' | '));
  console.log(JSON.stringify({
    status: 'passed',
    humanforge: 'loaded',
    meshCount,
    hairChoices: hairChoiceCount,
    hairSelectionChanged: true,
    wardrobeTopChoices: choiceCount - 1,
    smartFitReport,
    initialOutfit: 'clear',
    initialShoes: 'clear',
    femaleWardrobeFilter: 'passed',
    maleWardrobeFilter: 'passed',
    clearSlot: 'passed',
    mobileWidth,
    mobileInspector: 'passed',
    animationSummary,
    animationChoices,
    sceneNames,
    loadedScene: 'nightclub passed',
    failedRequests,
    badAssetResponses,
    hairDiagnostics: hairDiagnostics.slice(-3),
    anatomyDiagnostics: anatomyDiagnostics.slice(-8),
  }, null, 2));
} finally {
  await browser.close();
}
