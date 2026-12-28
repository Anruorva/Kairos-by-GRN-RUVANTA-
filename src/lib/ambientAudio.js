/**
 * Kairos ✦ | GRN RUVANTA® — 100% Offline Web Audio Focus Soundscape Engine
 * Synthesizes gentle Soft Rain, Brown Noise, or Warm Studio Hum without
 * downloading external audio files.
 */

class AmbientAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.activeNodes = [];
    this.currentMode = 'off';
    this.volume = 0.25;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  stop() {
    this.activeNodes.forEach((node) => {
      try {
        node.stop?.();
        node.disconnect?.();
      } catch {
        // Ignore already stopped nodes
      }
    });
    this.activeNodes = [];
    this.currentMode = 'off';
  }

  setVolume(nextVolume) {
    this.volume = Math.max(0.02, Math.min(0.85, Number(nextVolume) || 0.25));
    if (this.ctx && this.masterGain && this.currentMode !== 'off') {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.12);
    }
  }

  play(mode) {
    this.stop();
    if (!mode || mode === 'off') return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.currentMode = mode;

    if (mode === 'rain' || mode === 'brown') {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (mode === 'brown') {
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.4;
        } else {
          // Pink-ish gentle rain texture
          lastOut = 0.94 * lastOut + 0.06 * white;
          data[i] = lastOut * 1.8 + white * 0.14;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = mode === 'brown' ? 'lowpass' : 'bandpass';
      filter.frequency.value = mode === 'brown' ? 320 : 1050;
      filter.Q.value = mode === 'brown' ? 0.7 : 0.45;

      source.connect(filter);
      filter.connect(this.masterGain);
      source.start();

      this.activeNodes = [source, filter];
    } else if (mode === 'hum') {
      // Warm harmonic studio chord (C3 + G3 + D4 soft sine drones)
      const freqs = [130.81, 196.0, 293.66];
      const nodes = [];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        g.gain.value = idx === 0 ? 0.22 : idx === 1 ? 0.12 : 0.06;
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start();
        nodes.push(osc, g);
      });
      this.activeNodes = nodes;
    }

    this.masterGain.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.25);
  }
}

export const ambientAudio = new AmbientAudioEngine();
