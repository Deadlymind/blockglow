import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium, firefox, webkit } from 'playwright';
import jsQR from 'jsqr';
import { PNG } from 'pngjs';
import { serve } from '../tools/serve.mjs';
import { checkShows, features } from './shows.mjs';
import { words } from './words.mjs';
import { repairs } from './repairs.mjs';
import { prove } from './proof.mjs';
import { at, address, fresh, encode, decode, pixel, resize } from '../src/model.js';

const browsers = [];
const server = serve(0);
await once(server,'listening');
const url = 'http://127.0.0.1:' + server.address().port + '/';

function patterns() {
  const large = { ...resize(fresh(),24,24), mode:'draw' };
  for (let i = 0; i < 576; ++i) {
    assert.equal(at(large,...address(large,i)),i);
    large.paint[i] = i % 8;
    large.skip[i] = +(i % 7 === 0);
  }
  const text = encode(large);
  assert.deepEqual(decode(text),large);
  for (const bad of ['',text.slice(1),'abc','*'.repeat(20000)]) assert.equal(decode(bad),null);
  for (const mode of ['heart','draw','snow','count']) {
    const p = { ...large,mode };
    for (let i=0;i<576;i+=7) for (let t=0;t<30;t++) assert.equal(pixel(p,i,t),0);
  }
  console.log('All masks respected, 24 × 24 drawing and omissions round trip in',text.length,'characters.');
}
async function check(browser) {
  const ctx = await browser.newContext({viewport:{width:360,height:800},reducedMotion:'reduce'});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror',e => errors.push(e.message));
  page.on('console',m => { if(m.type() === 'error') errors.push(m.text()); });
  page.setDefaultTimeout(10000);
  await page.goto(url);
  const find = sel => page.locator(sel);
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await find('#grid button').first().waitFor();
  await fits();
  assert.equal(await find('#grid button').count(),81);
  await find('#play[aria-label="Play preview"]').waitFor();
  await find('#clock').filter({hasText:'In sync'}).waitFor();
  await find('#rows').fill('7');
  await find('#rows').press('Enter');
  assert.equal(await find('#grid button').count(),63);
  await find('#cols').fill('8');
  await find('#cols').press('Enter');
  await find('[data-mode="count"]').click();
  await find('[data-mode="snow"]').click();
  await find('#omit').click();
  await find('[data-i="0"]').click();
  await find('#omit').click();
  await find('[data-mode="draw"]').click();
  await find('[data-ink="4"]').click();
  await find('[data-i="1"]').click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  assert.equal(await find('#grid .lit').count(),2);
  await page.reload();
  await find('#grid .lit').first().waitFor();
  await find('#share').click();
  const link = await find('#url').inputValue();
  assert.equal(decode(link.split('#')[1]).paint[1],4);
  const png = PNG.sync.read(await find('#qr').screenshot());
  assert.equal(jsQR(new Uint8ClampedArray(png.data),png.width,png.height)?.data,link);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!history.state?.modal && !document.querySelector('dialog[open]'));
  await page.setViewportSize({width:390,height:844});
  await page.goto(link);
  await find('#guest').waitFor();
  await fits();
  assert.equal(await find('#grid .out').count(),1);
  await find('[data-i="1"]').click();
  await find('#start').click();
  await find('#screen').waitFor();
  assert.equal(await find('#screen').evaluate(n => getComputedStyle(n).backgroundColor),'rgb(66, 236, 178)');
  await find('#screen').click();
  await page.setViewportSize({width:1440,height:960});
  await fits();
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state==='activated');
  await ctx.setOffline(true);
  await page.reload();
  await find('#guest').waitFor();
  await find('#start').click();
  await find('#screen').waitFor();
  await page.keyboard.press('Escape');
  await find('#screen').waitFor({state:'hidden'});
  await fits();
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log(browser.browserType().name(), 'drawing, QR decode, link, one colour and offline reload passed');
}
try {
  patterns();
  checkShows();
  for (const type of [chromium,firefox,webkit]) browsers.push(await type.launch());
  const pair = await Promise.all(browsers.slice(0,2).map(b => b.newPage()));
  await prove(pair.map(p => ({ go:url => p.goto(url), run: code => p.evaluate(code) })));
  await Promise.all(pair.map(p => p.close()));
  for (const browser of browsers) {
    console.log('Drawing, invitation, playback and offline reload in',browser.browserType().name());
    await check(browser);
  }
  await repairs(browsers[0],url);
  await words(browsers[0],url);
  for (const browser of browsers) {
    console.log('Files, scheduled shows and print in',browser.browserType().name());
    await features(browser,url);
  }
} finally {
  await Promise.all(browsers.map(b => b.close()));
  server.close();
  server.closeAllConnections();
}
