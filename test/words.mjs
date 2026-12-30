import assert from 'node:assert/strict';
import {english,bracket} from '../src/en.js';
import {format,plural} from '../src/words.js';

export function audit() {
  const failures=[];
  const inspect=(name,text)=>{
    text=text.trim();
    if (!text || /^\p{N}+$/u.test(text)) return;
    if (!text.startsWith('⟦') || !text.endsWith('⟧') || /\{\w+\}/.test(text)) failures.push([name,text]);
  };
  for (const el of document.querySelectorAll('body *,title')) {
    if (el.matches('script,style,svg *')) continue;
    const id=el.id||el.tagName;
    for (const attr of ['aria-label','title','alt','placeholder'])
      if (el.hasAttribute(attr)) inspect(id,el.getAttribute(attr));
    for (const child of el.childNodes) if (child.nodeType===Node.TEXT_NODE) inspect(id,child.textContent);
  }
  for (const m of document.querySelectorAll('meta[name=description],meta[property="og:title"],meta[property="og:description"],meta[name="twitter:image:alt"]'))
    inspect('meta',m.content);
  return failures;
}

export async function visitStates() {
  const states=[];
  const $=q=>document.querySelector(q);
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const go=q=>{ if (!$(q)) throw Error(q); $(q).click(); states.push(q); window.collect(); };
  const close=async()=>{ $('dialog[open]').close(); await wait(90); };
  const field=(id,value)=>{
    $(id).value=value;
    $(id).dispatchEvent(new Event('change'));
    states.push(id);
    window.collect();
  };
  window.collect();
  for (const button of ['#help','#privacy','#reset','#zoom']) { go(button); await close(); }
  go('#play');go('#play');go('#omit');go('[data-i="1"]');go('[data-i="2"]');go('#restore');
  field('#rows','25');go('#share');field('#rows','3');field('#cols','3');
  go('[data-mode="draw"]');go('#share');go('[data-i="0"]');go('#clear');go('#undo');
  go('#share');window.dispatchEvent(new Event('beforeprint'));window.collect();
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error()}}});
  go('#copy');await wait(10);window.collect();
  navigator.clipboard.writeText=async()=>{};
  go('#copy');await wait(10);window.collect();await close();
  field('#rows','9');field('#cols','9');
  for (const mode of ['heart','snow','count','film','text']) go('[data-mode="'+mode+'"]');
  go('[data-mode="film"]');go('#duplicate');go('#previous');go('#next');go('#watch');go('#watch');
  go('#remove');go('#schedule');go('#midnight');go('#noTime');
  go('[data-mode="count"]');field('#when','2009-01-01T00:00');go('#share');go('#midnight');
  window.dispatchEvent(new Event('beforeprint'));window.collect();
  go('#join');go('[data-i="0"]');go('#design');go('#reset');go('#replace');await wait(100);
  const transfer=new DataTransfer();transfer.items.add(new File(['wrong'],'wrong.blockglow'));
  $('#file').files=transfer.files;$('#file').dispatchEvent(new Event('change'));await wait(60);window.collect();
  location.hash='#bad';await wait(100);window.collect();
  location.hash='#AQkJAAEA';await wait(100);window.collect();
  go('[data-i="0"]');go('#design');go('#myDraft');
  const writer=Storage.prototype.setItem;
  Storage.prototype.setItem=()=>{throw Error('Storage')};
  go('[data-mode="snow"]');
  Storage.prototype.setItem=writer;
  return {states,failures:window.misses};
}
export function instrument() {
  return 'window.misses=[];window.collect=()=>window.misses.push(...('+audit.toString()+')());';
}
export async function words(browser,url) {
  const p=await browser.newPage({viewport:{width:320,height:568}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'?lang=qps');
  await p.locator('#grid button').first().waitFor();
  await p.evaluate(instrument());
  const report=await p.evaluate(visitStates);
  assert.deepEqual(report.failures,[]);
  await p.goto(url+'bad?lang=qps');
  await p.waitForFunction(()=>document.querySelector('h1').textContent.startsWith('⟦'));
  assert.deepEqual(await p.evaluate(audit),[]);
  assert.deepEqual(errors,[]);
  await p.close();
  const fake=bracket(english);
  assert.equal(plural(fake.omitted,1),'⟦1 window left out⟧');
  assert.equal(plural(fake.omitted,2),'⟦2 windows left out⟧');
  assert.equal(format(fake.frame,{index:1,total:5}),'⟦Frame 1 of 5⟧');
  console.log('Checked',report.states.length,'pseudo-language actions and the missing-page view');
}
