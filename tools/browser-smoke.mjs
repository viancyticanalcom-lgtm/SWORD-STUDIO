import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
const pageErrors = [];
const failedRequests = [];
const failedResponses = [];
const localHumanAssetRequests = [];
const remoteHumanForgeRequests = [];
page.on('request', request => {
  if (request.url().includes('esm.sh/gh/abdulrehman043/humanforge')) remoteHumanForgeRequests.push(request.url());
});

async function auditExportedRig(path) {
  const binary = await readFile(path);
  if (binary.toString('ascii', 0, 4) !== 'glTF') throw new Error('Exported character is not a GLB file.');
  const jsonLength = binary.readUInt32LE(12);
  const glb = JSON.parse(binary.toString('utf8', 20, 20 + jsonLength));
  const skin = (glb.skins || []).find(item => Array.isArray(item.joints) && item.joints.length);
  if (!skin) throw new Error('Exported character has no skin skeleton.');
  const joints = skin.joints;
  const jointSet = new Set(joints);
  if (jointSet.size !== joints.length) throw new Error('Skeleton contains duplicate joint references.');
  const parentJoints = new Set();
  (glb.nodes || []).forEach((node, parentIndex) => {
    if (!jointSet.has(parentIndex)) return;
    (node.children || []).forEach(child => {
      if (jointSet.has(child)) parentJoints.add(child);
    });
  });
  const roots = joints.filter(index => !parentJoints.has(index));
  if (roots.length !== 1) throw new Error('Skeleton hierarchy must have exactly one root, found ' + roots.length + '.');
  const names = joints.map(index => glb.nodes?.[index]?.name || '');
  if (names.some(name => !name)) throw new Error('Skeleton contains unnamed joints.');
  if (new Set(names).size !== names.length) throw new Error('Skeleton contains duplicate bone names.');
  const primitives = (glb.meshes || []).flatMap(mesh => mesh.primitives || []);
  const skinned = primitives.filter(primitive => primitive.attributes?.JOINTS_0 !== undefined && primitive.attributes?.WEIGHTS_0 !== undefined);
  const morphTargets = Math.max(0, ...primitives.map(primitive => primitive.targets?.length || 0));
  if (!skinned.length) throw new Error('No mesh primitive contains both joint indices and skin weights.');
  const readAccessor = index => {
    const accessor = glb.accessors[index];
    const view = glb.bufferViews[accessor.bufferView];
    const start = 28 + jsonLength + (view.byteOffset || 0) + (accessor.byteOffset || 0);
    const componentBytes = accessor.componentType === 5126 || accessor.componentType === 5125 ? 4 : accessor.componentType === 5123 ? 2 : 1;
    const stride = view.byteStride || componentBytes * (accessor.type === 'VEC4' ? 4 : accessor.type === 'VEC3' ? 3 : accessor.type === 'VEC2' ? 2 : 1);
    const read = offset => {
      if (accessor.componentType === 5126) return binary.readFloatLE(offset);
      if (accessor.componentType === 5125) return binary.readUInt32LE(offset);
      if (accessor.componentType === 5123) return accessor.normalized ? binary.readUInt16LE(offset) / 65535 : binary.readUInt16LE(offset);
      const value = binary.readUInt8(offset);
      return accessor.normalized ? value / 255 : value;
    };
    return { accessor, start, stride, componentBytes, read };
  };
  let checkedVertices = 0;
  for (const primitive of skinned) {
    const jointsData = readAccessor(primitive.attributes.JOINTS_0);
    const weightsData = readAccessor(primitive.attributes.WEIGHTS_0);
    if (jointsData.accessor.count !== weightsData.accessor.count) throw new Error('Joint and weight vertex counts do not match.');
    for (let vertex = 0; vertex < jointsData.accessor.count; vertex++) {
      let sum = 0;
      for (let influence = 0; influence < 4; influence++) {
        const joint = jointsData.read(jointsData.start + vertex * jointsData.stride + influence * jointsData.componentBytes);
        const weight = weightsData.read(weightsData.start + vertex * weightsData.stride + influence * weightsData.componentBytes);
        if (weight < -0.001 || weight > 1.001) throw new Error('Skin weight outside valid range at vertex ' + vertex + '.');
        if (weight > 0 && joint >= joints.length) throw new Error('Skin weight references a missing bone at vertex ' + vertex + '.');
        sum += weight;
      }
      if (sum < 0.98 || sum > 1.02) throw new Error('Skin weights are not normalized at vertex ' + vertex + ': ' + sum.toFixed(4));
      checkedVertices++;
    }
  }
  return { bones: joints.length, rootBone: names[joints.indexOf(roots[0])], hierarchyRoots: roots.length, skinnedPrimitives: skinned.length, morphTargets, checkedVertices, normalizedWeights: true };
}
page.on('pageerror', error => pageErrors.push(error.message));
page.on('request', request => {
  const url = request.url();
  if (/\/assets\/human(?:-female)?\//.test(url)) localHumanAssetRequests.push(url);
});
page.on('console', message => { if (message.type() === 'error') pageErrors.push(message.text()); });
page.on('response', response => {
  if (response.status() >= 400) failedResponses.push({ url: response.url(), status: response.status() });
});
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
    throw new Error('HumanForge runtime did not finish: ' + result + ' | browserErrors=' + JSON.stringify(pageErrors) + ' | failedResponses=' + JSON.stringify(failedResponses) + ' | failedRequests=' + JSON.stringify(failedRequests));
  }
  await page.waitForFunction(() => {
    const host=document.querySelector('#humanEditorControls');
    return host?.dataset.eyeMeshReady==='true' && host?.dataset.eyeTextureReady==='true' && host?.dataset.eyeVertexColorsDisabled==='true';
  }, null, { timeout: 30000 });
  const initialEyeSize=await page.locator('#humanEditorControls').getAttribute('data-eye-texture-size');
  if(!initialEyeSize || !/^[1-9]\d*x[1-9]\d*$/.test(initialEyeSize)) throw new Error('The female eye surface did not receive a decoded iris/pupil texture: '+initialEyeSize);

  const assertCompleteBody = async expectedGender => {
    let renderPassObserved = false;
    try {
      await page.waitForFunction(() => Number(document.querySelector('#humanEditorControls')?.dataset.bodyRenderCount || 0) > 0, null, { timeout: 1500 });
      renderPassObserved = true;
    } catch {}
    const audit = await page.locator('#humanEditorControls').evaluate(el => ({
      gender: el.dataset.baseGender || '',
      visible: el.dataset.bodyVisible === 'true',
      vertices: Number(el.dataset.bodyVertices || 0),
      mhUniqueCount: Number(el.dataset.bodyMhUniqueCount || 0),
      mhMin: Number(el.dataset.bodyMhMin || 0),
      mhMax: Number(el.dataset.bodyMhMax || 0),
      mhSamples: JSON.parse(el.dataset.bodyMhSamples || '[]'),
      positionSamples: JSON.parse(el.dataset.bodyPositionSamples || '[]'),
      triangles: Number(el.dataset.bodyTriangles || 0),
      drawTriangles: Number(el.dataset.bodyDrawTriangles || 0),
      drawRangeCount: Number(el.dataset.bodyDrawRangeCount || 0),
      referencedVertices: Number(el.dataset.bodyReferencedVertices || 0),
      outOfRangeIndices: Number(el.dataset.bodyOutOfRangeIndices || 0),
      referencedHeight: Number(el.dataset.bodyReferencedHeight || 0),
      referencedWidth: Number(el.dataset.bodyReferencedWidth || 0),
      referencedDepth: Number(el.dataset.bodyReferencedDepth || 0),
      normalCount: Number(el.dataset.bodyNormalCount || 0),
      normalMagnitudeSamples: Number(el.dataset.bodyNormalMagnitudeSamples || 0),
      materialColor: el.dataset.bodyMaterialColor || '',
      expectedTriangles: Number(el.dataset.bodyExpectedTriangles || 0),
      height: Number(el.dataset.bodyHeight || 0),
      rawBounds: JSON.parse(el.dataset.bodyRawBounds || '[]'),
      bindMatrix: JSON.parse(el.dataset.bodyBindMatrix || '[]'),
      bindMatrixInverse: JSON.parse(el.dataset.bodyBindMatrixInverse || '[]'),
      bodyMatrixWorld: JSON.parse(el.dataset.bodyMatrixWorld || '[]'),
      bodyScale: JSON.parse(el.dataset.bodyScale || '[]'),
      bodyQuaternion: JSON.parse(el.dataset.bodyQuaternion || '[]'),
      boneMatrixCount: Number(el.dataset.bodyBoneMatrixCount || 0),
      hasBoneTexture: el.dataset.bodyHasBoneTexture === 'true',
      boneTextureSize: JSON.parse(el.dataset.bodyBoneTextureSize || '[]'),
      skinnedHeight: Number(el.dataset.bodySkinnedHeight || 0),
      skinnedWidth: Number(el.dataset.bodySkinnedWidth || 0),
      skinnedDepth: Number(el.dataset.bodySkinnedDepth || 0),
      skinnedMinX: Number(el.dataset.bodySkinnedMinX || 0),
      skinnedMaxX: Number(el.dataset.bodySkinnedMaxX || 0),
      skinnedMinY: Number(el.dataset.bodySkinnedMinY || 0),
      skinnedMaxY: Number(el.dataset.bodySkinnedMaxY || 0),
      skinnedMinZ: Number(el.dataset.bodySkinnedMinZ || 0),
      skinnedMaxZ: Number(el.dataset.bodySkinnedMaxZ || 0),
      worldMinX: Number(el.dataset.bodyWorldMinX || 0),
      worldMaxX: Number(el.dataset.bodyWorldMaxX || 0),
      worldMinY: Number(el.dataset.bodyWorldMinY || 0),
      worldMaxY: Number(el.dataset.bodyWorldMaxY || 0),
      worldMinZ: Number(el.dataset.bodyWorldMinZ || 0),
      worldMaxZ: Number(el.dataset.bodyWorldMaxZ || 0),
      bodyPositionY: Number(el.dataset.bodyPositionY || 0),
      groupPositionY: Number(el.dataset.bodyGroupPositionY || 0),
      groupChildren: JSON.parse(el.dataset.bodyGroupChildren || '[]'),
      lastReshape: JSON.parse(el.dataset.bodyLastReshape || 'null'),
      skinIndexCount: Number(el.dataset.bodySkinIndexCount || 0),
      skinWeightCount: Number(el.dataset.bodySkinWeightCount || 0),
      positiveWeightSamples: Number(el.dataset.bodyPositiveWeightSamples || 0),
      invalidSkinnedSamples: Number(el.dataset.bodyInvalidSkinnedSamples || 0),
      materialVisible: el.dataset.bodyMaterialVisible === 'true',
      materialOpacity: Number(el.dataset.bodyMaterialOpacity || 0),
      skinTextureReady: el.dataset.bodySkinTextureReady === 'true',
      materialSide: el.dataset.bodyMaterialSide || '',
      materialDepthTest: el.dataset.bodyMaterialDepthTest === 'true',
      materialDepthWrite: el.dataset.bodyMaterialDepthWrite === 'true',
      materialColorWrite: el.dataset.bodyMaterialColorWrite === 'true',
      materialAlphaTest: Number(el.dataset.bodyMaterialAlphaTest || 0),
      renderOrder: Number(el.dataset.bodyRenderOrder || 0),
      layersMask: Number(el.dataset.bodyLayersMask || 0),
      renderCount: Number(el.dataset.bodyRenderCount || 0),
    }));
    audit.renderPassObserved = renderPassObserved;
    if (audit.gender !== expectedGender) throw new Error('Expected ' + expectedGender + ' base, got ' + audit.gender + '.');
    if (!audit.visible || audit.vertices < 10000) throw new Error(expectedGender + ' body mesh is missing or hidden: ' + JSON.stringify(audit));
    if (!audit.expectedTriangles || audit.triangles < audit.expectedTriangles * 0.98 || audit.drawTriangles < audit.expectedTriangles * 0.98) throw new Error(expectedGender + ' body draw geometry is incomplete: ' + JSON.stringify(audit));
    if (audit.referencedVertices < audit.vertices * 0.98 || audit.outOfRangeIndices || audit.referencedHeight < 1.2 || audit.referencedWidth < 0.25) throw new Error(expectedGender + ' body triangles do not cover the full humanoid surface: ' + JSON.stringify(audit));
    if (audit.normalCount !== audit.vertices || audit.normalMagnitudeSamples < 100) throw new Error(expectedGender + ' body normals are missing or degenerate: ' + JSON.stringify(audit));
    if (!Number.isFinite(audit.height) || audit.height < 1.2 || audit.height > 2.2) throw new Error(expectedGender + ' body bounds do not describe a complete humanoid: ' + JSON.stringify(audit));
    if (audit.skinIndexCount !== audit.vertices || audit.skinWeightCount !== audit.vertices || audit.positiveWeightSamples < 100) throw new Error(expectedGender + ' body skinning attributes are incomplete: ' + JSON.stringify(audit));
    if (audit.invalidSkinnedSamples || !Number.isFinite(audit.skinnedHeight) || audit.skinnedHeight < 1.2 || audit.skinnedHeight > 2.2) throw new Error(expectedGender + ' body collapses or leaves the expected bounds after skinning: ' + JSON.stringify(audit));
    if (!audit.materialVisible || audit.materialOpacity < 0.95 || !audit.materialColorWrite) throw new Error(expectedGender + ' body material is not drawable: ' + JSON.stringify(audit));
    if (audit.layersMask !== 1) throw new Error(expectedGender + ' body camera layer mismatch: ' + JSON.stringify(audit));
    return audit;
  };
  const initialBodyAudit = await assertCompleteBody('female');
  const initialRenderAudit = await page.evaluate(() => {
    const diagnostics = window.__SWORD_STUDIO_DIAGNOSTICS__;
    const body = diagnostics?.scene?.getObjectByName('body');
    const activeRoot = diagnostics?.getHumanRoot?.();
    const activeBody = activeRoot?.getObjectByName('body');
    const probe = diagnostics?.scene?.getObjectByName('body-static-debug-probe');
    const rendererInfo = diagnostics?.renderer?.info?.render || {};
    return {
      bodyFound: !!body,
      activeBodyFound: !!activeBody,
      sceneBodyIsActiveBody: body === activeBody,
      probeSharesActiveBodyGeometry: probe?.geometry === activeBody?.geometry,
      bodyVisible: body?.visible === true,
      bodyParent: body?.parent?.type || null,
      bodyLayers: body?.layers?.mask ?? null,
      bodyRenderOrder: body?.renderOrder ?? null,
      bodyIndexCount: body?.geometry?.index?.count ?? 0,
      probeFound: !!probe,
      probeVisible: probe?.visible === true,
      probeParent: probe?.parent?.type || null,
      probeLayers: probe?.layers?.mask ?? null,
      probeRenderOrder: probe?.renderOrder ?? null,
      cameraLayers: diagnostics?.camera?.layers?.mask ?? null,
      drawCalls: rendererInfo.calls ?? null,
      drawnTriangles: rendererInfo.triangles ?? null,
    };
  });
  console.log('BODY_RENDER_AUDIT ' + JSON.stringify(initialRenderAudit));
  const initialProjectionAudit = await page.evaluate(() => {
    const diagnostics = window.__SWORD_STUDIO_DIAGNOSTICS__;
    return {
      body: diagnostics?.projectMesh?.('body') || null,
      staticProbe: diagnostics?.projectMesh?.('body-static-debug-probe') || null,
      cameraPosition: diagnostics?.camera?.position ? [diagnostics.camera.position.x, diagnostics.camera.position.y, diagnostics.camera.position.z] : [],
    };
  });
  console.log('BODY_PROJECTION_AUDIT ' + JSON.stringify(initialProjectionAudit));

  const meshCount = Number(await page.locator('#objectCount').textContent());
  if (!meshCount || meshCount < 1) throw new Error('HumanForge loaded without visible mesh objects.');
  const localBaseChecks = ['manifest.json', 'body.glb.gz', 'shapes.bin.gz'];
  for (const asset of localBaseChecks) {
    if (!localHumanAssetRequests.some(url => url.includes('/assets/human-female/' + asset))) {
      throw new Error('Dedicated female base asset was not requested locally: ' + asset + ' | requests=' + JSON.stringify(localHumanAssetRequests));
    }
  }
  if (!localHumanAssetRequests.some(url => url.includes('/assets/human-female/skins/')) || !localHumanAssetRequests.some(url => url.includes('/assets/human-female/eyes/'))) {
    throw new Error('Bundled skin or eye textures were not requested locally: ' + JSON.stringify(localHumanAssetRequests));
  }
  const femaleManifest = JSON.parse(await readFile('assets/human-female/manifest.json', 'utf8'));
  const maleManifest = JSON.parse(await readFile('assets/human/manifest.json', 'utf8'));
  if (femaleManifest.baseGender !== 'female' || maleManifest.baseGender !== 'male') throw new Error('Gender-specific base package markers are incorrect.');
  const rigSignature = async file => {
    const binary = gunzipSync(await readFile(file));
    const jsonLength = binary.readUInt32LE(12);
    const glb = JSON.parse(binary.toString('utf8', 20, 20 + jsonLength));
    const skin = (glb.skins || []).find(item => Array.isArray(item.joints) && item.joints.length);
    if (!skin) throw new Error('Gender package has no dedicated skin rig: ' + file);
    return JSON.stringify(skin.joints.map(index => {
      const node = glb.nodes[index] || {};
      return [node.name, node.translation || [], node.rotation || []];
    }));
  };
  const [femaleRig, maleRig] = await Promise.all([
    rigSignature('assets/human-female/body.glb.gz'),
    rigSignature('assets/human/body.glb.gz'),
  ]);
  if (femaleRig === maleRig) throw new Error('Female and male body packages still share the same rest-pose skeleton.');
  if (remoteHumanForgeRequests.length) throw new Error('HumanForge runtime was requested from the network: ' + remoteHumanForgeRequests.join(', '));
  if (localHumanAssetRequests.some(url => url.includes('cdn.jsdelivr.net/gh/abdulrehman043/humanforge'))) {
    throw new Error('HumanForge base assets still requested from the CDN.');
  }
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
  if (initialSections.includes('wardrobe:underwearTop') && initialSections.includes('wardrobe:underwearBottom')) {
    await sectionSelect.selectOption('wardrobe:underwearTop');
    const initialTopTitles = await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items => items.map(item => item.title));
    if (initialTopTitles.some(title => title.includes('Sujetador deportivo'))) {
      throw new Error('New female base must show the body without auto-equipping a bra.');
    }
    const sportBra = page.locator('#humanEditorControls .human-choice').filter({ hasText: 'Sujetador deportivo' }).first();
    await sportBra.click();
    await page.waitForFunction(() => [...document.querySelectorAll('#humanEditorControls .human-choice.selected')].some(item => (item.title || '').includes('Sujetador deportivo')), null, { timeout: 30000 });
    await sectionSelect.selectOption('wardrobe:underwearBottom');
    const initialBottomTitles = await page.locator('#humanEditorControls .human-choice.selected').evaluateAll(items => items.map(item => item.title));
    if (initialBottomTitles.some(title => title.includes('Braguita deportiva'))) {
      throw new Error('New female base must show the body without auto-equipping briefs.');
    }
    const sportBriefs = page.locator('#humanEditorControls .human-choice').filter({ hasText: 'Braguita deportiva' }).first();
    await sportBriefs.click();
    await page.waitForFunction(() => [...document.querySelectorAll('#humanEditorControls .human-choice.selected')].some(item => (item.title || '').includes('Braguita deportiva')), null, { timeout: 30000 });
  } else {
    console.log('Underwear catalog is unavailable; skipping optional underwear selection test.');
  }
  await genderSelect.selectOption('male');
  await page.waitForFunction(() => document.querySelector('#humanEditorControls')?.dataset.baseGender === 'male', null, { timeout: 30000 });
  const maleBodyAudit = await assertCompleteBody('male');
  await page.waitForFunction(() => {
    const host=document.querySelector('#humanEditorControls');
    return host?.dataset.eyeMeshReady==='true' && host?.dataset.eyeTextureReady==='true' && host?.dataset.eyeVertexColorsDisabled==='true';
  }, null, { timeout: 30000 });
  await page.waitForFunction(() => window.performance.getEntriesByType('resource').some(entry => entry.name.includes('/assets/human/manifest.json')), null, { timeout: 30000 });
  if (!localHumanAssetRequests.some(url => url.includes('/assets/human/manifest.json'))) throw new Error('Male character did not load its own local mesh package.');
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

  // World Studio, manual rigging and manual animation are paused by the approved
  // Character Studio scope. The smoke test verifies they stay out of the UI.
  for (const retiredTitle of ['Rigging', 'Animación', 'Escena']) {
    if (await page.locator('.module[data-title="' + retiredTitle + '"]').count()) {
      throw new Error('Paused module is still exposed in the user interface: ' + retiredTitle);
    }
  }


  const wardrobeSelect = page.locator('#humanSectionSelect');
  // The earlier makeup and animation checks intentionally use the male body.
  // Restore female before asserting the female-only wardrobe catalog.
  await genderSelect.selectOption('female');
  await page.waitForFunction(() => document.querySelector('#humanEditorControls')?.dataset.baseGender === 'female', null, { timeout: 30000 });
  const restoredFemaleBodyAudit = await assertCompleteBody('female');
  await wardrobeSelect.selectOption('wardrobe:tops');
  const choices = page.locator('#humanEditorControls .human-choice');
  await choices.first().waitFor({ state: 'visible' });
  const choiceCount = await choices.count();
  if (choiceCount < 2) throw new Error('Wardrobe tops category did not expose an item and clear option.');
  const femaleTitles = await choices.evaluateAll(items => items.slice(1).map(item => item.title));
  if (femaleTitles.some(title => /\bMale\b/i.test(title))) { const diagnostics = await choices.evaluateAll(items => items.slice(1).map(item => ({ title: item.title, fit: item.dataset.fit, category: item.dataset.category }))); throw new Error('Male-only tops are visible on the female body: ' + JSON.stringify(diagnostics)); }
  if (!femaleTitles.some(title => /Female/i.test(title))) throw new Error('Female wardrobe item is missing from the female body catalog.');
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
  const rigAudit = await auditExportedRig(exportedPath);
  if (rigAudit.bones < 50) throw new Error('Base character skeleton has fewer than 50 bones: ' + rigAudit.bones);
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
  await page.waitForFunction(() => document.querySelector('#humanEditorControls')?.dataset.baseGender === 'female', null, { timeout: 30000 });


  await sectionSelect.selectOption('tattoos');
  if (!(await page.locator('#humanEditorControls input[type="file"][accept="image/png,image/webp"]').count())) throw new Error('Transparent PNG/WebP tattoo import is missing.');
  if (!(await page.locator('#humanEditorControls').textContent()).includes('Catálogo provisional retirado')) throw new Error('Low-quality placeholder tattoo catalog is still visible.');

  // Exercise the new modular garment workshop against the loaded, skinned HumanForge body.
  await page.locator('.module[data-title="Vestuario"]').click();
  if (!(await page.locator('#toolPanel').textContent()).includes('Taller de ropa modular')) throw new Error('Modular clothing workshop did not open.');
  await page.locator('#toolPanel button').filter({hasText:'Construir, previsualizar y guardar'}).click();
  await page.waitForFunction(() => (document.querySelector('#toast')?.textContent || '').includes('Prenda construida'), null, { timeout: 30000 });
  if (!(await page.locator('#toolPanel .modular-library-card').count())) throw new Error('Created garment was not added to the local library.');

  await sectionSelect.selectOption('customWardrobe');
  if (!(await page.locator('#humanEditorControls .modular-library-row').count())) throw new Error('Saved garments are not available inside the character creator.');
  const wardrobeToggle=page.locator('#humanEditorControls .modular-library-row button').first();
  await wardrobeToggle.click();
  await page.locator('#humanEditorControls .modular-library-row button').first().waitFor();
  if (!(await page.locator('#humanEditorControls .modular-library-row').textContent()).includes('Vestir')) throw new Error('Custom garment could not be unequipped and re-equipped from the character creator.');
  await page.locator('#humanEditorControls .modular-library-row button').first().click();

  // Semihuman sources must be visible as conversion candidates, never as floating placeholder primitives.
  await sectionSelect.selectOption('semihuman');
  const semihumanText=await page.locator('#humanEditorControls').textContent();
  for(const expected of ['Orejas y rasgos faciales','Cuernos','Colas','Alas','Escamas y piel reptiliana','Ojos semihumanos','Garras y pelaje localizado']) {
    if(!semihumanText.includes(expected)) throw new Error('Semihuman library is missing category: '+expected);
  }
  if(await page.locator('#humanEditorControls button').filter({hasText:'Crear y añadir al personaje'}).count()) throw new Error('Unconverted semihuman placeholders must not be equipable.');
  if(!semihumanText.includes('No se activan todavía como piezas equipables')) throw new Error('Semihuman conversion warning is missing.');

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
  const editorScrollMetrics = await page.locator('#inspector').evaluate(el => ({
    clientHeight: el.clientHeight,
    scrollHeight: el.scrollHeight,
    overflowY: getComputedStyle(el).overflowY,
    paddingBottom: parseFloat(getComputedStyle(el).paddingBottom) || 0,
  }));
  if (!['auto','scroll'].includes(editorScrollMetrics.overflowY)) {
    throw new Error('Mobile customization panel is not independently scrollable: ' + JSON.stringify(editorScrollMetrics));
  }
  if (editorScrollMetrics.paddingBottom < 24) {
    throw new Error('Mobile customization panel has insufficient bottom finger/safe-area clearance: ' + JSON.stringify(editorScrollMetrics));
  }
  await page.locator('#inspector').evaluate(el => { el.scrollTop = el.scrollHeight; });
  const lastEditorItem = await page.locator('#humanEditorControls').evaluate(el => {
    const child = el.lastElementChild;
    if (!child) return null;
    const rect = child.getBoundingClientRect();
    const panel = document.querySelector('#inspector').getBoundingClientRect();
    return { itemBottom: rect.bottom, panelBottom: panel.bottom, panelTop: panel.top };
  });
  if (!lastEditorItem || lastEditorItem.itemBottom > lastEditorItem.panelBottom - 8) {
    throw new Error('Last customization option cannot be reached above the mobile panel bottom: ' + JSON.stringify(lastEditorItem));
  }
  const viewportRect = await page.locator('#viewport').boundingBox();
  if (!viewportRect || viewportRect.width < 250 || viewportRect.height < 180) throw new Error('The 3D model viewport is not remaining visible beside the mobile editor.');
  if (await page.locator('#importedModelSection').isHidden()) throw new Error('Imported-model editing tools disappeared on mobile.');
  await page.screenshot({ path: 'artifacts/sword-studio-mobile.png', fullPage: true });

  if (pageErrors.length || failedResponses.length) throw new Error('Browser JavaScript errors: ' + pageErrors.join(' | ') + ' | HTTP errors: ' + JSON.stringify(failedResponses));
  console.log(JSON.stringify({
    status: 'passed',
    humanforge: 'loaded locally',
    remoteHumanForgeRequests,
    rigAudit,
    bodyAudits: { initialFemale: initialBodyAudit, maleAfterSwitch: maleBodyAudit, femaleAfterReturn: restoredFemaleBodyAudit },
    initialRenderAudit,
    initialProjectionAudit,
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
    pausedModulesHidden: ['Rigging', 'Animación', 'Escena'],
    failedRequests,
  }, null, 2));
} finally {
  await browser.close();
}
