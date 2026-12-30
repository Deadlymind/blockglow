import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';

const manifest=JSON.parse(await readFile(new URL('../app.webmanifest',import.meta.url)));
assert.equal(manifest.name,'BlockGlow');
assert(!Object.hasOwn(manifest,'description'),'The single shared manifest must stay language-neutral');

// Resolve the early script's timer explicitly so a slow CI host cannot
// change the result of the first-paint and offline fallback checks.
const script=await readFile(new URL('../language-start.js',import.meta.url),'utf8');
const cases=[
  ['?lang=ar','ru','ja-JP','ar'],
  ['?lang=xx','ur','ja-JP','ur'],
  ['','xx','hi-IN','hi'],
  ['','bn','en-US','bn'],
  ['','xx','xx','en'],
  ['?lang=en','tr','es','en']
];
for (const [search,saved,browser,expected] of cases) {
  const page={lang:'en',dataset:{}};
  const requests=[],window={};
  let expire;
  runInNewContext(script,{
    window, document:{documentElement:page},
    location:{search}, navigator:{languages:['xx',browser]},localStorage:{getItem:()=>saved},
    URLSearchParams,AbortController,
    setTimeout(fn,delay){assert.equal(delay,800);expire=fn;},
    clearTimeout(){},
    fetch(path,{signal,credentials}){
      requests.push(path);
      assert.equal(credentials,'omit');
      return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(new Error('timeout'))));
    }
  });
  assert.equal(page.lang,expected);
  assert.equal(page.dir,['ar','ur'].includes(expected)?'rtl':'ltr');
  if(expected==='en'){
    assert.deepEqual(requests,[]);
  }else{
    assert('arriving' in page.dataset);
    assert.deepEqual(requests,['/locales/'+expected+'.json']);
    expire();
    assert.equal(await window.loadoutWords,null);
  }
  assert.equal(page.lang,'en');
  assert.equal(page.dir,'ltr');
  assert(!('arriving' in page.dataset));
}
console.log('Language priority, first-paint hiding and 800 ms fallback passed');
