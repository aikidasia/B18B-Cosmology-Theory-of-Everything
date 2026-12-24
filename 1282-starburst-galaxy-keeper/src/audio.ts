import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class CosmicAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.65,
      muteStorageKey: 'starburst_galaxy_keeper_muted',
      defaultSfxMinGapMs: 70,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/cosmic_bgm.mp3',
      click: 'assets/audio/sfx_click.wav',
      starbirth: 'assets/audio/sfx_starbirth.wav',
      sift: 'assets/audio/sfx_sift.wav',
      supernova: 'assets/audio/sfx_supernova.wav',
      tidal: 'assets/audio/sfx_tidal.wav',
      alert: 'assets/audio/sfx_alert.wav',
      victory: 'assets/audio/sfx_victory.wav',
    });
  }

  public unlockAndStartBgm(): void {
    void this.manager.unlock().then(() => {
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 900 });
      }
    });
  }

  public playClick(): void {
    this.manager.playSfx('click', { volume: 0.5, jitter: 0.06, minGapMs: 55 });
  }

  public playStarbirth(): void {
    this.manager.playSfx('starbirth', { volume: 0.72, jitter: 0.08, minGapMs: 120 });
  }

  public playSift(): void {
    this.manager.playSfx('sift', { volume: 0.42, jitter: 0.1, minGapMs: 240 });
  }

  public playSupernova(): void {
    this.manager.playSfx('supernova', { volume: 0.85, jitter: 0.04, minGapMs: 500 });
  }

  public playTidal(): void {
    this.manager.playSfx('tidal', { volume: 0.65, jitter: 0.04, minGapMs: 800 });
  }

  public playAlert(): void {
    this.manager.playSfx('alert', { volume: 0.55, minGapMs: 900 });
  }

  public playVictory(): void {
    this.manager.playSfx('victory', { volume: 0.8, minGapMs: 500 });
  }

  public toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (!muted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
