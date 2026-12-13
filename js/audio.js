// Generated audio: a lofi beat per topic (Web Audio), UI sound effects, and slide narration (speechSynthesis).
// Nothing is downloaded; audio only starts after the viewer taps a sound button (browser autoplay rules).
(() => {
  const TOPIC_ORDER = window.TOPICS.map((t) => t.id);
  const A = {
    ctx: null, master: null, music: null, sfx: null, lp: null,
    musicOn: false, voiceOn: false, playing: true, ducked: false,
    topic: 0, step: 0, nextTime: 0, timer: 0, noise: null,
  };

  // chord progressions (semitones from the root) — 4 bars each
  const PROGS = [
    [[0, 3, 7, 10], [5, 8, 12, 15], [-2, 2, 5, 9], [3, 7, 10, 14]],   // i7 iv7 bVII bIII
    [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], // Imaj7 vi IV V
    [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -2, 2, 5]],
    [[2, 5, 9, 12], [7, 11, 14, 17], [0, 4, 7, 11], [0, 4, 7, 11]],    // ii V I I
  ];
  const ROOTS = [57, 55, 53, 52, 50, 59, 60, 58, 56, 54, 51, 57, 62, 48]; // midi, one per topic
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const topicCfg = () => {
    const i = A.topic;
    return { root: ROOTS[i % ROOTS.length], prog: PROGS[i % PROGS.length], bpm: 72 + (i * 5) % 22 };
  };

  function init() {
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    A.ctx = new AC();
    A.master = A.ctx.createGain(); A.master.gain.value = 0.9; A.master.connect(A.ctx.destination);
    A.lp = A.ctx.createBiquadFilter(); A.lp.type = "lowpass"; A.lp.frequency.value = 2400; A.lp.connect(A.master);
    A.music = A.ctx.createGain(); A.music.gain.value = 0; A.music.connect(A.lp);
    A.sfx = A.ctx.createGain(); A.sfx.gain.value = 0.5; A.sfx.connect(A.master);
    const len = A.ctx.sampleRate;
    A.noise = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = A.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  // ---------- instruments ----------
  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function osc(type, f, t, dur, peak, dest, a = 0.01) {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    env(g, t, a, peak, dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + a + dur + 0.05);
    return o;
  }
  function noiseHit(t, dur, peak, type, freq, dest) {
    const s = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain();
    s.buffer = A.noise; f.type = type; f.frequency.value = freq;
    env(g, t, 0.002, peak, dur);
    s.connect(f).connect(g).connect(dest);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function kick(t) {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    env(g, t, 0.003, 0.9, 0.28);
    o.connect(g).connect(A.music); o.start(t); o.stop(t + 0.35);
  }
  const snare = (t) => { noiseHit(t, 0.18, 0.35, "bandpass", 1800, A.music); osc("triangle", 190, t, 0.08, 0.15, A.music); };
  const hat = (t, v) => noiseHit(t, 0.04, v, "highpass", 7000, A.music);
  function pad(notes, t, dur) {
    notes.forEach((m, k) => {
      const o = osc(k % 2 ? "triangle" : "sine", midi(m), t, dur, 0.06, A.music, 0.25);
      o.detune.value = (k - 1.5) * 6;
    });
  }
  const bass = (m, t, dur) => osc("sine", midi(m - 24), t, dur, 0.35, A.music, 0.02);
  const pluck = (m, t) => osc("triangle", midi(m + 12), t, 0.35, 0.05, A.music, 0.005);

  // ---------- sequencer ----------
  function scheduleStep(s, t) {
    const { root, prog } = topicCfg();
    const bar = Math.floor(s / 16) % 4, i = s % 16;
    const chord = prog[bar].map((n) => root + n);
    if (i === 0) pad(chord, t, 2.4);
    if (i === 0 || i === 10) bass(chord[0], t, 0.5);
    if (i === 7) bass(chord[0] + 7, t, 0.25);
    if (i === 0 || i === 7 || i === 10) kick(t);
    if (i === 4 || i === 12) snare(t);
    if (i % 2 === 0) hat(t, i % 4 === 0 ? 0.08 : 0.04);
    if ((s * 7 + A.topic) % 5 === 0 && i % 3 === 0) pluck(chord[(s >> 1) % 4], t);
  }
  function scheduler() {
    const { bpm } = topicCfg();
    const sixteenth = 60 / bpm / 4;
    while (A.nextTime < A.ctx.currentTime + 0.12) {
      const swing = A.step % 2 ? sixteenth * 0.18 : 0;
      scheduleStep(A.step, A.nextTime + swing);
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
    const target = A.musicOn && A.playing ? (A.ducked ? 0.12 : 0.42) : 0.0001;
    A.music.gain.cancelScheduledValues(A.ctx.currentTime);
    A.music.gain.setTargetAtTime(target, A.ctx.currentTime, 0.15);
    if (A.musicOn && A.playing) startMusic();
    else setTimeout(() => { if (!(A.musicOn && A.playing)) stopMusic(); }, 600);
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
    setTopic(topicId) { const i = TOPIC_ORDER.indexOf(topicId); if (i >= 0 && i !== A.topic) { A.topic = i; } },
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
