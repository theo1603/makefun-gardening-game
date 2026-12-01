// Tiny synthesised sound effects via WebAudio — no audio files, nothing loaded.
// Every effect is a short oscillator or filtered-noise blip created on the fly.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  plant() { this.tone(320, 0.12, 'triangle', 0.14, 520); }
  water() { this.tone(900, 0.22, 'sine', 0.08, 320); this.tone(620, 0.18, 'sine', 0.05, 240, 0.06); }
  harvest() { this.tone(523, 0.1, 'triangle', 0.14); this.tone(659, 0.1, 'triangle', 0.14, null, 0.08); this.tone(784, 0.16, 'triangle', 0.14, null, 0.16); }
  coin() { this.tone(988, 0.09, 'square', 0.06); this.tone(1319, 0.14, 'square', 0.06, null, 0.07); }
  error() { this.tone(140, 0.18, 'sawtooth', 0.07, 90); }
  day() { this.tone(392, 0.14, 'sine', 0.1); this.tone(523, 0.2, 'sine', 0.1, null, 0.12); }
  pest() { this.tone(220, 0.1, 'square', 0.08, 330); }
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.13, null, i * 0.11)); }
}
