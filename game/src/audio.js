// Sprout Season — audio.js
// All sounds are synthesised with WebAudio: no audio files, no network.
// The context is created lazily on the first user gesture, and every sound
// is a short envelope over one or two oscillators.

export function makeSoundBoard() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    return ctx;
  }

  function tone(freq, dur, type, volume, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    const start = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function noiseBurst(dur, volume, when = 0, lowFreq = 800) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();
    const start = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(start);
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.07, 'triangle', 0.12);
    },
    plant() {
      tone(300, 0.12, 'sine', 0.16, 0, 520);
      noiseBurst(0.08, 0.05, 0, 500);
    },
    water() {
      noiseBurst(0.28, 0.14, 0, 1400);
      tone(520, 0.22, 'sine', 0.07, 0.02, 260);
    },
    harvest() {
      tone(523, 0.1, 'triangle', 0.14);
      tone(659, 0.1, 'triangle', 0.14, 0.09);
      tone(784, 0.16, 'triangle', 0.16, 0.18);
    },
    coin() {
      tone(988, 0.09, 'square', 0.06);
      tone(1319, 0.14, 'square', 0.06, 0.07);
    },
    weed() {
      tone(220, 0.14, 'sawtooth', 0.08, 0, 90);
      noiseBurst(0.1, 0.08, 0.02, 700);
    },
    error() {
      tone(180, 0.16, 'square', 0.08, 0, 120);
    },
    dawn() {
      tone(392, 0.12, 'sine', 0.12);
      tone(523, 0.12, 'sine', 0.12, 0.1);
      tone(659, 0.2, 'sine', 0.12, 0.2);
    },
    fanfare() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.14, i * 0.13));
    },
  };
}
