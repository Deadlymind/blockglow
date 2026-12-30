import { t } from './en.js';
import { MAX, modes, colours } from './model.js';
import { icon } from './icons.js';

function counter(id, label) {
  return `<div><label for="${id}">${label}</label><div class="counter">
    <button data-step="-1" aria-label="${t.less(label)}">${icon('minus')}</button>
    <input type="number" id="${id}" min="1" max="${MAX}" inputmode="numeric" required>
    <button data-step="1" aria-label="${t.more(label)}">${icon('plus')}</button>
  </div></div>`;
}
function dialog(id, title, contents) {
  return `<dialog id="${id}" aria-labelledby="${id}-label">
    <div class="line"><h2 id="${id}-label">${title}</h2>
      <button class="exit" aria-label="${t.close}">${icon('close')}</button>
    </div>${contents}</dialog>`;
}

export function layout() {
  return `<header>
    <h1><img src="icon.svg" alt="">${t.brand}</h1><span>${t.tagline}</span>
    <button id="reset" aria-label="${t.reset}">${icon('reset')}<span>${t.reset}</span></button>
    <button id="help" aria-label="${t.help}">${icon('help')}<span>${t.help}</span></button>
  </header>
  <main>
    <section id="view" aria-label="${t.street}">
      <canvas aria-hidden="true"></canvas>
      <div id="grid" role="group" aria-label="${t.grid}"></div>
      <div class="view-head">
        <span>${icon('eye')}${t.street}</span><button id="play"></button>
      </div>
      <div class="view-foot">
        <button id="clock" title="${t.clock}"></button><span id="sample">${t.example}</span>
      </div>
      <div id="notice" role="status" hidden></div>
    </section>
    <div id="panel">
      <nav>
        <button id="design">${icon('edit')}${t.edit}</button>
        <button id="join">${icon('phone')}${t.join}</button>
      </nav>
      <div id="storage" role="status" hidden></div>
      <div id="separate" hidden><p></p><div class="line"><button id="myDraft">${t.returnDraft}</button><button id="promote">${t.makeDraft}</button></div></div>
      <div class="line tools"><button id="zoom">${t.zoom}</button><button id="undo">${t.undo}</button></div>
      <div id="editor">
        <section>
          <h2>${t.building}</h2>
          <div class="two">${counter('rows', t.floors)}${counter('cols', t.cols)}</div>
          <p id="invalidSize" role="alert" hidden>${t.number}</p>
          <div class="line exclude"><button id="omit" aria-pressed="false">${icon('mask')}<span>${t.omit}</span><b></b></button><button id="restore">${t.restore}</button></div>
          <p id="maskHint" hidden>${t.pickMode}</p>
        </section>
        <section>
          <div class="line"><h2>${t.pattern}</h2><button id="clear">${t.clear}</button></div>
          <div class="patterns">${modes.map(m => `<button data-mode="${m}">${icon(m)}${t.modes[m]}</button>`).join('')}</div>
          <p id="patternHint" hidden></p>
        </section>
        <section>
          <h2>${t.palette}</h2>
          <div class="swatches">${colours.map((c,i) => `<button data-ink="${i+1}" aria-label="${t.colours[i]}" title="${t.colours[i]}" style="--ink:${c}">${icon('check')}</button>`).join('')}</div>
        </section>
        <div><p id="shareError" role="alert" tabindex="-1" hidden></p>
        <button id="share" class="primary">${icon('qr')}${t.share}</button></div>
      </div>
      <div id="guest" hidden>
        <section>
          <h2 id="picked">${t.pick}</h2><p>${t.joinHint}</p>
          <div class="two">${counter('floor',t.floor)}${counter('column',t.column)}</div>
          <p>${t.countHint}</p>
        </section>
        <section class="guide">
          <p>${icon('sun')}${t.brightness}</p><p>${icon('tap')}${t.keep}</p><p>${icon('lock')}${t.sleep}</p>
        </section>
        <p id="warning" role="status" hidden></p>
        <button class="primary" id="start">${icon('play')}<span>${t.start}</span></button>
      </div>
      <div class="line files"><button id="save">${t.download}</button><button id="openFile">${t.file}</button>
        <input id="file" type="file" accept=".blockglow,.json" hidden></div>
      <p id="fileError" tabindex="-1" role="alert" hidden></p>
    </div>
  </main>
  <footer>
    <button id="privacy">${icon('lock')}${t.privacy}</button>
    <a href="https://github.com/Deadlymind/blockglow">${t.source}${icon('arrow')}</a>
    <a href="https://deadlymind.com/en/loadout">${t.loadout}${icon('arrow')}</a>
  </footer>
  ${dialog('invite', t.invite, `<p>${t.shareTip}</p><div id="qr" role="img" aria-label="${t.qr}"></div>
    <input readonly id="url" aria-label="${t.share}"><button id="copy" class="primary">${icon('copy')}<span>${t.copy}</span></button>
    <p id="copyHint" role="status"></p><p id="local" hidden>${t.local}</p>`)}
  ${dialog('about', t.help, t.instructions.map(([h,p]) => `<h3>${h}</h3><p>${p}</p>`).join('') + `<p>${t.accuracy}</p>`)}
  ${dialog('policy', t.privacy, `<p>${t.privateText}</p>`)}
  ${dialog('large',t.zoom,`<p id="zoomHint"></p><div id="magnified" dir="ltr"></div>`)}
  ${dialog('confirm', t.resetTitle, `<p>${t.resetNote}</p><div class="two"><button class="exit">${t.cancel}</button><button class="primary" id="replace">${t.reset}</button></div>`)}
  <button id="screen" aria-label="${t.stop}" hidden></button>`;
}
