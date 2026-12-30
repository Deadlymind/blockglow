import assert from 'node:assert/strict';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import { serve } from '../tools/serve.mjs';
import { untilTrue } from './wait.mjs';

// Exercise the original app and worker at the same origin as the upgrade,
// with no production traffic or copies of the old saved data in the repo.
const root=fileURLToPath(new URL('../',import.meta.url));
function previousRelease() {
  const git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true});
  const version='74c61da4';
  const files=new Map();
  for(const name of git('ls-tree','-r','--name-only',version).toString().trim().split('\n')){
    if(!/^(index.html|404.html|sw.js|icon.svg|style.css|fonts\/.*woff2|src\/.*js|vendor\/.*mjs)$/.test(name))continue;
    files.set('/'+name,git('show',version+':'+name));
  }
  const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2'};
  return createServer((request,response)=>{
    const pathname=new URL(request.url,'http://localhost').pathname;
    const path=pathname==='/'?'/index.html':pathname;
    const data=files.get(path);
    response.writeHead(data?200:404,{'Content-Type':types[path.split('.').pop()]||'text/plain','Cache-Control':'no-store'});
    response.end(data);
  }).listen(0,'127.0.0.1');
}
async function stop(server) {
  const done=once(server,'close');
  // Stop accepting connections and let any in-flight registration and clock
  // responses finish. Once close resolves there is no origin left to hit.
  server.close();
  await done;
}

async function snapshot() {
  const reg=await navigator.serviceWorker.getRegistration();
  const controller=navigator.serviceWorker.controller;
  const keys=await caches.keys();
  const pages=await Promise.all(['/','/?look=new','/404.html','/404.html?look=new'].map(async key=>{
    const response=await caches.match(key,{ignoreVary:true});
    const body=await response?.text();
    return {key,status:response?.status,chars:body?.length,look:body?.includes('data-look="new"')?'new':'classic'};
  }));
  return {
    url:location.href, keys, pages, last:await (await caches.match('/__last-view'))?.text(),
    controller:controller?.state,active:reg?.active===controller,installing:reg?.installing?.state,waiting:reg?.waiting?.state
  };
}

export async function upgrade({go,run,shot=async()=>{}}) {
  let server=previousRelease();
  const inspect=()=>run('('+snapshot.toString()+')()');
  const until=(expr,timeout)=>untilTrue(()=>run(expr),expr,timeout);
  const ready=()=>until('!!document.querySelector("#grid button") && navigator.serviceWorker.controller?.state==="activated"',12000);
  const offline=async (url,status=200)=>{
    const response=await go(url);
    // The local Chrome driver returns no Response. Check what the browser
    // actually committed, and check the Playwright response on CI as well.
    const navigation=await run(`(()=>{
      const nav=performance.getEntriesByType('navigation')[0];
      return {url:nav.name,status:nav.responseStatus,source:nav.deliveryType,workerStart:nav.workerStart};
    })()`);
    console.log('Offline navigation',navigation);
    assert.equal(navigation.url,url);
    assert.equal(navigation.status,status);
    if(response) {
      assert.equal(response.status(),status);
      assert.equal(response.fromServiceWorker(),true,'Expected an offline worker response for '+url);
    }
  };
  const check=async (mode)=>{
    await ready();
    assert.equal(await run('document.documentElement.dataset.look||"classic"'),mode);
    assert.equal(await run('document.querySelectorAll("#grid .lit").length'),2);
    assert.equal(await run('document.querySelector("[data-i=\'3\']").style.getPropertyValue("--lit")'),'#42ecb2');
    await until(`(async()=>await (await caches.match('/__last-view'))?.text()==='${mode}')()`,5000);
  };
  try {
    await once(server,'listening');
    const port=server.address().port,base='http://127.0.0.1:'+port+'/';
    await go(base);
    await ready();
    assert.deepEqual(await run('caches.keys()'),['blockglow-v1']);
    const legacy=await run(`(()=>{
      for (const q of ['[data-mode=draw]','[data-ink="4"]','[data-i="3"]','[data-i="4"]']) document.querySelector(q).click();
      return localStorage.getItem('blockglow-draft-1');
    })()`);
    assert.ok(legacy);
    await stop(server);
    server=serve(port);
    let fetchedWorker=false;
    server.on('request',req=>{
      if(req.url==='/sw.js' && req.method==='GET'){
        fetchedWorker=true;
        console.log('Browser requested the replacement worker');
      }
    });
    await once(server,'listening');
    // Give the original registration a quiet interval before returning.
    // A normal navigation must discover and activate the new release.
    // No registration, update() or cache manipulation by the test.
    await sleep(1500);
    await go(base);
    await until(`(async()=>{
      const reg=await navigator.serviceWorker.getRegistration();
      return reg?.active?.state==='activated' && reg.active===navigator.serviceWorker.controller &&
        !reg.installing && !reg.waiting && !(await caches.keys()).includes('blockglow-v1') &&
        !!(await caches.match('/?look=new',{ignoreVary:true}));
    })()`,15000);
    assert(fetchedWorker,'No request for the replacement worker on the new server');
    console.log('Replacement active, original cache gone',await run('caches.keys()'));
    await go(base);
    await check('classic');
    assert.equal(await run("localStorage.getItem('blockglow-draft-1')"),legacy);
    await go(base+'?look=new-kept');
    await check('new');
    const state=await inspect();
    console.log('Before shutdown',state);
    assert(state.active);
    assert.equal(state.last,'new');
    assert.deepEqual(state.pages.map(p=>p.look),['classic','new','classic','new']);
    assert(state.pages.every(p=>p.status===200 && p.chars>0));
    await stop(server);
    await assert.rejects(fetch(base));
    await offline(base+'?from=card');await check('new');await shot('model-offline');
    await offline(base+'?look=classic');await check('classic');
    await offline(base+'?look=new-kept');await check('new');
    await offline(base+'missing',404);
    await until("document.querySelector('h1')?.innerText.includes('404')",5000);
    assert.equal(await run('document.documentElement.dataset.look'),'new');
    console.log('Upgraded 74c61da4, kept mint drawing. Origin closed. Both designs and 404 passed offline.');
  } catch (error) {
    console.log('Upgrade failure',await inspect().catch(e=>e.message));
    throw error;
  } finally {
    if(server.listening) await stop(server);
  }
}

if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const {chromium}=await import('playwright');
  const browser=await chromium.launch();
  try {
    console.log('Chromium',browser.version());
    const ctx=await browser.newContext({serviceWorkers:'allow'});
    const p=await ctx.newPage();
    ctx.on('serviceworker',w=>console.log('Worker started',w.url()));
    ctx.on('requestfailed',r=>console.log('Failed',r.method(),r.url(),r.serviceWorker()?'worker':'frame',r.failure()?.errorText));
    ctx.on('console',m=>{if(m.type()==='error')console.log('Console',m.text().slice(0,300));});
    ctx.on('response',r=>{
      if(r.request().resourceType()==='document'||r.url().endsWith('/sw.js'))
        console.log('Response',r.url(),r.status(),r.fromServiceWorker()?'worker':'network');
    });
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const go=async url=>{
      const response=await p.goto(url);
      assert(response,'No navigation response for '+url);
      return response;
    };
    await upgrade({go,run:code=>p.evaluate(code)});
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
