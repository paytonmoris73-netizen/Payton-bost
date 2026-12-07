// All sound effects are synthesized at runtime with the WebAudio API —
// no external audio assets, so there is nothing to license. Music is a
// soft generative ambient pad loop, also synthesized.

type SfxName = "swim" | "pass" | "coin" | "click" | "hit" | "gameover" | "record";

export class AudioManager {
  private ctx: AudioContext | null = null;
  private musicOn = true;
  private sfxOn = true;
  private musicNodes: { stop: () => void } | null = null;
  private lastSfxAt: Partial<Record<SfxName, number>> = {};

  setMusicOn(on: boolean) {
    this.musicOn = on;
    if (on) this.startMusic();
    else this.stopMusic();
  }

  setSfxOn(on: boolean) {
    this.sfxOn = on;
  }

  /** Must be called from a user gesture (tap/click/keydown) to satisfy autoplay policies. */
  ensureStarted() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    if (this.musicOn && !this.musicNodes) this.startMusic();
  }

  play(name: SfxName) {
    if (!this.sfxOn || !this.ctx) return;
    // Throttle identical rapid-fire sounds (e.g. coin spam) to avoid overlap buildup.
    const now = this.ctx.currentTime;
    const last = this.lastSfxAt[name] ?? -1;
    const minGap = name === "swim" ? 0.08 : 0.04;
    if (now - last < minGap) return;
    this.lastSfxAt[name] = now;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const master = ctx.createGain();
    master.connect(ctx.destination);

    switch (name) {
      case "swim": {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(320, t0);
        osc.frequency.exponentialRampToValueAtTime(520, t0 + 0.09);
        master.gain.setValueAtTime(0.0001, t0);
        master.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
        master.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
        osc.connect(master);
        osc.start(t0);
        osc.stop(t0 + 0.16);
        break;
      }
      case "pass": {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(660, t0);
        osc.frequency.exponentialRampToValueAtTime(990, t0 + 0.1);
        master.gain.setValueAtTime(0.0001, t0);
        master.gain.exponentialRampToValueAtTime(0.22, t0 + 0.015);
        master.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
        osc.connect(master);
        osc.start(t0);
        osc.stop(t0 + 0.22);
        break;
      }
      case "coin": {
        [1046, 1318].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "square";
          osc.frequency.setValueAtTime(freq, t0 + i * 0.05);
          g.gain.setValueAtTime(0.0001, t0 + i * 0.05);
          g.gain.exponentialRampToValueAtTime(0.14, t0 + i * 0.05 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.05 + 0.12);
          osc.connect(g).connect(ctx.destination);
          osc.start(t0 + i * 0.05);
          osc.stop(t0 + i * 0.05 + 0.14);
        });
        break;
      }
      case "click": {
        const osc = ctx.createOscillator();
        osc.type = "square";
        osc.frequency.setValueAtTime(440, t0);
        master.gain.setValueAtTime(0.0001, t0);
        master.gain.exponentialRampToValueAtTime(0.1, t0 + 0.005);
        master.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
        osc.connect(master);
        osc.start(t0);
        osc.stop(t0 + 0.07);
        break;
      }
      case "hit": {
        const bufferSize = ctx.sampleRate * 0.25;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(900, t0);
        master.gain.setValueAtTime(0.35, t0);
        master.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
        noise.connect(filter).connect(master);
        noise.start(t0);
        break;
      }
      case "gameover": {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(380, t0);
        osc.frequency.exponentialRampToValueAtTime(90, t0 + 0.55);
        master.gain.setValueAtTime(0.0001, t0);
        master.gain.exponentialRampToValueAtTime(0.2, t0 + 0.03);
        master.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
        osc.connect(master);
        osc.start(t0);
        osc.stop(t0 + 0.6);
        break;
      }
      case "record": {
        [523, 659, 784, 1046].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, t0 + i * 0.09);
          g.gain.setValueAtTime(0.0001, t0 + i * 0.09);
          g.gain.exponentialRampToValueAtTime(0.18, t0 + i * 0.09 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.09 + 0.22);
          osc.connect(g).connect(ctx.destination);
          osc.start(t0 + i * 0.09);
          osc.stop(t0 + i * 0.09 + 0.24);
        });
        break;
      }
    }
  }

  private startMusic() {
    if (!this.ctx || this.musicNodes) return;
    const ctx = this.ctx;
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.05;
    masterGain.connect(ctx.destination);

    // Slow, gentle two-oscillator pad with a slow filter sweep — ambient
    // "underwater" bed that loops indefinitely without needing audio files.
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "sine";
    osc2.type = "sine";
    osc1.frequency.value = 110;
    osc2.frequency.value = 164.81; // perfect-ish fifth-ish, calm interval

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 500;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 250;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(masterGain);

    osc1.start();
    osc2.start();
    lfo.start();

    this.musicNodes = {
      stop: () => {
        try {
          osc1.stop();
          osc2.stop();
          lfo.stop();
        } catch {
          /* already stopped */
        }
        masterGain.disconnect();
      },
    };
  }

  private stopMusic() {
    this.musicNodes?.stop();
    this.musicNodes = null;
  }
}

export const audio = new AudioManager();
