// Keep a useful first paint when scripts are late or unavailable. The checked-in
// pages are ready to serve. Run this only when changing layout or copy.
import { readFileSync,writeFileSync } from 'node:fs';
import { layout } from '../src/layout.js';
import { t } from '../src/en.js';

const head = title => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#fff9ed">
  <meta name="referrer" content="no-referrer">
  <link rel="icon" href="/icon.svg">
  <link rel="stylesheet" href="/style.css">
  <title>${title}</title>`;
function page(file,content) {
  const path = new URL('../'+file,import.meta.url);
  if (process.argv.includes('--check')) {
    if (readFileSync(path,'utf8').replaceAll('\r\n','\n')!==content) throw Error('Run node tools/pages.mjs for '+file);
  } else writeFileSync(path,content);
}

const shell = layout()
  .replace('<canvas aria-hidden="true"></canvas>', '<img class="still" src="/still.webp" alt="">')
  .replace('<main>', '<noscript><p>'+t.noScript+'</p></noscript><main inert>')
  .replace('<header>','<header inert>')
  .replace(/<footer>[\s\S]*/,'')
  .replace('id="design"','id="design" aria-pressed="true"')
  .replace('data-mode="heart"','data-mode="heart" aria-pressed="true"')
  .replace('id="rows"','id="rows" value="9"').replace('id="cols"','id="cols" value="9"')
  .replace(/id="(restore|clear)"/g,'id="$1" hidden')
  .replace(/<div class="view-head">[\s\S]*?<div id="notice"/,'<div id="notice"');
page('index.html',`${head(t.brand)}
</head>
<body>
  ${shell.trim()}
  <script type="module" src="src/app.js"></script>
</body>
</html>
`);
page('404.html',`${head(t.missing)}
</head>
<body class="missing">
  <main><img src="/icon.svg" alt="" width="68"><h1>${t.missing}</h1><a href="/">${t.back}</a></main>
</body>
</html>
`);
