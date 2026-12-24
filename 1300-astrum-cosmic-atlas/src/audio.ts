import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class ObservatoryAudio {
  private mgr: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastTickTime = 0;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'astrum_cosmic_atlas_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async unlockAndStartBgm(): Promise<void> {
    this.mgr.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      const res = await this.mgr.load({
        cosmos_bgm: 'assets/audio/cosmos_bgm.mp3',
      });
      if (res.loaded.includes('cosmos_bgm') && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm('cosmos_bgm', { loop: true, volume: 0.34, fadeMs: 1200 });
      }
    } else if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('cosmos_bgm', { loop: true, volume: 0.34, fadeMs: 800 });
    }
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public toggleMute(): boolean {
    this.mgr.unlock();
    return this.mgr.toggleMute();
  }

  public setMuted(muted: boolean): void {
    this.mgr.setMuted(muted);
  }

  private getSynthNodes(): { ctx: AudioContext; out: GainNode } | null {
    if (this.mgr.isMuted()) return null;
    const ctx = this.mgr.context;
    const out = this.mgr.sfxGain;
    if (!ctx || !out || ctx.state !== 'running') return null;
    return { ctx, out };
  }

  public playUiClick(): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(990, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playAlert(pillarIndex: number): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;

    const baseFreqs = [440, 392, 493.88, 523.25];
    const base = baseFreqs[pillarIndex % baseFreqs.length];

    // Rhythmic dual-pulse warning chime
    [0, 0.16].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const freq = i === 0 ? base : base * 0.78;
      osc.frequency.setValueAtTime(freq, now + offset);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.22, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  }

  public playTick(matchNorm: number): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;
    if (now - this.lastTickTime < 0.045) return;
    this.lastTickTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq = 320 + Math.max(0, Math.min(1, matchNorm)) * 560;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playLockIn(): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;

    // Harmonic cosmic lock-in arpeggio (C5 - E5 - G5 - B5 - D6)
    const freqs = [523.25, 659.25, 783.99, 987.77, 1174.66];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx < 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playDiscovery(): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;

    const freqs = [587.33, 880, 1174.66];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playVictory(): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;

    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.35);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 1.4);
    });
  }

  public playTimeout(): void {
    const nodes = this.getSynthNodes();
    if (!nodes) return;
    const { ctx, out } = nodes;
    const now = ctx.currentTime;

    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  public dispose(): void {
    this.mgr.dispose();
  }
}
