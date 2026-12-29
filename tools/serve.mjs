import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const types = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
const exposed = /^\/(?:index\.html|404\.html|style\.css|sw\.js|icon\.svg|(?:src|fonts|vendor)\/[\w.-]+\.(?:m?js|woff2))$/;
export function serve(port = 4402) {
  const server = createServer(async (req,res) => {
    const path = req.url.split('?')[0];
    const sitePath = path === '/' ? '/index.html' : path;
    try {
      if (!exposed.test(sitePath)) throw Error();
      const file = await readFile(new URL('..' + sitePath, import.meta.url));
      res.writeHead(200,{
        'Content-Type': types[sitePath.split('.').at(-1)],
        'Date': new Date().toUTCString(),
        'Cache-Control': 'no-store',
      });
      res.end(req.method === 'HEAD' ? undefined : file);
    } catch {
      res.writeHead(404, { 'Content-Type':'text/html' });
      res.end(await readFile(new URL('../404.html', import.meta.url)).catch(() => '404'));
    }
  });
  return server.listen(port,'127.0.0.1',() => {
    console.log('BlockGlow  http://127.0.0.1:' + server.address().port + '/');
  });
}
if (fileURLToPath(import.meta.url) === process.argv[1]) serve();
