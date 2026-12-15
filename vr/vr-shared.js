// vr-shared.js — Shared Meta Quest 3 WebXR engine for ClimateForest /vr/ views.
// Zero external dependencies beyond Three.js (resolved via page importmap).
// Provides:
//   - WebXR session lifecycle (immersive-vr + optional immersive-ar passthrough)
//   - Fixed Foveated Rendering (gl.xr.setFoveation) & local-floor reference space
//   - Quest Touch Plus controller models, laser pointers, & normalized gamepad reader
//   - Parabolic terrain teleport arc + smooth head-directed walk + snap/smooth turn
//   - Comfort vignette shader overlay
//   - Interactive 3D Canvas Tablet (VRPanel) with laser hover, clicks & slider dragging
//   - 3D stereo billboard signs (createBillboardMesh) replacing DOM overlays in VR

import * as THREE from "three";

export const QUEST_UA_RE = /OculusBrowser|Quest|VR/i;

export async function checkXRSupport() {
  if (typeof navigator === "undefined" || !navigator.xr) {
    return { vr: false, ar: false };
  }
  let vr = false, ar = false;
  try { vr = await navigator.xr.isSessionSupported("immersive-vr"); } catch {}
  try { ar = await navigator.xr.isSessionSupported("immersive-ar"); } catch {}
  return { vr, ar };
}

// Create a WebGLRenderer whose underlying WebGL2 context is explicitly created
// with xrCompatible: true (Three.js r160's WebGLRenderer constructor ignores
// xrCompatible in its options object, forcing a late makeXRCompatible() switch
// that can drop the WebGL context on Quest 3).
export function createXRRenderer(canvas, { antialias = false } = {}) {
  const attrs = {
    alpha: true,
    depth: true,
    stencil: false,
    antialias,
    powerPreference: "high-performance",
    xrCompatible: true,
  };
  const ctx = canvas.getContext("webgl2", attrs) || canvas.getContext("webgl", attrs);
  const renderer = new THREE.WebGLRenderer({ canvas, context: ctx || undefined, antialias });
  renderer.xr.enabled = true;
  return renderer;
}

export async function startXRSession(gl, { mode = "immersive-vr", foveation = 0.0, beforeSetSession, onStart, onEnd, onError } = {}) {
  try {
    if (!navigator.xr) throw new Error("WebXR is not available in this browser");
    const supported = await navigator.xr.isSessionSupported(mode);
    if (!supported) throw new Error(`${mode} is not supported on this device`);
    const optionalFeatures = ["local-floor", "bounded-floor"];
    if (mode === "immersive-ar") optionalFeatures.push("dom-overlay");
    // Request XR session directly inside the click gesture (canvas already created with xrCompatible: true)
    const session = await navigator.xr.requestSession(mode, { optionalFeatures });
    gl.xr.enabled = true;
    gl.xr.setReferenceSpaceType("local-floor");
    const handleEnd = () => {
      session.removeEventListener("end", handleEnd);
      if (onEnd) onEnd();
    };
    session.addEventListener("end", handleEnd);
    if (beforeSetSession) beforeSetSession(session, mode);
    await gl.xr.setSession(session);
    if (typeof gl.xr.setFoveation === "function") {
      try { gl.xr.setFoveation(foveation); } catch {}
    }
    if (onStart) onStart(session, mode);
    return session;
  } catch (err) {
    if (onError) onError(err);
    throw err;
  }
}

// Edge-detection helper so controller buttons & snap-turn flicks trigger once per press
export function createEdgeTracker() {
  const prev = new Map();
  return {
    pressed(key, current) {
      const was = !!prev.get(key);
      prev.set(key, !!current);
      return !!current && !was;
    },
    released(key, current) {
      const was = !!prev.get(key);
      prev.set(key, !!current);
      return !current && was;
    },
    reset() { prev.clear(); },
  };
}

// Read left & right Quest Touch Plus gamepad states cleanly regardless of pairing order
export function readQuestInput(session, deadzone = 0.18) {
  const empty = () => ({
    present: false, sx: 0, sy: 0,
    trigger: false, triggerVal: 0,
    grip: false, gripVal: 0,
    stickBtn: false,
    btnPrimary: false,   // A (right) / X (left)
    btnSecondary: false, // B (right) / Y (left)
    src: null,
  });
  const out = { left: empty(), right: empty() };
  if (!session || !session.inputSources) return out;
  const dz = (v) => (Math.abs(v) < deadzone ? 0 : (v - Math.sign(v) * deadzone) / (1 - deadzone));

  for (const src of session.inputSources) {
    const hand = src.handedness === "left" ? "left" : src.handedness === "right" ? "right" : null;
    if (!hand || !src.gamepad) continue;
    const gp = src.gamepad;
    const ax = gp.axes || [];
    const bt = gp.buttons || [];
    // xr-standard mapping: axes[2], axes[3] = thumbstick (fallback to 0, 1 on emulators)
    const rawX = ax.length >= 4 ? ax[2] : (ax[0] || 0);
    const rawY = ax.length >= 4 ? ax[3] : (ax[1] || 0);
    const bVal = (i) => (bt[i] ? (typeof bt[i].value === "number" ? bt[i].value : (bt[i].pressed ? 1 : 0)) : 0);
    const bOn = (i) => !!(bt[i] && (bt[i].pressed || bt[i].value > 0.55));
    out[hand] = {
      present: true,
      sx: dz(rawX),
      sy: dz(rawY),
      trigger: bOn(0),
      triggerVal: bVal(0),
      grip: bOn(1),
      gripVal: bVal(1),
      stickBtn: bOn(3),
      btnPrimary: bOn(4),
      btnSecondary: bOn(5),
      src,
    };
  }
  return out;
}

// Stylized Quest Touch Plus controller mesh (lightweight, crisp in stereo)
export function buildControllerGripVisual(hand = "right") {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.45, metalness: 0.25 });
  const accentColor = hand === "right" ? "#38bdf8" : "#4ade80";
  const ringMat = new THREE.MeshStandardMaterial({
    color: accentColor, emissive: accentColor, emissiveIntensity: 0.45, roughness: 0.3,
  });

  // Ergonomic angled handle
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.014, 0.11, 12), bodyMat);
  handle.rotation.x = Math.PI * 0.36;
  handle.position.set(0, -0.028, 0.036);
  group.add(handle);

  // Faceplate disc (Quest 3 ringless Touch Plus profile)
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.016, 16), bodyMat);
  face.rotation.x = Math.PI * 0.12;
  face.position.set(0, 0.008, -0.008);
  group.add(face);

  // Subtle glowing status rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0025, 8, 24), ringMat);
  rim.rotation.x = Math.PI * 0.62;
  rim.position.set(0, 0.016, -0.009);
  group.add(rim);

  return group;
}

// Controller laser ray + glowing tip dot
export function buildLaserVisual(color = "#38bdf8", defaultLen = 6) {
  const group = new THREE.Group();
  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -1),
  ]);
  const lineMat = new THREE.LineBasicMaterial({
    color, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false,
  });
  const line = new THREE.Line(lineGeo, lineMat);
  line.scale.z = defaultLen;
  line.renderOrder = 980;
  group.add(line);

  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.009, 10, 8),
    new THREE.MeshBasicMaterial({ color: "#ffffff", depthTest: false, depthWrite: false })
  );
  dot.visible = false;
  dot.renderOrder = 981;
  group.add(dot);

  return {
    group,
    line,
    dot,
    setHit(dist, activeColor) {
      const d = Math.max(0.05, Math.min(450, dist));
      line.scale.z = d;
      dot.position.set(0, 0, -d);
      dot.visible = true;
      if (activeColor) lineMat.color.set(activeColor);
    },
    setIdle(len = defaultLen, idleColor = color) {
      line.scale.z = len;
      dot.visible = false;
      lineMat.color.set(idleColor);
    },
  };
}

// Parabolic teleport arc + glowing ground target ring
export function buildTeleportVisuals(segments = 28) {
  const group = new THREE.Group();
  group.visible = false;

  const positions = new Float32Array((segments + 1) * 3);
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const arcMat = new THREE.LineBasicMaterial({
    color: "#4ade80", transparent: true, opacity: 0.92, depthWrite: false,
  });
  const arcLine = new THREE.Line(arcGeo, arcMat);
  arcLine.frustumCulled = false;
  group.add(arcLine);

  const ringGroup = new THREE.Group();
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.36, 32),
    new THREE.MeshBasicMaterial({ color: "#4ade80", side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false })
  );
  outerRing.rotation.x = -Math.PI / 2;
  const innerDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 24),
    new THREE.MeshBasicMaterial({ color: "#22c55e", side: THREE.DoubleSide, transparent: true, opacity: 0.28, depthWrite: false })
  );
  innerDisc.rotation.x = -Math.PI / 2;
  ringGroup.add(outerRing, innerDisc);
  group.add(ringGroup);

  const tmpOrigin = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();

  return {
    group,
    // Trace parabolic trajectory from controllerWorld into groundSamplerMeters(x, z) -> yMeters | null
    update(controllerObj, groundMetersFn, speed = 13.5, gravity = -11.5) {
      controllerObj.getWorldPosition(tmpOrigin);
      controllerObj.getWorldQuaternion(tmpQuat);
      tmpDir.set(0, 0, -1).applyQuaternion(tmpQuat).normalize();

      const vx = tmpDir.x * speed;
      const vy = tmpDir.y * speed;
      const vz = tmpDir.z * speed;

      const posAttr = arcGeo.attributes.position;
      let hit = null;
      const maxT = 2.4;
      let lastX = tmpOrigin.x, lastY = tmpOrigin.y, lastZ = tmpOrigin.z;

      for (let i = 0; i <= segments; i++) {
        const t = (i / segments) * maxT;
        if (hit) {
          posAttr.setXYZ(i, hit.x, hit.y + 0.04, hit.z);
          continue;
        }
        const x = tmpOrigin.x + vx * t;
        const y = tmpOrigin.y + vy * t + 0.5 * gravity * t * t;
        const z = tmpOrigin.z + vz * t;
        const gh = groundMetersFn ? groundMetersFn(x, z) : null;
        if (i > 0 && gh !== null && y <= gh + 0.02) {
          // Binary refine intersection along segment
          let lo = ((i - 1) / segments) * maxT, hi = t;
          for (let it = 0; it < 5; it++) {
            const mid = (lo + hi) * 0.5;
            const mx = tmpOrigin.x + vx * mid;
            const my = tmpOrigin.y + vy * mid + 0.5 * gravity * mid * mid;
            const mz = tmpOrigin.z + vz * mid;
            const mgh = groundMetersFn(mx, mz);
            if (mgh !== null && my <= mgh + 0.02) hi = mid; else lo = mid;
          }
          const hx = tmpOrigin.x + vx * hi;
          const hz = tmpOrigin.z + vz * hi;
          const hgh = groundMetersFn(hx, hz);
          const hy = hgh !== null ? hgh : gh;
          hit = { x: hx, y: hy, z: hz };
          posAttr.setXYZ(i, hx, hy + 0.04, hz);
        } else {
          posAttr.setXYZ(i, x, y, z);
          lastX = x; lastY = y; lastZ = z;
        }
      }
      posAttr.needsUpdate = true;

      if (hit) {
        arcMat.color.set("#4ade80");
        outerRing.material.color.set("#4ade80");
        ringGroup.position.set(hit.x, hit.y + 0.05, hit.z);
        ringGroup.visible = true;
      } else {
        arcMat.color.set("#f87171");
        ringGroup.visible = false;
      }
      group.visible = true;
      return hit;
    },
    hide() {
      group.visible = false;
    },
  };
}

// Subtle comfort tunnel vignette attached to XR camera to reduce VR motion sickness
export function buildComfortVignette() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uIntensity: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        if (uIntensity <= 0.002) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);
        float edge = smoothstep(0.58, 1.18, d);
        gl_FragColor = vec4(0.02, 0.04, 0.07, edge * uIntensity * 0.72);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.65), mat);
  mesh.position.set(0, 0, -0.22);
  mesh.renderOrder = 999;
  mesh.frustumCulled = false;
  mesh.visible = false; // stays hidden until smooth movement ramps intensity
  return {
    mesh,
    setIntensity(v) {
      mat.uniforms.uIntensity.value = Math.max(0, Math.min(1, v));
      mesh.visible = v > 0.002;
    },
  };
}

// Crisp 3D stereo billboard sign (replaces DOM WorldSignProjector & drei Html in VR)
export function createBillboardMesh({ title, sub = "", color = "#f97316", widthM = 0.85 }) {
  const W = 640, H = 190;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");

  const r = 24;
  ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
  ctx.beginPath();
  ctx.roundRect(6, 6, W - 12, H - 12, r);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = color;
  ctx.stroke();

  // Accent dot
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(38, 58, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 32px 'Segoe UI', system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 64, 58, W - 86);

  if (sub) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "400 24px 'Segoe UI', system-ui, sans-serif";
    // Simple 2-line word wrap
    const words = sub.split(/\s+/);
    let line1 = "", line2 = "";
    for (const w of words) {
      if ((line1 + " " + w).trim().length <= 46) line1 = (line1 + " " + w).trim();
      else line2 = (line2 + " " + w).trim();
    }
    ctx.fillText(line1, 32, 114, W - 64);
    if (line2) ctx.fillText(line2, 32, 148, W - 64);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const heightM = widthM * (H / W);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(widthM, heightM),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false })
  );
  mesh.renderOrder = 900;
  mesh.frustumCulled = false;
  return {
    mesh,
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
      tex.dispose();
    },
  };
}

// Interactive 3D Canvas Tablet UI (VRPanel):
// Renders crisp declarative tabs, buttons, sliders, and stat cards onto a 1024x700
// CanvasTexture mesh. Supports UV raycast hover, trigger clicks, and slider dragging.
export function createVRPanel({ widthM = 0.66, heightM = 0.45, pxW = 1024, pxH = 700 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const geo = new THREE.PlaneGeometry(widthM, heightM);
  const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "vr-ui-panel";
  mesh.renderOrder = 950;
  mesh.frustumCulled = false;

  // Subtle dark bezel behind panel so edges look solid in stereo
  const bezel = new THREE.Mesh(
    new THREE.PlaneGeometry(widthM + 0.016, heightM + 0.016),
    new THREE.MeshBasicMaterial({ color: "#0f172a", side: THREE.DoubleSide, depthTest: false, depthWrite: false })
  );
  bezel.position.z = -0.002;
  bezel.renderOrder = 949;
  bezel.frustumCulled = false;
  mesh.add(bezel);

  let hitBoxes = []; // { id, type, x, y, w, h, item }
  let lastHoverUV = null;
  let lastHoverId = null;
  let draggingSlider = null; // { id, x, w, item }
  let lastSpec = null;

  function draw(spec, hoverUV = lastHoverUV) {
    lastSpec = spec;
    lastHoverUV = hoverUV;
    hitBoxes = [];

    const hx = hoverUV ? hoverUV.x * pxW : -1;
    const hy = hoverUV ? (1 - hoverUV.y) * pxH : -1;

    ctx.clearRect(0, 0, pxW, pxH);

    // Panel background
    ctx.fillStyle = "rgba(15, 23, 42, 0.96)";
    ctx.beginPath();
    ctx.roundRect(4, 4, pxW - 8, pxH - 8, 22);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.42)";
    ctx.stroke();

    // Header bar
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.roundRect(12, 12, pxW - 24, 72, [16, 16, 8, 8]);
    ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 28px 'Segoe UI', system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(spec.title || "ClimateForest VR", 30, 38, 620);

    if (spec.subtitle) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "400 18px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText(spec.subtitle, 30, 66, 650);
    }

    // Header badge / close hint
    if (spec.badge) {
      ctx.fillStyle = "#064e3b";
      ctx.beginPath();
      ctx.roundRect(pxW - 235, 24, 205, 44, 10);
      ctx.fill();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#6ee7b7";
      ctx.font = "700 17px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(spec.badge, pxW - 132, 46);
      ctx.textAlign = "left";
    }

    // Tabs row
    let curY = 96;
    if (spec.tabs && spec.tabs.length) {
      const pad = 16;
      const gap = 10;
      const tabW = (pxW - pad * 2 - gap * (spec.tabs.length - 1)) / spec.tabs.length;
      const tabH = 46;
      spec.tabs.forEach((tab, idx) => {
        const tx = pad + idx * (tabW + gap);
        const isActive = tab.id === spec.activeTab;
        const isHover = hx >= tx && hx <= tx + tabW && hy >= curY && hy <= curY + tabH;
        hitBoxes.push({ id: "tab:" + tab.id, type: "tab", x: tx, y: curY, w: tabW, h: tabH, item: tab });

        ctx.fillStyle = isActive ? "#166534" : (isHover ? "#334155" : "#1e293b");
        ctx.beginPath();
        ctx.roundRect(tx, curY, tabW, tabH, 10);
        ctx.fill();
        ctx.lineWidth = isActive ? 2.5 : 1.5;
        ctx.strokeStyle = isActive ? "#4ade80" : (isHover ? "#94a3b8" : "#334155");
        ctx.stroke();

        ctx.fillStyle = isActive ? "#f0fdf4" : "#cbd5e1";
        ctx.font = "700 20px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(tab.label, tx + tabW / 2, curY + tabH / 2 + 1);
        ctx.textAlign = "left";
      });
      curY += tabH + 14;
    }

    // Body rows
    const padX = 20;
    const contentW = pxW - padX * 2;
    for (const row of spec.rows || []) {
      if (row.type === "section") {
        ctx.fillStyle = "#94a3b8";
        ctx.font = "700 17px 'Segoe UI', system-ui, sans-serif";
        ctx.fillText(row.label.toUpperCase(), padX + 4, curY + 12);
        curY += 26;
      } else if (row.type === "stats") {
        const items = row.items || [];
        const gap = 10;
        const w = (contentW - gap * (items.length - 1)) / Math.max(1, items.length);
        const h = 58;
        items.forEach((st, i) => {
          const sx = padX + i * (w + gap);
          ctx.fillStyle = "#1e293b";
          ctx.beginPath();
          ctx.roundRect(sx, curY, w, h, 10);
          ctx.fill();
          ctx.fillStyle = "#94a3b8";
          ctx.font = "600 14px 'Segoe UI', system-ui, sans-serif";
          ctx.fillText(st.label, sx + 12, curY + 18, w - 24);
          ctx.fillStyle = st.color || "#f8fafc";
          ctx.font = "700 21px 'Segoe UI', system-ui, sans-serif";
          ctx.fillText(st.value, sx + 12, curY + 42, w - 24);
        });
        curY += h + 10;
      } else if (row.type === "buttons") {
        const items = row.items || [];
        const gap = 10;
        const totalFlex = items.reduce((s, it) => s + (it.flex || 1), 0);
        const h = row.height || 54;
        let bx = padX;
        for (const it of items) {
          const bw = ((contentW - gap * (items.length - 1)) * (it.flex || 1)) / totalFlex;
          const isHover = !it.disabled && hx >= bx && hx <= bx + bw && hy >= curY && hy <= curY + h;
          if (!it.disabled) {
            hitBoxes.push({ id: it.id, type: "button", x: bx, y: curY, w: bw, h, item: it });
          }
          const bg = it.disabled
            ? "rgba(30,41,59,0.5)"
            : it.active
              ? (it.accent || "#15803d")
              : isHover
                ? "#334155"
                : (it.bg || "#1e293b");
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.roundRect(bx, curY, bw, h, 10);
          ctx.fill();
          ctx.lineWidth = it.active ? 2.5 : (isHover ? 2 : 1.5);
          ctx.strokeStyle = it.active
            ? "#86efac"
            : isHover
              ? "#38bdf8"
              : (it.border || "#334155");
          ctx.stroke();

          ctx.fillStyle = it.disabled ? "#64748b" : "#f8fafc";
          ctx.font = (it.sub ? "700 18px" : "700 19px") + " 'Segoe UI', system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(it.label, bx + bw / 2, curY + (it.sub ? h * 0.36 : h * 0.52), bw - 16);
          if (it.sub) {
            ctx.fillStyle = it.active ? "#dcfce7" : "#94a3b8";
            ctx.font = "400 14px 'Segoe UI', system-ui, sans-serif";
            ctx.fillText(it.sub, bx + bw / 2, curY + h * 0.72, bw - 16);
          }
          ctx.textAlign = "left";
          bx += bw + gap;
        }
        curY += h + 10;
      } else if (row.type === "slider") {
        const h = 58;
        const trackX = padX + 12;
        const trackW = contentW - 24;
        const trackY = curY + 38;
        const isHover = hx >= padX && hx <= padX + contentW && hy >= curY && hy <= curY + h;
        const isDrag = draggingSlider && draggingSlider.id === row.id;
        hitBoxes.push({ id: row.id, type: "slider", x: trackX, y: curY, w: trackW, h, item: row });

        ctx.fillStyle = isHover || isDrag ? "#243247" : "#1e293b";
        ctx.beginPath();
        ctx.roundRect(padX, curY, contentW, h, 10);
        ctx.fill();
        ctx.lineWidth = isDrag ? 2.5 : (isHover ? 2 : 1);
        ctx.strokeStyle = isDrag ? "#38bdf8" : (isHover ? "#64748b" : "#334155");
        ctx.stroke();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "600 17px 'Segoe UI', system-ui, sans-serif";
        ctx.fillText(row.label, trackX, curY + 17);

        ctx.fillStyle = row.color || "#38bdf8";
        ctx.font = "700 18px 'Segoe UI', system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(row.fmt ? row.fmt(row.value) : String(row.value), padX + contentW - 14, curY + 17);
        ctx.textAlign = "left";

        // Slider rail
        const frac = Math.max(0, Math.min(1, (row.value - row.min) / Math.max(1e-6, row.max - row.min)));
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.roundRect(trackX, trackY - 5, trackW, 10, 5);
        ctx.fill();
        ctx.fillStyle = row.color || "#38bdf8";
        ctx.beginPath();
        ctx.roundRect(trackX, trackY - 5, Math.max(10, trackW * frac), 10, 5);
        ctx.fill();
        // Handle knob
        const kx = trackX + trackW * frac;
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.arc(kx, trackY, isDrag ? 11 : 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = row.color || "#38bdf8";
        ctx.lineWidth = 3;
        ctx.stroke();

        curY += h + 10;
      }
    }

    // Footer hint bar
    const footY = pxH - 42;
    ctx.fillStyle = "#0b1220";
    ctx.beginPath();
    ctx.roundRect(12, footY, pxW - 24, 30, [6, 6, 14, 14]);
    ctx.fill();
    ctx.fillStyle = "#94a3b8";
    ctx.font = "400 15px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(
      spec.footer || "L-Stick: Walk  ·  R-Stick ↑: Teleport  ·  R-Stick ←→: Turn  ·  A: Canker  ·  X: Aerial  ·  Y: Menu",
      24,
      footY + 16,
      pxW - 48
    );

    // Draw crisp laser hover cursor dot on top of canvas
    if (hoverUV) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
      ctx.beginPath();
      ctx.arc(hx, hy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(hx, hy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    texture.needsUpdate = true;
  }

  function hitTest(uv) {
    if (!uv) return null;
    const x = uv.x * pxW;
    const y = (1 - uv.y) * pxH;
    for (const b of hitBoxes) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
    }
    return null;
  }

  function applySliderUV(sliderBox, uv) {
    if (!sliderBox || !uv) return;
    const x = uv.x * pxW;
    const frac = Math.max(0, Math.min(1, (x - sliderBox.x) / Math.max(1, sliderBox.w)));
    const item = sliderBox.item;
    const raw = item.min + frac * (item.max - item.min);
    const step = item.step || 1;
    const snapped = Math.round(raw / step) * step;
    const clamped = Math.max(item.min, Math.min(item.max, Number(snapped.toFixed(4))));
    if (clamped !== item.value && item.onChange) {
      item.value = clamped;
      item.onChange(clamped);
    }
  }

  return {
    mesh,
    draw,
    setHover(uv, triggerDown, triggerJustPressed) {
      if (!lastSpec) return;
      if (!triggerDown) draggingSlider = null;

      if (draggingSlider && uv) {
        applySliderUV(draggingSlider, uv);
        draw(lastSpec, uv);
        return;
      }

      const hit = hitTest(uv);
      if (triggerJustPressed && hit) {
        if (hit.type === "tab" && lastSpec.onTab) {
          lastSpec.onTab(hit.item.id);
        } else if (hit.type === "button" && hit.item.onClick) {
          hit.item.onClick();
        } else if (hit.type === "slider") {
          draggingSlider = hit;
          applySliderUV(hit, uv);
        }
      }

      const nextHoverId = hit ? hit.id : null;
      const moved = (uv && !lastHoverUV) || (!uv && lastHoverUV) ||
        (uv && lastHoverUV && (Math.abs(uv.x - lastHoverUV.x) > 0.004 || Math.abs(uv.y - lastHoverUV.y) > 0.004));
      if (nextHoverId !== lastHoverId || moved) {
        lastHoverId = nextHoverId;
        draw(lastSpec, uv);
      }
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      bezel.geometry.dispose();
      bezel.material.dispose();
      texture.dispose();
    },
  };
}
