// Usage: see ../references/qa-and-measurement.md. Needs Chrome (set CHROME=path if not in /Applications) and Node 22+.
import { spawn } from "node:child_process";
const [,, url = "http://localhost:3100/", label = "run", ua = "iphone", w = "390", h = "844"] = process.argv;
const port = 9500 + Math.floor(Math.random() * 40);
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${(await import("node:os")).tmpdir()}/qa-fl-${Date.now()}`, "--no-first-run", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 50; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = l.find((t) => t.type === "page"); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const reqs = new Map(); let t0 = 0;
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result ?? { error: d.error }); pending.delete(d.id); }
  if (d.method === "Network.requestWillBeSent") { if (!t0) t0 = d.params.timestamp; reqs.set(d.params.requestId, { url: d.params.request.url, start: d.params.timestamp, type: d.params.type, prio: d.params.request.initialPriority }); }
  if (d.method === "Network.loadingFinished") { const q = reqs.get(d.params.requestId); if (q) { q.kb = d.params.encodedDataLength / 1024; q.end = d.params.timestamp; } } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
await send("Page.enable"); await send("Network.enable"); await send("Runtime.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (4 * 1024 * 1024) / 8, uploadThroughput: (1 * 1024 * 1024) / 8 }); // ~4 Mbps, 150 ms RTT
await send("Emulation.setCPUThrottlingRate", { rate: 4 });
if (ua === "iphone") await send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 330.0.0.36.73" });
await send("Emulation.setDeviceMetricsOverride", { width: +w, height: +h, deviceScaleFactor: +w < 800 ? 3 : 2, mobile: +w < 800 });
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__m={};new PerformanceObserver(l=>{for(const e of l.getEntries()){if(e.name==='first-contentful-paint')window.__m.fcp=Math.round(e.startTime)}}).observe({type:'paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())window.__m.lcp=Math.round(e.startTime)}).observe({type:'largest-contentful-paint',buffered:true});const __iv=setInterval(()=>{if(document.documentElement&&document.documentElement.dataset.intro==='done'){window.__m.introDone=Math.round(performance.now());clearInterval(__iv)}},25);` });
const start = Date.now();
await send("Page.navigate", { url });
// wait until the preloader layer disappears, or 25 s
let gone = null;
for (let i = 0; i < 250; i++) { await sleep(100); const g = await ev(`!document.querySelector('.preloader')`).catch(() => false); if (g && i > 5 && gone === null) { gone = Date.now() - start; } if (gone !== null && i * 100 > gone + 1500) break; }
await sleep(1500);
const m = await ev(`({...window.__m, domContentLoaded: Math.round(performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd||0), load: Math.round(performance.getEntriesByType('navigation')[0]?.loadEventEnd||0), ttfb: Math.round(performance.getEntriesByType('navigation')[0]?.responseStart||0), introAttr: document.documentElement.dataset.intro||null})`);
console.log(label, JSON.stringify({ ...m, preloaderGoneAt: gone }));
const list = [...reqs.values()].filter((q) => q.end);
const byType = {}; for (const q of list) { byType[q.type] = (byType[q.type] || 0) + q.kb; }
console.log("  bytes by type (KB):", JSON.stringify(Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, Math.round(v)]))));
console.log("  biggest:"); for (const q of list.sort((a, b) => b.kb - a.kb).slice(0, 12)) console.log("   ", String(Math.round(q.kb)).padStart(5), "KB", "start", String(Math.round((q.start - t0) * 1000)).padStart(5), "ms end", String(Math.round((q.end - t0) * 1000)).padStart(5), "ms", q.prio, q.url.replace(/https?:\/\/[^/]+/, "").slice(0, 70));
ws.close(); chrome.kill();
