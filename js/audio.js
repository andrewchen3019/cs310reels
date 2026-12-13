// Generated audio: a unique generative track per reel (Web Audio), UI sound effects, and slide narration (speechSynthesis).
// Nothing is downloaded; audio only starts after the viewer taps a sound button (browser autoplay rules).
//
// Every reel gets its own track: the reel id seeds the style (10 genres), key, mode, tempo, chord
// progressions, two melodic motifs, the drum variation and the timbre. Tracks have an intro, A/B
// sections and fills, and run through a shared reverb + tempo-synced delay.
(() => {
  const A = {
    ctx: null, master: null, music: null, sfx: null, bus: null, rev: null, dly: null,
    musicOn: false, voiceOn: false, playing: true, ducked: false,
    track: null, step: 0, nextTime: 0, timer: 0, noise: null, waves: {},
  };

  // ---------- seeded randomness ----------
  const hashStr = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const rngFrom = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const rand = Math.random;

  // ---------- music theory ----------
  const MODES = {
    ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10],
    "harmonic minor": [0, 2, 3, 5, 7, 8, 11],
  };
  const NOTE = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function degToMidi(T, deg, oct = 0) {
    const sc = MODES[T.mode], n = sc.length, o = Math.floor(deg / n), k = ((deg % n) + n) % n;
    return T.root + 12 * (oct + o) + sc[k];
  }
  const chordMidi = (T, d, oct = 0, size = 4) => [0, 2, 4, 6, 8].slice(0, size).map((k) => degToMidi(T, d + k, oct));

  // ---------- styles ----------
  // progs are scale degrees (0 = tonic), 4 bars each. steps = 16ths per bar.
  const STYLES = {
    lofi:      { label: "lofi hip-hop", gain: 1.2, bpm: [70, 86], steps: 16, swing: 0.2, modes: ["dorian", "aeolian", "ionian"], low: 50,
                 progs: [[0, 5, 3, 4], [1, 4, 0, 5], [3, 4, 2, 5], [5, 3, 0, 4], [0, 3, 6, 2]], density: 0.28 },
    synthwave: { label: "synthwave", gain: 0.8, bpm: [96, 112], steps: 16, swing: 0, modes: ["aeolian", "dorian"], low: 45,
                 progs: [[0, 5, 2, 6], [0, 3, 5, 4], [5, 3, 0, 4], [0, 6, 5, 6]], density: 0.4 },
    chiptune:  { label: "chiptune", gain: 1.6, bpm: [132, 152], steps: 16, swing: 0, modes: ["ionian", "mixolydian", "aeolian"], low: 52,
                 progs: [[0, 4, 5, 3], [0, 3, 4, 4], [5, 3, 0, 4], [0, 5, 3, 4]], density: 0.55 },
    jazz:      { label: "jazz trio", gain: 1.2, bpm: [104, 132], steps: 16, swing: 0.33, modes: ["ionian", "dorian", "mixolydian"], low: 48,
                 progs: [[1, 4, 0, 0], [1, 4, 0, 5], [2, 5, 1, 4], [0, 5, 1, 4]], density: 0.32 },
    ambient:   { label: "ambient", gain: 1.5, bpm: [58, 70], steps: 16, swing: 0, modes: ["lydian", "ionian", "dorian"], low: 48,
                 progs: [[0, 3, 5, 4], [0, 4, 3, 3], [5, 3, 0, 0], [0, 1, 3, 0]], density: 0.16 },
    trap:      { label: "trap", gain: 0.45, bpm: [132, 146], steps: 16, swing: 0, modes: ["aeolian", "phrygian", "harmonic minor"], low: 45,
                 progs: [[0, 0, 5, 4], [0, 5, 3, 4], [0, 1, 0, 6], [0, 3, 0, 4]], density: 0.3 },
    bossa:     { label: "bossa nova", gain: 1.2, bpm: [120, 136], steps: 16, swing: 0.06, modes: ["ionian", "dorian"], low: 48,
                 progs: [[0, 1, 4, 0], [1, 4, 0, 5], [0, 3, 2, 5], [3, 2, 1, 4]], density: 0.3 },
    dnb:       { label: "liquid drum & bass", gain: 0.7, bpm: [168, 176], steps: 16, swing: 0, modes: ["aeolian", "dorian"], low: 45,
                 progs: [[0, 5, 2, 6], [0, 3, 5, 4], [5, 6, 0, 0], [0, 6, 5, 3]], density: 0.2 },
    waltz:     { label: "music-box waltz", gain: 2.0, bpm: [84, 100], steps: 12, swing: 0, modes: ["ionian", "lydian", "harmonic minor"], low: 53,
                 progs: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 1, 4, 0], [5, 3, 4, 0]], density: 0.45 },
    acid:      { label: "acid techno", gain: 0.75, bpm: [122, 130], steps: 16, swing: 0, modes: ["phrygian", "aeolian", "dorian"], low: 45,
                 progs: [[0, 0, 0, 0], [0, 0, 5, 5], [0, 1, 0, 6], [0, 0, 3, 3]], density: 0.2 },
  };
  // each topic leans on a couple of genres; the reel picks one
  const TOPIC_STYLES = {
    kernel: ["synthwave", "acid", "dnb"], procs: ["chiptune", "dnb", "lofi"], syscalls: ["bossa", "jazz", "chiptune"],
    vm: ["ambient", "lofi", "synthwave"], sync: ["acid", "trap", "jazz"], sched: ["dnb", "chiptune", "acid"],
    devio: ["trap", "synthwave", "chiptune"], fs: ["jazz", "lofi", "bossa"], power: ["waltz", "ambient", "lofi"],
    virt: ["synthwave", "ambient", "dnb"], security: ["trap", "acid", "synthwave"], arch: ["jazz", "waltz", "bossa"],
    labs: ["lofi", "chiptune", "bossa"], gpu: ["dnb", "synthwave", "acid"], exam: ["lofi", "ambient", "jazz", "waltz"],
  };
  const ADJ = ["midnight", "neon", "quiet", "drifting", "velvet", "static", "after-hours", "sleepless", "golden", "lucid",
               "hazy", "electric", "paper", "rainy", "lunar", "low-power", "fractured", "slow", "infinite", "soft"];
  const NOUN = {
    kernel: ["trap door", "trampoline", "supervisor", "ecall", "stvec"], procs: ["fork bomb", "zombie", "context switch", "runnable"],
    syscalls: ["file descriptor", "pipe dream", "exec", "dup2"], vm: ["page walk", "TLB miss", "copy-on-write", "address space"],
    sync: ["spinlock", "critical section", "lost wakeup", "deadlock"], sched: ["vruntime", "time slice", "round robin", "run queue"],
    devio: ["interrupt", "DMA", "PLIC", "UART"], fs: ["inode", "journal", "cylinder group", "superblock"],
    power: ["C-state", "suspend", "DVFS", "wakelock"], virt: ["hypervisor", "VM exit", "shadow table", "nested walk"],
    security: ["side channel", "capability", "reference monitor", "salt"], arch: ["microkernel", "unikernel", "IPC", "exokernel"],
    labs: ["usertests", "make qemu", "grade script", "panic"], gpu: ["warp", "KV cache", "pinned page", "SM"],
    exam: ["final", "cheat sheet", "all-nighter", "partial credit"],
  };

  function genMotif(r, st) {
    const out = []; let prev = pick(r, [0, 2, 4]);
    for (let i = 0; i < st.steps; i++) {
      const strong = i % 4 === 0;
      if (r() > (strong ? st.density + 0.25 : st.density)) { out.push(null); continue; }
      let deg = strong ? pick(r, [0, 2, 4, 7]) : prev + pick(r, [-2, -1, 1, 1, 2, 3]);
      deg = Math.max(-3, Math.min(9, deg)); prev = deg;
      out.push({ deg, len: strong ? pick(r, [2, 3, 4]) : pick(r, [1, 1, 2]), vel: strong ? 1 : 0.7 + r() * 0.3 });
    }
    return out;
  }
  function genAcid(r) {
    return Array.from({ length: 16 }, () => (r() < 0.25 ? null : {
      deg: pick(r, [0, 0, 0, 2, 4, 7, -3, 1, 3]), oct: r() < 0.22 ? 1 : 0, accent: r() < 0.3, slide: r() < 0.2,
    }));
  }

  const TRACKS = {};
  function makeTrack(reelId, topicId) {
    const key = reelId || topicId || "x";
    if (TRACKS[key]) return TRACKS[key];
    const r = rngFrom(hashStr(key));
    const styleName = pick(r, TOPIC_STYLES[topicId] || ["lofi"]);
    const st = STYLES[styleName];
    const pc = Math.floor(r() * 12);
    const T = {
      key, styleName, style: st, mode: pick(r, st.modes), root: st.low + ((pc - st.low % 12 + 12) % 12),
      bpm: st.bpm[0] + Math.floor(r() * (st.bpm[1] - st.bpm[0] + 1)),
      progA: pick(r, st.progs), progB: pick(r, st.progs),
      motifA: genMotif(r, st), motifB: genMotif(r, st), acid: genAcid(r), acidB: genAcid(r),
      v: Math.floor(r() * 3), cut: 0.7 + r() * 0.6, det: 4 + r() * 10, arp: pick(r, [[0, 1, 2, 3], [0, 2, 1, 3], [0, 1, 2, 1], [3, 2, 1, 0]]),
    };
    T.pc = (T.root % 12);
    T.title = `${pick(r, ADJ)} ${pick(r, NOUN[topicId] || NOUN.exam)}`;
    T.info = `“${T.title}” · ${st.label} · ${T.bpm} bpm · ${NOTE[T.pc]} ${T.mode}`;
    return (TRACKS[key] = T);
  }

  function init() {
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    const c = (A.ctx = new AC());
    A.master = c.createGain(); A.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    A.master.connect(comp).connect(c.destination);
    A.music = c.createGain(); A.music.gain.value = 0.0001; A.music.connect(A.master);
    A.bus = c.createGain(); A.bus.gain.value = 1; A.bus.connect(A.music);
    A.sfx = c.createGain(); A.sfx.gain.value = 0.5; A.sfx.connect(A.master);
    const len = c.sampleRate;
    A.noise = c.createBuffer(1, len, c.sampleRate);
    const d = A.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // reverb: generated stereo impulse
    A.rev = c.createConvolver();
    const il = Math.floor(c.sampleRate * 2.6), imp = c.createBuffer(2, il, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const x = imp.getChannelData(ch); for (let i = 0; i < il; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / il, 3); }
    A.rev.buffer = imp;
    const revOut = c.createGain(); revOut.gain.value = 0.5; A.rev.connect(revOut).connect(A.music);
    // tempo-synced feedback delay
    A.dly = c.createDelay(2); const fb = c.createGain(), dlp = c.createBiquadFilter(), dOut = c.createGain();
    fb.gain.value = 0.38; dlp.type = "lowpass"; dlp.frequency.value = 2600; dOut.gain.value = 0.55;
    A.dly.connect(dlp).connect(fb).connect(A.dly); dlp.connect(dOut).connect(A.music);
    // pulse waves for chiptune
    for (const duty of [0.125, 0.25, 0.5]) {
      const n = 40, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
      A.waves[duty] = c.createPeriodicWave(re, im);
    }
    return true;
  }

  // ---------- building blocks ----------
  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  // output node with optional reverb / delay sends
  function out(rev = 0, dly = 0, dest) {
    const g = A.ctx.createGain(); g.connect(dest || A.bus);
    if (rev) { const s = A.ctx.createGain(); s.gain.value = rev; g.connect(s).connect(A.rev); }
    if (dly) { const s = A.ctx.createGain(); s.gain.value = dly; g.connect(s).connect(A.dly); }
    return g;
  }
  function osc(type, f, t, dur, peak, dest, a = 0.01) {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    if (A.waves[type]) o.setPeriodicWave(A.waves[type]); else o.type = type;
    o.frequency.setValueAtTime(f, t);
    env(g, t, a, peak, dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + a + dur + 0.05);
    return o;
  }
  function noiseHit(t, dur, peak, type, freq, dest, q = 1, a = 0.002) {
    const s = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain();
    s.buffer = A.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    env(g, t, a, peak, dur);
    s.connect(f).connect(g).connect(dest);
    s.start(t, Math.random() * 0.5); s.stop(t + a + dur + 0.05);
  }

  // ---------- drums ----------
  function kick(t, kind = "punch", v = 1) {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain(), d = out(0.02);
    const K = { punch: [150, 45, 0.28, 0.9], soft: [100, 48, 0.22, 0.55], "808": [62, 38, 0.95, 0.9], chip: [220, 40, 0.1, 0.5] }[kind];
    if (kind === "chip") o.type = "square";
    o.frequency.setValueAtTime(K[0], t); o.frequency.exponentialRampToValueAtTime(K[1], t + (kind === "808" ? 0.4 : 0.1));
    env(g, t, 0.003, K[3] * v, K[2]);
    o.connect(g).connect(d); o.start(t); o.stop(t + K[2] + 0.1);
    if (kind === "punch") noiseHit(t, 0.015, 0.25 * v, "highpass", 3000, d);
  }
  function snare(t, kind = "acoustic", v = 1, rev = 0.15) {
    const d = out(rev);
    if (kind === "acoustic") { noiseHit(t, 0.17, 0.35 * v, "bandpass", 1900, d); osc("triangle", 190, t, 0.08, 0.16 * v, d); }
    else if (kind === "clap") { for (let k = 0; k < 3; k++) noiseHit(t + k * 0.011, 0.02, 0.3 * v, "bandpass", 1300, d, 1.4); noiseHit(t + 0.033, 0.2, 0.28 * v, "bandpass", 1200, d, 1.2); }
    else if (kind === "rim") { noiseHit(t, 0.03, 0.3 * v, "bandpass", 2600, d, 4); osc("triangle", 820, t, 0.03, 0.12 * v, d); }
    else if (kind === "brush") noiseHit(t, 0.22, 0.08 * v, "lowpass", 4200, d, 0.7, 0.04);
    else if (kind === "chip") noiseHit(t, 0.08, 0.26 * v, "lowpass", 6000, d);
  }
  const hat = (t, v = 0.06, open = false) => noiseHit(t, open ? 0.22 : 0.035, v, "highpass", 7200, out(0.03));
  const ride = (t, v = 0.05) => { const d = out(0.12); noiseHit(t, 0.45, v, "highpass", 6200, d, 0.8); osc("square", 2350, t, 0.25, v * 0.06, d); };
  const shaker = (t, v = 0.04) => noiseHit(t, 0.05, v, "bandpass", 6500, out(0.05), 1.5, 0.015);
  const crackle = (t) => noiseHit(t, 0.004, 0.02 + rand() * 0.03, "highpass", 2500, A.bus);

  // ---------- instruments ----------
  function keys(m, t, dur, v = 1, dest) { // FM electric piano
    const c = A.ctx, car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain(), f = midi(m);
    car.frequency.value = f; mod.frequency.value = f;
    mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.15, t + 0.7);
    env(g, t, 0.006, 0.07 * v, Math.max(0.4, dur * 1.5));
    mod.connect(mg).connect(car.frequency); car.connect(g).connect(dest || out(0.18, 0.06));
    car.start(t); mod.start(t); car.stop(t + dur * 1.6 + 0.5); mod.stop(t + dur * 1.6 + 0.5);
  }
  function bell(m, t, dur, v = 1, rev = 0.35, dly = 0.25) {
    const c = A.ctx, car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain(), f = midi(m);
    car.frequency.value = f; mod.frequency.value = f * 3.5;
    mg.gain.setValueAtTime(f * 3, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.9);
    env(g, t, 0.003, 0.05 * v, 1.6 + dur);
    mod.connect(mg).connect(car.frequency); car.connect(g).connect(out(rev, dly));
    car.start(t); mod.start(t); car.stop(t + dur + 2); mod.stop(t + dur + 2);
  }
  function sawLead(m, t, dur, v = 1, T) {
    const c = A.ctx, f = c.createBiquadFilter(), g = c.createGain(), d = out(0.25, 0.3);
    f.type = "lowpass"; f.Q.value = 4;
    f.frequency.setValueAtTime(3200 * (T ? T.cut : 1), t); f.frequency.exponentialRampToValueAtTime(700, t + dur + 0.1);
    env(g, t, 0.01, 0.045 * v, dur + 0.15);
    for (const dt of [-1, 1]) { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = midi(m); o.detune.value = dt * (T ? T.det : 8); o.connect(f); o.start(t); o.stop(t + dur + 0.4); }
    f.connect(g).connect(d);
  }
  function pulse(m, t, dur, v = 1, duty = 0.25, dly = 0.12) { osc(duty, midi(m), t, dur, 0.045 * v, out(0.05, dly), 0.004); }
  function pad(notes, t, dur, T, v = 1, bright = 1) {
    const c = A.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = "lowpass"; f.frequency.value = 900 * bright * (T ? T.cut : 1);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03 * v, t + Math.min(1.2, dur * 0.35));
    g.gain.setValueAtTime(0.03 * v, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
    f.connect(g).connect(out(0.5, 0));
    notes.forEach((m) => [-1, 1].forEach((dt) => {
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = midi(m); o.detune.value = dt * (T ? T.det : 8);
      o.connect(f); o.start(t); o.stop(t + dur + 0.8);
    }));
  }
  function pluck(m, t, dur = 0.4, v = 1, bright = 2400, rev = 0.15, dly = 0.1) {
    const c = A.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = "triangle"; o.frequency.value = midi(m);
    f.type = "lowpass"; f.frequency.setValueAtTime(bright, t); f.frequency.exponentialRampToValueAtTime(300, t + dur);
    env(g, t, 0.003, 0.09 * v, dur);
    o.connect(f).connect(g).connect(out(rev, dly)); o.start(t); o.stop(t + dur + 0.1);
  }
  function flute(m, t, dur, v = 1) {
    const c = A.ctx, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(), d = out(0.3, 0.15);
    o.type = "sine"; o.frequency.value = midi(m); lfo.frequency.value = 5.2; lg.gain.value = midi(m) * 0.006;
    lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06 * v, t + 0.07);
    g.gain.setValueAtTime(0.06 * v, t + Math.max(0.08, dur * 0.8)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    o.connect(g).connect(d); o.start(t); lfo.start(t); o.stop(t + dur + 0.2); lfo.stop(t + dur + 0.2);
    noiseHit(t, 0.06, 0.012 * v, "bandpass", midi(m) * 2, d, 2);
  }
  function bassNote(m, t, dur, v = 1, kind = "sine") {
    const d = out(0);
    if (kind === "walk") { osc("triangle", midi(m), t, dur, 0.22 * v, d, 0.01); osc("sine", midi(m), t, dur, 0.2 * v, d, 0.01); }
    else if (kind === "saw") {
      const c = A.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = "sawtooth"; o.frequency.value = midi(m); f.type = "lowpass"; f.Q.value = 3;
      f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(160, t + dur);
      env(g, t, 0.005, 0.2 * v, dur); o.connect(f).connect(g).connect(d); o.start(t); o.stop(t + dur + 0.1);
    } else osc(kind, midi(m), t, dur, 0.32 * v, d, 0.015);
  }
  function sub808(m, t, dur, fromM) {
    const c = A.ctx, o = c.createOscillator(), g = c.createGain(), sh = c.createWaveShaper();
    const curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(2.2 * x); }
    sh.curve = curve;
    o.frequency.setValueAtTime(midi(fromM != null ? fromM : m), t);
    if (fromM != null) o.frequency.exponentialRampToValueAtTime(midi(m), t + 0.09);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.01);
    g.gain.setValueAtTime(0.4, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(sh).connect(g).connect(out(0)); o.start(t); o.stop(t + dur + 0.05);
  }
  function reese(m, t, dur) {
    const c = A.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = "lowpass"; f.frequency.value = 520; f.Q.value = 2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
    g.gain.setValueAtTime(0.16, t + dur * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.connect(g).connect(out(0));
    for (const dt of [-14, 14]) { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = midi(m); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + dur + 0.05); }
  }
  function acid303(m, t, dur, accent, slideFrom, cut) {
    const c = A.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(midi(slideFrom != null ? slideFrom : m), t);
    if (slideFrom != null) o.frequency.exponentialRampToValueAtTime(midi(m), t + dur * 0.5);
    f.type = "lowpass"; f.Q.value = accent ? 18 : 12;
    f.frequency.setValueAtTime(cut * (accent ? 3.2 : 2), t); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + dur * 0.9);
    env(g, t, 0.004, accent ? 0.13 : 0.08, dur);
    o.connect(f).connect(g).connect(out(0.06, 0.16)); o.start(t); o.stop(t + dur + 0.1);
  }

  // ---------- arrangement helpers ----------
  function motif(c, inst, oct = 1) {
    const m = (c.sec ? c.T.motifB : c.T.motifA)[c.i];
    if (m) inst(degToMidi(c.T, c.cd + m.deg, oct), c.t, m.len * c.d16, m.vel);
  }
  const strum = (notes, t, inst, gap = 0.018, ...rest) => notes.forEach((m, k) => inst(m, t + k * gap, ...rest));

  // ---------- genre players: c = { T, i, bar, sec, cd, chord, t, d16, intro, fill } ----------
  const PLAY = {
    lofi(c) {
      const { T, i, t, d16, chord } = c;
      if (rand() < 0.3) crackle(t + rand() * d16);
      if (i === 0) strum(chord.map((m) => m + 12), t, keys, 0.03, d16 * 14, 0.8);
      if (i === 10 && T.v === 2) strum(chord.slice(1).map((m) => m + 12), t, keys, 0.02, d16 * 4, 0.5);
      if (!c.intro) {
        if (i === 0 || i === 10 || (T.v === 1 && i === 7)) kick(t, "soft", 0.9);
        if (i === 4 || i === 12) snare(t, T.v ? "rim" : "acoustic", 0.7, 0.2);
        if (i % 2 === 0) hat(t, (i % 4 ? 0.025 : 0.045) * (0.7 + rand() * 0.5));
        if (i === 0) bassNote(chord[0] - 12, t, d16 * 6);
        if (i === 10) bassNote(chord[0] - 12, t, d16 * 3);
        if (c.fill && i === 14) snare(t, "rim", 0.4);
      }
      if (c.bar >= 1) motif(c, (m, tt, dur, v) => keys(m, tt, dur, 0.7 * v), 1);
    },
    synthwave(c) {
      const { T, i, t, d16, chord } = c;
      if (i === 0) pad(chord, t, d16 * 16, T, 1, 1.2);
      pulse(chord[T.arp[i % 4]] + 12, t, d16 * 0.9, 0.55, 0.5, 0.25);
      if (c.intro) return;
      if (i % 4 === 0) kick(t, "punch");
      if (i === 4 || i === 12) { snare(t, "acoustic", 0.8, 0.45); snare(t, "clap", 0.5, 0.45); }
      if (i % 4 === 2) hat(t, 0.06, T.v === 1); else if (T.v === 2) hat(t, 0.02);
      if (i % 2 === 0) bassNote(chord[0] - (i % 4 ? 12 : 24), t, d16 * 1.8, 0.9, "saw");
      if (c.sec || T.v === 0) motif(c, (m, tt, dur, v) => sawLead(m, tt, dur, v, T), 1);
      if (c.fill) snare(t, "acoustic", 0.3 + 0.15 * (i % 4), 0.3);
    },
    chiptune(c) {
      const { T, i, t, d16, chord } = c;
      pulse(chord[i % 3] + 12, t, d16 * 0.8, 0.35, 0.125, 0);
      if (c.intro && c.bar === 0) return;
      if (i === 0 || i === 8 || (T.v === 1 && i === 6)) kick(t, "chip");
      if (i === 4 || i === 12 || (c.fill && i >= 12)) snare(t, "chip", 0.9, 0.05);
      if (i % 2 === 0) noiseHit(t, 0.02, 0.05, "highpass", 9000, A.bus);
      if (i % 2 === 0) pulse((i % 4 ? degToMidi(T, c.cd + 4) : chord[0]) - 12, t, d16 * 1.6, 1.1, 0.5, 0);
      motif(c, (m, tt, dur, v) => pulse(m, tt, dur, v, 0.25, 0.15), 1);
    },
    jazz(c) {
      const { T, i, t, d16, chord } = c;
      if ([0, 4, 7, 8, 12, 15].includes(i)) ride(t, i === 7 || i === 15 ? 0.03 : 0.05);
      if (i === 4 || i === 12) hat(t, 0.03);
      if (i % 2 === 1 && rand() < 0.3) snare(t, "brush", 0.6);
      if (i === 0 && c.bar % 2 === 0) kick(t, "soft", 0.35);
      if (i % 4 === 0) { // walking bass
        const q = i / 4, nextRoot = chordMidi(T, (c.sec ? T.progB : T.progA)[(c.bar + 1) % 4])[0];
        const notes = [chord[0], pick(rand, [chord[1], chord[2]]), chord[2], nextRoot + pick(rand, [-1, 1])];
        bassNote(notes[q] - 12, t, d16 * 3.6, 0.9, "walk");
      }
      if ([3, 6, 10, 14].includes(i) && rand() < 0.38) strum([chord[1], chord[2], chord[3], degToMidi(T, c.cd + 8)].map((m) => m + 12), t, keys, 0.01, d16 * 2, 0.6);
      if (!c.intro) motif(c, (m, tt, dur, v) => flute(m, tt, dur, 0.9 * v), 1);
    },
    ambient(c) {
      const { T, i, t, d16, chord } = c;
      if (i === 0) { pad(chord, t, d16 * 18, T, 1.1, 0.8); bassNote(chord[0] - 24, t, d16 * 16, 0.5); }
      if (i % 4 === 2 && rand() < 0.5) shaker(t, 0.02);
      motif(c, (m, tt, dur, v) => bell(m, tt, dur, 0.9 * v, 0.6, 0.45), 1);
      if (rand() < 0.04) bell(degToMidi(T, c.cd + pick(rand, [7, 9, 11]), 1), t, 0.5, 0.4, 0.7, 0.5);
    },
    trap(c) {
      const { T, i, t, d16, chord } = c;
      const kicks = [[0, 10], [0, 7, 10], [0, 3, 10, 11]][T.v];
      if (c.intro && c.bar === 0) { motif(c, (m, tt, dur, v) => bell(m, tt, dur, v, 0.4, 0.3), 1); return; }
      if (kicks.includes(i)) { kick(t, "808", 0.8); sub808(chord[0] - 24, t, d16 * (i === 0 ? 6 : 3), i === 10 && T.v ? chord[0] - 12 - 24 : null); }
      if (i === 8) snare(t, "clap", 0.9, 0.25);
      if (rand() < 0.12 && i % 4 === 3) [0, 1, 2].forEach((k) => hat(t + (k * d16) / 3, 0.04));
      else hat(t, i % 2 ? 0.03 : 0.05);
      motif(c, (m, tt, dur, v) => pluck(m, tt, dur + 0.2, 0.8 * v, 1800, 0.3, 0.2), 1);
    },
    bossa(c) {
      const { T, i, t, d16, chord } = c;
      shaker(t, i % 2 ? 0.02 : 0.035);
      if ([0, 3, 6, 10, 12].includes(i)) snare(t, "rim", 0.55, 0.08);
      if ([0, 6, 8, 14].includes(i)) kick(t, "soft", 0.5);
      if (i === 0 || i === 8) bassNote(chord[0] - 12, t, d16 * 3, 0.8, "walk");
      if (i === 6 || i === 14) bassNote(degToMidi(T, c.cd + 4) - 12, t, d16 * 2, 0.7, "walk");
      if ([0, 3, 6, 10, 13].includes(i) && !(T.v === 2 && i === 13)) strum(chord.map((m) => m + 12), t, pluck, 0.012, d16 * 2.2, 0.5, 1600, 0.12, 0);
      if (!c.intro) motif(c, (m, tt, dur, v) => flute(m, tt, dur, v), 1);
    },
    dnb(c) {
      const { T, i, t, d16, chord } = c;
      if (i === 0) pad(chord, t, d16 * 16, T, 0.9, 1);
      if (i % 2 === 0) hat(t, 0.035); if (i === 14) hat(t, 0.05, true);
      if (c.intro) return;
      if (i === 0 || i === 10 || (T.v === 1 && i === 11)) kick(t, "punch", 0.9);
      if (i === 4 || i === 12) snare(t, "acoustic", 0.95, 0.2);
      if ([7, 9, 15].includes(i) && rand() < 0.35) snare(t, "acoustic", 0.25, 0.05);
      if (i === 0) reese(chord[0] - 24, t, d16 * 7.5);
      if (i === 8) reese((T.v === 2 ? chord[1] : chord[0]) - 24, t, d16 * 7.5);
      if (c.sec && i === 6) strum(chord.map((m) => m + 12), t, keys, 0.01, d16 * 2, 0.7);
      motif(c, (m, tt, dur, v) => bell(m, tt, dur, 0.7 * v, 0.4, 0.35), 1);
    },
    waltz(c) { // 12 steps per bar: beats at 0, 4, 8
      const { T, i, t, d16, chord } = c;
      if (i === 0) pluck(chord[0] - 12, t, d16 * 10, 0.9, 900, 0.2, 0);
      if (i === 4 || i === 8) strum(chord.slice(1, 4), t, (m, tt) => bell(m, tt, 0.2, 0.45, 0.3, 0.05), 0.01);
      motif(c, (m, tt, dur, v) => bell(m + 12, tt, dur, v, 0.45, 0.25), 1);
    },
    acid(c) {
      const { T, i, t, d16, chord } = c;
      if (i % 4 === 0) kick(t, "punch");
      if (c.intro) { hat(t, 0.02); return; }
      if (i === 4 || i === 12) snare(t, "clap", 0.7, 0.2);
      if (i % 4 === 2) hat(t, 0.06, true); else hat(t, 0.02);
      const seq = c.sec ? T.acidB : T.acid, n = seq[i];
      if (n) {
        const prev = seq[(i + 15) % 16];
        const cut = 380 + 900 * (0.5 + 0.5 * Math.sin((c.s / (16 * 8)) * Math.PI * 2)) * T.cut;
        acid303(degToMidi(T, c.cd + n.deg, n.oct - 1), t, d16 * (n.slide ? 1.4 : 0.85), n.accent, n.slide && prev ? degToMidi(T, c.cd + prev.deg, prev.oct - 1) : null, cut);
      }
      if (c.sec && i === 0) pad(chord, t, d16 * 15, T, 0.6, 1.4);
    },
  };

  // ---------- sequencer ----------
  function scheduleStep(s, t) {
    const T = A.track; if (!T) return;
    const st = T.style, steps = st.steps, bar = Math.floor(s / steps), i = s % steps;
    const sec = Math.floor(bar / 4) % 2, b4 = bar % 4, cd = (sec ? T.progB : T.progA)[b4];
    PLAY[T.styleName]({ T, s, i, bar, sec, cd, chord: chordMidi(T, cd), t, d16: 60 / T.bpm / 4, intro: bar < 2, fill: b4 === 3 && i >= steps - 4 });
  }
  function scheduler() {
    const T = A.track; if (!T) return;
    const sixteenth = 60 / T.bpm / 4;
    while (A.nextTime < A.ctx.currentTime + 0.12) {
      const swing = A.step % 2 ? sixteenth * T.style.swing : 0;
      try { scheduleStep(A.step, A.nextTime + swing); } catch (e) { /* never let one note kill the loop */ }
      A.nextTime += sixteenth;
      A.step++;
    }
  }
  function startMusic() {
    if (A.timer) return;
    A.nextTime = A.ctx.currentTime + 0.05;
    A.timer = setInterval(scheduler, 25);
  }
  function stopMusic() { clearInterval(A.timer); A.timer = 0; }
  function setMusicLevel() {
    if (!A.ctx) return;
    const target = A.musicOn && A.playing ? (A.ducked ? 0.14 : 0.5) : 0.0001;
    A.music.gain.cancelScheduledValues(A.ctx.currentTime);
    A.music.gain.setTargetAtTime(target, A.ctx.currentTime, 0.15);
    if (A.musicOn && A.playing) startMusic();
    else setTimeout(() => { if (!(A.musicOn && A.playing)) stopMusic(); }, 600);
  }
  function setTrack(T) {
    if (A.track === T) return;
    A.track = T; A.step = 0;
    if (A.ctx) {
      A.bus.gain.setTargetAtTime(T.style.gain || 1, A.ctx.currentTime, 0.05); // level the genres
      A.dly.delayTime.setValueAtTime((60 / T.bpm) * 0.75, A.ctx.currentTime); // dotted eighth
      A.nextTime = Math.max(A.nextTime, A.ctx.currentTime + 0.05);
    }
  }

  // ---------- sound effects ----------
  const SFX = {
    like() { const t = A.ctx.currentTime; osc("sine", 660, t, 0.12, 0.3, A.sfx); osc("sine", 990, t + 0.07, 0.18, 0.25, A.sfx); },
    save() { const t = A.ctx.currentTime; osc("triangle", 520, t, 0.1, 0.25, A.sfx); osc("triangle", 780, t + 0.06, 0.15, 0.2, A.sfx); },
    right() { const t = A.ctx.currentTime; [0, 4, 7, 12].forEach((n, k) => osc("triangle", midi(72 + n), t + k * 0.07, 0.25, 0.25, A.sfx)); },
    wrong() {
      const t = A.ctx.currentTime, o = A.ctx.createOscillator(), g = A.ctx.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.35);
      env(g, t, 0.01, 0.18, 0.35); o.connect(g).connect(A.sfx); o.start(t); o.stop(t + 0.45);
    },
    swipe() { noiseHit(A.ctx.currentTime, 0.18, 0.12, "bandpass", 1200, A.sfx); },
    tick() { osc("sine", 1400, A.ctx.currentTime, 0.03, 0.08, A.sfx); },
  };

  // ---------- narration ----------
  const synth = window.speechSynthesis;
  let voice = null, utterId = 0;
  function pickVoice() {
    if (!synth) return;
    const vs = synth.getVoices().filter((v) => /^en/i.test(v.lang));
    voice = vs.find((v) => /natural|neural|google us|samantha|aria|jenny/i.test(v.name)) || vs[0] || null;
  }
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }
  const clean = (s) => String(s)
    .replace(/[*=`]/g, "").replace(/[\u{1F300}-\u{1FAFF}☀-➿️]/gu, "")
    .replace(/→/g, " to ").replace(/←/g, " from ").replace(/⇒/g, " implies ").replace(/≥/g, " at least ").replace(/≤/g, " at most ")
    .replace(/✅|❌/g, "").replace(/\bxv6\b/g, "x v 6").replace(/\bfd\b/g, "F D").replace(/\s+/g, " ").trim();

  function frameSpeech(f) {
    switch (f.type) {
      case "text": return `${f.head}. ${f.body}`;
      case "list": return `${f.head}. ${f.items.join(". ")}`;
      case "code": return `${f.head}. ${f.caption || "Take a look at the code."}`;
      case "pic": return `${f.head}. ${f.caption || ""}`;
      case "quiz": return `Exam check. ${f.q} ${f.options.map((o, k) => `${"ABCD"[k]}: ${o}`).join(". ")}`;
    }
    return "";
  }
  // speak text; calls onEnd(ok) once when done (ok=false if speech unavailable or cancelled)
  function speak(text, onEnd) {
    const id = ++utterId;
    if (!A.voiceOn || !synth) { onEnd && onEnd(false); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(clean(text));
    if (voice) u.voice = voice;
    u.rate = 1.05; u.pitch = 1;
    let done = false;
    const finish = (ok) => { if (done || id !== utterId) return; done = true; A.ducked = false; setMusicLevel(); onEnd && onEnd(ok); };
    u.onend = () => finish(true);
    u.onerror = () => finish(false);
    A.ducked = true; setMusicLevel();
    synth.speak(u);
  }
  function stopSpeech() { utterId++; if (synth) synth.cancel(); A.ducked = false; setMusicLevel(); }

  // ---------- public API ----------
  window.SOUND = {
    get musicOn() { return A.musicOn; },
    get voiceOn() { return A.voiceOn; },
    hasVoice: !!synth,
    // call from a user gesture
    setMusic(on) { if (on && !init()) return false; A.musicOn = on; setMusicLevel(); return true; },
    setVoice(on) { A.voiceOn = on && !!synth; if (on) init(); if (!on) stopSpeech(); return A.voiceOn; },
    unlock() { if (A.musicOn || A.voiceOn) init(); setMusicLevel(); },
    // pick the generated track for a reel (reel id seeds it; topic picks the genre family)
    setTopic(topicId, reelId) { setTrack(makeTrack(reelId, topicId)); },
    trackInfo(reelId, topicId) { return makeTrack(reelId, topicId).info; },
    setPlaying(p) {
      if (A.playing === p) return;
      A.playing = p; setMusicLevel();
      if (synth && A.voiceOn) { p ? synth.resume() : synth.pause(); }
    },
    sfx(name) { if (!(A.musicOn || A.voiceOn) || !A.ctx || !SFX[name]) return; try { SFX[name](); } catch {} },
    speakFrame(f, onEnd) { speak(frameSpeech(f), onEnd); },
    speak, stopSpeech,
  };
})();
