import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
const errors = []; page.on('pageerror', e => errors.push(e.message));
const baseURL = process.env.LAB_URL || 'http://127.0.0.1:5173';
await fs.mkdir('test-results', { recursive: true });
const checks = [];
try {
  await page.goto(baseURL); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.getByLabel('DEC value').fill('87.625');
  await page.getByLabel('BIN value').waitFor(); assert.equal(await page.getByLabel('BIN value').inputValue(), '1010111.101'); assert.equal(await page.getByLabel('OCT value').inputValue(), '127.5'); assert.equal(await page.getByLabel('HEX value').inputValue(), '57.A'); checks.push('Live rational conversion');
  await page.evaluate(() => document.fonts.ready);
  const design = await page.evaluate(() => ({ font: getComputedStyle(document.body).fontFamily, mono: getComputedStyle(document.querySelector('.base-input')).fontFamily, colors: ['--bin','--oct','--dec','--hex','--teal'].map(key => getComputedStyle(document.documentElement).getPropertyValue(key).trim().toUpperCase()) }));
  assert.match(design.font, /Lora Variable/); assert.match(design.mono, /Lora Variable/); assert.deepEqual(design.colors, ['#38BDF8','#FBBF24','#34D399','#A78BFA','#22D3EE']); checks.push('Serif UI and numeric values with preserved base colors');
  await page.getByLabel('HEX value').fill('20000000000001'); assert.equal(await page.getByLabel('DEC value').inputValue(), '9007199254740993');
  await page.getByLabel('BIN value').fill('102'); await page.getByRole('alert').waitFor(); checks.push('Large integers and invalid input');
  await page.getByLabel('DEC value').fill('87.625'); await page.getByLabel('Bit 0: 1, trọng số 1', { exact: true }).click(); assert.equal(await page.getByLabel('DEC value').inputValue(), '86.625'); checks.push('Interactive bit editor preserves fraction');
  await page.getByLabel('DEC value').fill('87.625');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseURL }); await page.locator('.base-card.dec').getByRole('button', { name: 'Sao chép' }).click(); assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '87.625'); checks.push('Copy to clipboard');
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: 'test-results/desktop.png', fullPage: true });
  await page.getByText('Show steps', { exact: true }).click(); await page.getByRole('button', { name: 'Play', exact: true }).click(); await page.waitForTimeout(700); assert.match(await page.locator('.simulation-counter').textContent(), /[1-9]/); await page.getByRole('button', { name: 'Pause', exact: true }).click(); checks.push('Simulation play/pause');
  await page.getByRole('button', { name: 'Signed & Unsigned', exact: true }).click(); await page.getByLabel('Signed value').fill('-42'); assert.match(await page.locator('.result-grid').innerText(), /11010110/); await page.getByRole('button', { name: 'Base Converter', exact: true }).click(); assert.equal(await page.getByLabel('DEC value').inputValue(), '87.625'); checks.push('Navigation preserves data');
  await page.getByRole('button', { name: 'Floating Point', exact: true }).click(); await page.getByLabel('Floating value').fill('5.5'); assert.match(await page.locator('.float-decoded').innerText(), /40B00000/); await page.getByLabel('Bit 31: 0', { exact: true }).click(); assert.match(await page.locator('.float-decoded').innerText(), /-5.5/); checks.push('Floating encode and click-to-decode');
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300); await page.screenshot({ path: 'test-results/floating.png', fullPage: true });
  for (const [preset, hex] of [['E3M4', '56'], ['E4M3', '4B']]) {
    await page.getByRole('button', { name: new RegExp(`FP8 · ${preset}`) }).click();
    await page.getByLabel('Floating value').fill('5.5');
    assert.match(await page.locator('.float-decoded').innerText(), new RegExp(`0x${hex}`));
    assert.equal(await page.locator('.floating-fields .bit-cell').count(), 8);
    assert.equal(await page.locator('.format-preset.selected').getAttribute('aria-pressed'), 'true');
    await page.getByLabel('Bit 7: 0', { exact: true }).click();
    assert.match(await page.locator('.float-decoded').innerText(), /-5.5/);
  }
  await page.screenshot({ path: 'test-results/fp8.png', fullPage: true });
  checks.push('Both 8-bit presets encode and decode known values');
  const expectedTruth = [['0','0','0','0','0','1','1','1'], ['0','1','0','1','1','1','0','0'], ['1','0','0','1','1','1','0','0'], ['1','1','1','1','0','0','0','1']];
  for (const op of ['AND','OR','XOR','NOT','NAND','NOR','XNOR']) {
    await page.goto(`${baseURL}/#${op}`);
    const table = page.getByRole('region', { name: `Bảng chân trị ${op}`, exact: true });
    await table.waitFor();
    const rows = await table.locator('tbody tr').evaluateAll(rows => rows.map(row => [...row.cells].map(cell => cell.textContent)));
    assert.deepEqual(rows, op === 'NOT' ? [['0','1'],['1','0']] : expectedTruth);
    assert.equal((await table.locator('thead .logic-selected').innerText()).split('\n')[0], op);
    await page.getByLabel('Operand A').fill('10110110');
    await page.getByRole('button', { name: 'Next step', exact: true }).click();
    const selected = await table.locator('.logic-current').locator('th,td').allTextContents();
    assert.deepEqual(selected.slice(0, op === 'NOT' ? 1 : 2), op === 'NOT' ? ['1'] : ['1','1']);
    await page.getByLabel('Operand A').fill('invalid');
    await page.getByRole('alert').waitFor();
    assert.equal(await table.isVisible(), true);
    assert.equal(await table.locator('.logic-current').count(), 0);
    await page.getByLabel('Operand A').fill('10110110');
  }
  await page.goto(`${baseURL}/#XOR`); await page.locator('.logic-table').waitFor();
  await page.screenshot({ path: 'test-results/bitwise.png', fullPage: true });
  checks.push('Seven truth tables, independent expected values, simulation highlight and invalid input reference');
  for (const theme of ['light', 'dark']) {
    await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
    const colors = await page.locator('.nav-item').evaluateAll(items => items.map(item => getComputedStyle(item).getPropertyValue('--color').trim()));
    assert.equal(new Set(colors).size, 22, `${theme} menu colors must be unique`);
  }
  await page.setViewportSize({ width: 375, height: 900 });
  for (const id of ['AND','OR','XOR','NOT','NAND','NOR','XNOR']) {
    await page.goto(`${baseURL}/#${id}`); await page.locator(`[data-workspace="${id}"]`).waitFor();
    const accents = await page.evaluate(() => ({ menu: getComputedStyle(document.querySelector('.nav-item.active svg')).color, title: getComputedStyle(document.querySelector('h1')).color, marker: getComputedStyle(document.querySelector('.active-indicator'), ':before').backgroundColor }));
    assert.equal(accents.menu, accents.title); assert.equal(accents.menu, accents.marker);
    assert.equal(await page.locator('.logic-table').isVisible(), false);
    assert.equal(await page.locator('.logic-mobile-row[role="row"]').count(), (id === 'NOT' ? 2 : 4) + 1);
    assert.equal(await page.locator('.logic-mobile-row[role="row"]:first-child [role="columnheader"]').count(), id === 'NOT' ? 2 : 8);
  }
  checks.push('22 distinct menu accents in both themes, matching active indicator and title; mobile truth-table comparison');
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.getByRole('button', { name: 'Binary Addition', exact: true }).click(); await page.getByLabel('Operand A').fill('250'); await page.getByLabel('Operand B').fill('243'); assert.match(await page.locator('.stats-grid').innerText(), /493/); assert.match(await page.locator('.result-grid').innerText(), /237/); checks.push('Addition mathematical and fixed results');
  await page.goto(baseURL + '/#multiply'); await page.getByLabel('Operand A').fill('13'); await page.getByLabel('Operand B').fill('11'); assert.equal(await page.locator('.partial-product').count(), 8); assert.match(await page.locator('.stats-grid').innerText(), /143/); checks.push('Vertical partial products');
  await page.goto(baseURL + '/#ROL'); await page.getByLabel('Operand A').fill('10000001'); await page.getByRole('button', { name: 'Play', exact: true }).click();
  const performance = await page.evaluate(async () => { const frames = []; let previous = performance.now(); for (let i = 0; i < 90; i++) await new Promise(resolve => requestAnimationFrame(now => { if (i > 5) frames.push(now - previous); previous = now; resolve(); })); frames.sort((a,b) => a-b); return { averageMs: +(frames.reduce((a,b) => a+b,0) / frames.length).toFixed(2), p95Ms: +frames[Math.floor(frames.length * .95)].toFixed(2) }; });
  assert.match(await page.locator('.result-grid').innerText(), /00000011/); checks.push('Rotate movement and frame timing');
  const allPages = ['converter','signed','floating','add','subtract','multiply','ones','twos','inversion','AND','OR','XOR','NOT','NAND','NOR','XNOR','LSL','LSR','ASL','ASR','ROL','ROR'];
  for (const width of [1440, 1024, 375]) {
    await page.setViewportSize({ width, height: width === 375 ? 900 : 960 });
    for (const id of allPages) {
      await page.goto(`${baseURL}/#${id}`); await page.locator(`[data-workspace="${id}"]`).waitFor(); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(250);
      const metrics = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: innerWidth, title: document.querySelector('h1')?.textContent }));
      if (metrics.scroll > width + 1) console.log(await page.evaluate(() => [...document.querySelectorAll('main *')].filter(el => el.getBoundingClientRect().right > innerWidth + 1).map(el => ({ class: el.className, text: el.textContent.slice(0, 60), right: el.getBoundingClientRect().right }))));
      assert.ok(metrics.scroll <= width + 1, `${id} overflows at ${width}: ${metrics.scroll}`); assert.ok(metrics.title, `${id} title missing`);
    }
    await page.goto(baseURL + '/#converter'); await page.waitForTimeout(300); await page.evaluate(() => scrollTo(0,0)); await page.screenshot({ path: `test-results/layout-${width}.png`, fullPage: true }); checks.push(`22 workspaces layout ${width}px`);
  }
  await page.setViewportSize({ width: 375, height: 900 }); await page.getByRole('button', { name: 'Mở menu', exact: true }).click(); await page.getByRole('button', { name: 'XOR', exact: true }).click(); assert.match(await page.locator('h1').textContent(), /XOR/); checks.push('Mobile navigation');
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click(); assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); assert.equal(await page.locator('.sidebar').isVisible(), false); assert.notEqual(await page.evaluate(() => document.body.style.overflow), 'hidden'); checks.push('Mobile menu Escape and scroll restoration');
  await page.setViewportSize({ width: 1440, height: 1080 }); await page.goto(baseURL + '/#converter'); await page.locator('[data-workspace="converter"]').waitFor(); await page.getByRole('button', { name: 'Chuyển Light mode' }).click(); await page.waitForTimeout(300); await page.screenshot({ path: 'test-results/light.png', fullPage: true }); await page.reload(); assert.equal(await page.locator('html').getAttribute('data-theme'), 'light'); checks.push('Light mode persists');
  await page.emulateMedia({ reducedMotion: 'reduce' }); const motion = await page.locator('.page-content').evaluate(el => getComputedStyle(el).animationDuration); assert.equal(motion, '1e-06s'); checks.push('Reduced motion');
  assert.deepEqual(errors, []); console.log(JSON.stringify({ ok: true, checks, animationFrameTiming: performance, browserErrors: errors }, null, 2));
} finally { await browser.close(); }
