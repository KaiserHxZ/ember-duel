// Synthesised sound for Ember Duel. One job: every sound the game makes
// — hits, blocks, whiffs, the round bell, the KO boom and a low forge
// drone — built from oscillators and noise, with no audio files and no
// network. The context starts on the first user gesture.

export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    droneNodes: null,
    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return true;
      }
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      return true;
    },
    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
      return this.muted;
    },
    tone(freq, endFreq, seconds, type, volume, delay) {
      if (!this.ensure() || this.muted) return;
      const now = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + seconds);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    },
    noise(seconds, volume, filterFreq, delay) {
      if (!this.ensure() || this.muted) return;
      const now = this.ctx.currentTime + (delay || 0);
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start(now);
    },
    hit(power) {
      const hard = power >= 10;
      this.tone(hard ? 160 : 220, 55, hard ? 0.22 : 0.14, 'triangle', 0.7);
      this.noise(hard ? 0.16 : 0.09, hard ? 0.5 : 0.32, hard ? 900 : 1600);
    },
    block() {
      this.tone(880, 620, 0.09, 'square', 0.16);
      this.noise(0.06, 0.2, 3200);
    },
    whiff() {
      this.noise(0.07, 0.1, 2400);
    },
    special() {
      this.tone(320, 900, 0.18, 'sawtooth', 0.22);
      this.noise(0.2, 0.25, 2000);
    },
    bell() {
      this.tone(1046, 1040, 0.7, 'sine', 0.4);
      this.tone(1568, 1560, 0.5, 'sine', 0.18, 0.02);
    },
    knockout() {
      this.tone(120, 32, 0.55, 'sine', 0.9);
      this.noise(0.45, 0.6, 500);
      this.tone(660, 110, 0.4, 'sawtooth', 0.2, 0.05);
    },
    select() {
      this.tone(520, 780, 0.1, 'triangle', 0.3);
    },
    startDrone() {
      if (!this.ensure() || this.droneNodes || this.muted) return;
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscA.frequency.value = 82.4;
      oscB.frequency.value = 123.5;
      gain.gain.value = 0.05;
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.25;
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      oscA.connect(gain);
      oscB.connect(gain);
      gain.connect(this.master);
      oscA.start();
      oscB.start();
      lfo.start();
      this.droneNodes = { oscA, oscB, lfo, gain };
    },
  };
  return audio;
}
