import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class ObservatoryAudio {
  private audio: AudioManager;
  private bgmStarted = false;
  private lastTickTime = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.55,
      muteStorageKey: 'betelgeuse_obs_muted',
    });
  }

  public async preload(): Promise<void> {
    await this.audio.load({
      bgm: 'assets/audio/observatory_bgm.mp3',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 1200 });
    }
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  private getSfxNodes(): { ctx: AudioContext; dest: GainNode } | null {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.audio.isMuted()) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return { ctx, dest };
  }

  public playClick(): void {
    const nodes = this.getSfxNodes();
    if (!nodes) return;
    const { ctx, dest } = nodes;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.045);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playSliderTick(normalizedValue: number): void {
    const nowMs = performance.now();
    if (nowMs - this.lastTickTime < 45) return;
    this.lastTickTime = nowMs;

    const nodes = this.getSfxNodes();
    if (!nodes) return;
    const { ctx, dest } = nodes;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq = 280 + normalizedValue * 420;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playLockChime(): void {
    const nodes = this.getSfxNodes();
    if (!nodes) return;
    const { ctx, dest } = nodes;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playCorrectFanfare(): void {
    const nodes = this.getSfxNodes();
    if (!nodes) return;
    const { ctx, dest } = nodes;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playAlertBuzz(): void {
    const nodes = this.getSfxNodes();
    if (!nodes) return;
    const { ctx, dest } = nodes;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.linearRampToValueAtTime(145, now + 0.28);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
