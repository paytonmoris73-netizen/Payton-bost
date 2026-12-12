import type { ToneSpec } from '@splashdown/shared';

/**
 * Tiny procedural sound engine. SPLASHDOWN ships no external audio assets —
 * every weapon's fire/reload/empty/impact sound is synthesized from its
 * ToneSpec (shared/weaponData.ts) via the Web Audio API, so each weapon is
 * sonically distinct without any binary asset pipeline.
 */
class WaterAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensure(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this.buildNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  setMasterVolume(v: number) {
    this.ensure();
    if (this.master) this.master.gain.value = Math.max(0, Math.min(1, v));
  }

  play(spec: ToneSpec, opts: { pitchJitter?: number; volume?: number } = {}) {
    const ctx = this.ensure();
    if (!this.master || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const jitter = 1 + (Math.random() * 2 - 1) * (opts.pitchJitter ?? 0.03);
    const volume = opts.volume ?? 1;

    const bus = ctx.createGain();
    bus.gain.value = volume;
    bus.connect(this.master);

    if (spec.noiseMix > 0) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = spec.frequency * jitter;
      filter.Q.value = 0.9;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(spec.noiseMix * 0.9, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + spec.duration);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(bus);
      noise.start(now);
      noise.stop(now + spec.duration + 0.02);
    }

    if (spec.noiseMix < 1) {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(spec.frequency * jitter, now);
      if (spec.sweepTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, spec.sweepTo * jitter), now + spec.duration);
      }
      const toneGain = ctx.createGain();
      const toneLevel = 1 - spec.noiseMix * 0.7;
      toneGain.gain.setValueAtTime(toneLevel, now);
      toneGain.gain.exponentialRampToValueAtTime(0.0001, now + spec.duration);
      osc.connect(toneGain);
      toneGain.connect(bus);
      osc.start(now);
      osc.stop(now + spec.duration + 0.02);
    }
  }
}

export const audioEngine = new WaterAudioEngine();
