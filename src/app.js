import { qrcode } from '../vendor/qrcode.mjs';
import { calibrate, tickAt } from './clock.js';
import { fresh, resize, at, address, modes, defaults, light, pixel, canLight, invitation, canCount } from './model.js';
import { Draft, pack, unpack } from './draft.js';
import { lettering } from './letters.js';
import { t,format,number,localClock,date,plural,pseudo,locale,title } from './words.js';
import { layout } from './layout.js';
import { icon } from './icons.js';
import { street as classicStreet } from './street.js';
import { block } from './new/block.js';
import { modern,mountFrame,shareURL } from './frame.mjs';

const street = modern ? block : classicStreet;

document.title=title;
for (const node of document.querySelectorAll('meta[property="og:title"],meta[name="twitter:title"]')) node.content=title;
for (const node of document.querySelectorAll('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"],meta[property="og:image:alt"],meta[name="twitter:image:alt"]')) node.content=t.social;
if(locale!=='en') {
  for(const node of document.querySelectorAll('meta[property="og:image"],meta[name="twitter:image"]'))
    node.content='https://blockglow.deadlymind.com/social/'+locale+'.jpg';
}
document.body.innerHTML = layout(t,modern);
const $ = q => document.querySelector(q);
const all = q => [...document.querySelectorAll(q)];
$('#skip').onclick=()=>$('#panel').focus();
const press = (node,on) => node.setAttribute('aria-pressed',on);
const view = $('#view'), grid = $('#grid'), screen = $('#screen');
const counter = id => $('#' + id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let hold = calm.matches, frozen = 0, sync = null, busy = false, lastCheck = 0;
let plan, guest, selected, excluding, sample, cells, cursor, signature;
let active = false, lock, lastTick, lastSecond, messageTimer;
let stroke = null, watching = false, settingTime = false;
const editingFilm = () => plan.mode==='film' && !guest && !watching;
const brushFrame = () => editingFilm() ? plan.frames[plan.frame||0] : plan.paint;
const tick = () => tickAt(sync ? sync.now() : Date.now());
const preview = () => editingFilm() ? plan.frame||0 : hold ? frozen : tick();
const draft = new Draft();
let loadedHash;
const pageState = () => ({guest, hash:location.hash});
function status() {
  hint('#storage',draft.error ? t.unsaved : '');
  $('#separate').hidden = !(draft.hash || draft.conflict);
  $('#separate p').textContent = draft.hash ? t.isolated : t.conflict;
  $('#undo').disabled = !draft.undo.length;
}
function clearMessages() {
  clearTimeout(messageTimer);
  for (const target of ['#notice','#shareError','#fileError']) hint(target,'');
}
function load(localOnly=false) {
  stop();
  watching=settingTime=false;
  for (const modal of all('dialog[open]')) modal.close();
  clearMessages();
  loadedHash = location.hash;
  delete $('#when').dataset.invalid;
  const data = draft.load(loadedHash.slice(1),localOnly);
  ({plan,selected,guest,sample}=data);
  excluding = false;
  signature = '';
  cursor = Math.max(0,selected);
  for (const input of all('.counter input')) delete input.dataset.edit;
  $('#invalidSize').hidden = true;
  history.replaceState(pageState(),'');
  refresh();
  if (data.invalid) notice(t.invalid, 6500);
}
function save(edit=true,remember=true) {
  clearMessages();
  if (edit) sample = false;
  draft.save(plan,selected,guest,sample,edit,edit && remember);
  status();
}
window.addEventListener('storage',() => {
  draft.changedElsewhere();
  status();
});
function panel(join,push=true) {
  const changed = guest !== join;
  guest = join;
  excluding = false;
  if (changed && push) history.pushState(pageState(),'');
  save(false);
  refresh();
}

function notice(text, ms = 3500) {
  clearTimeout(messageTimer);
  $('#notice').textContent = text;
  $('#notice').hidden = false;
  messageTimer = setTimeout(() => $('#notice').hidden = true,ms);
}
function hint(selector,text) {
  const node = $(selector);
  node.textContent = text;
  node.hidden = !text;
}

function wall() {
  const key = plan.rows + 'x' + plan.cols;
  if (key === signature) return;
  signature = key;
  grid.replaceChildren();
  cells = Array.from(plan.skip,(_,i) => {
    const button = document.createElement('button');
    button.dataset.i = i;
    button.innerHTML = '<i></i>';
    grid.append(button);
    return button;
  });
  street(view,plan);
}
new ResizeObserver(() => street(view,plan)).observe(view);
const captions = new ResizeObserver(() => {
  for (const edge of ['head','foot']) {
    const line = $('.view-'+edge);
    const extra = line.offsetHeight>Math.max(45,view.clientHeight*(edge==='foot'?.128:.19));
    view.classList.toggle(edge+'-outside',extra);
    view.style.setProperty('--'+edge,extra ? line.offsetHeight+'px' : '0px');
  }
});
if (!modern) {
  captions.observe($('.view-foot'));
  captions.observe($('.view-head'));
} else {
  window.addEventListener('loadout-theme',()=>street(view,plan));
}

function draw(tick) {
  lastTick = tick;
  for (const [i,button] of cells.entries()) {
    const colour = light(plan,i,tick);
    const lit = colour !== '#000000';
    if (lit) button.style.setProperty('--lit',colour);
    button.classList.toggle('lit',lit);
    const state = plan.skip[i] ? t.excluded : lit ? t.colours[pixel(plan,i,tick)-1] : t.off;
    const [floor,column]=address(plan,i);
    const name = format(t.cell,{floor,column,state});
    if (button.title !== name) {
      button.title = name;
      button.setAttribute('aria-label',name);
    }
  }
}
function magnify() {
  if (!$('#large').open) return;
  const area = $('#magnified');
  $('#zoomHint').textContent = excluding ? t.pickMode : !guest && (plan.mode === 'draw' || editingFilm()) ? t.largeDraw : t.countHint;
  if (area.dataset.size !== signature) {
    area.dataset.size = signature;
    area.style.gridTemplateColumns = '42px repeat('+plan.cols+',48px)';
    area.replaceChildren();
    function heading(n) {
      const label = document.createElement('b');
      label.textContent=n===''?'':number(n);
      area.append(label);
    }
    heading('');
    for (let j=1;j<=plan.cols;j++) heading(j);
    for (const i of cells.keys()) {
      if (i%plan.cols===0) heading(address(plan,i)[0]);
      const button = document.createElement('button');
      button.dataset.cell=i;
      button.onclick = () => {
        if (grid.classList.contains('paint')) mark(i,brush(i));
        else if (!plan.skip[i]) { choose(i); $('#large').close(); }
        else $('#zoomHint').textContent=t.noJoin;
      };
      area.append(button);
    }
  }
  for (const button of area.querySelectorAll('button')) {
    const cell = cells[+button.dataset.cell];
    button.setAttribute('aria-label',cell.title);
    button.textContent = cell.classList.contains('out') ? t.outMark : cell.classList.contains('selected') ? t.seatMark : '';
    button.style.background = cell.classList.contains('lit') ? cell.style.getPropertyValue('--lit') : '#2d1a25';
    button.classList.toggle('pale',cell.classList.contains('lit'));
  }
}
function updateGrid() {
  wall();
  const painting = !guest && (excluding || plan.mode === 'draw' || editingFilm());
  grid.classList.toggle('paint', painting);
  for (const [i,button] of cells.entries()) {
    button.tabIndex = i === cursor ? 0 : -1;
    button.classList.toggle('selected',guest && i === selected);
    button.classList.toggle('out',!!plan.skip[i]);
    press(button,excluding ? !!plan.skip[i] : guest ? selected === i : painting && !!brushFrame()[i]);
  }
  draw(preview());
  magnify();
}

function setNumber(id,value,max) {
  const input = counter(id);
  if (max) input.max = max;
  if (input.dataset.edit) return;
  input.value = value;
  input.removeAttribute('aria-invalid');
  input.previousElementSibling.disabled = value === 1;
  input.nextElementSibling.disabled = value === +input.max;
}
function refresh() {
  status();
  press($('#design'),!guest);
  press($('#join'),guest);
  $('#sample').hidden = !sample;
  $('#editor').hidden = guest;
  if (modern) {
    $('#headline').textContent = guest ? t.guestTitle : t.headline;
    $('#intro').textContent = guest ? t.guestIntro : t.intro;
    $('#inviteTools').hidden = guest;
  }
  $('#guest').hidden = !guest;
  $('#play').innerHTML = icon(hold||editingFilm() ? 'play':'pause');
  $('#play').setAttribute('aria-label',hold||editingFilm() ? t.play : t.pause);
  setNumber('rows',plan.rows);
  setNumber('cols',plan.cols);
  const count = plan.skip.reduce((n,v) => n+v,0);
  press($('#omit'),excluding);
  $('#omit span').textContent = excluding ? t.done : t.omit;
  $('#omit b').textContent = count ? number(count) : '';
  $('#omit b').ariaLabel = count ? plural(t.omitted,count,'omitted.other') : '';
  $('#restore').hidden = !count;
  $('#maskHint').hidden = !excluding;
  for (const button of all('[data-mode]')) {
    press(button,button.dataset.mode === plan.mode);
    button.disabled = ['count','text'].includes(button.dataset.mode) && !canCount(plan);
  }
  $('#clear').hidden = plan.mode !== 'draw' && !editingFilm();
  $('#sign').hidden=plan.mode!=='text';
  $('#film').hidden=plan.mode!=='film';
  if (plan.mode==='text' && $('#message').value!==plan.sign.message) $('#message').value=plan.sign.message;
  if (plan.mode==='film') {
    const n=plan.frame||0, length=plan.frames.length;
    $('#position').textContent=format(t.frame,{index:n+1,total:length});
    $('#previous').disabled=n===0 || watching;
    $('#next').disabled=n===length-1 || watching;
    $('#duplicate').disabled=length===5 || watching;
    $('#remove').disabled=length===1 || watching;
    $('#watch').textContent=watching?t.editFrame:t.watch;
  }
  const hints={draw:t.drawMode,film:t.filmTip,text:t.textTip,count:plan.when?t.realCount:t.countdown};
  hint('#patternHint',excluding ? '' : hints[plan.mode] || (!canCount(plan) ? t.small : ''));
  refreshTime();
  for (const b of all('[data-ink]')) press(b, +b.dataset.ink === plan.ink);
  const [floor,col] = selected < 0 ? ['',''] : address(plan,selected);
  setNumber('floor',floor,plan.rows);
  setNumber('column',col,plan.cols);
  $('#picked').textContent = selected < 0 ? t.pick : format(t.loc,{floor,column:col});
  const out = selected >= 0 && plan.skip[selected];
  const dark = selected >= 0 && !canLight(plan,selected);
  $('#start').disabled = selected < 0 || !!out || busy;
  $('#start span').textContent = busy && selected >= 0 ? t.wait : t.start;
  hint('#warning',out ? t.noJoin : dark ? t.dark : '');
  hint('#clockHint',!busy && !sync ? t.uncertain : '');
  updateGrid();
}

function choose(i) {
  if (plan.skip[i]) return notice(t.noJoin);
  cursor = selected = i;
  panel(true);
}
function change() {
  save(true,!stroke?.recorded);
  if (stroke) stroke.recorded=true;
  refresh();
}
function selectionChanged(input) {
  const floor = $('#floor'), col = $('#column');
  if (!input.validity.valid) {
    selected = -1;
    $('#start').disabled = true;
    $('#picked').textContent = t.pick;
    updateGrid();
    return;
  }
  const other = input === floor ? col : floor;
  if (!other.value) other.value = 1;
  if (!other.validity.valid) return;
  const i = at(plan,+floor.value,+col.value);
  if (plan.skip[i]) {
    cursor = selected = i;
    refresh();
  } else choose(i);
}
function sizeChanged(input) {
  const fields=[$('#rows'),$('#cols')];
  for (const f of fields) {
    f.setAttribute('aria-invalid',!f.validity.valid);
    if (!f.validity.valid) f.dataset.edit='1';
    else delete f.dataset.edit;
  }
  $('#invalidSize').hidden = fields.every(f => f.validity.valid);
  if (!$('#invalidSize').hidden) return;
  const rows = +$('#rows').value, cols = +$('#cols').value;
  if (plan.rows === rows && plan.cols === cols) return;
  const seat = address(plan, selected);
  plan = resize(plan,rows,cols);
  selected = selected < 0 || seat[0] > rows || seat[1] > cols ? -1 : at(plan,...seat);
  cursor = Math.max(0,selected);
  change();
}
for (const input of all('.counter input')) {
  const pick = input.id === 'floor' || input.id === 'column';
  const apply = () => pick ? selectionChanged(input) : sizeChanged(input);
  input.addEventListener(pick ? 'input' : 'change',apply);
  if (!pick) {
    input.setAttribute('aria-describedby','invalidSize');
    input.addEventListener('input',() => {
      input.dataset.edit='1';
      for (const button of input.parentElement.querySelectorAll('button')) button.disabled=false;
    });
  }
  input.addEventListener('blur',() => {
    if (!pick && input.dataset.edit) apply();
    else if (pick && input.value && !input.validity.valid) input.reportValidity();
  });
  input.addEventListener('keydown',e => { if (e.key === 'Enter') input.blur(); });
  for (const b of input.parentElement.querySelectorAll('button')) b.onclick = () => {
    input.value = Math.max(1, Math.min(+input.max, (+input.value || 0) + +b.dataset.step));
    apply();
  };
}

function move(i) {
  cells[cursor].tabIndex = -1;
  cursor = i;
  cells[i].tabIndex = 0;
}
grid.onkeydown = e => {
  const start = cursor - cursor % plan.cols;
  const keys = { ArrowRight: cursor + 1, ArrowLeft: cursor - 1, ArrowUp: cursor - plan.cols,
    ArrowDown: cursor + plan.cols, Home: start, End: start + plan.cols - 1 };
  if (!Object.hasOwn(keys,e.key)) return;
  e.preventDefault();
  const next = keys[e.key];
  if (!cells[next]) return;
  move(next);
  cells[next].focus();
};
function mark(i, value) {
  if (excluding) {
    if (value && !plan.skip.some((skipped,j) => !skipped && j !== i)) return notice(t.available);
    plan.skip[i] = value;
    if (plan.skip[selected]) selected = -1;
  } else {
    if (plan.skip[i]) return notice(t.noJoin);
    brushFrame()[i] = value;
  }
  move(i);
  change();
}
function brush(i) {
  return excluding ? 1 - plan.skip[i] : brushFrame()[i] === plan.ink ? 0 : plan.ink;
}
grid.onpointerdown = event => {
  const button = event.target.closest('[data-i]');
  if (!grid.classList.contains('paint') || !event.isPrimary || event.button !== 0 || !button) return;
  const i = +button.dataset.i;
  stroke = { pointer: event.pointerId, value: brush(i), last: i };
  button.focus({preventScroll:true});
  grid.setPointerCapture(event.pointerId);
  mark(i,stroke.value);
};
grid.onpointermove = event => {
  if (stroke?.pointer !== event.pointerId) return;
  const button = document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-i]');
  if (!button || +button.dataset.i === stroke.last) return;
  const i = +button.dataset.i;
  const [a,b] = address(plan,stroke.last), [x,y] = address(plan,i);
  const steps = Math.max(Math.abs(x-a),Math.abs(y-b));
  for (let n=1; n<=steps; ++n)
    mark(at(plan, Math.round(a+(x-a)*n/steps), Math.round(b+(y-b)*n/steps)),stroke.value);
  stroke.last = i;
};
grid.onlostpointercapture = () => stroke = null;
grid.onclick = event => {
  const button = event.target.closest('[data-i]');
  if (!button) return;
  const i = +button.dataset.i;
  if (!grid.classList.contains('paint')) choose(i);
  else if (event.detail === 0) mark(i,brush(i));
};

$('#join').onclick = () => panel(true);
$('#design').onclick = () => panel(false);
$('#omit').onclick = () => { excluding = !excluding; refresh(); };
$('#restore').onclick = () => { plan.skip.fill(0); excluding = false; change(); };
$('#clear').onclick = () => { brushFrame().fill(0); excluding = false; change(); };
for (const b of all('[data-mode]')) b.onclick = () => {
  excluding = false;
  if (plan.mode !== b.dataset.mode) plan.ink = defaults[modes.indexOf(b.dataset.mode)];
  plan.mode = b.dataset.mode;
  watching=false;
  if (plan.mode==='text') plan.sign??=lettering(t.sampleText);
  if (plan.mode==='film') {
    plan.frames??=[plan.paint.slice()];
    plan.frame??=0;
  }
  change();
};
for (const b of all('[data-ink]')) b.onclick = () => {
  plan.ink = +b.dataset.ink;
  excluding = false;
  change();
};
$('#message').oninput = event => {
  const text=event.target.value.slice(0,40);
  plan.sign=lettering(text);
  change();
};
function nextFrame(index) {
  plan.frame=index;
  excluding=false;
  save(false);
  refresh();
}
$('#previous').onclick=()=>nextFrame(plan.frame-1);
$('#next').onclick=()=>nextFrame(plan.frame+1);
$('#duplicate').onclick=()=>{
  plan.frames.splice(plan.frame+1,0,brushFrame().slice());
  plan.frame++;
  excluding=false;
  change();
};
$('#remove').onclick=()=>{
  plan.frames.splice(plan.frame,1);
  plan.frame=Math.min(plan.frames.length-1,plan.frame);
  change();
};
$('#watch').onclick=()=>{
  watching=!watching;
  excluding=false;
  if (watching) hold=false;
  refresh();
};

function localDate(ms) {
  const date=new Date(ms);
  return new Date(ms-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
function timeText() {
  return format(t.scheduled,{date:date(plan.when)});
}
function refreshTime() {
  const timed=plan.mode==='count';
  const show=timed || settingTime || !!plan.when;
  $('#schedule').hidden=show;
  $('#schedule span').textContent=t.schedule;
  $('#event').hidden=!show;
  $('#event label').textContent=timed?t.target:t.eventTime;
  const input=$('#when');
  if (document.activeElement!==input && !input.dataset.invalid) input.value=plan.when?localDate(plan.when):'';
  const past=plan.when && timed && tick()>=plan.when/500;
  const label=plan.when?timeText():'';
  hint('#eventHint',input.dataset.invalid?t.badTime:past?t.past:label);
  hint('#timeHint',label);
}
$('#schedule').onclick=()=>{settingTime=true;refreshTime();$('#when').focus();};
function setTime(ms) {
  delete $('#when').dataset.invalid;
  settingTime=false;
  plan.when=ms;
  change();
}
$('#when').onchange=e=>{
  const input=e.target;
  const ms=Date.parse(input.value);
  if (input.validity.valid && Number.isFinite(ms) && localDate(ms)===input.value) return setTime(ms);
  input.dataset.invalid='1';
  refreshTime();
};
$('#noTime').onclick=()=>setTime(undefined);
$('#midnight').onclick=()=>{
  const time=new Date(tick()*500);
  time.setHours(24,0,0,0);
  setTime(time.getTime());
};

$('#play').onclick = () => {
  if (editingFilm()) return $('#watch').click();
  frozen = tick();
  hold = !hold;
  refresh();
};
calm.onchange = () => { if (calm.matches && !hold) $('#play').click(); };

function open(id) {
  history.pushState({...pageState(),modal:id},'');
  $(id).showModal();
}
for (const modal of all('dialog')) modal.addEventListener('close',() => {
  if (history.state?.modal === '#'+modal.id) history.back();
});
$('#zoom').onclick = () => {
  open('#large');
  magnify();
  $('#magnified').querySelectorAll('button')[cursor]?.scrollIntoView({block:'nearest',inline:'nearest'});
};
for (const b of all('.exit')) b.onclick = () => b.closest('dialog').close();
$('#help').onclick = () => open('#about');
$('#privacy').onclick = () => open('#policy');
$('#reset').onclick = () => open('#confirm');
function replace(data,remember=true) {
  ({plan,selected}=data);
  watching=settingTime=false;
  delete $('#when').dataset.invalid;
  guest=false;
  excluding=false;
  cursor=Math.max(0,selected);
  for (const input of all('.counter input')) delete input.dataset.edit;
  $('#invalidSize').hidden=true;
  save(true,remember);
  refresh();
}
$('#replace').onclick = () => {
  $('#confirm').close();
  replace({plan:fresh(),selected:-1});
};
$('#undo').onclick = () => {
  const prior=unpack(draft.undo.pop());
  if (prior) replace(prior,false);
};
function home() {
  history.replaceState(pageState(),'',location.pathname+location.search);
  loadedHash='';
}
$('#myDraft').onclick = () => { home(); load(true); save(false); };
$('#promote').onclick = () => {
  draft.promote();
  home();
  save(true,false);
};
$('#save').onclick = () => {
  const blob = new Blob([JSON.stringify({blockglow:1,...pack(plan)})],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=t.fileName;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
$('#openFile').onclick = () => $('#file').click();
async function readFile(file) {
  const previous=draft.record;
  let data;
  try {
    if (file.size<100000) {
      const value=JSON.parse(await file.text());
      if (value?.blockglow===1) data=unpack(value);
    }
  } catch {}
  if (previous !== draft.record) return;
  if (data) replace(data);
  else fail('#fileError',t.badFile);
}
$('#file').onchange = e => {
  if (e.target.files.length) readFile(e.target.files[0]);
  e.target.value='';
};
function fail(selector,text) {
  hint(selector,text);
  $(selector).focus();
  $(selector).scrollIntoView({block:'center'});
}
function qrCode() {
  const link = shareURL(invitation(plan));
  const qr=qrcode(0,'M');
  qr.addData(link);
  qr.make();
  return {link,svg:qr.createSvgTag({scalable:true})};
}
function shareProblem() {
  if ($('#when').dataset.invalid) return t.badTime;
  if (!$('#invalidSize').hidden) return t.number;
  if (plan.mode==='count' && plan.when && tick()>=plan.when/500) return t.past;
  if (!plan.paint.some((_,i)=>canLight(plan,i))) return t.none;
  return '';
}
$('#share').onclick = () => {
  const problem=shareProblem();
  if (problem) return fail('#shareError',problem);
  const {link,svg}=qrCode();
  $('#qr').innerHTML=svg;
  $('#url').value = link;
  $('#copyHint').textContent = '';
  $('#local').hidden = !['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  open('#invite');
};
function makeSheet() {
  const problem=shareProblem();
  $('#sheetTime').textContent=problem || (plan.when?timeText():t.blankTime);
  $('#printLocal').hidden=!['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  $('#paperCode').innerHTML=problem?'':qrCode().svg;
  const seats=$('#seats');
  seats.style.gridTemplateColumns='repeat('+(plan.cols+1)+',1fr)';
  seats.style.gridTemplateRows='repeat('+(plan.rows+1)+',1fr)';
  seats.replaceChildren();
  function cell(label,header=false) {
    const node=document.createElement(header?'b':'span');
    node.textContent=typeof label==='number'?number(label):label;
    seats.append(node);
  }
  cell('',true);
  for (let j=1;j<=plan.cols;j++) cell(j,true);
  for (let floor=plan.rows;floor>=1;floor--) {
    cell(floor,true);
    for (let j=1;j<=plan.cols;j++) cell(plan.skip[at(plan,floor,j)]?t.outMark:'');
  }
}
window.addEventListener('beforeprint',makeSheet);
$('#print').onclick=()=>{
  makeSheet();
  $('#invite').close();
  setTimeout(()=>window.print(),120);
};
$('#url').onclick = event => event.target.select();
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('#url').value);
    $('#copyHint').textContent = t.copied;
  } catch {
    $('#url').focus();
    $('#url').select();
    $('#copyHint').textContent = t.manual;
  }
};

async function wake() {
  if (lock || !active || document.hidden || !navigator.wakeLock) return;
  try {
    const handle = await navigator.wakeLock.request('screen');
    if (!active || lock) return await handle.release();
    lock = handle;
    handle.addEventListener('release',() => { if (lock === handle) lock = null; });
  } catch { /* Screen settings and low power modes can deny the request. */ }
}
$('#start').onclick = () => {
  if (selected < 0 || plan.skip[selected] || busy) return;
  if (active) return;
  active = true;
  delete screen.dataset.colour;
  screen.style.backgroundColor = light(plan,selected,tick());
  screen.hidden = false;
  screen.focus({preventScroll:true});
  document.body.classList.add('showing');
  // Escape may arrive while the browser is still switching to full screen.
  screen.requestFullscreen?.({navigationUI:'hide'}).then(() => {
    if (!active && document.fullscreenElement===screen) return document.exitFullscreen().finally(focusStart);
  }).catch(() => {});
  wake();
};
function stop() {
  if (!active) return;
  active = false;
  screen.hidden = true;
  if (document.fullscreenElement === screen) document.exitFullscreen().catch(() => {}).finally(focusStart);
  lock?.release().catch(() => {});
  lock = null;
  document.body.classList.remove('showing');
  focusStart();
}
function focusStart() {
  requestAnimationFrame(() => {
    if (!active && guest && !document.querySelector('dialog[open]')) $('#start').focus({preventScroll:true});
  });
}
screen.onclick = stop;
document.addEventListener('fullscreenchange',() => {
  if (!document.fullscreenElement) {
    if (active) stop();
    else focusStart();
  }
});
document.addEventListener('keydown',e => {
  if (active && e.key === 'Escape') stop();
  if (active && e.key === 'Tab') e.preventDefault();
});
window.addEventListener('pagehide',stop);
window.addEventListener('hashchange',() => { if (loadedHash !== location.hash) load(); });
window.addEventListener('popstate',e => {
  if (loadedHash !== location.hash) return load();
  const current = $('dialog[open]');
  if (current && e.state?.modal !== '#'+current.id) current.close();
  if (typeof e.state?.guest === 'boolean' && guest !== e.state.guest && !current) panel(e.state.guest,false);
});

let lastZone;
function clockLabel() {
  const now = sync ? sync.now() : Date.now();
  const clock = localClock();
  const zone = clock.resolvedOptions().timeZone;
  lastSecond = Math.floor(now / 1000);
  if (plan.when && (zone!==lastZone || (plan.mode==='count' && now>=plan.when))) refreshTime();
  lastZone = zone;
  $('#clock').disabled = busy;
  $('#clock').innerHTML = icon('clock');
  $('#clock').append(busy ? t.syncing : sync ? format(t.synced,{time:clock.format(now)}) : t.unsynced);
}
let checkId=0, clockGap=Date.now()-performance.now();
async function check(force=false) {
  if (busy && !force) return;
  const id=++checkId;
  busy = true;
  clockLabel();
  refresh();
  lastCheck = performance.now();
  clockGap = Date.now()-lastCheck;
  let next=null;
  try {
    if (navigator.onLine !== false) next = await calibrate();
  } catch {}
  if (id!==checkId) return;
  sync=next;
  busy = false;
  clockLabel();
  refresh();
}
$('#clock').onclick = () => check();
addEventListener('online',() => check());
function onResume() {
  if (document.hidden) return;
  wake();
  const now=performance.now(), gap=Date.now()-now;
  if (Math.abs(gap-clockGap)>100) {
    // Preserve the previous correction while waiting for fresh readings.
    if (sync) {
      const correction=sync.now()+gap-clockGap-now;
      sync={now:() => performance.now()+correction};
    }
    check(true);
  } else if (now-lastCheck>60000) check();
  update();
}
document.addEventListener('visibilitychange',onResume);
window.addEventListener('pageshow',onResume);

function update() {
  if (document.hidden) return;
  if (Math.abs(Date.now()-performance.now()-clockGap)>100) return onResume();
  const ms = sync ? sync.now() : Date.now();
  const current = tickAt(ms);
  if (active) {
    const colour = light(plan,selected,current);
    if (screen.dataset.colour !== colour) {
      screen.style.backgroundColor = colour;
      screen.dataset.colour = colour;
    }
  } else {
    if (Math.floor(ms / 1000) !== lastSecond) clockLabel();
    if (!hold && !editingFilm() && plan.mode!=='draw' && !$('#large').open && lastTick !== current) draw(current);
  }
}
load();
check();
setInterval(update,32);
const pending=()=>draft.error || active || !!stroke || !!$('#when').dataset.invalid || !$('#invalidSize').hidden;
mountFrame(t,{
  languages:pseudo?{en:t.englishName}:undefined,
  pending
});
// The draft contains the show. Carry only the view across a deliberate
// language or design change, in this tab and only for this same invitation.
const resumeKey='blockglow-view';
const dialogs={large:'zoom',invite:'share',about:'help',policy:'privacy',confirm:'reset'};
function rememberView() {
  if(pending())return;
  const area=$('#magnified');
  try {
    sessionStorage.setItem(resumeKey,JSON.stringify({
      hash:loadedHash,modal:$('dialog[open]')?.id,cursor,excluding,watching,settingTime,hold,frozen,
      top:area.scrollTop,left:area.scrollLeft,y:scrollY
    }));
  } catch { /* The draft storage warning also covers a blocked session. */ }
}
const language=$('[data-language]');
language.addEventListener('change',rememberView,true);
$('[data-switch]').addEventListener('click',event=>{
  if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)rememberView();
});
// A modal makes the header inert. Keep its language choice available while
// editing a magnified drawing, with the same native menu and change handler.
const choice=language.parentNode.cloneNode(true);
const select=choice.querySelector('select');
delete select.dataset.language;
select.value=language.value;
select.onchange=()=>{
  language.value=select.value;
  language.dispatchEvent(new Event('change'));
};
$('#large .exit').before(choice);
let viewState;
try {
  viewState=JSON.parse(sessionStorage.getItem(resumeKey));
  sessionStorage.removeItem(resumeKey);
} catch {}
if(viewState && viewState.hash===loadedHash) {
  if(Number.isInteger(viewState.cursor)&&cells[viewState.cursor])cursor=viewState.cursor;
  excluding=!guest && !!viewState.excluding;
  watching=plan.mode==='film' && !!viewState.watching;
  settingTime=!!viewState.settingTime;
  hold=!!viewState.hold;
  if(Number.isFinite(viewState.frozen))frozen=viewState.frozen;
  refresh();
  scrollTo(0,viewState.y);
  if(Object.hasOwn(dialogs,viewState.modal)) {
    const trigger=$('#'+dialogs[viewState.modal]);
    trigger.focus({preventScroll:true});
    trigger.click();
    $('#magnified').scrollTo(viewState.left,viewState.top);
  }
}
window.loadoutShow?.();
