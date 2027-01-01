// ชุดตัวละครต้นฉบับ ปรับสเกลให้เข้ากับจักรยาน
const Chibi=(()=>{
  const DIR = 'assets/chibi-game/', TALL = 1.36, WHO = { // รหัส: [ไฟล์, ชื่อ, ขนาด]
    doctor: ['01_Doctor', 'คุณหมอ'], nurse: ['02_Nurse', 'พยาบาล'], cat: ['03_OrangeCat', 'แมวส้ม', .94], dog: ['04_Puppy', 'หมาใจดี', .84], bear: ['05_Bear', 'หมีน้อย', .94], alpaca: ['06_Alpaca', 'อัลปากา'], pharm: ['07_Pharmacist', 'พี่เภสัช'], medic: ['08_Paramedic', 'พี่กู้ชีพ'], rabbit: ['09_Rabbit', 'กระต่ายน้อย', 1.02], penguin: ['10_Penguin', 'เพนกวิน', .88], elephant: ['11_Elephant', 'ช้างน้อย', .86], panda: ['12_RedPanda', 'แพนด้าแดง', .94], boy: ['13_Schoolboy', 'น้องนักเรียน', .92], kid: ['14_Girl', 'น้องหนู', .88], auntie: ['15_Vendor', 'แม่ค้าผลไม้'], farmer: ['16_Farmer', 'เกษตรกร'], granny: ['17_Grandma', 'คุณยาย', .97], grandpa: ['18_Grandpa', 'คุณตา'],
  }, EXT = '.glb', FILE = k => DIR + WHO[k][0] + EXT, pic = k => `icons/chibi/${WHO[k][0].slice(0, 2)}.webp`;
  const need = ks => Promise.all([...new Set(ks)].filter(k => WHO[k]).map(k => ChibiGLB.load(FILE(k)))), ready = k => !!ChibiGLB.get(FILE(k));
  function make(k) { // ต้องเรียก need() ให้โหลดเสร็จก่อน
    const m = ChibiGLB.spawn(ChibiGLB.get(FILE(k))), n = m.by, g = new THREE.Group(), hip = new THREE.Group(), size = TALL * (WHO[k][2] || 1); g.add(hip); hip.add(m.root); m.root.position.multiplyScalar(size); m.root.scale.setScalar(size);
    if(n.prop)n.prop.visible=false;
    m.root.traverse(o=>{if(o.isMesh)o.castShadow=true});
    return { k, g, hip, body: n.body, head: n.head, armL: n.armL, armR: n.armR, legL: n.legL, legR: n.legR, backL: n.legBL, backR: n.legBR, tail: n.tail, trunk: n.trunk, ears: [n.earL, n.earR].filter(Boolean), open: n.head_open_mesh, happy: n.head_happy_mesh, dizzy: n.head_dizzy_mesh, prop: n.prop, sort: m.kind, top: size };
  }

  const DOWN = [new THREE.Vector3(-.72, -.7, .05).normalize(), new THREE.Vector3(.72, -.7, .05).normalize()], FRONT = [new THREE.Vector3(.38, -.42, .9).normalize(), new THREE.Vector3(-.38, -.42, .9).normalize()], turnTo = [0, 1].map(i => new THREE.Quaternion().setFromUnitVectors(DOWN[i], FRONT[i]));
  function pose(P, mood, t, seed = 0) {
    const s = Math.sin, q = t + seed, w = mood === 'walk', a = w ? s(q * 11) : 0, glad = mood === 'cheer', diz = mood === 'dizzy', sit = P.sort === 'sit', four = P.sort === 'four', up = glad || P.lift, held = mood === 'hold' && P.prop;
    P.hip.position.y = w ? Math.abs(s(q * 11)) * (sit ? .24 : .1) : glad ? Math.abs(s(q * 7)) * .42 : 0; P.hip.scale.y = 1 + (w ? s(q * 22) * .03 : s(q * 2.4) * .012);
    P.body.rotation.z = w ? s(q * 11) * .06 : diz ? s(q * 5) * .16 : 0; P.body.rotation.x = w ? sit ? s(q * 11) * .1 : .07 : 0;
    if (P.legL && !sit) { P.legL.rotation.x = a * .75; P.legR.rotation.x = -a * .75; if (P.backL) { P.backL.rotation.x = -a * .75; P.backR.rotation.x = a * .75; } }
    if (P.armL) {
      const L = P.armL.rotation, R = P.armR.rotation; if (sit) { const f = mood === 'wave' ? -1.5 + s(q * 9) * .35 : 0, k = up ? -1.9 + s(q * 9) * .2 : w ? -Math.abs(a) * .4 : 0; L.set(k, 0, up ? -.5 : 0); R.set(k || f, 0, up || f ? .5 : 0); }
      else if (held && P.k !== 'grandpa') { P.armL.quaternion.copy(turnTo[0]); P.armR.quaternion.copy(turnTo[1]); } else { L.set(up ? 0 : -a * .8, 0, up ? -1.72 + s(q * 9) * .12 : diz ? -.5 + s(q * 9) * .2 : .04 + s(q * 2.4) * .03); R.set(up ? 0 : a * .8, 0, mood === 'wave' ? 1.6 + s(q * 9) * .35 : up ? 1.72 - s(q * 9) * .12 : diz ? .5 - s(q * 9) * .2 : -.04 - s(q * 2.4) * .03); }
    }
    if (P.prop) P.prop.visible = !P.lift && (P.k === 'grandpa' ? !P.seat : !!held);
    P.head.rotation.z = diz ? s(q * 5 + 1) * .2 : s(q * 1.6) * .04; P.head.rotation.x = diz ? s(q * 4) * .1 : P.lift && !sit ? .02 : 0; const wink = q % 3.4 < .13, h = glad || mood === 'wave' || wink; P.open.visible = !h && !diz; P.happy.visible = h && !diz; P.dizzy.visible = diz;
    if (P.tail) P.tail.rotation.y = s(q * (glad || w ? 9 : 2.6)) * .3; if (P.trunk) P.trunk.rotation.z = s(q * (glad ? 8 : 2)) * (glad ? .22 : .08); P.ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (w ? Math.abs(s(q * 11)) * .16 : s(q * 1.9) * .03); });
  }
  const PLAYERS = Object.entries(WHO).map(([k, v]) => [k, v[1]]);

  return {need,ready,pic,make,pose,PLAYERS};
})();
