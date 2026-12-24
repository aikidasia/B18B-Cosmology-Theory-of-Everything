import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class DeskAudio {
  private mgr: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor(initialMuted = false) {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.58,
      muted: initialMuted,
      muteStorageKey: 'multiverse_desk_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    if (this.loadingPromise) return this.loadingPromise;
    this.loadingPromise = this.mgr
      .load({
        bgm: 'assets/audio/cosmos_bgm.mp3',
        slider: 'assets/audio/sfx_slider.wav',
        stamp: 'assets/audio/sfx_stamp.wav',
        grant: 'assets/audio/sfx_grant.wav',
        drift: 'assets/audio/sfx_drift_warn.wav',
        anomaly: 'assets/audio/sfx_anomaly_tag.wav',
        click: 'assets/audio/sfx_click.wav',
        error: 'assets/audio/sfx_error.wav',
      })
      .then(() => {
        this.loaded = true;
      })
      .catch(() => {
        // Ignore load errors in headless environments
      });
    return this.loadingPromise;
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      void this.preload().then(() => {
        this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
      });
    }
  }

  public playSliderTick(): void {
    this.mgr.playSfx('slider', { volume: 0.28, rate: 1.0, jitter: 0.08, minGapMs: 75 });
  }

  public playStamp(): void {
    this.mgr.playSfx('stamp', { volume: 0.72, rate: 1.0, minGapMs: 120 });
  }

  public playGrant(): void {
    this.mgr.playSfx('grant', { volume: 0.78, rate: 1.0, minGapMs: 250 });
  }

  public playDriftWarn(): void {
    this.mgr.playSfx('drift', { volume: 0.34, rate: 1.0, minGapMs: 2200 });
  }

  public playAnomalyTag(): void {
    this.mgr.playSfx('anomaly', { volume: 0.65, rate: 1.0, minGapMs: 120 });
  }

  public playClick(): void {
    this.mgr.playSfx('click', { volume: 0.42, rate: 1.0, jitter: 0.05, minGapMs: 50 });
  }

  public playError(): void {
    this.mgr.playSfx('error', { volume: 0.58, rate: 1.0, minGapMs: 200 });
  }

  public toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public dispose(): void {
    this.mgr.dispose();
  }
}
