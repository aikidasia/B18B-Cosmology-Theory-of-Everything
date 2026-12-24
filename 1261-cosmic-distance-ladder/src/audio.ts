import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class CosmosAudio {
  private manager: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastTickTime = 0;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.55,
      muteStorageKey: 'cosmic_ladder_muted_v1',
      defaultSfxMinGapMs: 30,
    });
  }

  public async preload(): Promise<void> {
    try {
      const res = await this.manager.load({
        bgm: 'assets/audio/cosmos_bgm.mp3',
      });
      this.bgmLoaded = res.loaded.includes('bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted && this.bgmLoaded) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted && this.bgmLoaded) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
    return muted;
  }

  private getSynthNodes(): { ctx: AudioContext; out: GainNode } | null {
    if (this.manager.isMuted()) return null;
    this.manager.unlock();
    const ctx = this.manager.context;
    const out = this.manager.sfxGain;
    if (!ctx || !out) return null;
    return { ctx, out };
  }

  public playSliderTick(normalizedPos: number): void {
    const now = performance.now();
    if (now - this.lastTickTime < 45) return;
    this.lastTickTime = now;

    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq = 260 + normalizedPos * 520;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.08, t + 0.035);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  public playRungSelect(rungIndex: number): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const t = ctx.currentTime;

    // Pentatonic ascending scale per rung
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const freq = scale[Math.max(0, Math.min(scale.length - 1, rungIndex - 1))];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.02, t + 0.09);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playCalibrateSuccess(isAnchor: boolean): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const t = ctx.currentTime;

    const chord = isAnchor
      ? [392.0, 493.88, 587.33, 783.99] // Bright golden G major 7/octave
      : [329.63, 440.0, 523.25]; // Crisp harmonic triad

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === chord.length - 1 ? 'sine' : 'triangle';
      const start = t + i * 0.055;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (isAnchor ? 0.52 : 0.36));

      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + (isAnchor ? 0.56 : 0.4));
    });
  }

  public playErrorCascade(): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const t = ctx.currentTime;

    // Two dissonant pulsing warning tones sweeping downward
    [220, 155.56].forEach((startFreq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      const start = t + idx * 0.09;
      osc.frequency.setValueAtTime(startFreq, start);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 0.62, start + 0.36);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, start);
      filter.frequency.exponentialRampToValueAtTime(240, start + 0.36);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  public playWizardChime(): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const t = ctx.currentTime;

    [523.25, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = t + i * 0.07;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playVictoryFanfare(): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const t = ctx.currentTime;

    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = t + i * 0.08;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.75);
    });
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
