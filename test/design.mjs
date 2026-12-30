import assert from 'node:assert/strict';
import {chromium,firefox,webkit} from 'playwright';
import {decode} from '../src/model.js';
import {untilTrue} from './wait.mjs';

const home='https://blockglow.deadlymind.com/';
const other='https://another-app.deadlymind.com/';
for(const engine of [chromium,firefox,webkit]){
  // The short-lived Caddy container issues a local certificate on the runner.
  const browser=await engine.launch(engine===chromium?{args:['--host-resolver-rules=MAP *.deadlymind.com 127.0.0.1:443','--ignore-certificate-errors']}:{});
  try {
    for(const [width,height] of [[390,844],[1440,900]]) {
      const ctx=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width,height},hasTouch:width===390});
      try {
        const page=await ctx.newPage();
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.on('requestfailed',r=>console.log(engine.name(),r.url(),r.failure()?.errorText));
        page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250));});
        await page.addInitScript(()=>{
          const original=navigator.serviceWorker.register.bind(navigator.serviceWorker);
          navigator.serviceWorker.register=(...args)=>original(...args).catch(error=>{console.error(String(error));throw error;});
        });
        page.on('request',r=>{if(r.url().startsWith('https:')&&![home,other].some(s=>r.url().startsWith(s)))errors.push(r.url());});
        page.setDefaultTimeout(18000);
        async function ready(mode){
          await page.waitForFunction(mode=>(document.documentElement.dataset.look||'classic')===mode && !!document.querySelector('#grid button') && !!navigator.serviceWorker.controller,mode);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
          assert.equal(await page.locator('[data-theme-toggle]').count(),mode==='new'?1:0);
          assert.equal(await page.locator('#grid button').count(),81);
        }
        await page.goto(home);
        await ready('classic');
        await page.locator('[data-mode="draw"]').click();
        await page.locator('[data-ink="4"]').click();
        await page.locator('[data-i="3"]').click();
        await page.locator('[data-i="4"]').click();
        assert.equal(await page.locator('#grid .lit').count(),2);
        let hash=new URL(page.url()).hash;
        const check=()=>assert.equal(new URL(page.url()).hash,hash);
        const switchTo=async mode=>{
          await page.locator('[data-switch]').click();
          await ready(mode);
          check();
          assert.equal(await page.locator('#grid .lit').count(),2);
        };
        await switchTo('new');
        const chosen=(await ctx.cookies(other)).find(c=>c.name==='loadout-look');
        assert.equal(chosen.value,'new');
        assert(chosen.expires>Date.now()/1000+360*86400);
        assert.equal((await page.request.get(other)).status(),200);
        assert.match(await (await page.request.get(other)).text(),/data-look="new"/);
        const theme=()=>page.locator('html').getAttribute('data-theme');
        const before=await theme();
        await page.locator('[data-theme-toggle]').click();
        assert.notEqual(await theme(),before);
        assert.equal(await page.locator('#grid .lit').count(),2);
        await page.locator('#share').click();
        const link=await page.locator('#url').inputValue();
        assert.equal(new URL(link).search,'?look=new');
        assert.equal(decode(link.split('#')[1]).paint[3],4);
        await page.keyboard.press('Escape');
        await page.waitForFunction(()=>!history.state?.modal);
        await page.goto(link);
        await ready('new');
        hash=new URL(link).hash;
        await page.locator('[data-i="3"]').click();
        await page.locator('#start').click();
        await page.locator('#screen').waitFor();
        assert.equal(await page.locator('#screen').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(66, 236, 178)');
        await page.locator('#screen').click();
        await page.waitForFunction(()=>!document.fullscreenElement);
        await untilTrue(()=>page.evaluate(async()=>await (await window.caches.match('/__last-view'))?.text()==='new'),'new design saved by worker',18000);
        const caches=await page.evaluate(async()=>{
          const pages=await Promise.all(['/','/?look=new'].map(async path=>(await window.caches.match(path,{ignoreVary:true})).text()));
          return pages.map(page=>page.includes('data-look="new"'));
        });
        assert.deepEqual(caches,[false,true]);
        await ctx.setOffline(true);
        await page.reload();await ready('new');check();
        await switchTo('classic');await switchTo('new');
        assert.equal(await page.locator('#floor').inputValue(),'9');
        assert.equal(await page.locator('#column').inputValue(),'4');
        await ctx.setOffline(false);
        await switchTo('classic');
        assert(!(await ctx.cookies(other)).some(c=>c.name==='loadout-look'));
        await page.goto(home+'?look=new'+hash);await ready('new');check();
        assert(!(await ctx.cookies(other)).some(c=>c.name==='loadout-look'));
        const missing=await page.goto(home+'missing?look=new');
        assert.equal(missing.status(),404);
        assert.equal(await page.locator('html').getAttribute('data-look'),'new');
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,'classic, model, theme, invitation, playback, cookie, offline, switch, 404 passed');
      } catch (error) {
        console.log(engine.name(),width,await ctx.pages()[0]?.evaluate(async()=>({
          url:location.href,body:document.body.innerText.slice(0,260),cookie:document.cookie,
          sw:(await navigator.serviceWorker.getRegistrations()).map(r=>r.active?.state||r.installing?.state),keys:await caches.keys()
        })).catch(()=>null));
        throw error;
      } finally {await ctx.close();}
    }
  } finally {await browser.close();}
}
