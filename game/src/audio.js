// audio.js — every sound is synthesized with WebAudio. No audio files,
// no network: the game ships silence and makes its own weather.
//
// The sea is looped filtered noise; the wind is a slow detuned drone.
// One-shots (click, pickup, chime, lamp, unlock, wrong aim, win) are
// short oscillator envelopes. Audio starts only after the first user
// gesture, so browsers never block it — and screenshots stay silent.

export function createAudio() {
  const api = {
    ctx: null,
    master: null,
    ambience: null,
    enabled: true,

    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return true;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
        return true;
      } catch {
        return false;
      }
    },

    // A short tone with an attack/decay envelope.
    tone(freq, dur, type, vol, when, slideTo) {
      if (!this.ensure() || !this.enabled) return;
      const t0 = this.ctx.currentTime + (when || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    },

    // Filtered noise burst (rain patter, surf, a lock's click).
    noise(dur, filterFreq, vol, when, type) {
      if (!this.ensure() || !this.enabled) return;
      const t0 = this.ctx.currentTime + (when || 0);
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = type || 'lowpass';
      filter.frequency.value = filterFreq || 800;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.15, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur);
    },

    startAmbience() {
      if (!this.ensure() || !this.enabled || this.ambience) return;
      // Sea: looped noise through a slow-breathing lowpass filter.
      const len = this.ctx.sampleRate * 4;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      const gain = this.ctx.createGain();
      gain.gain.value = 0.05;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start();
      lfo.start();
      // Wind: two detuned sines, barely there.
      const wind = this.ctx.createOscillator();
      wind.type = 'sine';
      wind.frequency.value = 55;
      const wind2 = this.ctx.createOscillator();
      wind2.type = 'sine';
      wind2.frequency.value = 55.7;
      const windGain = this.ctx.createGain();
      windGain.gain.value = 0.018;
      wind.connect(windGain);
      wind2.connect(windGain);
      windGain.connect(this.master);
      wind.start();
      wind2.start();
      this.ambience = { src, lfo, wind, wind2 };
    },

    click() {
      this.tone(660, 0.07, 'triangle', 0.12);
    },
    pickup() {
      this.tone(523, 0.12, 'sine', 0.18);
      this.tone(784, 0.16, 'sine', 0.16, 0.07);
    },
    chime() {
      this.tone(880, 0.5, 'sine', 0.15);
      this.tone(1318, 0.6, 'sine', 0.1, 0.08);
    },
    unlock() {
      this.noise(0.08, 2400, 0.2, 0, 'bandpass');
      this.tone(392, 0.15, 'triangle', 0.16, 0.08);
    },
    footstep() {
      this.noise(0.09, 300, 0.12);
    },
    lampOn() {
      this.noise(0.25, 1200, 0.1, 0, 'bandpass');
      this.tone(220, 0.7, 'sine', 0.12, 0.05, 440);
      this.tone(660, 0.9, 'sine', 0.08, 0.15);
    },
    wrongAim() {
      this.tone(196, 0.5, 'sawtooth', 0.07, 0, 147);
    },
    win() {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((n, i) => this.tone(n, 0.8, 'sine', 0.14, i * 0.16));
      this.noise(1.2, 600, 0.05, 0.2);
    },
  };
  return api;
}
