// Keep a useful first paint when scripts are late or unavailable. The checked-in
// pages are ready to serve. Run this only when changing layout or copy.
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { layout,escape } from '../src/layout.js';
import { English, loadPack, languages } from './packs.mjs';
const site=process.argv.includes('--site');
const origin='https://blockglow.deadlymind.com/';
function urlFor(lang, modern) {
  const url=new URL(origin);
  if(modern)url.searchParams.set('look','new');
  if(lang!=='en')url.searchParams.set('lang',lang);
  return escape(url.href);
}

const head = (title,lang,modern) => `<!doctype html>
<html lang="${lang}" dir="${['ar','ur'].includes(lang)?'rtl':'ltr'}"${modern?' data-look="new"':''}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#fff9ed">
  <meta name="referrer" content="no-referrer">
  <script src="/language-start.js"></script>
  <link rel="icon" href="/icon.svg">
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/locale.css">
  <title>${escape(title)}</title>`;
function page(file,content) {
  const path = new URL('../'+(site?'site/':'')+file,import.meta.url);
  if (process.argv.includes('--check')) {
    if (readFileSync(path,'utf8').replaceAll('\r\n','\n')!==content) throw Error('Run node tools/pages.mjs for '+file);
  } else {
    mkdirSync(new URL('./',path),{recursive:true});
    writeFileSync(path,content);
  }
}

function shell(modern,t) {
  return layout(t,modern)
  .replace(/[ \t]+$/gm,'')
  .replace('<canvas aria-hidden="true"></canvas>', `<img class="still" src="/${modern?'model':'still'}.webp" alt="">`)
  .replace('<main>', '<noscript><p>'+escape(t.noScript)+'</p></noscript><main inert>')
  .replace(/<button id="skip">.*?<\/button>/,'')
  .replace('<header>','<header inert>')
  .replace(/<footer>[\s\S]*/,'')
  .replace('id="design"','id="design" aria-pressed="true"')
  .replace('data-mode="heart"','data-mode="heart" aria-pressed="true"')
  .replace('id="rows"','id="rows" value="9"').replace('id="cols"','id="cols" value="9"')
  .replace(/id="(restore|clear)"/g,'id="$1" hidden')
  .replace(/<div class="view-head">[\s\S]*?<div id="notice"/,'<div id="notice"');
}
function top(modern,title,lang) {
  if (!modern) return head(title,lang,modern);
  return head(title,lang,modern)
    .replace('content="#fff9ed"','content="#ffffff"').replace('href="/icon.svg"','href="/tower.svg"')+`
  <link rel="preload" href="/fonts/outfit.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/new.css">
  <script>try{document.documentElement.dataset.theme=localStorage.getItem("loadout.theme")||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light")}catch{}</script>`;
}

page('app.webmanifest',JSON.stringify({
  name:English.brand,short_name:English.brand,description:English.social,start_url:'/',display:'standalone',
  background_color:'#fff9ed',theme_color:'#fff9ed',
  icons:[192,512].map(size=>({src:'/icon-'+size+'.png',sizes:size+'x'+size,type:'image/png'}))
},null,2)+'\n');
for(const lang of languages){
const t=lang==='en'?English:(await loadPack(lang)).words;
if(lang!=='en'&&!site)continue;
for(const modern of [false,true]) {
const base=(modern?'_new/':'')+(lang==='en'?'':'_localized/'+lang+'/');
const canonical=urlFor(lang,modern);
const image=origin+(lang==='en'?'social.png':'social/'+lang+'.jpg');
const title=lang==='en'?t.brand:t.brand+' · '+t.tagline;
page(base+'index.html',`${top(modern,title,lang)}
  <meta name="description" content="${escape(t.social)}">
  <link rel="canonical" href="${canonical}">
  ${[...languages,'x-default'].map(code=>`<link rel="alternate" hreflang="${code}" href="${urlFor(code==='x-default'?'en':code,modern)}">`).join('\n  ')}
  <link rel="manifest" href="/app.webmanifest">
  <link rel="apple-touch-icon" sizes="180x180" href="/icon-180.png">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonical}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(t.social)}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escape(t.social)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(title)}">
  <meta name="twitter:description" content="${escape(t.social)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${escape(t.social)}">
</head>
<body>
  ${shell(modern,t).trim()}
  <script type="module" src="/src/app.js"></script>
</body>
</html>
`);
page(base+'404.html',`${top(modern,t.missing,lang)}
</head>
<body class="missing">
  <main><img src="/${modern?'tower':'icon'}.svg" alt="" width="68"><h1>${escape(t.missing)}</h1><a href="${canonical.slice(origin.length-1)}">${escape(t.back)}</a></main>
  <script type="module" src="/src/missing.js"></script>
</body>
</html>
`);
}
}
