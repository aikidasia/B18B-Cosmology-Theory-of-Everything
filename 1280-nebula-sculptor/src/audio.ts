import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/nebula_ambient.mp3',
  sweep: 'assets/audio/sweep.wav',
  collect: 'assets/audio/collect.wav',
  resonance: 'assets/audio/resonance_chime.wav',
  flare: 'assets/audio/flare_warn.wav',
  storm: 'assets/audio/storm_surge.wav',
  clear: 'assets/audio/stage_clear.wav',
  click: 'assets/audio/ui_click.wav',
  upgrade: 'assets/audio/upgrade.wav',
};

export class NebulaAudio {
  private mgr: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.65,
      muteStorageKey: 'nebula_sculptor_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  public unlockAndStart(): void {
    this.mgr.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.mgr
        .load(TRACKS)
        .then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.mgr.playBgm('bgm', { loop: true, volume: 0.42, fadeMs: 1200 });
          }
        })
        .catch(() => {
          // Graceful fallback if audio decode fails in headless environments
        });
    } else if (this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.42, fadeMs: 900 });
    }
  }

  public toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public suspend(): void {
    if (this.mgr.context && this.mgr.context.state === 'running') {
      void this.mgr.context.suspend().catch(() => {});
    }
  }

  public resume(): void {
    if (this.mgr.context && this.mgr.context.state === 'suspended' && !this.mgr.isMuted()) {
      void this.mgr.context.resume().catch(() => {});
    }
  }

  public playSweep(inverted = false): void {
    if (!this.loaded) return;
    this.mgr.playSfx('sweep', {
      volume: 0.28,
      rate: inverted ? 0.78 : 1.02,
      jitter: 0.08,
      minGapMs: 220,
    });
  }

  public playCollect(pitch = 1.0): void {
    if (!this.loaded) return;
    this.mgr.playSfx('collect', { volume: 0.58, rate: pitch, jitter: 0.04, minGapMs: 80 });
  }

  public playResonance(): void {
    if (!this.loaded) return;
    this.mgr.playSfx('resonance', { volume: 0.5, rate: 1.0, minGapMs: 1200 });
  }

  public playFlareWarn(): void {
    if (!this.loaded) return;
    this.mgr.playSfx('flare', { volume: 0.55, minGapMs: 900 });
  }

  public playStorm(): void {
    if (!this.loaded) return;
    this.mgr.playSfx('storm', { volume: 0.62, minGapMs: 1500 });
  }

  public playStageClear(): void {
    if (!this.loaded) return;
    this.mgr.playSfx('clear', { volume: 0.72, minGapMs: 1000 });
  }

  public playClick(): void {
    if (!this.loaded) return;
    this.mgr.playSfx('click', { volume: 0.45, jitter: 0.03, minGapMs: 50 });
  }

  public playUpgrade(): void {
    if (!this.loaded) return;
    this.mgr.playSfx('upgrade', { volume: 0.65, minGapMs: 200 });
  }
}
