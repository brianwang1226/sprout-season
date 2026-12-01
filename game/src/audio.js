// Sprout Season — every sound is synthesised with WebAudio. No audio
// files, no network, nothing to load. A tiny helper builds one-shot blips
// and a short noise burst for the watering can.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One oscillator note: frequency slides from `from` to `to` over `secs`.
  tone(from, to, secs, type, gain) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + secs);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + secs);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + secs + 0.02);
  }

  // A burst of filtered noise: the watering can's splash.
  splash(secs) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * secs);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(0.25, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + secs);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
  }

  plant() { this.tone(320, 520, 0.12, 'sine', 0.18); }
  water() { this.splash(0.35); this.tone(500, 300, 0.15, 'sine', 0.06); }
  harvest() {
    this.tone(660, 660, 0.1, 'triangle', 0.2);
    setTimeout(() => this.tone(880, 880, 0.14, 'triangle', 0.2), 90);
  }
  weed() { this.tone(180, 90, 0.15, 'square', 0.1); }
  coin() { this.tone(990, 1320, 0.12, 'sine', 0.15); }
  error() { this.tone(160, 110, 0.18, 'sawtooth', 0.08); }
  dawn() {
    [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, f, 0.16, 'triangle', 0.16), i * 110));
  }
  yearEnd() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, f, 0.22, 'triangle', 0.18), i * 140));
  }
}
