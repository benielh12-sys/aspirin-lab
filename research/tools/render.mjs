// Renders the molecule pictures for the research site (run with the local server on :8940).
//   node research/tools/render.mjs
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, '..', 'img');
mkdirSync(OUT, { recursive: true });
const profile = join(tmpdir(), 'aspirin-render-profile');
rmSync(profile, { recursive: true, force: true });
const PORT = 9351;
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', `--remote-debugging-port=${PORT}`, '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.log('WATCHDOG'); chrome.kill('SIGKILL'); process.exit(1); }, 120000).unref();
let targets;
for (let i = 0; i < 120; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); if (targets.length) break; } catch {} await sleep(250); }
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') console.log('exception', m.params.exceptionDetails.exception?.description); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
await send('Runtime.enable');
await send('Page.navigate', { url: 'http://127.0.0.1:8940/research/tools/render.html' });
for (let i = 0; i < 60 && !(await evaluate('window.ready === true')); i++) await sleep(250);

const GROUPS = { acid: [7, 8, 9, 10], ester: [11, 12, 13, 14], ring: [1, 2, 3, 4, 5, 6] };
const jobs = [
  { file: 'aspirin-hero', name: 'aspirin', euler: [-0.35, 0.55, 0.08], size: 2000, hotspots: GROUPS },
  { file: 'aspirin-side', name: 'aspirin', euler: [0.9, -0.7, 0.5], size: 1400 },
  { file: 'aspirin-top', name: 'aspirin', euler: [-1.15, 0.25, -0.6], size: 1400 },
  { file: 'aspirin-arch', name: 'aspirin', euler: [0.42, -0.5, -0.32], size: 1600 },
  { file: 'salicylic', name: 'salicylic', euler: [-0.3, -0.5, 0.2], size: 1400 },
  { file: 'acetic', name: 'acetic', euler: [0.4, 0.9, 0.3], size: 1000 },
];
const meta = {};
for (const j of jobs) {
  const r = await evaluate(`renderOne(${JSON.stringify(j)})`);
  writeFileSync(join(OUT, `${j.file}.webp`), Buffer.from(r.url.split(',')[1], 'base64'));
  meta[j.file] = { w: r.w, h: r.h, spots: r.spots };
  console.log(j.file, r.w, r.h, JSON.stringify(r.spots));
}
writeFileSync(join(here, 'renders.json'), JSON.stringify(meta, null, 2));
ws.close(); chrome.kill(); process.exit(0);
