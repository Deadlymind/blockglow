import { qrcode } from '../vendor/qrcode.mjs';
import { calibrate, tickAt } from './clock.js';
import { fresh, resize, at, address, modes, defaults, light, pixel, encode, decode, canCount } from './model.js';
import { t } from './en.js';
import { layout } from './layout.js';
import { icon } from './icons.js';
import { street } from './street.js';

document.body.innerHTML = layout();
const $ = q => document.querySelector(q);
const all = q => [...document.querySelectorAll(q)];
const press = (node,on) => node.setAttribute('aria-pressed',on);
const view = $('#view'), grid = $('#grid'), screen = $('#screen');
const counter = id => $('#' + id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let hold = calm.matches, frozen = 0, sync = null, busy = false, lastCheck = 0;
let plan, guest, selected, excluding, sample, cells, cursor, signature;
let active = false, lock, lastTick, lastSecond, messageTimer;
let stroke = null;
const tick = () => tickAt(sync ? sync.now() : Date.now());
const preview = () => hold ? frozen : tick();
const draftKey = 'blockglow-draft-1';
const seatKey = () => 'window-' + encode(plan);

function load() {
  stop();
  for (const modal of all('dialog[open]')) modal.close();
  const hash = location.hash.slice(1);
  const shared = decode(hash);
  let draft;
  if (!hash) {
    try {
      const [show, drawing] = JSON.parse(localStorage.getItem(draftKey));
      draft = decode(show);
      const art = decode(drawing);
      if (draft && art && art.rows === draft.rows && art.cols === draft.cols) draft.paint = art.paint;
    } catch {}
  }
  plan = shared || draft || fresh();
  sample = !draft && !shared;
  guest = !!shared;
  selected = -1;
  try {
    const saved = sessionStorage.getItem(seatKey());
    if (saved != null && plan.skip[+saved] === 0) selected = +saved;
  } catch {}
  excluding = false;
  signature = '';
  cursor = selected < 0 ? 0 : selected;
  refresh();
  if (hash && !shared) notice(t.invalid, 6500);
}

function save() {
  if (location.hash) history.replaceState(null,'',location.pathname);
  sample = false;
  try {
    localStorage.setItem(draftKey,JSON.stringify([encode(plan),encode({...plan,mode:'draw'})]));
  } catch {}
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

function draw(tick) {
  lastTick = tick;
  for (const [i,button] of cells.entries()) {
    const colour = light(plan,i,tick);
    const lit = colour !== '#000000';
    if (lit) button.style.setProperty('--lit',colour);
    button.classList.toggle('lit',lit);
    const state = plan.skip[i] ? t.excluded : lit ? t.colours[pixel(plan,i,tick)-1] : t.off;
    const name = t.loc(...address(plan,i)) + ' · ' + state;
    if (button.title !== name) {
      button.title = name;
      button.setAttribute('aria-label',name);
    }
  }
}
function updateGrid() {
  wall();
  const painting = !guest && (excluding || plan.mode === 'draw');
  grid.classList.toggle('paint', painting);
  for (const [i,button] of cells.entries()) {
    button.tabIndex = i === cursor ? 0 : -1;
    button.classList.toggle('selected',guest && i === selected);
    button.classList.toggle('out',!!plan.skip[i]);
    press(button,excluding ? !!plan.skip[i] : guest ? selected === i : painting && !!plan.paint[i]);
  }
  draw(preview());
}

function setNumber(id,value,max) {
  const input = counter(id);
  if (max) input.max = max;
  input.value = value;
  input.previousElementSibling.disabled = value === 1;
  input.nextElementSibling.disabled = value === +input.max;
}
function refresh() {
  press($('#design'),!guest);
  press($('#join'),guest);
  $('#sample').hidden = !sample;
  $('#editor').hidden = guest;
  $('#guest').hidden = !guest;
  $('#play').innerHTML = icon(hold ? 'play':'pause');
  $('#play').setAttribute('aria-label',hold ? t.play : t.pause);
  setNumber('rows',plan.rows);
  setNumber('cols',plan.cols);
  const count = plan.skip.reduce((n,v) => n+v,0);
  press($('#omit'),excluding);
  $('#omit span').textContent = excluding ? t.done : t.omit;
  $('#omit b').textContent = count || '';
  $('#restore').hidden = !count;
  $('#maskHint').hidden = !excluding;
  for (const button of all('[data-mode]')) {
    press(button,button.dataset.mode === plan.mode);
    button.disabled = button.dataset.mode === 'count' && !canCount(plan);
  }
  $('#clear').hidden = plan.mode !== 'draw';
  hint('#patternHint',excluding ? '' : plan.mode === 'draw' ? t.drawMode :
    plan.mode === 'count' ? t.countdown : !canCount(plan) ? t.small : '');
  for (const b of all('[data-ink]')) press(b, +b.dataset.ink === plan.ink);
  const [floor,col] = selected < 0 ? ['',''] : address(plan,selected);
  setNumber('floor',floor,plan.rows);
  setNumber('column',col,plan.cols);
  $('#picked').textContent = selected < 0 ? t.pick : t.loc(floor,col);
  const out = selected >= 0 && plan.skip[selected];
  const dark = selected >= 0 && !Array.from({length:30},(_,i) => pixel(plan,selected,i)).some(Boolean);
  $('#start').disabled = selected < 0 || !!out || busy;
  $('#start span').textContent = busy && selected >= 0 ? t.wait : t.start;
  hint('#warning',[out ? t.noJoin : dark ? t.dark : '',!busy && !sync ? t.uncertain : ''].filter(Boolean).join(' '));
  updateGrid();
}

function choose(i) {
  if (plan.skip[i]) return notice(t.noJoin);
  cursor = selected = i;
  guest = true;
  excluding = false;
  try { sessionStorage.setItem(seatKey(),i); } catch {}
  refresh();
}
function change() {
  save();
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
  if (!input.validity.valid) {
    input.reportValidity();
    refresh();
    return;
  }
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
  input.addEventListener('blur',() => {
    if (!input.validity.valid && !pick) refresh();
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
    plan.paint[i] = value;
  }
  move(i);
  change();
}
function brush(i) {
  return excluding ? 1 - plan.skip[i] : plan.paint[i] === plan.ink ? 0 : plan.ink;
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

$('#join').onclick = () => { guest = true; excluding = false; refresh(); };
$('#design').onclick = () => { guest = false; refresh(); };
$('#omit').onclick = () => { excluding = !excluding; refresh(); };
$('#restore').onclick = () => { plan.skip.fill(0); excluding = false; change(); };
$('#clear').onclick = () => { plan.paint.fill(0); excluding = false; change(); };
for (const b of all('[data-mode]')) b.onclick = () => {
  excluding = false;
  if (plan.mode !== b.dataset.mode) plan.ink = defaults[modes.indexOf(b.dataset.mode)];
  plan.mode = b.dataset.mode;
  change();
};
for (const b of all('[data-ink]')) b.onclick = () => {
  plan.ink = +b.dataset.ink;
  excluding = false;
  change();
};
$('#play').onclick = () => {
  frozen = tick();
  hold = !hold;
  refresh();
};
calm.onchange = () => { if (calm.matches && !hold) $('#play').click(); };

function open(id) { $(id).showModal(); }
for (const b of all('.exit')) b.onclick = () => b.closest('dialog').close();
$('#help').onclick = () => open('#about');
$('#privacy').onclick = () => open('#policy');
$('#reset').onclick = () => open('#confirm');
$('#replace').onclick = () => {
  try {
    localStorage.removeItem(draftKey);
    sessionStorage.removeItem(seatKey());
    sessionStorage.removeItem('window-' + encode(fresh()));
  } catch {}
  history.replaceState(null,'',location.pathname);
  load();
};
$('#share').onclick = () => {
  if (plan.mode === 'draw' && !plan.paint.some((v,i) => v && !plan.skip[i])) {
    notice(t.none);
    return;
  }
  const link = location.origin + location.pathname + '#' + encode(plan);
  const qr = qrcode(0,'M');
  qr.addData(link);
  qr.make();
  $('#qr').innerHTML = qr.createSvgTag({scalable:true});
  $('#url').value = link;
  $('#copyHint').textContent = '';
  $('#local').hidden = !['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  open('#invite');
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
  active = true;
  screen.style.backgroundColor = light(plan,selected,tick());
  screen.hidden = false;
  screen.focus({preventScroll:true});
  document.body.classList.add('showing');
  screen.requestFullscreen?.({navigationUI:'hide'}).catch(() => {});
  wake();
};
function stop() {
  if (!active) return;
  active = false;
  screen.hidden = true;
  if (document.fullscreenElement === screen) document.exitFullscreen().catch(() => {});
  lock?.release().catch(() => {});
  lock = null;
  document.body.classList.remove('showing');
  $('#start').focus({preventScroll:true});
}
screen.onclick = stop;
document.addEventListener('fullscreenchange',() => { if (!document.fullscreenElement) stop(); });
document.addEventListener('keydown',e => {
  if (active && e.key === 'Escape') stop();
  if (active && e.key === 'Tab') e.preventDefault();
});
window.addEventListener('pagehide',stop);
window.addEventListener('hashchange',load);

function clockLabel() {
  const now = sync ? sync.now() : Date.now();
  const time = new Date(now).toTimeString().slice(0,8);
  lastSecond = Math.floor(now / 1000);
  $('#clock').disabled = busy;
  $('#clock').innerHTML = icon('clock') + (busy ? t.syncing : sync ? t.synced + ' · ' + time : t.unsynced);
}
async function check() {
  if (busy) return;
  busy = true;
  clockLabel();
  refresh();
  lastCheck = performance.now();
  try {
    if (navigator.onLine !== false) sync = await calibrate();
    else sync = null;
  } catch { sync = null; }
  busy = false;
  clockLabel();
  refresh();
}
$('#clock').onclick = check;
addEventListener('online',check);
document.addEventListener('visibilitychange',() => {
  if (!document.hidden) {
    wake();
    if (performance.now() - lastCheck > 60000) check();
  }
});

function update() {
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
    if (!hold && lastTick !== current) draw(current);
  }
}
load();
check();
setInterval(update,32);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
