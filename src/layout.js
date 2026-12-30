import { studio } from './new/layout.js';
import { MAX, modes, colours } from './model.js';
import { icon } from './icons.js';

function counter(t,id, label) {
  return `<div><label for="${id}">${label}</label><div class="counter">
    <button data-step="-1" aria-label="${t.less[id]}">${icon('minus')}</button>
    <input type="number" id="${id}" min="1" max="${MAX}" inputmode="numeric" required>
    <button data-step="1" aria-label="${t.more[id]}">${icon('plus')}</button>
  </div></div>`;
}
function dialog(t,id, title, contents) {
  return `<dialog id="${id}" aria-labelledby="${id}-label">
    <div class="line"><h2 id="${id}-label">${title}</h2>
      <button class="exit" aria-label="${t.close}">${icon('close')}</button>
    </div>${contents}</dialog>`;
}

function controls(t,modern) {
  const label = modern ? t.classicDesign : t.newDesign;
  return {
    frame:`<div class="frame">
      <a data-switch href="?look=${modern?'classic':'new-kept'}" aria-label="${label}" title="${label}">${icon('design')}<span>${label}</span></a>
      <label class="lang">${icon('globe')}<select data-language aria-label="${t.language}"></select></label>
      ${modern ? `<button data-theme-toggle aria-label="${t.nightMode}">${icon('moon')}${icon('sun')}</button>` : ''}
    </div>`,
    reset:`<button id="reset" aria-label="${t.reset}">${icon('reset')}<span>${t.reset}</span></button>`,
    help:`<button id="help" aria-label="${t.help}">${icon('help')}<span>${t.help}</span></button>`,
    tabs:`<nav>
        <button id="design">${icon('edit')}${t.edit}</button>
        <button id="join">${icon('phone')}${t.join}</button>
      </nav>`,
    storage:`<div id="storage" role="status" hidden></div>`,
    status:`<div id="separate" hidden><p></p><div class="line"><button id="myDraft">${t.returnDraft}</button><button id="promote">${t.makeDraft}</button></div></div>`,
    building:`<section>
          <h2>${t.building}</h2>
          <div class="two">${counter(t,'rows', t.floors)}${counter(t,'cols', t.cols)}</div>
          <p id="invalidSize" role="alert" hidden>${t.number}</p>
          <div class="line exclude"><button id="omit" aria-pressed="false">${icon('mask')}<span>${t.omit}</span><b></b></button><button id="restore">${t.restore}</button></div>
          <p id="maskHint" hidden>${t.pickMode}</p>
        </section>`,
    pattern:`<section>
          <div class="line"><h2>${t.pattern}</h2><button id="clear">${t.clear}</button></div>
          <div class="patterns">${modes.map(m => `<button data-mode="${m}">${icon(m)}${t.modes[m]}</button>`).join('')}</div>
          <p id="patternHint" hidden></p>
          <div id="sign" hidden>
            <label for="message">${t.message}</label>
            <input id="message" type="text" maxlength="40" dir="auto" autocomplete="off">
          </div>
          <div id="film" hidden>
            <div class="line"><button id="previous" aria-label="${t.previous}">${icon('minus')}</button>
            <b id="position" role="status"></b><button id="next" aria-label="${t.next}">${icon('plus')}</button></div>
            <div class="line"><button id="duplicate">${t.addFrame}</button><button id="remove">${t.removeFrame}</button></div>
            <button id="watch" class="primary">${t.watch}</button>
          </div>
        </section>`,
    palette:`<section>
          <h2>${t.palette}</h2>
          <div class="swatches">${colours.map((c,i) => `<button data-ink="${i+1}" aria-label="${t.colours[i]}" title="${t.colours[i]}" style="--ink:${c}">${icon('check')}</button>`).join('')}</div>
        </section>`,
    schedule:`<button id="schedule">${icon('clock')}<span></span></button>
          <div id="event" hidden>
            <label for="when"></label>
            <input id="when" type="datetime-local" min="2001-01-01T00:00" max="2099-12-31T23:59">
            <div class="line"><button id="midnight">${t.midnight}</button><button id="noTime">${t.noTime}</button></div>
            <p id="eventHint" role="status" hidden></p>
          </div>`,
    share:`<p id="shareError" role="alert" tabindex="-1" hidden></p>
        <button id="share" class="primary">${icon('qr')}${t.share}</button>`,
    pick:`<section>
          <h2 id="picked">${t.pick}</h2><p>${t.joinHint}</p>
          <div class="two">${counter(t,'floor',t.floor)}${counter(t,'column',t.column)}</div>
          <p>${t.countHint}</p>
        </section>
        <p id="timeHint" hidden></p>`,
    guide:`<section class="guide">
          <p>${icon('sun')}${t.brightness}</p><p>${icon('tap')}${t.keep}</p><p>${icon('lock')}${t.sleep}</p>
        </section>`,
    start:`<p id="clockHint" role="status" hidden></p>
        <p id="warning" role="status" hidden></p>
        <button class="primary" id="start">${icon('play')}<span>${t.start}</span></button>`,
    files:`<div class="line files"><button id="save">${modern ? icon('save') : ''}${t.download}</button><button id="openFile">${modern ? icon('folder') : ''}${t.file}</button>
        <input id="file" type="file" accept=".blockglow,.json" hidden></div>
      <p id="fileError" tabindex="-1" role="alert" hidden></p>`,
  };
}
export function escape(text) {
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
function markup(value) {
  if(typeof value==='string')return escape(value);
  if(Array.isArray(value))return value.map(markup);
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,markup(v)]));
}
export function layout(words,modern=false) {
  const t=markup(words);
  const c=controls(t,modern);
  const classic=()=>{
  return `<button id="skip">${t.skip}</button>
  <header>
    <h1><img src="icon.svg" alt="">${t.brand}</h1><span>${t.tagline}</span>
    ${c.reset}
    ${c.help}
    ${c.frame}
  </header>
  <main>
    <section id="view" aria-label="${t.street}">
      <canvas aria-hidden="true"></canvas>
      <div id="grid" dir="ltr" role="group" aria-label="${t.grid}"></div>
      <div class="view-head">
        <span>${icon('eye')}${t.street}</span><button id="play"></button>
      </div>
      <div class="view-foot">
        <button id="clock" title="${t.clock}"></button><span id="sample">${t.example}</span>
      </div>
      <div id="notice" role="status" hidden></div>
    </section>
    <div id="panel" tabindex="-1">
      ${c.tabs}
      ${c.storage}
      ${c.status}
      <div class="line tools"><button id="zoom">${t.zoom}</button><button id="undo">${t.undo}</button></div>
      <div id="editor">
        ${c.building}
        ${c.pattern}
        ${c.palette}
        <div>
          ${c.schedule}
          ${c.share}</div>
      </div>
      <div id="guest" hidden>
        ${c.pick}
        ${c.guide}
        ${c.start}
      </div>
      ${c.files}
    </div>
  </main>`;
  };
  return (modern ? studio(c,t) : classic())+`
  <footer>
    <button id="privacy">${icon('lock')}${t.privacy}</button>
    <a href="https://github.com/Deadlymind/blockglow">${t.source}${icon('arrow')}</a>
    <a href="https://deadlymind.com/en/loadout">${t.loadout}${icon('arrow')}</a>
  </footer>
  ${dialog(t,'invite', t.invite, `<p>${t.shareTip}</p><div id="qr" role="img" aria-label="${t.qr}"></div>
    <input readonly dir="ltr" id="url" aria-label="${t.share}"><button id="copy" class="primary">${icon('copy')}<span>${t.copy}</span></button>
    <button id="print">${t.print}</button>
    <p id="copyHint" role="status"></p><p id="local" hidden>${t.local}</p>`)}
  ${dialog(t,'about', t.help, t.instructions.map(([h,p]) => `<h3>${h}</h3><p>${p}</p>`).join('') + `<p>${t.accuracy}</p>`)}
  ${dialog(t,'policy', t.privacy, `<p>${t.privateText}</p><p>${t.designNote}</p>`)}
  ${dialog(t,'large',t.zoom,`<p id="zoomHint"></p><div id="magnified" dir="ltr"></div>`)}
  ${dialog(t,'confirm', t.resetTitle, `<p>${t.resetNote}</p><div class="two"><button class="exit">${t.cancel}</button><button class="primary" id="replace">${t.reset}</button></div>`)}
  <aside id="sheet">
    <h2>${t.brand}</h2><p id="sheetTime"></p><div id="paperCode"></div>
    <p>${t.printTip}</p><p>${t.joinPrint}</p><p id="printLocal">${t.local}</p>
    <h3>${t.stair}</h3><div id="seats" dir="ltr"></div>
  </aside>
  <button id="screen" aria-label="${t.stop}" hidden></button>`;
}
