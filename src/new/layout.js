import { t } from '../en.js';
import { icon } from '../icons.js';

// Position settings and brushes either side of the live building. Both
// designs share the controls, accessible names, dialog markup and engine.
export function studio(c) {
  return `<button id="skip">${t.skip}</button>
  <header>
    <div class="wordmark"><h1><img src="/tower.svg" alt="">${t.brand}</h1>${c.help}</div>
    ${c.tabs}
    ${c.frame}
  </header>
  <main>
    ${c.storage}
    <div class="intro">
      <div><h2 id="headline">${t.headline}</h2><p id="intro">${t.intro}</p></div>
      <div id="inviteTools">${c.share}</div>
    </div>
    <div id="panel" tabindex="-1">
      <div class="model">
        <section id="view" aria-label="${t.street}">
          <canvas aria-hidden="true"></canvas>
          <div id="grid" role="group" aria-label="${t.grid}"></div>
          <div id="notice" role="status" hidden></div>
        </section>
        <div class="transport">
          <button id="play"></button>
          <button id="clock" title="${t.clock}"></button>
          <span id="sample">${t.example}</span>
          <button id="zoom" title="${t.zoom}" aria-label="${t.zoom}">${icon('zoom')}</button>
        </div>
      </div>
      <div id="editor">
        <div class="settings">
          ${c.building}
          <div class="timing">${c.schedule}</div>
          <div class="line tools"><button id="undo">${icon('undo')}${t.undo}</button>${c.reset}</div>
          ${c.files}
        </div>
        <div class="brushes">${c.pattern}${c.palette}</div>
      </div>
      <div id="guest" hidden>
        <div class="settings">${c.pick}${c.start}</div>
        <div class="guidance"><h2>${t.beforeStart}</h2>${c.guide}</div>
      </div>
    </div>
    ${c.status}
  </main>`;
}
