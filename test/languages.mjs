// Run against the packed pages behind the same Caddy rule used in release.
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { English, loadPack, languages } from '../tools/packs.mjs';
import { untilTrue } from './wait.mjs';
import { unpack } from '../src/draft.js';
import { decode } from '../src/model.js';

const home='https://blockglow.deadlymind.com/';
const journeys=['ar','ja','ru','de','hi'];
const browser=await chromium.launch({args:[
  '--host-resolver-rules=MAP *.deadlymind.com 127.0.0.1:443','--ignore-certificate-errors'
]});
let pictures=0;
const widths=[[320,568],[390,844],[1440,900]];
const direction=lang=>['ar','ur'].includes(lang)?'rtl':'ltr';
const imageURL=lang=>home+(lang==='en'?'social.png':'social/'+lang+'.jpg');
const title=(w,lang)=>lang==='en'?w.brand:w.brand+' · '+w.tagline;

async function exercise(modern,lang) {
  const ctx=await browser.newContext({ignoreHTTPSErrors:true,reducedMotion:'reduce',colorScheme:'light',locale:'en-US'});
  const p=await ctx.newPage();
  p.setDefaultTimeout(15000);
  const mode=modern?'new':'classic';
  const query='?look='+(modern?'new-kept':'classic')+'&lang='+lang;
  const pack=lang==='en'?{words:English,forms:{}}:await loadPack(lang);
  const w=pack.words;
  const errors=[],seen=new Set();
  ctx.on('weberror',e=>errors.push(String(e.error())));
  ctx.on('request',r=>{
    if(/^https?:/.test(r.url())&&!r.url().startsWith(home))errors.push(r.url());
    if(r.url().includes('/locales/'))seen.add(new URL(r.url()).pathname);
  });
  const find=q=>p.locator(q);
  const click=q=>find(q).click();
  const ready=language=>p.waitForFunction(language=>
    document.documentElement.lang===language && !document.documentElement.hasAttribute('data-arriving') &&
    !!document.querySelector('#grid button') && document.querySelector('[data-language]')?.value===language &&
    navigator.serviceWorker.controller?.state==='activated',language);
  const close=async()=>{
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>!history.state?.modal&&!document.querySelector('dialog[open]'));
  };
  const change=async(language,selector='[data-language]')=>{
    await find(selector).selectOption(language);
    await p.waitForURL(url=>url.searchParams.get('lang')===language);
    await ready(language);
    assert.equal(await find('html').getAttribute('dir'),direction(language));
  };
  async function picture(name) {
    const width=p.viewportSize().width;
    const key=mode+'/'+lang+'-'+width+'-'+name;
    const stats=await p.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const page=document.documentElement;
      const boxes=[...document.querySelectorAll('button,a,h1,h2,p,label,dialog[open],nav,.frame')];
      const cut=boxes.filter(n=>n.offsetWidth&&!n.hasAttribute('data-cell')&&
        (n.scrollWidth>n.clientWidth+3||n.getBoundingClientRect().right>innerWidth+2||n.getBoundingClientRect().left< -2))
        .map(n=>[n.id||n.className||n.tagName,n.clientWidth,n.scrollWidth,n.innerText.slice(0,45)]);
      return {overflow:page.scrollWidth-innerWidth,cut};
    });
    await p.screenshot({path:'checks/'+key+'.png',fullPage:!await find('dialog[open]').count()});
    pictures++;
    assert(stats.overflow<=0,key+' page overflow '+stats.overflow);
    assert.deepEqual(stats.cut,[],key+' cut '+JSON.stringify(stats.cut));
    if(['ja','zh'].includes(lang) && ['start','drawing'].includes(name)){
      const heading=find('#editor .line:has(>#clear)>h2');
      assert.equal(await heading.textContent(),w.pattern);
      const lines=await heading.evaluate(el=>{
        const text=document.createRange();
        text.selectNodeContents(el);
        return new Set([...text.getClientRects()].map(r=>Math.round(r.top))).size;
      });
      assert.equal(lines,1,key+' pattern label must fit one line');
    }
  }
  try {
    const response=await p.goto(home+query);
    assert.equal(response.status(),200);
    const html=await response.text();
    assert(html.includes('lang="'+lang+'" dir="'+direction(lang)+'"'));
    assert.equal((html.match(/hreflang=/g)||[]).length,21);
    assert(html.includes(imageURL(lang)));
    assert(html.includes('<title>'+title(w,lang)+'</title>'));
    assert(html.includes(w.social));
    await ready(lang);
    assert.equal(await p.title(),title(w,lang));
    assert.equal(await find('[data-language] option').count(),20);
    assert.equal(await find('html').getAttribute('data-look')==='new',modern);
    assert.equal(await find('html').getAttribute('dir'),direction(lang));
    assert.equal(await find('#share').textContent(),w.share);
    assert.equal(await find('#grid').evaluate(n=>getComputedStyle(n).direction),'ltr');
    assert.deepEqual(await p.evaluate(async()=>{
      const img=new Image();
      img.src=document.querySelector('meta[property="og:image"]').content;
      await img.decode();
      return [img.naturalWidth,img.naturalHeight];
    }),[1200,630]);
    const canonical=new URL(home);
    if(modern)canonical.searchParams.set('look','new');
    if(lang!=='en')canonical.searchParams.set('lang',lang);
    assert.equal(await find('link[rel=canonical]').getAttribute('href'),canonical.href);
    if(lang!=='en')await untilTrue(()=>p.evaluate(async code=>
      !!(await caches.match('/locales/'+code+'.json',{ignoreVary:true})),lang),'offline '+lang+' pack');
    assert.deepEqual([...seen],lang==='en'?[]:['/locales/'+lang+'.json']);
    for(const [width,height] of widths) {
      await p.setViewportSize({width,height});
      await p.evaluate(()=>scrollTo(0,0));
      await picture('start');
      for(const [button,id] of [['#help','about'],['#privacy','policy'],['#reset','confirm']]) {
        await click(button);
        await find('#'+id+'[open]').waitFor();
        await picture(id);
        await close();
      }
      await click('[data-mode=draw]');
      await click('[data-ink="4"]');
      await click('[data-i="3"]');
      await click('[data-i="4"]');
      await click('#omit');
      await click('[data-i="1"]');
      await click('[data-i="2"]');
      const category=new Intl.PluralRules(lang).select(2);
      const omitted=pack.forms['omitted.other']?.[category]||w.omitted[category]||w.omitted.other;
      assert.equal(await find('#omit b').getAttribute('aria-label'),omitted.replace('{count}',new Intl.NumberFormat(lang).format(2)));
      await click('#omit');
      await picture('drawing');
      await click('#zoom');
      await picture('large');
      await close();
      if(width===390&&journeys.includes(lang)) {
        await click('#zoom');
        await change('en','#large select');
        await find('#large[open]').waitFor();
        assert.equal(await find('#magnified button').count(),81);
        await ctx.setOffline(true);
        await change(lang,'#large select');
        await find('#large[open]').waitFor();
        assert.equal(await find('#grid .lit').count(),2);
        assert.equal(await find('#grid .out').count(),2);
        await close();
        await ctx.setOffline(false);
        await click('#schedule');
        await click('#midnight');
        const saved=p.waitForEvent('download');
        await click('#save');
        const file=await saved;
        assert.equal(file.suggestedFilename(),w.fileName);
        const data=await readFile(await file.path());
        const backup=JSON.parse(data);
        assert.equal(backup.blockglow,1);
        const {plan}=unpack(backup);
        assert.equal(plan.paint[3],4);
        assert.equal(plan.skip[1],1);
        assert(plan.when>0);
        await click('#clear');
        assert.equal(await find('#grid .lit').count(),0);
        await find('#file').setInputFiles({name:w.fileName,mimeType:'application/json',buffer:data});
        await find('#grid .lit').first().waitFor();
        assert.equal(await find('#grid .lit').count(),2);
      }
      await click('#share');
      await picture('invite');
      const link=await find('#url').inputValue();
      assert.equal(new URL(link).search,modern?'?look=new':'');
      assert.equal(decode(new URL(link).hash.slice(1)).paint[3],4);
      await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
      assert.equal(await find('#sheet h3').textContent(),w.stair);
      assert.equal(await find('#seats > *').count(),100);
      assert.equal(await find('#paperCode svg').count(),1);
      await close();
      if(width===390&&journeys.includes(lang)) {
        const sheet=await p.pdf({format:'A4'});
        assert.equal((sheet.toString('binary').match(/\/Type\s*\/Page\b/g)||[]).length,1);
        // Open the real invitation. The browser preference supplies the language.
        await p.goto(link);
        await ready(lang);
        await find('#guest').waitFor();
        await click('[data-i="3"]');
        await click('#start');
        await find('#screen').waitFor();
        assert.equal(await find('#screen').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(66, 236, 178)');
        await click('#screen');
        await p.waitForFunction(()=>!document.fullscreenElement);
        await click('#myDraft');
      }
      await click('#join');
      await click('[data-i="3"]');
      await picture('result');
      assert.equal(await find('#floor').inputValue(),'9');
      assert.equal(await find('#column').inputValue(),'4');
      await click('#design');
      await click('#reset');
      await click('#replace');
      await p.waitForFunction(()=>!history.state?.modal);
    }
    const missing=await p.goto(home+'missing'+query);
    assert.equal(missing.status(),404);
    await p.waitForFunction(text=>document.querySelector('h1')?.textContent===text,w.missing);
    assert.equal(await find('main a').textContent(),w.back);
    assert.deepEqual(errors,[]);
    console.log(mode,lang,'three widths, five dialogs, drawing, result, print and 404 passed',journeys.includes(lang)?'including file, offline language change and playback':'');
  } catch(error) {
    console.error(mode,lang,p.url(),errors,await p.evaluate(()=>document.body.innerText.slice(0,300)).catch(()=>null));
    throw error;
  } finally { await ctx.close(); }
}

async function precedence(){
  const ctx=await browser.newContext({ignoreHTTPSErrors:true,locale:'ja-JP'});
  try{
    const page=await ctx.newPage();
    const expect=language=>page.waitForFunction(language=>
      document.documentElement.lang===language && document.querySelector('[data-language]')?.value===language &&
      !!document.querySelector('#grid button') && !document.documentElement.hasAttribute('data-arriving'),language);
    await page.goto(home); await expect('ja');
    await page.locator('[data-language]').selectOption('ru');await expect('ru');
    await page.goto(home+'?lang=de');await expect('de');
    await page.goto(home);await expect('ru');
    await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
    await ctx.setOffline(true);
    await page.goto(home+'?lang=fr');await expect('en');
    console.log('Browser language, saved choice, URL and offline English fallback passed');
  }finally{await ctx.close();}
}
try {
  await precedence();
  for(const modern of [false,true])for(const lang of languages)await exercise(modern,lang);
  assert.equal(pictures,960);
  console.log('Passed',pictures,'screenshots of both designs across twenty languages.');
} finally { await browser.close(); }
