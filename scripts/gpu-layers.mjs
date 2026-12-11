// Usage: see ../references/qa-and-measurement.md. Needs Chrome (set CHROME=path if not in /Applications) and Node 22+.
import { spawn } from "node:child_process";
const [,, base = "http://localhost:3100"] = process.argv;
const port = 9460 + Math.floor(Math.random() * 30);
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${(await import("node:os")).tmpdir()}/qa-mem-${Date.now()}`, "--no-first-run", "--enable-gpu", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 50; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = l.find((t) => t.type === "page"); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result ?? { error: d.error }); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
await send("Page.enable"); await send("Runtime.enable"); await send("Performance.enable"); await send("LayerTree.enable"); await send("DOM.enable"); await send("DOM.getDocument", { depth: -1 });
let layers = [];
ws.addEventListener("message", (m) => { const d = JSON.parse(m.data); if (d.method === "LayerTree.layerTreeDidChange" && d.params.layers) layers = d.params.layers; });
await send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 330.0.0.36.73 Android", platform: "Android" });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
await send("Page.navigate", { url: base + "/" }); await sleep(8000);
const probe = `(()=>{const v=[...document.querySelectorAll('video')].map(x=>({src:(x.currentSrc||'').split('/').pop(), rs:x.readyState, w:x.videoWidth, h:x.videoHeight, playing:!x.paused}));const c=[...document.querySelectorAll('canvas')].map(x=>({w:x.width,h:x.height, gl: !!(x.__gl), sec:(x.closest('section')||{}).id||x.closest('section')?.getAttribute('aria-labelledby')||'?'}));const wc=[...document.querySelectorAll('*')].filter(e=>{const w=getComputedStyle(e).willChange;return w&&w!=='auto'}).map(e=>{const r=e.getBoundingClientRect();return Math.round(r.width*r.height*9*4/1e6)});return {videos:v.filter(x=>x.rs>=2).length+'/'+v.length+' loaded', loaded:v.filter(x=>x.rs>=2).map(x=>x.src+' '+x.w+'x'+x.h+(x.playing?' PLAY':'')), canvasMB: Math.round(c.reduce((a,x)=>a+x.w*x.h*4,0)/1e6), canvases:c.map(x=>x.sec+' '+x.w+'x'+x.h), willChangeLayers: wc.length, willChangeMB: wc.reduce((a,b)=>a+b,0), heapMB: Math.round(performance.memory.usedJSHeapSize/1e6)}})()`;
const H = await ev("document.documentElement.scrollHeight");
for (const frac of [0.3, 0.85]) {
  // swipe there gradually so everything on the way loads like a real visit
  const target = Math.round(H * frac);
  while ((await ev("scrollY")) < target - 900) { await send("Input.synthesizeScrollGesture", { x: 195, y: 650, yDistance: -800, speed: 3000, gestureSourceType: "touch" }); await sleep(120); }
  await sleep(1500);
  await send("LayerTree.disable"); await send("LayerTree.enable"); await sleep(600);
  const layerMB = Math.round(layers.filter(l => l.drawsContent).reduce((a, l) => a + l.width * l.height * 9 * 4, 0) / 1e6);
  const r = await ev(probe);
  const big = layers.filter(l => l.drawsContent).sort((a, b) => b.width * b.height - a.width * a.height).slice(0, 7);
  const rows = [];
  for (const l of big) { const cr = await send("LayerTree.compositingReasons", { layerId: l.layerId }); let node = ""; if (l.backendNodeId) { const d = await send("DOM.describeNode", { backendNodeId: l.backendNodeId }); const n = d?.node; node = n ? n.nodeName + "." + ((n.attributes || []).join(" ").match(/class ([^ ]+( [^ ]+){0,3})/)?.[1] || "").slice(0, 60) : ""; } rows.push(`${l.width}x${l.height} ${node} [${(cr.compositingReasonIds || cr.compositingReasons || []).slice(0, 3).join(",")}]`); }
  console.log("   biggest:", rows.join("\n            "));
  console.log(`at ${Math.round(frac * 100)}%: heap ${r.heapMB}MB | GPU layers ~${layerMB}MB (${layers.filter(l=>l.drawsContent).length}) | will-change ${r.willChangeLayers} (~${r.willChangeMB}MB) | canvases ${r.canvasMB}MB [${r.canvases.join(", ")}] | videos ${r.videos}: ${r.loaded.join("; ")}`);
}
ws.close(); chrome.kill();
