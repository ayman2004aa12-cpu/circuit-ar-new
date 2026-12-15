// مُحمِّل GLB صغير مكتفٍ بذاته لمجسّم التنين نُحاس (هيكل عظمي + حركات + أهداف تحوّل)
// يعمل دون أي مكتبة خارجية سوى three.js
export async function loadGLB(url, THREE) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('GLB ' + res.status);
  const buf = await res.arrayBuffer();
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not glb');
  let off = 12, g = null, bin = null;
  while (off + 8 <= buf.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true); off += 8;
    if (type === 0x4E4F534A) g = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off, len)));
    else if (type === 0x004E4942) bin = buf.slice(off, off + len);
    off += len;
  }
  const TA = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const cache = {};
  function acc(i) {
    if (cache[i]) return cache[i];
    const a = g.accessors[i], bv = g.bufferViews[a.bufferView], T = TA[a.componentType], n = NC[a.type];
    const es = T.BYTES_PER_ELEMENT, start = (bv.byteOffset || 0) + (a.byteOffset || 0), stride = bv.byteStride || n * es;
    let arr;
    if (stride === n * es && start % es === 0) arr = new T(bin, start, a.count * n);
    else {
      arr = new T(a.count * n); const d = new DataView(bin);
      const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
      for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) arr[k * n + c] = d[get](start + k * stride + c * es, true);
    }
    return (cache[i] = { arr, n, norm: !!a.normalized });
  }
  // الصور
  const texCache = {};
  async function tex(ti, srgb) {
    const key = ti + '_' + srgb; if (texCache[key]) return texCache[key];
    const t = g.textures[ti], im = g.images[t.source], bv = g.bufferViews[im.bufferView];
    const blob = new Blob([new Uint8Array(bin, bv.byteOffset || 0, bv.byteLength)], { type: im.mimeType });
    const img = new Image(); const u = URL.createObjectURL(blob); img.src = u;
    await img.decode(); URL.revokeObjectURL(u);
    const tx = new THREE.Texture(img); tx.flipY = false; tx.needsUpdate = true;
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (srgb) tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    return (texCache[key] = tx);
  }
  // الخامات
  const mats = [];
  for (const m of g.materials || []) {
    const p = m.pbrMetallicRoughness || {};
    const mat = new THREE.MeshStandardMaterial({
      color: p.baseColorFactor ? new THREE.Color().setRGB(p.baseColorFactor[0], p.baseColorFactor[1], p.baseColorFactor[2], THREE.LinearSRGBColorSpace) : 0xffffff,
      metalness: p.metallicFactor != null ? p.metallicFactor : 1, roughness: p.roughnessFactor != null ? p.roughnessFactor : 1,
      side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide
    });
    if (p.baseColorTexture) mat.map = await tex(p.baseColorTexture.index, true);
    if (m.emissiveTexture) { mat.emissiveMap = await tex(m.emissiveTexture.index, true); mat.emissive = new THREE.Color(1, 1, 1); }
    else if (m.emissiveFactor) mat.emissive = new THREE.Color().fromArray(m.emissiveFactor);
    mat.name = m.name || ''; mats.push(mat);
  }
  // العُقد
  const jointSet = new Set(); (g.skins || []).forEach(s => s.joints.forEach(j => jointSet.add(j)));
  const nodes = g.nodes.map((n, i) => {
    const o = jointSet.has(i) ? new THREE.Bone() : new THREE.Group();
    o.name = 'n' + i; o.userData.name = n.name || '';
    if (n.matrix) new THREE.Matrix4().fromArray(n.matrix).decompose(o.position, o.quaternion, o.scale);
    else {
      if (n.translation) o.position.fromArray(n.translation);
      if (n.rotation) o.quaternion.fromArray(n.rotation);
      if (n.scale) o.scale.fromArray(n.scale);
    }
    return o;
  });
  const morphMeshes = {};
  g.nodes.forEach((n, i) => {
    (n.children || []).forEach(c => nodes[i].add(nodes[c]));
    if (n.mesh == null) return;
    const me = g.meshes[n.mesh], list = [];
    me.primitives.forEach((p, pi) => {
      const geo = new THREE.BufferGeometry();
      const A = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', JOINTS_0: 'skinIndex', WEIGHTS_0: 'skinWeight', COLOR_0: 'color' };
      for (const k in p.attributes) {
        if (!A[k]) continue; const a = acc(p.attributes[k]);
        geo.setAttribute(A[k], new THREE.BufferAttribute(a.arr, a.n, a.norm));
      }
      if (p.indices != null) geo.setIndex(new THREE.BufferAttribute(acc(p.indices).arr, 1));
      if (p.targets && p.targets.length) {
        geo.morphTargetsRelative = true;
        geo.morphAttributes.position = p.targets.map(t => new THREE.BufferAttribute(acc(t.POSITION).arr, 3));
        if (p.targets[0].NORMAL != null) geo.morphAttributes.normal = p.targets.map(t => new THREE.BufferAttribute(acc(t.NORMAL).arr, 3));
      }
      const mat = p.material != null ? mats[p.material] : new THREE.MeshStandardMaterial();
      const mesh = n.skin != null ? new THREE.SkinnedMesh(geo, mat) : new THREE.Mesh(geo, mat);
      mesh.name = me.primitives.length > 1 ? 'n' + i + '_' + pi : 'n' + i + '_m';
      if (p.targets && p.targets.length) {
        mesh.updateMorphTargets();
        if (me.weights) me.weights.forEach((w, k) => (mesh.morphTargetInfluences[k] = w));
        (morphMeshes[i] = morphMeshes[i] || []).push(mesh.name);
      }
      if (mesh.isSkinnedMesh) mesh.frustumCulled = false;
      list.push(mesh); nodes[i].add(mesh);
    });
    nodes[i].userData.meshes = list;
  });
  // الهياكل العظمية
  g.nodes.forEach((n, i) => {
    if (n.skin == null) return;
    const s = g.skins[n.skin], bones = s.joints.map(j => nodes[j]), inv = [];
    const ibm = s.inverseBindMatrices != null ? acc(s.inverseBindMatrices).arr : null;
    for (let k = 0; k < bones.length; k++) inv.push(ibm ? new THREE.Matrix4().fromArray(ibm, k * 16) : new THREE.Matrix4());
    const sk = new THREE.Skeleton(bones, inv);
    nodes[i].userData.meshes.forEach(m => m.bind(sk, new THREE.Matrix4()));
  });
  const root = new THREE.Group();
  (g.scenes[g.scene || 0].nodes).forEach(i => root.add(nodes[i]));
  // الحركات
  const clips = (g.animations || []).map(an => {
    const tracks = [];
    an.channels.forEach(ch => {
      const s = an.samplers[ch.sampler], tn = ch.target.node, path = ch.target.path;
      const times = acc(s.input).arr, vals = acc(s.output).arr;
      const t32 = new Float32Array(times), v32 = new Float32Array(vals);
      if (path === 'translation') tracks.push(new THREE.VectorKeyframeTrack('n' + tn + '.position', t32, v32));
      else if (path === 'rotation') tracks.push(new THREE.QuaternionKeyframeTrack('n' + tn + '.quaternion', t32, v32));
      else if (path === 'scale') tracks.push(new THREE.VectorKeyframeTrack('n' + tn + '.scale', t32, v32));
      else if (path === 'weights' && morphMeshes[tn]) morphMeshes[tn].forEach(mn => tracks.push(new THREE.NumberKeyframeTrack(mn + '.morphTargetInfluences', t32, v32)));
    });
    return new THREE.AnimationClip(an.name || 'clip', -1, tracks);
  });
  root.updateMatrixWorld(true);
  return { scene: root, animations: clips, nodes };
}

// يحوّل نتيجة التحميل إلى تنين جاهز: مقاس، خلّاط حركات، أجنحة ترفرف
export function makeDragon(THREE, res, height) {
  const holder = new THREE.Group(), inner = res.scene;
  holder.add(inner);
  inner.updateMatrixWorld(true);
  // صندوق محيط بعد تطبيق الهيكل
  const box = new THREE.Box3(), v = new THREE.Vector3();
  inner.traverse(o => {
    if (!o.isMesh) return; const p = o.geometry.attributes.position;
    for (let k = 0; k < p.count; k += 3) { v.fromBufferAttribute(p, k); if (o.isSkinnedMesh) o.applyBoneTransform(k, v); v.applyMatrix4(o.matrixWorld); box.expandByPoint(v); }
  });
  const sz = box.getSize(new THREE.Vector3()), s = height / (sz.y || 1);
  inner.scale.multiplyScalar(s);
  inner.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
  const mixer = new THREE.AnimationMixer(inner), acts = {};
  res.animations.forEach(c => { acts[c.name] = mixer.clipAction(c); });
  let cur = null;
  function play(name, opt) {
    opt = opt || {}; const a = acts[name]; if (!a) return 0;
    if (cur && cur !== a) cur.fadeOut(opt.fade || 0.3);
    a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.setLoop(opt.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = !!opt.once; a.timeScale = opt.speed || 1; a.fadeIn(opt.fade || 0.3).play(); cur = a;
    if (opt.once && opt.then) { const d = a.getClip().duration / (opt.speed || 1); setTimeout(() => play(opt.then), Math.max(200, d * 1000 - 300)); }
    return a.getClip().duration;
  }
  const wings = [];
  const animated = new Set(); res.animations.forEach(c => c.tracks.forEach(t => animated.add(t.name)));
  res.nodes.forEach(n => { if (/Wing_01_J_(L_030|R_041)$/.test(n.userData.name)) wings.push({ b: n, side: /_L_/.test(n.userData.name) ? 1 : -1, q0: n.quaternion.clone(), anim: animated.has(n.name + '.quaternion') }); });
  let flapAmt = 0;
  holder.userData = {
    mixer, play, acts,
    setFlap(a) { flapAmt = a; },
    update(dt, t) {
      mixer.update(dt);
      wings.forEach(w => { if (!w.anim) w.b.quaternion.copy(w.q0); });
      if (flapAmt > 0.001) wings.forEach(w => { w.b.rotateZ(Math.sin(t * 11) * 0.55 * flapAmt * w.side); w.b.rotateX(Math.sin(t * 11 + 0.6) * 0.18 * flapAmt); });
    }
  };
  play('idle');
  return holder;
}
