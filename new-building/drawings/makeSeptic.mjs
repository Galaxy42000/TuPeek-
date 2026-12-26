// Writes septic-mound-location.pdf, three letter-size sheets on the proposed sand mound for the
// township: node drawings/makeSeptic.mjs [folder for page pictures]. Needs Playwright.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, normalize } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url)), TYPES = { '.js': 'text/javascript', '.json': 'application/json' };
const page0 = `<!DOCTYPE html><meta charset="utf-8"><title>Proposed sand mound septic system, 3088 Delps Road</title><style>@page{size:11in 8.5in;margin:0}body{margin:0}svg{display:block;width:11in;height:8.5in;break-after:page}svg:last-child{break-after:auto}</style>
<script type="importmap">{"imports":{"three":"/vendor/three/three.module.min.js","three/addons/":"/vendor/three/addons/"}}</script><body></body>
<script type="module">import { pages } from '/drawings/septicPrint.js'; document.body.innerHTML = pages().join(''); document.body.className = 'ready';</script>`;
const server = createServer(async (q, r) => {
  const path = normalize(decodeURIComponent(q.url.split('?')[0]));
  if (path === '/') return r.setHeader('content-type', 'text/html'), r.end(page0);
  try { const f = await readFile(root + path); r.setHeader('content-type', TYPES[extname(path)] ?? 'application/octet-stream'); r.end(f); } catch { r.statusCode = 404; r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((go) => server.once('listening', go));
const { chromium } = createRequire(import.meta.url)('playwright'), browser = await chromium.launch(), p = await browser.newPage({ viewport: { width: 1056, height: 816 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => console.error(e.message));
p.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.location().url) && console.error(m.text()));
await p.goto(`http://127.0.0.1:${server.address().port}/`);
await p.waitForSelector('body.ready', { timeout: 30000 });
await p.pdf({ path: fileURLToPath(new URL('./septic-mound-location.pdf', import.meta.url)), preferCSSPageSize: true, printBackground: true });
if (process.argv[2]) for (const [i, s] of (await p.$$('svg')).entries()) await s.screenshot({ path: `${process.argv[2]}/septic-${i + 1}.png` });
await browser.close();
server.close();
