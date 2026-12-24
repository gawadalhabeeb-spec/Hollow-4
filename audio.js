/* All music, ambience and sound effects are synthesised live — no audio files. */
'use strict';
const Sound = (() => {
  let ac, master, musicBus, sfxBus, ambBus, noiseBuf, timer;
  let mood = null, nextBeat = 0, beat = 0;
  const amb = {};
  const vol = { music: .7, sfx: .8, voice: true };

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    master = ac.createDynamicsCompressor(); master.connect(ac.destination);
    musicBus = ac.createGain(); sfxBus = ac.createGain(); ambBus = ac.createGain();
    musicBus.connect(master); sfxBus.connect(master); ambBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    apply();
    timer = setInterval(schedule, 120);
  }
  function apply() {
    if (!ac) return;
    musicBus.gain.value = vol.music * .55;
    sfxBus.gain.value = vol.sfx;
    ambBus.gain.value = vol.sfx * .7;
  }

  function tone(f, t, dur, { type = 'sine', g = .2, bus = sfxBus, a = .01, f2, lp, pan } = {}) {
    if (!ac) return;
    const o = ac.createOscillator(), e = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(g, t + a);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let last = o;
    if (lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); last = fl; }
    last.connect(e);
    out(e, bus, pan);
    o.start(t); o.stop(t + dur + .05);
  }
  function noise(t, dur, { type = 'bandpass', f = 1000, q = 1, g = .2, bus = sfxBus, a = .005, f2, pan } = {}) {
    if (!ac) return;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const e = ac.createGain();
    e.gain.setValueAtTime(0.0001, t);
    e.gain.linearRampToValueAtTime(g, t + a);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(e); out(e, bus, pan);
    s.start(t, Math.random()); s.stop(t + dur + .05);
  }
  function out(node, bus, pan) {
    if (pan != null && ac.createStereoPanner) {
      const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node.connect(p); p.connect(bus);
    } else node.connect(bus);
  }

  /* ---------- music ---------- */
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  const MOODS = {
    title:   { bpm: 54, chords: [[45, 52, 60, 64], [41, 48, 57, 64], [38, 45, 53, 60], [40, 47, 56, 59]], bell: .35, lead: [76, 72, 71, 69, 64] },
    station: { bpm: 50, chords: [[40, 47, 55], [40, 48, 55], [38, 45, 53], [35, 47, 54]], bell: .14, lead: [76, 79, 71, 74] },
    street:  { bpm: 66, chords: [[43, 50, 58, 62], [39, 46, 55, 62], [41, 48, 56, 60], [38, 45, 53, 57]], bell: .22, lead: [70, 74, 77, 79, 74], bass: 1 },
    home:    { bpm: 56, chords: [[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]], bell: .4, lead: [72, 76, 79, 83, 74] },
    lab:     { bpm: 72, chords: [[37, 44, 52], [37, 45, 52], [36, 43, 52], [37, 44, 53]], bell: .2, lead: [73, 80, 76, 68], tick: 1 },
    chase:   { bpm: 148, chords: [[33, 45, 48], [33, 45, 48], [34, 46, 49], [32, 44, 47]], bell: .1, lead: [69, 70, 68], bass: 2, drums: 1 },
    reveal:  { bpm: 46, chords: [[38, 50, 57, 65], [34, 46, 53, 62], [36, 48, 55, 64], [33, 45, 52, 61]], bell: .5, lead: [81, 77, 76, 74, 69] },
    ice:     { bpm: 52, chords: [[42, 49, 57, 61], [38, 45, 54, 61], [40, 47, 56, 59], [37, 44, 52, 56]], bell: .45, lead: [85, 88, 81, 80, 92] },
    memory:  { bpm: 60, chords: [[46, 53, 62, 65], [43, 50, 58, 65], [39, 46, 55, 62], [41, 48, 57, 60]], bell: .55, lead: [77, 82, 74, 72, 70], detune: 14 },
    tension: { bpm: 80, chords: [[31, 43, 49], [31, 43, 49], [32, 44, 50], [30, 42, 48]], bell: .08, lead: [73, 74], bass: 1, tick: 1 },
  };
  function setMood(m) { if (m === mood) return; mood = m; beat = 0; if (ac) nextBeat = ac.currentTime + .1; }
  function schedule() {
    if (!ac || !mood || !MOODS[mood]) return;
    const M = MOODS[mood], sp = 60 / M.bpm;
    if (nextBeat < ac.currentTime - 1) nextBeat = ac.currentTime + .05;
    while (nextBeat < ac.currentTime + .4) {
      const t = nextBeat, b = beat % 8, chord = M.chords[Math.floor(beat / 8) % M.chords.length];
      if (b === 0) for (const n of chord) {
        tone(N(n), t, sp * 8.6, { type: 'triangle', g: .07, a: sp * 2, bus: musicBus, lp: 1300 });
        tone(N(n) * (1 + (M.detune || 5) / 2000), t, sp * 8.6, { type: 'sawtooth', g: .018, a: sp * 3, bus: musicBus, lp: 600 });
      }
      if (Math.random() < M.bell) {
        const n = M.lead[(Math.random() * M.lead.length) | 0];
        tone(N(n), t + (Math.random() < .5 ? sp / 2 : 0), 2.4, { g: .06, bus: musicBus });
        tone(N(n + 12), t + sp * .75, 1.4, { g: .015, bus: musicBus });
      }
      if (M.bass === 1 && (b === 0 || b === 3 || b === 6)) tone(N(chord[0] - 12), t, sp * 1.4, { type: 'sine', g: .22, bus: musicBus });
      if (M.bass === 2) {
        tone(N(chord[0]), t, sp * .45, { type: 'sawtooth', g: .12, bus: musicBus, lp: 500 });
        tone(N(chord[0] + (b % 2 ? 7 : 0)), t + sp / 2, sp * .45, { type: 'sawtooth', g: .09, bus: musicBus, lp: 420 });
      }
      if (M.drums) {
        tone(110, t, .18, { g: .35, f2: 40, bus: musicBus });
        if (b % 2) noise(t, .12, { type: 'highpass', f: 1800, g: .12, bus: musicBus });
        noise(t + sp / 2, .04, { type: 'highpass', f: 6000, g: .07, bus: musicBus });
      }
      if (M.tick && b % 2 === 0) noise(t, .03, { f: 3200, q: 8, g: .09, bus: musicBus });
      nextBeat += sp; beat++;
    }
  }

  /* ---------- ambience ---------- */
  function loopNoise(type, f, q, g, lfoRate, lfoDepth) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const gn = ac.createGain(); gn.gain.value = g;
    s.connect(fl); fl.connect(gn); gn.connect(ambBus); s.start(0, Math.random());
    const nodes = [s];
    if (lfoRate) {
      const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = lfoRate; lg.gain.value = lfoDepth;
      l.connect(lg); lg.connect(fl.frequency); l.start(); nodes.push(l);
    }
    return { gain: gn, nodes };
  }
  function loopHum(f, g) {
    const gn = ac.createGain(); gn.gain.value = g; gn.connect(ambBus);
    const nodes = [1, 2.01, 3.02].map((m, i) => {
      const o = ac.createOscillator(), og = ac.createGain();
      o.frequency.value = f * m; og.gain.value = 1 / (i * 2 + 1); o.connect(og); og.connect(gn); o.start(); return o;
    });
    return { gain: gn, nodes };
  }
  const AMB = {
    rain: () => loopNoise('bandpass', 2600, .35, .2),
    rainIn: () => loopNoise('lowpass', 700, .5, .22),
    wind: () => loopNoise('bandpass', 420, 2.5, .28, .11, 220),
    hum: () => loopHum(55, .09),
    lab: () => loopHum(100, .045),
    water: () => loopNoise('lowpass', 420, 3, .25, .7, 200),
    static: () => loopNoise('bandpass', 1800, .8, 0),
  };
  function setAmbience(list) {
    if (!ac) return;
    for (const k in amb) if (!list.includes(k) && k !== 'static') { amb[k].nodes.forEach(n => n.stop()); amb[k].gain.disconnect(); delete amb[k]; }
    for (const k of list) if (!amb[k] && AMB[k]) amb[k] = AMB[k]();
  }
  function staticLevel(v, tuneF) {
    if (!ac) return;
    if (!amb.static) amb.static = AMB.static();
    amb.static.gain.gain.setTargetAtTime(v, ac.currentTime, .05);
    if (tuneF && v > 0 && Math.random() < .25) tone(300 + (tuneF - 88) * 90, ac.currentTime, .12, { g: v * .12, f2: 200 + Math.random() * 1400 });
  }

  /* ---------- effects ---------- */
  function play(name, opt = {}) {
    if (!ac) return;
    const t = ac.currentTime, pan = opt.pan, v = opt.vol == null ? 1 : opt.vol;
    switch (name) {
      case 'step': {
        const s = opt.surface || 'tile';
        const m = { tile: [900, 2, .16], asphalt: [620, 1, .17], metal: [1800, 6, .2], ice: [3600, 3, .09], water: [1200, .7, .3], wood: [420, 2, .2], concrete: [500, 1.2, .2], snow: [2400, .5, .12] }[s] || [800, 1, .15];
        noise(t, s === 'water' ? .16 : .07, { f: m[0] * (.85 + Math.random() * .3), q: m[1], g: m[2] * v, pan });
        if (s === 'metal') tone(210 + Math.random() * 40, t, .09, { type: 'triangle', g: .06 * v, pan });
        break;
      }
      case 'heavy': tone(70, t, .25, { g: .6 * v, f2: 35, pan }); noise(t, .12, { type: 'lowpass', f: 300, g: .4 * v, pan }); break;
      case 'jump': noise(t, .12, { f: 700, f2: 1500, g: .09 }); break;
      case 'land': noise(t, .14, { type: 'lowpass', f: 500, g: .35 * v }); break;
      case 'door': noise(t, .9, { type: 'lowpass', f: 900, f2: 120, g: .35 }); tone(90, t, .8, { type: 'sawtooth', g: .12, f2: 55, lp: 600 }); tone(60, t + .75, .25, { g: .4 }); break;
      case 'locked': tone(140, t, .12, { type: 'square', g: .1 }); tone(120, t + .14, .16, { type: 'square', g: .1 }); break;
      case 'beep': tone(880 + (opt.n || 0) * 55, t, .09, { type: 'square', g: .07 }); break;
      case 'ok': [660, 880, 1320].forEach((f, i) => tone(f, t + i * .1, .3, { type: 'triangle', g: .14 })); break;
      case 'fail': tone(180, t, .5, { type: 'sawtooth', g: .18, f2: 90, lp: 900 }); break;
      case 'pickup': tone(740, t, .12, { type: 'triangle', g: .14 }); tone(1110, t + .08, .25, { type: 'triangle', g: .12 }); break;
      case 'paper': noise(t, .25, { type: 'highpass', f: 2500, g: .12 }); noise(t + .1, .18, { type: 'highpass', f: 4000, g: .08 }); break;
      case 'click': tone(1400, t, .04, { type: 'square', g: .05 }); break;
      case 'generator': tone(30, t, 2.2, { type: 'sawtooth', g: .25, f2: 95, a: .8, lp: 500 }); noise(t, 1.8, { type: 'lowpass', f: 200, f2: 900, g: .25, a: .9 }); break;
      case 'elevator': tone(75, t, 3.2, { type: 'sawtooth', g: .14, a: .5, lp: 300 }); noise(t, 3.2, { type: 'lowpass', f: 250, g: .2, a: .5 }); tone(1046, t + 3, .6, { g: .14 }); break;
      case 'whistle': [392, 466, 523].forEach(f => tone(f, t, 2.6, { type: 'triangle', g: .06 * v, a: .5, f2: f * .94, lp: 1500 })); noise(t, 2.4, { f: 1400, q: 3, g: .03 * v, a: .6 }); break;
      case 'sting': [110, 116.5, 233, 466, 494].forEach(f => tone(f, t, 2.2, { type: 'sawtooth', g: .09, lp: 2000, f2: f * .96 })); noise(t, .6, { f: 3000, f2: 200, g: .2 }); break;
      case 'heart': tone(60, t, .14, { g: .5 * v, f2: 40 }); tone(55, t + .18, .14, { g: .35 * v, f2: 36 }); break;
      case 'glitch': for (let i = 0; i < 8; i++) tone(200 + Math.random() * 2400, t + i * .035, .03, { type: 'square', g: .06 }); break;
      case 'zap': noise(t, .25, { f: 4000, q: 2, g: .25 }); tone(1200, t, .25, { type: 'sawtooth', g: .08, f2: 80 }); break;
      case 'crack': noise(t, .3, { type: 'highpass', f: 3000, g: .2 }); tone(2000, t, .12, { g: .05, f2: 600 }); break;
      case 'portal': tone(55, t, 4, { type: 'sawtooth', g: .2, f2: 440, a: 1.5, lp: 1200 }); noise(t, 4, { f: 200, f2: 3000, g: .25, a: 2 }); break;
      case 'splash': noise(t, 1.6, { type: 'lowpass', f: 2500, f2: 200, g: .45, a: .1 }); for (let i = 0; i < 12; i++) tone(300 + Math.random() * 500, t + .3 + i * .12, .1, { g: .05, f2: 900 }); break;
      case 'blip': tone((opt.pitch || 300) * (1 + Math.random() * .12), t, .045, { type: 'square', g: .025 }); break;
      case 'drip': tone(900 + Math.random() * 700, t, .09, { g: .05, f2: 1900, pan: Math.random() * 2 - 1 }); break;
      case 'static': noise(t, opt.dur || .7, { f: 1900, q: .7, g: .18 }); break;
    }
  }

  /* Spoken lines use the device's own speech voice over a burst of radio static. */
  function speak(text, who) {
    if (!vol.voice || !window.speechSynthesis || vol.sfx <= 0) return false;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.toLowerCase());
      u.lang = 'en-US';
      const P = { luna: [1.35, .95], voss: [.7, .85], voice: [.35, .75], listener: [.1, .6], e9: [.8, .85], radio: [.6, .85], echo: [1.6, .7] }[who] || [1, .95];
      u.pitch = P[0]; u.rate = P[1]; u.volume = vol.sfx;
      speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }
  function hush() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} }

  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) { ac.suspend(); hush(); } else ac.resume();
  });

  return { init, apply, vol, setMood, setAmbience, staticLevel, play, speak, hush, get mood() { return mood; } };
})();
