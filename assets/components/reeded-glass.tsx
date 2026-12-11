"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { getTier } from "@/lib/quality";

/**
 * Reeded (fluted) glass over a live film: the identity's poster glass, as a
 * real-time prism. One full-screen fragment shader samples the hero's own
 * <video> element, mapped exactly where that element sits on screen (its
 * object-fit: cover crop and any transforms), so wherever the glass is clear
 * it matches the page underneath pixel for pixel.
 *
 * The pane:
 * - flutes are cylindrical lenses: each compresses the strip of film behind
 *   it (harder toward its sides) and darkens toward its sides;
 * - every flute is also a prism: the film is split across seven wavelengths
 *   (a true spectrum, not three channels), spreading toward the flute's
 *   edges, scaled by `prism`;
 * - a soft diagonal light rakes across the glass (the cursor steers it, and
 *   it drifts on its own); where it meets the flute edges they catch
 *   spectral sparkles, and a white highlight rides each flute;
 * - it rises from the bottom with a thick prismatic bevel on its top edge,
 *   and leaves by sliding off to the left (the flutes travel with it);
 * - every flute is a little different (strength, light, tint), and the
 *   seams between them are fine grooves with a hairline of light;
 * - one bright sweep of light can pass across it (`sweep`);
 * - a fast scroll ripples the glass; a fine grain sits in it;
 * - weaker devices get fewer wavelengths and plain pixel density.
 * State is read every frame from `state`.
 */
export type ReededState = {
  /** A single pass of light across the glass, -0.5..1.5 (-1 = none). */
  sweep: number;
  /** 0..1: how much of the screen the pane covers, from the bottom. */
  rise: number;
  /** Flutes across the screen width. */
  count: number;
  /** Flute axis angle in radians (0 = vertical flutes; PI/4 = the cut). */
  angle: number;
  /** 0..1: refraction strength (0 = clear glass). */
  amt: number;
  /** Prism strength: how far each flute spreads the spectrum (1 = base). */
  prism: number;
  /** 0..1: the pane sliding off to the left. */
  exit: number;
};

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uRes;      // css px
uniform vec4 uRect;     // video element rect, css px (x, y, w, h), y down
uniform vec2 uVid;      // video intrinsic size
uniform float uRise, uCount, uAngle, uAmt, uPrism, uPhase, uReady, uExit, uVel, uTime, uSweep, uSamples;
uniform vec2 uPointer;  // -0.5..0.5

vec2 videoUV(vec2 p) {
  vec2 q = (p - uRect.xy) / uRect.zw;
  float ea = uRect.z / uRect.w;
  float va = uVid.x / uVid.y;
  vec2 s = vec2(1.0);
  if (ea > va) s.y = va / ea; else s.x = ea / va;
  q = (q - 0.5) * s + 0.5;
  return vec2(q.x, 1.0 - q.y);
}

vec3 film(vec2 p) { return texture2D(uTex, videoUV(p)).rgb; }

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

// A smooth visible spectrum, red (t = 0) to violet (t = 1).
vec3 spectrum(float t) {
  vec3 c = clamp(vec3(1.5 - abs(4.0 * t - 1.0), 1.5 - abs(4.0 * t - 2.0), 1.5 - abs(4.0 * t - 3.0)), 0.0, 1.0);
  return c * c * (3.0 - 2.0 * c);
}

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  float topEdge = uRes.y * (1.0 - uRise);
  float ox = -uExit * (uRes.x + 60.0);        // the pane's slide to the left
  float rightEdge = uRes.x + ox;
  if (uReady < 0.5 || p.y < topEdge || p.x > rightEdge) { gl_FragColor = vec4(0.0); return; }

  vec2 pl = p - vec2(ox, 0.0);                 // pane-local: the flutes travel with it

  // Flutes: cylindrical lenses across "dir", turning about the screen's
  // centre (so the cut reads as a calm rotation, not a sweep from a corner).
  vec2 dir = vec2(cos(uAngle), sin(uAngle));
  float w = uRes.x / uCount;
  float s = dot(pl - uRes * 0.5, dir) / w + uPhase;
  float f = fract(s) - 0.5;
  float x = 2.0 * f;                            // -1..1 across a flute
  float ax = abs(x);
  // Real reeded glass is never perfect: each flute bends a little more or
  // less, catches a little more or less light, has its own faint tint.
  float id = floor(s);
  float r1 = hash(vec2(id, 7.13));
  float r2 = hash(vec2(id, 3.71));
  float ripple = 1.0 + clamp(abs(uVel), 0.0, 1.0) * 0.15 * sin(s * 3.1416 + uTime * 3.0);
  float k = uAmt * ripple * (0.84 + 0.32 * r1);

  // Refraction: a cylinder compresses toward its sides.
  vec2 off = -dir * w * 0.5 * k * x * (0.55 + 0.45 * x * x);
  float dt = p.y - topEdge;
  float bevelT = uRise < 0.999 ? exp(-dt * 0.12) : 0.0;
  off.y -= 14.0 * bevelT;                       // the thick top bevel
  float dr = rightEdge - p.x;
  float bevelR = uExit > 0.001 ? exp(-dr * 0.12) : 0.0;
  off.x += 14.0 * bevelR;                       // the trailing bevel

  // The prism: seven wavelengths, spread toward the flute's edges (and hard
  // along the bevels), recombined with spectral weights.
  float disp = k * uPrism * w * (0.07 + 0.22 * ax * ax) + 9.0 * (bevelT + bevelR);
  vec3 acc = vec3(0.0);
  vec3 wsum = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    if (float(i) >= uSamples) break;
    float t = float(i) / max(uSamples - 1.0, 1.0);
    vec3 wc = spectrum(t);
    acc += film(p + off + dir * (t - 0.5) * disp * sign(x + 1e-4)) * wc;
    wsum += wc;
  }
  vec3 col = acc / wsum;

  // The raking light: a soft diagonal band the cursor steers, drifting.
  vec2 ld = normalize(vec2(1.0, -0.55));
  float lp = dot(p / uRes.x, ld);
  float lc = 0.18 + uPointer.x * 0.9 + 0.12 * sin(uTime * 0.23);
  float light = exp(-pow((lp - lc) * 3.2, 2.0));
  // The sweep: one bright pass of light across the glass at the cut.
  if (uSweep > -0.9) light = max(light, 1.25 * exp(-pow((lp - uSweep) * 5.5, 2.0)));

  // Shading, the white highlight riding each flute, the edge sparkles.
  float shade = 1.0 - k * 0.45 * ax * ax * ax;
  float hl = -0.28 + uPointer.x * 0.55;
  float spec = k * (0.10 + 0.16 * light) * (0.7 + 0.6 * r2) * exp(-pow((x - hl) * 4.0, 2.0));
  float edge = smoothstep(0.84, 1.0, ax);
  vec3 sparkle = spectrum(fract(s * 0.37 + x * 0.25 + uTime * 0.04)) * edge * k * uPrism * (0.06 + 0.6 * light);
  // The light's sheen on the glass itself, brighter on each flute's crest.
  float sheen = light * k * (0.05 + 0.07 * (1.0 - ax));
  col = col * shade * (1.0 + (r2 - 0.5) * 0.07) + spec + sparkle + edge * k * 0.12 + sheen;
  // The seam between flutes: a fine dark groove with a hairline of light
  // beside it, drawn in pixels so it stays crisp at any flute width.
  float db = min(fract(s), 1.0 - fract(s)) * w;
  col *= 1.0 - k * 0.38 * exp(-db * 0.85);
  col += k * (0.16 + 0.3 * light) * exp(-pow((db - 1.8) * 0.95, 2.0));
  // A fine grain in the glass.
  col += (hash(p + fract(uTime) * 61.0) - 0.5) * 0.035 * k;

  // The pane's edges: bright prismatic bevels with a soft shade inside.
  if (uRise < 0.999) {
    col += 0.65 * exp(-dt * 0.9) + spectrum(clamp(dt / 18.0, 0.0, 1.0)) * 0.22 * exp(-dt * 0.12) + 0.12 * exp(-dt * 0.08);
    col *= 1.0 - 0.18 * exp(-dt * 0.025);
  }
  if (uExit > 0.001) {
    col += 0.65 * exp(-dr * 0.9) + spectrum(clamp(dr / 18.0, 0.0, 1.0)) * 0.22 * exp(-dr * 0.12) + 0.12 * exp(-dr * 0.08);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

export function ReededGlass({
  videoSelector,
  state,
  className,
}: {
  videoSelector: string;
  state: React.RefObject<ReededState>;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: false, powerPreference: "high-performance" });
    } catch {
      return; // no WebGL: the film and the type carry the slide alone
    }
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const uniforms = {
      uTex: { value: null as THREE.Texture | null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
      uVid: { value: new THREE.Vector2(16, 9) },
      uRise: { value: 0 },
      uCount: { value: 18 },
      uAngle: { value: 0 },
      uAmt: { value: 1 },
      uPhase: { value: 0 },
      uReady: { value: 0 },
      uPrism: { value: 1 },
      uSweep: { value: -1 },
      uSamples: { value: 7 },
      uExit: { value: 0 },
      uVel: { value: 0 },
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthTest: false });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    scene.add(quad);

    let video: HTMLVideoElement | null = null;
    let tex: THREE.VideoTexture | null = null;
    const bind = () => {
      const v = document.querySelector<HTMLVideoElement>(videoSelector);
      if (!v || v === video) return;
      video = v;
      tex?.dispose();
      tex = new THREE.VideoTexture(v);
      tex.colorSpace = THREE.NoColorSpace; // pass the film's pixels straight through
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      uniforms.uTex.value = tex;
    };

    // The cursor slides the flutes and moves the highlight; the glass also
    // drifts on its own; a fast scroll ripples it.
    let px = 0;
    let py = 0;
    let phase = 0;
    let hx = 0;
    let vel = 0;
    // The scroll position comes from the scroll event, never read inside the
    // frame: reading window.scrollY after other animations have changed
    // styles forced a full layout on every frame (the main cost of the
    // slides after this one, even while the glass was idle).
    let scrollY = window.scrollY;
    const onScroll = () => (scrollY = window.scrollY);
    window.addEventListener("scroll", onScroll, { passive: true });
    let lastY = scrollY;
    const onMove = (e: PointerEvent) => {
      px = e.clientX / window.innerWidth - 0.5;
      py = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "10% 0px" });
    io.observe(canvas);

    let raf = 0;
    let last = performance.now();
    let shown = false;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const st = state.current;
      const y = scrollY;
      const v = (y - lastY) / Math.max(dt, 1 / 240);
      lastY = y;
      vel += (Math.max(-1, Math.min(1, v / 2500)) - vel) * Math.min(1, dt * 4);
      if (!visible || !st || st.rise <= 0.0005 || st.exit >= 0.999) {
        if (shown) {
          renderer.clear();
          shown = false;
          // Off the compositor entirely while there is nothing to show: an
          // empty full-screen canvas still cost every frame under the slides
          // that cover it.
          canvas.style.visibility = "hidden";
        }
        return;
      }
      if (!shown) canvas.style.visibility = "";
      bind();
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = getTier() === "low" ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
      }
      uniforms.uRes.value.set(w, h);
      if (video) {
        const r = video.getBoundingClientRect();
        const c = canvas.getBoundingClientRect();
        uniforms.uRect.value.set(r.left - c.left, r.top - c.top, r.width, r.height);
        if (video.videoWidth) uniforms.uVid.value.set(video.videoWidth, video.videoHeight);
        uniforms.uReady.value = video.readyState >= 2 ? 1 : 0;
      }
      phase += (px * 0.9 + vel * 0.6 - phase) * Math.min(1, dt * 2.5);
      hx += (px - hx) * Math.min(1, dt * 3);
      uniforms.uPhase.value = phase + now * 0.000035;
      uniforms.uPointer.value.set(hx, py);
      uniforms.uVel.value = vel;
      uniforms.uTime.value = now / 1000;
      uniforms.uRise.value = st.rise;
      uniforms.uCount.value = st.count;
      uniforms.uAngle.value = st.angle;
      uniforms.uAmt.value = st.amt;
      uniforms.uPrism.value = st.prism;
      uniforms.uSweep.value = st.sweep;
      // Weaker devices: fewer wavelengths, plain pixel density.
      const low = getTier() === "low";
      uniforms.uSamples.value = low ? 3 : 7;
      uniforms.uExit.value = st.exit;
      renderer.render(scene, camera);
      shown = true;
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      tex?.dispose();
      mat.dispose();
      quad.geometry.dispose();
      renderer.dispose();
    };
  }, [videoSelector, state]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
