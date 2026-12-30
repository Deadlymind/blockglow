import assert from 'node:assert/strict';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { serve } from '../tools/serve.mjs';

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
  server.close();server.closeAllConnections();
  await done;
}

export async function upgrade({go,run,until,shot=async()=>{}}) {
  let server=previousRelease();
  const ready=()=>until('!!document.querySelector("#grid button") && !!navigator.serviceWorker.controller',12000);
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
    const legacy=await run(`(()=>{
      for (const q of ['[data-mode=draw]','[data-ink="4"]','[data-i="3"]','[data-i="4"]']) document.querySelector(q).click();
      return localStorage.getItem('blockglow-draft-1');
    })()`);
    assert.ok(legacy);
    await stop(server);
    server=serve(port);
    await once(server,'listening');
    await go(base);
    await until(`(async()=>!(await caches.keys()).includes('blockglow-v1') && !!(await caches.match('/?look=new')))()`,15000);
    await go(base);
    await check('classic');
    assert.equal(await run("localStorage.getItem('blockglow-draft-1')"),legacy);
    await go(base+'?look=new-kept');
    await check('new');
    await stop(server);
    await assert.rejects(fetch(base));
    await go(base+'?from=card');await check('new');await shot('model-offline');
    await go(base+'?look=classic');await check('classic');
    await go(base+'?look=new-kept');await check('new');
    await go(base+'missing');
    await until("document.querySelector('h1')?.innerText.includes('404')",5000);
    assert.equal(await run('document.documentElement.dataset.look'),'new');
    console.log('Upgraded 74c61da4, kept mint drawing. Origin closed. Both designs and 404 passed offline.');
  } finally {
    if(server.listening) await stop(server);
  }
}

if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const {chromium}=await import('playwright');
  const browser=await chromium.launch();
  try {
    const p=await browser.newPage();
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await upgrade({go:url=>p.goto(url),run:code=>p.evaluate(code),until:(expr,timeout)=>p.waitForFunction(expr,undefined,{timeout})});
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
