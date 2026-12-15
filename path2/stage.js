// Two ways to show the board: a 3D desk view (any device) and WebAR on a real table (8th Wall engine).
import * as THREE from '../vendor/three/three.module.js';
import * as TX from './textures.js';
import {tween, ease} from './tween.js';

function environmentFor(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const src = TX.environmentCanvasTexture();
  const env = pmrem.fromEquirectangular(src).texture;
  src.dispose(); pmrem.dispose();
  // PMREM deletes its shader programs; unbind so a shared GL context (8th Wall) never restores a deleted program.
  try { renderer.getContext().useProgram(null); renderer.resetState(); } catch {}
  return env;
}

// ------------------------------------------------------------------ 3D view
export class ViewerStage {
  constructor(canvas, circuit, {onFrame}) {
    this.mode = '3d';
    this.canvas = canvas;
    this.circuit = circuit;
    this.onFrame = onFrame;
    this.inset = {bottom: 0, right: 0, top: 0};
    this.renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.environment = environmentFor(this.renderer);
    this.scene.environmentIntensity = 0.55;
    const table = new THREE.Mesh(new THREE.CircleGeometry(1.3, 72),
      new THREE.MeshStandardMaterial({map: TX.tableTexture(), alphaMap: TX.radialAlphaTexture(0.3, 0.5), transparent: true, roughness: 0.75}));
    table.rotation.x = -Math.PI / 2; table.receiveShadow = true;
    this.scene.add(table);
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.01, 30);
    this.orbit = {theta: 0, phi: 0.92, radius: 0.8, target: new THREE.Vector3(0, 0.035, 0.0),
      goalTheta: 0, goalPhi: 0.92, zoom: 1, goalZoom: 1};
    this.scene.add(circuit.root);
    circuit.root.position.set(0, 0, 0);
    circuit.root.rotation.set(0, 0, 0);
    circuit.root.visible = true;
    this.running = false;
    this.last = performance.now();
    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  start() {
    this.running = true;
    this.canvas.classList.remove('hidden');
    const loop = now => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      const o = this.orbit;
      o.theta += (o.goalTheta - o.theta) * Math.min(1, dt * 8);
      o.phi += (o.goalPhi - o.phi) * Math.min(1, dt * 8);
      o.zoom += (o.goalZoom - o.zoom) * Math.min(1, dt * 8);
      this.applyCamera();
      this.onFrame(dt, now);
      this.renderer.render(this.scene, this.camera);
      this.raf = requestAnimationFrame(loop);
    };
    this.last = performance.now();
    this.raf = requestAnimationFrame(loop);
    return Promise.resolve();
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    this.canvas.classList.add('hidden');
  }

  dispose() {
    this.stop();
    this.scene.remove(this.circuit.root);
    this.renderer.dispose();
  }

  setInset(inset) { this.inset = {...this.inset, ...inset}; this.resize(); }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    this.camera.aspect = w / h;
    const freeW = Math.max(200, w - this.inset.right), freeH = Math.max(200, h - this.inset.bottom - this.inset.top);
    // Fit the board (with the loose battery) into the free area.
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const freeAspect = freeW / freeH;
    const hfovFree = 2 * Math.atan(Math.tan(vfov / 2) * freeAspect);
    const vfovFree = 2 * Math.atan(Math.tan(vfov / 2) * freeH / h);
    const needH = 0.36 / Math.tan(hfovFree / 2);
    const needV = 0.27 / Math.tan(vfovFree / 2);
    this.orbit.radius = Math.max(needH, needV) * 1.0;
    // Portrait screens: look a little more from above so the board fills more of the tall free area.
    const basePhi = w / h < 0.9 ? 0.74 : 0.92;
    if (this.basePhi === undefined || Math.abs(this.orbit.goalPhi - this.basePhi) < 1e-3) this.orbit.goalPhi = basePhi;
    if (this.basePhi === undefined) this.orbit.phi = basePhi;
    this.basePhi = basePhi;
    const cx = (w - this.inset.right) / 2, cy = this.inset.top + freeH / 2;
    this.camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
    this.camera.updateProjectionMatrix();
  }

  applyCamera() {
    const o = this.orbit;
    const r = o.radius / o.zoom;
    const t = o.target;
    this.camera.position.set(t.x + r * Math.sin(o.phi) * Math.sin(o.theta), t.y + r * Math.cos(o.phi), t.z + r * Math.sin(o.phi) * Math.cos(o.theta));
    this.camera.lookAt(t);
  }

  orbitBy(dx, dy) {
    const o = this.orbit;
    o.goalTheta = THREE.MathUtils.clamp(o.goalTheta - dx * 0.006, -1.1, 1.1);
    o.goalPhi = THREE.MathUtils.clamp(o.goalPhi - dy * 0.005, 0.32, 1.25);
  }
  zoomBy(f) { this.orbit.goalZoom = THREE.MathUtils.clamp(this.orbit.goalZoom * f, 0.75, 2.4); }
  resetView() { Object.assign(this.orbit, {goalTheta: 0, goalPhi: this.basePhi ?? 0.92, goalZoom: 1}); }
  focusOn(localPoint, zoom = 1.35) {
    // Gentle zoom toward a part of the board (used for hints).
    this.orbit.goalZoom = zoom;
    const target = localPoint.clone().multiplyScalar(0.55).add(new THREE.Vector3(0, 0.035, 0));
    const from = this.orbit.target.clone();
    tween(700, k => this.orbit.target.lerpVectors(from, target, k), ease.inOutCubic);
  }
  unfocus() {
    const from = this.orbit.target.clone(), to = new THREE.Vector3(0, 0.035, 0);
    this.orbit.goalZoom = 1;
    tween(700, k => this.orbit.target.lerpVectors(from, to, k), ease.inOutCubic);
  }
}

// ------------------------------------------------------------------ WebAR
// Mirrors the proven CircuitAR integration: GlTextureRenderer + Threejs + XrController.
function chooseSurfaceHit(hits) {
  if (!Array.isArray(hits)) return null;
  return hits.filter(hit => ['DETECTED_SURFACE', 'ESTIMATED_SURFACE'].includes(hit?.type) &&
    ['x', 'y', 'z'].every(a => Number.isFinite(hit.position?.[a])) &&
    Number.isFinite(hit.distance) && hit.distance >= 0.2 && hit.distance <= 4)
    .sort((a, b) => a.distance - b.distance)[0] || null;
}
function intersectGround(origin, direction) {
  if (!(origin.y > 0.1) || !(direction.y < 0)) return null;
  const t = -origin.y / direction.y;
  const distance = t * direction.length();
  if (!(distance >= 0.2 && distance <= 4)) return null;
  return {type: 'TRACKED_GROUND', position: {x: origin.x + t * direction.x, y: 0, z: origin.z + t * direction.z}, distance};
}

export class ARStage {
  constructor(canvas, circuit, hooks) {
    this.mode = 'ar';
    this.canvas = canvas;
    this.circuit = circuit;
    this.hooks = hooks; // onReady, onFrame, onError, onTracking, onSurface
    this.tracking = 'INITIALIZING';
    this.placed = false;
    this.surface = null;
    this.last = performance.now();
    this.lastHit = 0;
    this.raycaster = new THREE.Raycaster();
    this.debugPlace = new URLSearchParams(location.search).has('arDebugPlace');
  }

  static supported() {
    return !!(window.XR8 && window.isSecureContext && navigator.mediaDevices?.getUserMedia);
  }

  resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(this.canvas.clientWidth * ratio), h = Math.round(this.canvas.clientHeight * ratio);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
  }

  // Must run synchronously inside the user's tap so iOS can show camera/motion prompts.
  start() {
    const XR8 = window.XR8;
    this.canvas.classList.remove('hidden');
    this.resizeCanvas();
    this.onResize = () => this.resizeCanvas();
    window.addEventListener('resize', this.onResize);
    XR8.XrController.configure({disableWorldTracking: false, scale: 'absolute'});
    XR8.addCameraPipelineModules([
      XR8.GlTextureRenderer.pipelineModule(),
      XR8.Threejs.pipelineModule(),
      XR8.XrController.pipelineModule(),
      this.pipelineModule(),
    ]);
    this.timer = setTimeout(() => { if (!this.ready) this.fail('لم تبدأ الكاميرا خلال 45 ثانية. تحقّق من إذن الكاميرا والحركة ثم أعد المحاولة.'); }, 45000);
    try {
      const r = XR8.run({canvas: this.canvas, webgl2: true, allowedDevices: XR8.XrConfig.device().MOBILE,
        cameraConfig: {direction: XR8.XrConfig.camera().BACK}});
      if (r && typeof r.catch === 'function') r.catch(error => this.fail('تعذّر بدء الواقع المعزّز: ' + (error?.message || error)));
    } catch (error) {
      this.fail('تعذّر بدء الواقع المعزّز: ' + (error?.message || error));
    }
  }

  fail(message) {
    if (this.failed) return;
    this.failed = true;
    clearTimeout(this.timer);
    this.hooks.onError?.(message);
  }

  pipelineModule() {
    return {
      name: 'detective-ar',
      listeners: [{event: 'reality.trackingstatus', process: ({detail}) => this.setTracking(detail?.status, detail?.reason)}],
      onStart: () => {
        const {scene, camera, renderer} = window.XR8.Threejs.xrScene();
        this.scene = scene; this.camera = camera; this.renderer = renderer;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        try { scene.environment = environmentFor(renderer); scene.environmentIntensity = 0.55; } catch (error) { console.warn(error); }
        camera.position.set(0, 1.6, 0);
        window.XR8.XrController.updateCameraProjectionMatrix({origin: camera.position, facing: camera.quaternion});
        this.circuit.root.visible = false;
        scene.add(this.circuit.root);
        this.reticle = this.buildReticle();
        scene.add(this.reticle);
        this.ready = true;
        clearTimeout(this.timer);
        this.hooks.onReady?.();
      },
      onUpdate: ({processCpuResult}) => {
        const now = performance.now();
        const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
        const reality = processCpuResult?.reality;
        if (reality?.trackingStatus && reality.trackingStatus !== this.tracking) this.setTracking(reality.trackingStatus, reality.trackingReason);
        if (!this.placed && now - this.lastHit > 90) { this.lastHit = now; this.updateSurface(); }
        if (this.reticle?.visible) {
          const k = now / 1000;
          this.reticle.children[1].rotation.z = k * 0.8;
          this.reticle.children[2].material.opacity = 0.35 + 0.25 * Math.sin(k * 4);
        }
        this.hooks.onFrame?.(dt, now);
      },
      onCameraStatusChange: ({status}) => {
        if (status === 'failed') this.fail('تعذّر فتح الكاميرا. اسمح للمتصفح باستخدام الكاميرا والحركة من إعدادات Safari، ثم أعد المحاولة.');
      },
      onException: error => {
        console.error('XR8 exception', error);
        let detail = error?.message;
        if (!detail) { try { detail = JSON.stringify(error); } catch { detail = String(error); } }
        this.fail('توقّف محرك الواقع المعزّز: ' + detail);
      },
    };
  }

  setTracking(status, reason) {
    if (!status) return;
    this.tracking = status;
    this.hooks.onTracking?.(status, reason);
  }

  buildReticle() {
    const g = new THREE.Group();
    const cyan = new THREE.MeshBasicMaterial({color: 0x5ff3ff, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide});
    // 0: board footprint corners
    const corners = new THREE.Group();
    const w = 0.25, d = 0.17, L = 0.05, T = 0.006;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = new THREE.Mesh(new THREE.PlaneGeometry(L, T), cyan); a.rotation.x = -Math.PI / 2; a.position.set(sx * (w - L / 2), 0.002, sz * d); corners.add(a);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(T, L), cyan); b.rotation.x = -Math.PI / 2; b.position.set(sx * w, 0.002, sz * (d - L / 2)); corners.add(b);
    }
    g.add(corners);
    // 1: rotating dashed ring
    const spin = new THREE.Group(); spin.rotation.x = -Math.PI / 2; const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.056, 48, 1, 0, Math.PI * 1.6), cyan); spin.add(ring);
    spin.position.y = 0.002;
    g.add(spin);
    // 2: soft fill
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), new THREE.MeshBasicMaterial({color: 0x5ff3ff, transparent: true, opacity: 0.4, depthWrite: false}));
    fill.rotation.x = -Math.PI / 2; fill.position.y = 0.001; fill.material.opacity = 0.12;
    g.add(fill);
    g.visible = false;
    return g;
  }

  updateSurface() {
    if (!this.camera) return;
    let hit = null;
    try { hit = chooseSurfaceHit(window.XR8.XrController.hitTest(0.5, 0.5, ['DETECTED_SURFACE', 'ESTIMATED_SURFACE'])); } catch {}
    if (!hit && this.tracking === 'NORMAL') {
      this.camera.updateMatrixWorld(true);
      this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
      hit = intersectGround(this.raycaster.ray.origin, this.raycaster.ray.direction);
    }
    if (this.tracking !== 'NORMAL' && !this.debugPlace) hit = null;
    this.surface = hit;
    if (this.reticle) {
      this.reticle.visible = !!hit;
      if (hit) {
        this.reticle.position.set(hit.position.x, hit.position.y + 0.002, hit.position.z);
        const dir = this.camera.position.clone().sub(this.reticle.position);
        this.reticle.rotation.y = Math.atan2(dir.x, dir.z);
      }
    }
    this.hooks.onSurface?.(!!hit || this.debugPlace);
  }

  place() {
    let hit = this.surface;
    if (!hit && this.debugPlace && this.camera) {
      // Test hook only (?arDebugPlace): place the board 55 cm along the view ray, a little below it.
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const p = this.camera.position.clone().addScaledVector(fwd, 0.55); p.y -= 0.12;
      hit = {position: p};
    }
    if (!hit) return false;
    const root = this.circuit.root;
    root.position.set(hit.position.x, hit.position.y, hit.position.z);
    const dir = this.camera.position.clone().sub(root.position);
    root.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
    root.visible = true;
    root.scale.setScalar(0.001);
    tween(650, k => root.scale.setScalar(Math.max(0.001, k * (this.boardScale || 1))), ease.outBack);
    this.placed = true;
    if (this.reticle) this.reticle.visible = false;
    return true;
  }

  unplace() {
    this.placed = false;
    this.circuit.root.visible = false;
  }

  scaleBy(f) {
    this.boardScale = THREE.MathUtils.clamp((this.boardScale || 1) * f, 0.5, 1.8);
    this.circuit.root.scale.setScalar(this.boardScale);
  }

  stop() {
    clearTimeout(this.timer);
    window.removeEventListener('resize', this.onResize);
    try { window.XR8.stop(); window.XR8.clearCameraPipelineModules(); } catch (error) { console.warn(error); }
    this.circuit.root.removeFromParent();
    this.reticle?.removeFromParent();
    this.canvas.classList.add('hidden');
  }
}
