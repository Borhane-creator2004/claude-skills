// Usage: see ../references/qa-and-measurement.md. Needs Chrome (set CHROME=path if not in /Applications) and Node 22+.
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync, rmSync, readFileSync } from "node:fs";
const OUT = process.argv[2];
const BASE = process.argv[5] || "http://localhost:3100";
const AXE = readFileSync(`${process.cwd()}/node_modules/axe-core/axe.min.js`, "utf8") /* run from the project root, with axe-core installed (npm i -D axe-core) */;
const PAGES = (process.argv[3] || "/,/this-page-does-not-exist").split(",");
const SIZES = { desktop: [1440, 900, false], tablet: [820, 1180, true], phone: [390, 844, true] };
const reduce = process.argv[4] === "reduce";
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--remote-debugging-port=9335", `--user-data-dir=${OUT}/profile`, "--no-first-run", "--hide-scrollbars", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 50; i++) { try { const l = await (await fetch("http://127.0.0.1:9335/json/list")).json(); const p = l.find((t) => t.type === "page"); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); let sink = null;
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result ?? { error: d.error }); pending.delete(d.id); } if (sink && d.method) sink(d); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.value ?? r.exceptionDetails?.text; };
await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable"); await send("Log.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__perf={lcp:0,cls:0};new PerformanceObserver(l=>{for(const e of l.getEntries())window.__perf.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__perf.cls+=e.value}).observe({type:'layout-shift',buffered:true});` });
if (reduce) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
const report = {};
for (const path of PAGES) {
  for (const [sz, [W, H, mob]] of Object.entries(SIZES)) {
    const key = `${path} @${sz}`; const r = (report[key] = { errors: [], failed: [], bytes: 0 });
    sink = (d) => {
      if (d.method === "Runtime.exceptionThrown") r.errors.push("EXC " + (d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text).slice(0, 200));
      if (d.method === "Runtime.consoleAPICalled" && (d.params.type === "error" || d.params.type === "warning")) r.errors.push(d.params.type.toUpperCase() + " " + d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
      if (d.method === "Log.entryAdded" && d.params.entry.level === "error") r.errors.push("LOG " + d.params.entry.text.slice(0, 160) + " " + (d.params.entry.url || ""));
      if (d.method === "Network.responseReceived" && d.params.response.status >= 400) r.failed.push(d.params.response.status + " " + d.params.response.url);
      if (d.method === "Network.loadingFailed" && !d.params.canceled) r.failed.push("FAIL " + d.params.errorText);
      if (d.method === "Network.loadingFinished") r.bytes += d.params.encodedDataLength;
    };
    await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: mob });
    await send("Emulation.setTouchEmulationEnabled", { enabled: mob });
    await send("Page.navigate", { url: BASE + path });
    await sleep(6500);
    r.perf = await ev(`({lcp:Math.round(window.__perf.lcp), cls:+window.__perf.cls.toFixed(3)})`);
    r.kbAfterLoad = Math.round(r.bytes / 1024);
    const docH = await ev("document.documentElement.scrollHeight");
    const shots = 6;
    for (let i = 0; i < shots; i++) {
      const y = Math.round(((docH - H) * i) / (shots - 1));
      await ev(`window.scrollTo(0,${y})`); await sleep(1300);
      const o = await ev(`(()=>{const W=document.documentElement.clientWidth;const bad=[];if(document.documentElement.scrollWidth>W+1)bad.push('scrollWidth '+document.documentElement.scrollWidth);return bad})()`);
      if (o?.length) r.overflow = o;
      const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 60 });
      writeFileSync(`${OUT}/${path.replace(/\W+/g, "_") || "home"}_${sz}_${i}.jpg`, Buffer.from(shot.data, "base64"));
    }
    if (sz === "desktop") {
      await ev(`window.scrollTo(0,0)`); await sleep(500);
      await ev(AXE + ";0");
      r.axe = await ev(`axe.run(document,{resultTypes:['violations']}).then(x=>x.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,eg:v.nodes.slice(0,3).map(n=>n.target.join(' ')+' :: '+(n.failureSummary||'').split('\\n')[1])})))`);
      r.seo = await ev(`({title:document.title, desc:document.querySelector('meta[name=description]')?.content, canonical:document.querySelector('link[rel=canonical]')?.href, og:document.querySelector('meta[property="og:image"]')?.content, lang:document.documentElement.lang, h1:[...document.querySelectorAll('h1')].map(h=>h.textContent.trim().slice(0,60)), imgNoAlt:[...document.querySelectorAll('img:not([alt])')].length, robots:document.querySelector('meta[name=robots]')?.content})`);
      r.links = await ev(`Promise.all([...new Set([...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')))].filter(h=>h.startsWith('/')||h.startsWith('#')||h.startsWith(location.origin)).map(async h=>{ if(h.startsWith('#')) return [h, document.getElementById(h.slice(1))?'ok':'MISSING TARGET']; const u=new URL(h,location.href); let s; try{s=(await fetch(u.pathname,{method:'GET'})).status}catch(e){s='ERR'}; const hashOk = !u.hash || u.pathname!==location.pathname || !!document.getElementById(u.hash.slice(1)); return [h, s + (hashOk?'':' MISSING TARGET')]; }))`);
    }
  }
}
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log("done");
ws.close(); chrome.kill();
