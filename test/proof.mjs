import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

const probe = `<!doctype html><link rel="icon" href="data:,"><body><script type="module">
import { calibrate, tickAt } from '/clock.js';
const RealDate = Date;
window.prepare = async (skew, stagger) => {
  window.Date = class extends RealDate {
    constructor(...args) { args.length ? super(...args) : super(RealDate.now() + skew); }
    static now() { return RealDate.now() + skew; }
  };
  await new Promise(r => setTimeout(r, stagger));
  const clock = await calibrate();
  if (!clock) throw Error("No rollover");
  window.measure = goal => new Promise(resolve => {
    const edges = [];
    let previous;
    function paint() {
      const time = clock.now();
      const tick = tickAt(time);
      const colour = tick % 2 ? 'tomato' : 'black';
      if (colour !== previous) {
        document.body.style.backgroundColor = colour;
        if (tick >= goal) edges.push({ tick, colour: getComputedStyle(document.body).backgroundColor,
          real: RealDate.now(), corrected: time, skew: Date.now() - RealDate.now() });
        previous = colour;
      }
      if (edges.length === 3) resolve(edges);
      else requestAnimationFrame(paint);
    }
    paint();
  });
};
</script>`;

export async function prove(pages) {
  const source = await readFile(new URL('../src/clock.js', import.meta.url));
  let drift, seen;
  const server = createServer(async (req, res) => {
    if (req.url === '/clock.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript' });
      return res.end(source);
    }
    if (req.method === 'HEAD') {
      seen.add(req.url);
      const i = seen.size;
      await delay((i * 13) % 11 + 2);
      res.setHeader('Date', new Date(Date.now() + drift).toUTCString());
      // Intentionally cacheable. Every reading should still reach this server.
      res.setHeader('Cache-Control', 'public,max-age=3600');
      await delay((i * 29) % 17 + 2);
      return res.end();
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(probe);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const url = 'http://127.0.0.1:' + server.address().port;
    for (const [skewA, skewB, serverSkew, stagger] of [
      [0, 3000, -3343, 57], [3000, 0, 2321, 239],
      [-1357, 1643, 3678, 419], [1176, -1824, -2546, 145],
    ]) {
      drift = serverSkew;
      seen = new Set();
      await Promise.all(pages.map(p => p.go(url)));
      await Promise.all(pages.map((p,i) => p.run(`prepare(${i ? skewB : skewA},${i ? stagger : 0})`)));
      assert.ok(seen.size >= 20 && seen.size <= 24, 'fresh HEAD probes required');
      const goal = Math.ceil((Date.now() + drift + 300) / 500);
      const edges = await Promise.all(pages.map(p => p.run(`measure(${goal})`)));
      const stats = { skew: skewB - skewA, drift, requests: seen.size, edgeGap: 0, error: 0, clockGap: 0 };
      for (let i = 0; i < 3; ++i) {
        const [a,b] = edges.map(trace => trace[i]);
        assert.equal(a.tick, goal + i);
        assert.equal(b.tick, a.tick);
        assert.equal(a.colour, b.colour);
        if (i) assert.notEqual(a.colour, edges[0][i-1].colour);
        assert.ok(Math.abs(b.skew - a.skew - stats.skew) <= 5);
        for (const sample of [a,b]) {
          stats.error = Math.max(stats.error, Math.abs(sample.real + drift - sample.corrected));
          assert.ok(Math.abs(sample.real + drift - sample.tick * 500) <= 200);
        }
        stats.edgeGap = Math.max(stats.edgeGap, Math.abs(a.real - b.real));
        stats.clockGap = Math.max(stats.clockGap, Math.abs((a.corrected - a.real) - (b.corrected - b.real)));
      }
      console.log(JSON.stringify(stats));
      assert.ok(stats.error <= 200 && stats.edgeGap <= 200 && stats.clockGap <= 200);
    }
  } finally {
    server.close();
    server.closeAllConnections();
  }
}
