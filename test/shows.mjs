import assert from 'node:assert/strict';
import { fresh,resize,encode,invitation,decode,pixel,light,at } from '../src/model.js';
import { pack,unpack } from '../src/draft.js';
import { lettering } from '../src/letters.js';

export function checkShows() {
  const when=Date.UTC(2033,11,31,23,0),end=when/500;
  let checks=0;
  for (let n=0;n<30;n++) {
    const rows=5+n%20,cols=5+(n*7)%20;
    const plan={...resize(fresh(),rows,cols),when,mode:'count'};
    assert.equal(decode(invitation(plan)).when,when);
    // Compare all 10 seconds of a real countdown with the original repeating one.
    for (let tick=0;tick<20;tick++) for (let i=0;i<rows*cols;i++) {
      assert.equal(pixel(plan,i,end-20+tick),pixel({...plan,when:0},i,tick));
      checks++;
    }
    for (let i=0;i<rows*cols;i++)
      assert.equal(pixel(plan,i,end+30),pixel({...plan,mode:'heart'},i,0));
    const film={...plan,mode:'film',frames:Array.from({length:5},(_,frame)=>
      Uint8Array.from(plan.paint,(_,i)=>(frame*3+i+n)%8))};
    film.skip[2]=1;
    const data=invitation(film),opened=decode(data);
    assert.ok(opened && data.length<=1600);
    assert.equal(opened.frame,0);
    assert.equal(unpack(pack({...film,frame:3})).plan.frame,3);
    assert.equal(decode(data.slice(0,-1)),null);
    assert.equal(decode(data.slice(0,14)+'!'+data.slice(15)),null);
    for (let frame=0;frame<5;frame++) {
      assert.equal(opened.frames[frame][2],0);
      assert.equal(pixel(opened,3,end+frame),((frame*3)+3+n)%8);
    }
    const saved=unpack(JSON.parse(JSON.stringify(pack({...film,mode:'heart',sign:lettering('HAPPY NEW YEAR')}))));
    assert.deepEqual(saved.plan.frames,film.frames);
    assert.equal(saved.plan.sign.message,'HAPPY NEW YEAR');
  }
  const sign={...resize(fresh(),5,5),mode:'text',sign:lettering('H')};
  const opened=decode(encode(sign));
  for (let row=0;row<5;row++) for (let x=0;x<5;x++) {
    assert.equal(!!pixel(opened,at(sign,5-row,x+1),5),x===0 || x===2 || (x===1&&row===2));
    assert.equal(light(opened,at(sign,5-row,x+1),4),light(sign,at(sign,5-row,x+1),4));
  }
  console.log('30 shows,',checks,'scheduled windows, 5-frame masks and scrolling H passed');
}

export async function features(browser,url) {
  const p=await browser.newPage({viewport:{width:390,height:660}});
  p.setDefaultTimeout(8000);
  const find=q=>p.locator(q);
  const click=q=>find(q).click();
  await p.goto(url);
  await click('[data-mode="text"]');
  for (const message of ['中文','العربية','🙂','<img src=x onerror=alert(1)>','HAPPY NEW YEAR']) {
    await find('#message').fill(message);
    await click('#share');
    const decoded=decode((await find('#url').inputValue()).split('#')[1]);
    assert.equal(decoded.sign.message,message);
    assert.equal(await find('img[src=x]').count(),0);
    await p.keyboard.press('Escape');
  }
  await click('[data-mode="count"]');await click('#midnight');
  const date=await find('#when').inputValue();
  assert.ok(date.endsWith('T00:00'));
  await click('[data-mode="film"]');await click('[data-i="0"]');await click('#duplicate');
  await click('[data-i="1"]');await click('#remove');await click('#undo');
  assert.equal(await find('#position').innerText(),'Frame 2 of 2');
  const download=p.waitForEvent('download');
  await click('#save');
  const path=await (await download).path();
  await click('#clear');
  await find('#file').setInputFiles(path);
  await find('#grid .lit').first().waitFor();
  assert.equal(await find('#grid .lit').count(),2);
  for (const buffer of [Buffer.alloc(0),Buffer.alloc(100001),Buffer.from('<img src=x onerror=alert(1)>')]) {
    await find('#file').setInputFiles({name:'show.blockglow',mimeType:'application/json',buffer});
    await find('#fileError').waitFor();
    assert.equal(await find('#grid .lit').count(),2);
  }
  await click('#share');
  const link=await find('#url').inputValue();
  assert.equal(decode(link.split('#')[1]).frames.length,2);
  await p.evaluate(()=>window.print=()=>window.printed=true);
  await click('#print');
  await p.waitForFunction(()=>window.printed);
  assert.equal(await find('#seats>*').count(),100);
  assert.equal(await find('#paperCode svg').count(),1);
  assert.match(await find('#sheetTime').textContent(),/\d/);
  for (const mode of ['classic','new']) {
    // Each recipient must have no previously saved session for this link.
    const guest=await browser.newPage({viewport:{width:390,height:844}});
    const incoming=new URL(link);
    if(mode==='new')incoming.searchParams.set('look','new');
    await guest.goto(incoming.href);
    const control=q=>guest.locator(q);
    await control('#guest').waitFor();
    assert.equal(await control('html').getAttribute('data-look')||'classic',mode);
    assert.equal(await control('#when').inputValue(),date);
    assert.equal(await control('#grid button').count(),81);
    const step=async(button,index,total,lit)=>{
      await control(button).click();
      assert.equal(await control('#position').textContent(),'Frame '+(index+1)+' of '+total);
      assert.deepEqual(await control('#grid .lit').evaluateAll(nodes=>nodes.map(n=>+n.dataset.i)),lit);
      assert.equal(await control('#previous').isEnabled(),index>0);
      assert.equal(await control('#next').isEnabled(),index+1<total);
    };
    await step('#design',0,2,[0]);
    await step('#next',1,2,[0,1]);
    await step('#duplicate',2,3,[0,1]);
    await step('#previous',1,3,[0,1]);
    await guest.reload();
    await control('#film').waitFor();
    assert.equal(await control('#position').textContent(),'Frame 2 of 3');
    await step('#undo',1,2,[0,1]);
    await step('#previous',0,2,[0]);
    await step('#duplicate',1,3,[0]);
    await step('#next',2,3,[0,1]);
    await guest.close();
  }
  await p.close();
}

