import assert from 'node:assert/strict';
import {encode,resize,fresh,decode} from '../src/model.js';
import {serve} from '../tools/serve.mjs';
import { once } from 'node:events';

async function localTimeAndSizing(browser,url,look) {
  const p=await browser.newPage({viewport:{width:390,height:844},locale:'en-US'});
  p.setDefaultTimeout(8000);
  const cdp=await p.context().newCDPSession(p);
  const zone=timezoneId=>cdp.send('Emulation.setTimezoneOverride',{timezoneId});
  const when=p.locator('#when');
  const checkClock=()=>p.waitForFunction(()=>{
    const reading=document.querySelector('#clock').textContent.match(/(\d\d):(\d\d):(\d\d)/);
    if (!reading) return false;
    const now=new Date();
    const diff=Math.abs((now.getHours()-reading[1])*3600+(now.getMinutes()-reading[2])*60+now.getSeconds()-reading[3]);
    return Math.min(diff,86400-diff)<5;
  });
  const checkLabels=async instant=>{
    const expected=await p.evaluate(ms=>'Local time '+new Intl.DateTimeFormat('en',{
      year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'
    }).format(ms),instant);
    await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
    for (const id of ['eventHint','timeHint','sheetTime'])
      assert.equal(await p.locator('#'+id).textContent(),expected,look+' '+id);
  };
  try {
    await zone('Europe/Paris');
    await p.goto(url+'?look='+look+'&lang=en');
    await p.locator('#clock:enabled').waitFor();
    await zone('Asia/Tokyo');
    await p.locator('#schedule').click();
    await p.locator('#midnight').click();
    assert.match(await when.inputValue(),/T00:00$/);
    const instant=await when.evaluate(el=>Date.parse(el.value));
    await checkLabels(instant);
    await checkClock();
    await zone('Europe/Paris');
    await p.waitForFunction(ms=>Date.parse(document.querySelector('#when').value)===ms,instant);
    await checkClock();
    await checkLabels(instant);

    for (const lang of ['ar','en','de']) for (const width of [320,390]) {
      await p.setViewportSize({width,height:width===320?568:844});
      await p.goto(url+'?look='+look+'&lang='+lang);
      await p.locator('#grid button').first().waitFor();
      const sizes=await p.evaluate(async()=>{
        for (const el of document.querySelectorAll('#rows,#cols')) {
          el.value=24;
          el.dispatchEvent(new Event('change'));
        }
        document.querySelector('[data-mode=count]').click();
        await document.fonts.ready;
        const targets=[...document.querySelectorAll('#editor .counter>*')].map(el=>{
          const box=el.getBoundingClientRect();
          return [el.id||el.dataset.step,box.width,box.height];
        });
        const all=[...document.querySelectorAll('*')];
        const doubled=all.map(el=>2*parseFloat(getComputedStyle(el).fontSize));
        all.forEach((el,i)=>el.style.fontSize=doubled[i]+'px');
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        const {left,right,height}=document.querySelector('#when').getBoundingClientRect();
        return {targets,left,right,height,page:document.documentElement.scrollWidth};
      });
      const details=JSON.stringify({look,lang,width,...sizes});
      assert.equal(sizes.targets.length,6,details);
      assert.ok(sizes.targets.every(([,w,h])=>w>=44 && h>=44),details);
      assert.ok(sizes.page<=width && sizes.left>=0 && sizes.right<=width && sizes.height>=44,details);
    }
  } finally {await p.close()}
  console.log(look,'time zone changes, print, counter targets and enlarged countdown passed');
}

export async function repairs(browser,url) {
  const small={viewport:{width:320,height:568}};
  const plain=await browser.newPage({...small,javaScriptEnabled:false});
  await plain.goto(url);
  assert.equal(await plain.locator('h1').textContent(),'BlockGlow');
  assert.ok(await plain.locator('.still').isVisible());
  assert.ok(await plain.locator('noscript p').isVisible());
  await plain.close();

  const ctx = await browser.newContext(small);
  const p=await ctx.newPage();
  p.setDefaultTimeout(8000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const find=q=>p.locator(q);
  const press=q=>find(q).click();
  const cell=i=>'#grid [data-i="'+i+'"]';
  const legacy=resize(fresh(),7,8);
  legacy.mode='draw';legacy.paint[0]=legacy.paint[1]=1;
  const old=encode(legacy);
  await p.addInitScript(value=>{
    if (!localStorage.getItem('blockglow-draft-1'))
      localStorage.setItem('blockglow-draft-1',JSON.stringify([value,value]));
    const now=performance.now.bind(performance);
    window.slept=0;
    performance.now=()=>now()-window.slept;
  },old);
  await p.goto(url);
  await find('#clock:enabled').waitFor();
  assert.equal(await find('#grid .lit').count(),2);
  // Numbers survive a clock refresh. Invalid numbers stay visibly invalid.
  await press('#clock');
  await find('#rows').fill('21');
  await find('#clock:enabled').waitFor();
  assert.equal(await find('#rows').inputValue(),'21');
  await find('#rows').fill('25');await find('#rows').press('Enter');
  assert.ok(await find('#invalidSize').isVisible());
  await find('#rows').fill('6');await find('#rows').press('Enter');
  assert.equal(await find('#grid .lit').count(),0);
  await press('#undo');
  assert.equal(await find('#grid .lit').count(),2);
  await press('#clear');await press('#share');
  assert.ok(await find('#shareError').evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight&&!n.hidden));
  await press('#undo');
  await press('#omit');await press(cell(0));await press('#omit');await press('#share');
  const shared=await find('#url').inputValue();
  assert.equal(decode(shared.split('#')[1]).paint[0],0);
  await p.keyboard.press('Escape');
  await press('#restore');await press('#undo');
  assert.equal(await find('#grid .out').count(),1);
  await press('#reset');await press('#replace');await press('#undo');
  assert.equal(await find('#grid .out').count(),1);
  await press('#restore');
  const before=await p.evaluate(()=>localStorage.getItem('blockglow-draft-2'));
  await p.goto(url+'#AQkJAA');
  await find('#notice').waitFor();
  await p.goto(shared);
  await find('#guest').waitFor();
  assert.ok(await find('#notice').isHidden());
  await press('#design');await press('#restore');await press('[data-ink="3"]');
  assert.equal(await find('#grid .lit').count(),1);
  assert.equal(await p.evaluate(()=>localStorage.getItem('blockglow-draft-2')),before);
  const black={...resize(fresh(),3,3),skip:Uint8Array.of(1,0,1,0,1,0,0,1,0)};
  await p.goto(url+'#'+encode(black));await press('#design');await press('#share');
  assert.ok(await find('#shareError').isVisible());
  await p.goto(url);
  await find('#editor').waitFor();
  const other=await ctx.newPage();await other.goto(url);
  await press(cell(2));
  await other.locator('[data-mode="snow"]').click();
  assert.ok(await other.locator('#separate').isVisible());
  await other.reload();
  await other.locator('[data-mode="snow"][aria-pressed="true"]').waitFor();
  await other.close();await p.reload();
  await find('#grid .lit').first().waitFor();
  assert.equal(await find('#grid .lit').count(),3);

  // Only a changing, visible preview may repaint its windows.
  await find('#clock:enabled').waitFor();
  const draws=()=>p.evaluate(async()=>{
    let calls=0;
    const toggle=DOMTokenList.prototype.toggle;
    DOMTokenList.prototype.toggle=function(...args){if(args[0]==='lit')calls++;return toggle.apply(this,args)};
    await new Promise(r=>setTimeout(r,1150));
    DOMTokenList.prototype.toggle=toggle;
    return calls;
  });
  assert.equal(await draws(),0);
  await press('[data-mode="snow"]');
  await p.evaluate(()=>Object.defineProperty(document,'hidden',{configurable:true,value:true}));
  assert.equal(await draws(),0);
  let requests=0;
  p.on('request',r=>{if(r.method()==='HEAD') requests++});
  await p.evaluate(()=>{
    delete document.hidden;
    window.slept+=2980;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await find('#clock:enabled').waitFor();
  assert.ok(requests>=10);
  assert.match(await find('#clock').textContent(),/In sync/);
  await press('#join');await press(cell(0));await p.reload();
  await find('#guest').waitFor();await press('#help');
  await p.goBack();await find('#about').waitFor({state:'hidden'});
  await press('#start');await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!document.fullscreenElement && document.activeElement.id==='start');

  await press('#design');await press('#zoom');
  const size=await find('[data-cell="0"]').boundingBox();
  assert.ok(size.width>=44 && size.height>=44);
  await p.keyboard.press('Escape');
  for (const query of ['#play','#reset','#omit','[data-ink="1"]']) {
    const box=await find(query).boundingBox();
    assert.ok(box.width>=44 && box.height>=44,query);
  }
  assert.ok(await find('header>span').isVisible());
  await p.setViewportSize({width:844,height:390});
  assert.ok((await find('#view').boundingBox()).height<=390);
  await press('#share');
  assert.ok(await find('#copy').evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight));
  await p.keyboard.press('Escape');
  await p.setViewportSize(small.viewport);
  await p.evaluate(()=>{
    const els=[...document.querySelectorAll('*')];
    const sizes=els.map(n=>2*parseFloat(getComputedStyle(n).fontSize));
    els.forEach((n,i)=>n.style.fontSize=sizes[i]+'px');
  });
  const fit=await p.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const actual=document.documentElement.scrollWidth;
    const offenders=[...document.querySelectorAll('body *')]
      .filter(n=>n.getBoundingClientRect().right>innerWidth+1 || (n.clientWidth && n.scrollWidth>n.clientWidth+3))
      .slice(0,15).map(n=>[n.id||n.className||n.tagName,n.clientWidth,n.scrollWidth,n.getBoundingClientRect().right,n.innerText?.slice(0,32)]);
    return {actual,expected:innerWidth,offenders};
  });
  assert.ok(fit.actual<=fit.expected,JSON.stringify(fit));
  await p.evaluate(()=>Storage.prototype.setItem=()=>{throw Error('Full')});
  await press('[data-mode="draw"]');
  assert.ok(await find('#storage').isVisible());
  assert.deepEqual(errors,[]);
  await ctx.close();

  // Fully close the server so the worker itself has no network fallback.
  const server=serve(0);await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/';
  const off=await browser.newPage(small);
  try {
    await off.goto(base);
    await off.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await off.waitForFunction(()=>!!navigator.serviceWorker.controller);
  } finally {server.close();server.closeAllConnections()}
  await off.goto(base+'?from=card');await off.locator('#grid button').first().waitFor();
  const missing=await off.goto(base+'not-here');
  assert.equal(missing.status(),404);
  assert.match(await off.locator('h1').textContent(),/404/);
  await off.close();
  console.log('Regression checks for 19 findings and legacy draft migration passed');
  for(const look of ['classic','new']) await localTimeAndSizing(browser,url,look);
}
