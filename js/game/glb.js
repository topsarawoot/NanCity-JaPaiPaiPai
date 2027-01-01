// อ่านโมเดลตัวละคร .glb (glTF 2.0) เฉพาะส่วนที่เกมใช้ ไม่ต้องมีไลบรารีเพิ่ม: ข้อต่อ ผิว ลาย และเส้นขอบแบบการ์ตูน
const ChibiGLB = (() => {
  const files = new Map(); let ramp = null;
  const toonRamp = () => { if (!ramp) { ramp = new THREE.DataTexture(new Uint8Array([204, 196, 214, 255, 240, 236, 244, 255, 255, 255, 255, 255, 255, 255, 255, 255]), 4, 1); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true; } return ramp; };
  const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, WIDTH = .0055;
  // เส้นขอบ: ผิวด้านในที่พองออกตามแนวตั้งฉาก ความหนาต่อจุดมาจากช่องที่ 4 ของสี (COLOR_0.a) ในโมเดล
  function outline(color) {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); m.onBeforeCompile = s => { s.vertexShader = 'attribute vec4 color;uniform float wide;uniform float unit;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * wide * color.a * 2.0 / unit;'); s.uniforms.wide = { value: WIDTH }; s.uniforms.unit = m.userData.unit; }; return m;
  }
  async function parse(buf) {
    const dv = new DataView(buf), jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), at = 20 + jl + 8;
    const acc = J.accessors.map(a => { const v = J.bufferViews[a.bufferView], T = TYPE[a.componentType], n = SIZE[a.type], w = v.byteStride ? v.byteStride / T.BYTES_PER_ELEMENT : n, src = new T(buf.slice(at + v.byteOffset, at + v.byteOffset + v.byteLength)); if (w === n) return new THREE.BufferAttribute(src, n, !!a.normalized); const o = new T(a.count * n); for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) o[i * n + k] = src[i * w + k]; return new THREE.BufferAttribute(o, n, !!a.normalized); });
    const iv = J.bufferViews[J.images[0].bufferView], url = URL.createObjectURL(new Blob([new Uint8Array(buf, at + iv.byteOffset, iv.byteLength)], { type: 'image/png' })), img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); URL.revokeObjectURL(url);
    const map = new THREE.Texture(img); map.encoding=THREE.sRGBEncoding; map.flipY = false; map.anisotropy = 4; map.needsUpdate = true; const ex = J.scenes[0].extras || {};
    const skin = new THREE.MeshToonMaterial({ map, gradientMap: toonRamp(), vertexColors: true }), face = new THREE.MeshToonMaterial({ map, gradientMap: toonRamp(), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const geo = J.meshes.map(m => { const p = m.primitives[0], g = new THREE.BufferGeometry(); g.setAttribute('position', acc[p.attributes.POSITION]); g.setAttribute('normal', acc[p.attributes.NORMAL]); g.setAttribute('uv', acc[p.attributes.TEXCOORD_0]); g.setAttribute('color', acc[p.attributes.COLOR_0]); g.setIndex(acc[p.indices]); return g; });
    return { J, geo, skin, face, ink: '#7a5336', extras: ex, lines: {} };
  }
  const load = url => { if (!files.has(url)) files.set(url, fetch(url).then(r => { if (!r.ok) throw Error(url + ' ' + r.status); return url.endsWith('.json') ? r.json().then(j => Uint8Array.from(atob(j.glb), c => c.charCodeAt(0)).buffer) : r.arrayBuffer(); }) /* .glb.json = โมเดลเดียวกันแบบตัวอักษร ใช้กับที่ฝากไฟล์ซึ่งไม่ส่ง .glb */ .then(parse).then(F => (files.get(url).ready = F), e => { files.delete(url); throw e; })); return files.get(url); };
  // สร้างตัวละครหนึ่งตัว ใช้ผิวและลายร่วมกันทุกตัวที่มาจากไฟล์เดียวกัน
  function spawn(F, line = true) {
    const J = F.J, N = J.nodes.map(n => { const o = n.mesh == null ? new THREE.Group() : new THREE.Mesh(F.geo[n.mesh], J.meshes[n.mesh].primitives[0].material ? F.face : F.skin); o.name = n.name; if (n.translation) o.position.fromArray(n.translation); if (n.scale) o.scale.fromArray(n.scale); if (n.extras?.hidden) o.visible = false; if (n.mesh != null && !J.meshes[n.mesh].primitives[0].material && line) { const u = n.scale[0], k = u.toFixed(5), m = F.lines[k] ||= (() => { const q = outline(F.ink); q.userData.unit = { value: u }; return q; })(); o.add(new THREE.Mesh(F.geo[n.mesh], m)); } if (o.isMesh && J.meshes[n.mesh].primitives[0].material) o.renderOrder = 1; return o; });
    J.nodes.forEach((n, i) => n.children?.forEach(c => N[i].add(N[c]))); const by = {}; for (const o of N) by[o.name] = o; return { root: N[0], by, kind: F.extras.kind || 'stand', extras: F.extras };
  }
  return { load, spawn, get: url => files.get(url)?.ready };
})();
