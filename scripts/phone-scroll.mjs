// Usage: see ../references/qa-and-measurement.md. Needs Chrome (set CHROME=path if not in /Applications) and Node 22+.
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
const [,, OUT, base = "http://localhost:3100"] = process.argv;
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const port = 9400 + Math.floor(Math.random() * 50);
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${(await import("node:os")).tmpdir()}/qa-mob-${Date.now()}`, "--no-first-run", "--enable-gpu", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 50; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = l.find((t) => t.type === "page"); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errs = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result ?? { error: d.error }); pending.delete(d.id); }
  if (d.method === "Runtime.exceptionThrown") errs.push("EXC " + (d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text).slice(0, 220));
  if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errs.push("ERR " + d.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 220));
  if (d.method === "Log.entryAdded" && d.params.entry.level === "error") errs.push("LOG " + d.params.entry.text.slice(0, 160) + " " + (d.params.entry.url || "")); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable");
const UA = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 330.0.0.36.73 Android";
await send("Emulation.setUserAgentOverride", { userAgent: UA, platform: "Android" });
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
await send("Emulation.setEmitTouchEventsForMouse", { enabled: true, configuration: "mobile" });
await send("Page.navigate", { url: base + "/" }); await sleep(9000);
const H = await ev("document.documentElement.scrollHeight");
console.log("page height", H, "tier", await ev("document.documentElement.dataset.tier || ''"));
// 1) toolbar resize test: at several points, record chapter pin tops, shrink height 844->760, record again
const pins = `[...document.querySelectorAll('[style*="margin-top"] > div')].map(p=>Math.round(p.getBoundingClientRect().top))`;
const jumps = [];
for (const frac of [0.12, 0.25, 0.4, 0.55]) {
  await ev(`window.scrollTo(0, ${Math.round(H * frac)})`); await sleep(1200);
  const a = await ev(pins);
  await send("Emulation.setVisibleSize", { width: 390, height: 760 }).catch(()=>{}); await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 760, deviceScaleFactor: 3, mobile: true, screenHeight: 844, screenWidth: 390 }); await sleep(900);
  const b = await ev(pins);
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true }); await sleep(900);
  const moved = a.map((v, i) => Math.abs(v - b[i])).filter((d) => d > 2);
  jumps.push(`${Math.round(frac * 100)}%: ${moved.length} chapters moved (max ${moved.length ? Math.max(...moved) : 0}px)`);
}
console.log("toolbar resize:", jumps.join(" | "));
// 2) touch swipes through the page with a 4x CPU, measuring frames
await ev(`window.scrollTo(0,0)`); await sleep(1500);
await send("Emulation.setCPUThrottlingRate", { rate: 4 });
await ev(`(()=>{window.__f=[];let l=performance.now();const t=(n)=>{window.__f.push(n-l);l=n;window.__raf=requestAnimationFrame(t)};window.__raf=requestAnimationFrame(t)})()`);
let shot = 0; const t0 = Date.now();
for (let i = 0; i < 26; i++) {
  await send("Input.synthesizeScrollGesture", { x: 195, y: 600, yDistance: -650, speed: 1400, gestureSourceType: "touch", preventFling: false });
  await sleep(250);
  if (i % 3 === 0) { const s = await send("Page.captureScreenshot", { format: "jpeg", quality: 55 }); writeFileSync(`${OUT}/s${String(shot++).padStart(2, "0")}.jpg`, Buffer.from(s.data, "base64")); }
}
await send("Emulation.setCPUThrottlingRate", { rate: 1 });
const fr = await ev(`(()=>{cancelAnimationFrame(window.__raf);const f=window.__f.slice(1).sort((a,b)=>a-b);const n=f.length;return {n, med:+f[n>>1].toFixed(1), p90:+f[Math.floor(n*.9)].toFixed(1), over50:f.filter(x=>x>50).length, over100:f.filter(x=>x>100).length}})()`);
console.log("touch scroll (4x CPU):", JSON.stringify(fr), "reached y", await ev("Math.round(scrollY)"), "of", H, "in", Math.round((Date.now() - t0) / 1000), "s");
console.log("errors:", [...new Set(errs)].slice(0, 10).join("\n  ") || "none");
ws.close(); chrome.kill();
