// เสียงของโหมดเกม แต่งและสังเคราะห์ในเครื่องทั้งหมด ไม่มีไฟล์เสียง ใช้ออฟไลน์ได้
const GameSound = (() => {
  let ac = null, out, music, fx, echo, on = { bgm: true, sfx: true }, tune = null, next = 0, step = 0, timer = 0, drums = false, rush = 1;
  const hz = m => 440 * 2 ** ((m - 69) / 12), N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, midi = s => N[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12 * (+s.at(-1) + 1);
  const line = s => s.trim().split(/\s+/).filter(x => x !== '|').map(x => x === '.' ? 0 : x === '-' ? -1 : midi(x));

  // ทำนอง 16 ช่องต่อห้อง . = เงียบ - = ลากเสียงเดิม
  const TUNES = {
    // หน้าเมนูและ Free Style ตอนกลางวัน: กีตาร์เดินเล่นริมน้ำ
    menu: { bpm: 94, lead: 'pluck', feel: 'stroll', chords: 'F^ E-7 D-7 C^ F^ E-7 D-7 G7', mel: line(`
      A4 . . C5 . . E5 . . . D5 . C5 . . . | B4 . . D5 . . G5 - - . E5 . . . . . | F5 . . E5 . . D5 . C5 . . A4 . . . . | G4 . . C5 . . E5 - - - . . . . . . |
      A4 . C5 . E5 . . G5 . . E5 . C5 . . . | B4 . D5 . G5 . . B5 . . A5 . G5 . . . | A5 . . F5 . . D5 . F5 . . E5 . D5 . . | E5 . . D5 . . B4 . G4 - - - . . . .`) },
    // ตอนค่ำ: ช้า โปร่ง เหมือนนั่งดูหิ่งห้อย
    night: { bpm: 74, lead: 'keys', feel: 'calm', chords: 'A-7 F^ C^ G6 A-7 F^ D-7 G7', mel: line(`
      E5 - - . . . D5 . C5 - - . . . . . | A4 - - . . . C5 . E5 - - - . . . . | G5 - - . . . E5 . D5 . C5 . . . . . | D5 - - - . . . . B4 . . . . . . . |
      C5 - - . . . E5 . A5 - - . . . G5 . | E5 - - . . . C5 . A4 - - - . . . . | F5 - . . E5 . D5 . C5 . . . D5 . . . | E5 . D5 . B4 - - - . . . . . . . .`) },
    // ตอนเล่น: เด้งๆ เสียงระนาดไม้ ใช้บันไดเสียงห้าเสียงแบบเพลงพื้นบ้าน
    play: { bpm: 114, lead: 'wood', chords: 'C A- F G C A- F G A- E- F C D- G C C', mel: line(`
      E5 . G5 . A5 . G5 . E5 . D5 . C5 . D5 . | E5 . E5 . G5 . E5 . D5 . C5 . A4 . . . | A4 . C5 . D5 . E5 . D5 . C5 . D5 . . . | D5 . E5 . G5 . A5 . G5 . . . D5 . . . |
      E5 . G5 . A5 . C6 . A5 . G5 . E5 . G5 . | A5 . A5 . C6 . A5 . G5 . E5 . D5 . . . | C5 . D5 . E5 . G5 . E5 . D5 . C5 . D5 . | G5 . . . E5 . D5 . C5 . . . . . . . |
      C6 . . A5 . . C6 . A5 . G5 . E5 . . . | G5 . . E5 . . G5 . A5 . . . G5 . . . | A5 . . F5 . . A5 . C6 . A5 . G5 . F5 . | E5 . G5 . C6 . G5 . E5 . . . . . . . |
      D5 . F5 . A5 . F5 . D5 . E5 . F5 . . . | G5 . D5 . G5 . A5 . B5 . . . D6 . . . | C6 . . G5 . . E5 . G5 . A5 . G5 . E5 . | C5 . E5 . G5 . C6 . . . . . . . . .`) },
  };
  const CH = { C: [48, 52, 55], 'A-': [45, 52, 60], F: [41, 57, 60], G: [43, 55, 59], 'D-': [50, 53, 57], 'E-': [40, 55, 59], Bb: [46, 53, 58], 'G-': [43, 55, 58], 'F^': [41, 57, 60, 64], 'E-7': [40, 55, 59, 62], 'D-7': [50, 53, 57, 60], 'C^': [48, 52, 55, 59], G7: [43, 53, 59, 62], 'A-7': [45, 55, 60, 64], G6: [43, 55, 59, 64] };

  function init() {
    if (ac) { ac.resume?.(); return true; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; ac = new A();
    out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination); music = ac.createGain(); fx = ac.createGain(); music.gain.value = on.bgm ? .34 : 0; fx.gain.value = on.sfx ? .7 : 0; music.connect(out); fx.connect(out);
    echo = ac.createDelay(.6); echo.delayTime.value = .24; const back = ac.createGain(), wet = ac.createGain(); back.gain.value = .26; wet.gain.value = .3; echo.connect(back).connect(echo); echo.connect(wet).connect(music); return true;
  }
  function note(type, f, at, len, vol, to = fx, slide = 0) { // เสียงหนึ่งตัว จางเอง
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .006); g.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(g); g.connect(to); o.start(at); o.stop(at + len + .03); return g;
  }
  let hiss = null; const noise = (at, len, vol, freq, to = music) => { if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; f.type = freq > 3000 ? 'highpass' : 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0008, at + len); s.connect(f).connect(g).connect(to); s.start(at); s.stop(at + len + .02); };
  const VOICE = {
    box(m, at, len) { note('sine', hz(m), at, .9 + len, .3, music).connect(echo); note('sine', hz(m) * 2.01, at, .5, .1, music); note('triangle', hz(m) * 4, at, .12, .05, music); },
    pluck(m, at, len) { note('triangle', hz(m), at, .7 + len * .6, .3, music).connect(echo); note('sine', hz(m) * 2, at, .22, .12, music); note('sine', hz(m) * 3, at, .08, .05, music); },
    keys(m, at, len) { note('sine', hz(m), at, 1.3 + len, .3, music).connect(echo); note('sine', hz(m) * 1.004, at, 1.1 + len, .14, music); note('sine', hz(m) * 4, at, .16, .05, music); },
    wood(m, at) { note('sine', hz(m), at, .34, .36, music).connect(echo); note('sine', hz(m) * 3.93, at, .07, .13, music); note('triangle', hz(m) * 2, at, .12, .06, music); },
  };
  function tick() { // วางโน้ตล่วงหน้าเล็กน้อย จังหวะจึงไม่สะดุดเวลาภาพหนัก
    if (!tune) return; const T = TUNES[tune], len = 60 / (T.bpm * rush) / 4, chords = T.ch ||= T.chords.split(' ');
    while (next < ac.currentTime + .18) {
      const i = step % T.mel.length, s = i % 16, at = next + (s % 2 ? len * .12 : 0), m = T.mel[i], c = CH[chords[i >> 4]];
      if (m > 0) { let hold = 0; while (T.mel[(i + hold + 1) % T.mel.length] === -1) hold++; VOICE[T.lead](m, at, hold * len); }
      if (T.feel) { // ดีดเบาๆ: เบสจังหวะ 1 กับ 3 คอร์ดลงจังหวะยก
        const calm = T.feel === 'calm'; if (s === 0 || s === 8) note('triangle', hz(c[0] - (c[0] > 47 ? 12 : 0) + (s === 8 ? 7 : 0)), at, calm ? 1.1 : .5, .3, music); if (!calm && s === 14) note('triangle', hz(c[0] - (c[0] > 47 ? 12 : 0) + 7), at, .2, .16, music);
        if (calm ? s % 4 === 2 : [3, 6, 11].includes(s)) calm ? note('sine', hz(c[1 + (s >> 2) % 3] + 12), at, .9, .11, music) : c.slice(1).forEach((n, k) => note('triangle', hz(n), at + k * .018, .34, .085, music)); if (!calm && s % 4 === 2) noise(at, .03, .022, 7000);
        next += len; step++; continue;
      }
      if (s === 0 || s === 8 || tune === 'play' && (s === 6 || s === 14)) note('triangle', hz(c[0] - (c[0] > 47 ? 12 : 0) + (s === 8 ? 7 : 0)), at, .3, .34, music);
      if (s % 8 === 4 || tune === 'play' && s % 4 === 2) c.slice(1).forEach((n, k) => note('triangle', hz(n), at + k * .012, .16, .1, music));
      if (tune === 'play') { if (s % 4 === 2) noise(at, .04, .06, 7000); if (drums) { if (s % 8 === 0) note('sine', 130, at, .16, .5, music, .35); if (s % 8 === 4) noise(at, .11, .14, 1800); if (s % 2) noise(at, .03, .05, 8000); } }
      next += len; step++;
    }
  }
  // เสียงรอบตัว: คลื่นเบาๆ นกตอนกลางวัน จิ้งหรีดตอนค่ำ ฝนตอนฝนตก
  let mood = 'day', wave = null, nextCry = 0; function around() {
    const t = ac.currentTime, wet = mood === 'rain' || mood === 'storm'; if (!wave) { const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * .97 + (Math.random() * 2 - 1) * .06; d[i] = v; } const fade = ac.sampleRate * .2; for (let i = 0; i < fade; i++) d[i] = d[i] * (i / fade) + d[d.length - fade + i] * (1 - i / fade); wave = { s: ac.createBufferSource(), g: ac.createGain(), f: ac.createBiquadFilter() }; wave.s.buffer = b; wave.s.loop = true; wave.s.loopEnd = 2.8; wave.f.type = 'lowpass'; wave.g.gain.value = 0; wave.s.connect(wave.f).connect(wave.g).connect(music); wave.s.start(); }
    wave.f.frequency.setTargetAtTime(wet ? 4200 : 620, t, .3); wave.g.gain.setTargetAtTime(wet ? 1.1 : .34 + .26 * Math.sin(t * .75), t, .4);
    if (t > nextCry) { if (mood === 'night') { for (let i = 0; i < 9; i++) note('sine', 4150 + Math.random() * 30, t + i * .055, .04, .028, music); nextCry = t + .9 + Math.random() * 1.6; } else if (!wet) { const f = 2300 + Math.random() * 1500, n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) note('sine', f * (1 + (i % 2) * .16), t + .05 + i * .13, .1, .05, music, .78 + Math.random() * .5); nextCry = t + 2.5 + Math.random() * 5; } else nextCry = t + 1; }
  }
  const S = { // เสียงประกอบ
    blip: (t, k = 72) => { const n = k + [0, 2, 4, 7, 9][Math.random() * 5 | 0]; note('triangle', hz(n), t, .07, .2, fx, 1.12); note('square', hz(n), t, .035, .025); }, whoosh: t => { noise(t, .34, .1, 1400, fx); note('sine', 300, t, .34, .12, fx, 2.4); },
    tap: t => note('sine', 620, t, .09, .3, fx, 1.5), dot: (t, k = 0) => { const n = [72, 74, 76, 79, 81, 84, 86, 88][k % 8]; note('sine', hz(n), t, .2, .35); note('triangle', hz(n + 12), t, .08, .1); }, undo: t => note('sine', 520, t, .14, .28, fx, .6),
    key: (t, k = 0) => note('triangle', hz(72 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][k]), t, .14, .3), no: t => { note('square', 210, t, .12, .1); note('square', 160, t + .13, .2, .1); },
    ding: t => { note('sine', 1318, t, .7, .3); note('sine', 1047, t + .16, .9, .3); }, hop: t => note('sine', 330, t, .12, .22, fx, 1.9), get: t => [76, 79, 83, 88].forEach((n, i) => note('triangle', hz(n), t + i * .06, .3, .26)), chat: (t, k = 60) => { for (let i = 0; i < 6; i++) note('square', hz(k + [0, 4, 2, 7, 3, 5][i] + Math.random() * 3), t + i * .075, .06, .07); },
    bump: t => { note('sine', 190, t, .26, .6, fx, .4); noise(t, .12, .3, 900, fx); [0, .12, .24].forEach((d, i) => note('triangle', 880 - i * 120, t + .12 + d, .12, .14)); }, sad: t => [67, 66, 65, 63].forEach((n, i) => note('triangle', hz(n), t + i * .2, i === 3 ? .7 : .22, .3)), win: t => { [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => { note('triangle', hz(n), t + i * .1, .34, .3); note('sine', hz(n + 12), t + i * .1, .2, .1); }); [72, 76, 79, 84].forEach(n => note('sine', hz(n), t + .75, 1, .14)); },
    star: (t, k = 0) => { [84, 88, 91][k] && [0, 7, 12].forEach((d, i) => note('sine', hz([84, 88, 91][k] + d), t + i * .05, .5, .22)); }, count: t => note('square', 1200, t, .025, .05), fast: t => note('sawtooth', 300, t, .24, .1, fx, 3), pop: t => { note('sine', 140, t, .5, .4, fx, .5); noise(t + .02, .3, .2, 2500, fx); }, drip: t => note('sine', 900, t, .12, .2, fx, .4),
  };
  return {
    init, play(name, arg) { if (on.sfx && init()) try { S[name](ac.currentTime + .005, arg); } catch {} },
    bgm(name, d = false) { drums = d; if (!init()) return; if (tune !== name) { tune = name; step = 0; next = ac.currentTime + .08; } clearInterval(timer); timer = setInterval(() => { tick(); around(); }, 50); }, ambient(k) { mood = k; },
    rush(k) { rush = k; }, stop() { clearInterval(timer); tune = null; wave?.g.gain.setTargetAtTime(0, ac.currentTime, .1); }, hush(q) { if (ac) q ? ac.suspend() : ac.resume(); },
    set(k, v) { on[k] = v; if (ac) (k === 'bgm' ? music : fx).gain.setTargetAtTime(v ? k === 'bgm' ? .34 : .7 : 0, ac.currentTime, .05); }, get on() { return on; }, TUNES, CH,
    // เรนเดอร์เป็นไฟล์สำหรับตรวจ (ใช้ในชุดทดสอบ)
    async render(name, sec) { const A = new OfflineAudioContext(1, 44100 * sec, 44100), keep = [ac, out, music, fx, echo, tune, next, step, drums, hiss]; ac = A; hiss = null; music = A.createGain(); music.gain.value = .5; music.connect(A.destination); fx = music; echo = A.createDelay(.6); echo.delayTime.value = .24; const w = A.createGain(); w.gain.value = .3; echo.connect(w).connect(music); tune = name; next = 0; step = 0; drums = true; const T = TUNES[name], len = 60 / T.bpm / 4; while (next < sec - .3) { const lim = next + len; const fake = ac; ac = new Proxy(fake, { get: (o, k) => k === 'currentTime' ? lim - .19 : typeof o[k] === 'function' ? o[k].bind(o) : o[k] }); tick(); ac = fake; } const b = await A.startRendering(); [ac, out, music, fx, echo, tune, next, step, drums, hiss] = keep; return b.getChannelData(0); },
  };
})();
