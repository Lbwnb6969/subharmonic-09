import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
let browser;
try {
  browser = await chromium.launch({ channel: process.env.CHROME_PATH ? undefined : 'chrome',
    executablePath: process.env.CHROME_PATH, headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (['warning','error'].includes(msg.type())) errors.push(msg.text()); });
  await page.goto(server.resolvedUrls.local[0]);
  const button = name => page.getByRole('button', { name });
  async function tune(index, target) {
    const dial = page.getByRole('slider').nth(index);
    const step = [.1,1,.02][index];
    let units = Math.round((target - Number(await dial.getAttribute('aria-valuenow'))) / step);
    while (units) {
      const big = Math.abs(units) >= 5;
      await dial.press(units > 0 ? (big ? 'PageUp' : 'ArrowUp') : (big ? 'PageDown' : 'ArrowDown'));
      units -= Math.sign(units) * (big ? 5 : 1);
    }
    assert(Math.abs(Number(await dial.getAttribute('aria-valuenow')) - target) < .001);
  }
  async function aim(freq,az) { await tune(0,freq); await tune(1,az); }
  async function send(title) {
    const key = page.locator('.tx-key-btn');
    await key.focus();
    await page.keyboard.down('Space');
    try { await page.locator('.res-title').filter({hasText:title}).waitFor({timeout:5000}); }
    finally { await page.keyboard.up('Space'); }
  }
  async function advance() { await button(/进入下一夜班/).click(); }
  async function inspect(id) {
    for (const [width,height] of [[1440,900],[1280,800]]) {
      await page.setViewportSize({width,height});
      const clipped = await page.evaluate(() => [...document.querySelectorAll('button,select,.panel-code,.res-title,.res-summary,.brand-sub,.file-letterhead')].filter(el =>
        el.clientWidth && (el.scrollWidth > el.clientWidth + 2 || el.getBoundingClientRect().right > window.innerWidth + 1)).map(el=>el.textContent));
      assert.deepEqual(clipped,[],id+' clipped at '+width+': '+clipped.join(','));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
      if (process.env.DESK_SCREENSHOTS) {
        await mkdir(process.env.DESK_SCREENSHOTS,{recursive:true});
        await page.screenshot({path:process.env.DESK_SCREENSHOTS+'/'+id+'-'+width+'.png',fullPage:true});
      }
    }
  }
  await button(/MAIN 主电源/).click();
  await aim(96.8,118);
  await button(/紧急改道/).click(); await button(/松脂-7/).click();
  await send(/救援|生还|改写|北极光/); await advance();
  await aim(95.1,252);
  await button(/激活信标/).click(); await button(/雪线之下/).click();
  await send(/识破拟态/); await advance();
  await aim(99.6,216); await tune(2,.64);
  await button(/REC 录带/).click(); await page.reload();
  assert.match(await page.locator('.tape-readout-body').innerText(),/铅坠/);
  await send(/冰腔归零/);
  await aim(104.6,216);
  assert.match(await page.locator('.teletype-body').innerText(),/手套/);
  await inspect('lake'); await advance();
  await aim(90.2,252); await button(/REC 录带/).click(); await button(/REV倒放/).click();
  await aim(98.2,305);
  await page.getByText(/外闸送来的复写联/).waitFor();
  await aim(98.2,252); await send(/原盘签收/);
  await aim(103.8,355);
  assert.match(await page.locator('.teletype-body').innerText(),/寄到了前天/);
  await inspect('loop'); await advance();
  for (const [id, choice, title] of [
    ['dawn','静默接地','寂静破晓'],['choir','保持并线','永恒回波'],
    ['redacted','移交封存','绝密抹除'],['tenth','静默接地','第十个声音'],
  ]) {
    if (id !== 'dawn') await page.getByLabel('黑匣子卷轴').selectOption('4');
    await aim(id === 'tenth' ? 99 : 100.2,355);
    await button(new RegExp(choice)).click(); await send(title);
    await aim(107.2,355);
    assert.match(await page.locator('.teletype-body').innerText(),/06:11/);
    assert.match(await page.locator('.resolution-card').evaluate(el => getComputedStyle(el).backgroundImage),
      /repeating-linear-gradient/, 'Typewritten report must retain its paper stock');
    await inspect(id);
  }
  await page.reload();
  await page.getByText('事故调查卷宗 · 留存副本').click();
  assert.equal(await page.locator('details.archive-sheet details').count(),4);
  const frameStats = await page.evaluate(async () => {
    const gaps = [];
    let previous = performance.now();
    while (gaps.length < 60) {
      const now = await new Promise(requestAnimationFrame);
      gaps.push(now - previous);
      previous = now;
    }
    gaps.sort((a,b) => a-b);
    return { medianMs:gaps[30], p95Ms:gaps[57] };
  });
  console.log('Desktop frame intervals (60 samples)',frameStats);
  assert.deepEqual(errors,[]);
  console.log('Five shifts, four archived endings, two viewports and clean browser console verified.');
} finally {
  await browser?.close();
  await server.close();
}
