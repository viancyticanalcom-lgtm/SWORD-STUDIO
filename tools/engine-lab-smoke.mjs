import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });

try {
  const response = await page.goto('http://127.0.0.1:4173/engine-lab/', { waitUntil: 'networkidle', timeout: 60000 });
  if (!response?.ok()) throw new Error(`Engine Lab returned HTTP ${response?.status()}`);
  await page.locator('#runThree').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('#deviceInfo')?.textContent?.includes('WebGL'), null, { timeout: 30000 });

  await page.locator('#runThree').click();
  await page.waitForFunction(() => document.querySelector('#threeStatus')?.textContent?.includes('COMPLETADA') || document.querySelector('#threeStatus')?.textContent?.includes('ERROR'), null, { timeout: 30000 });
  const threeStatus = await page.locator('#threeStatus').textContent();
  if (!threeStatus.includes('COMPLETADA')) throw new Error('Three.js benchmark failed: ' + threeStatus);

  await page.locator('#runBabylon').click();
  await page.waitForFunction(() => document.querySelector('#babylonStatus')?.textContent?.includes('COMPLETADA') || document.querySelector('#babylonStatus')?.textContent?.includes('ERROR'), null, { timeout: 30000 });
  const babylonStatus = await page.locator('#babylonStatus').textContent();
  if (!babylonStatus.includes('COMPLETADA')) { const detail = await page.locator('#canvasMessage').textContent(); throw new Error('Babylon.js benchmark failed: ' + babylonStatus + '. Detail: ' + detail + '. Browser errors: ' + JSON.stringify(errors)); }

  const metrics = await page.evaluate(() => ({
    three: document.querySelector('#threeMetrics')?.innerText || '',
    babylon: document.querySelector('#babylonMetrics')?.innerText || '',
    device: document.querySelector('#deviceInfo')?.innerText || ''
  }));
  if (!metrics.three.includes('FPS promedio') || !metrics.babylon.includes('FPS promedio')) throw new Error('Benchmark metrics are incomplete.');
  if (errors.length) throw new Error('Browser console errors: ' + JSON.stringify(errors));
  await page.screenshot({ path: 'artifacts/engine-lab-benchmarks.png', fullPage: true });
  console.log(JSON.stringify({ status: 'PASS', three: metrics.three, babylon: metrics.babylon }));
} finally {
  await browser.close();
}
