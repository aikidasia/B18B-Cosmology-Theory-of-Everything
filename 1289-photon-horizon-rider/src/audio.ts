import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/cosmic_bgm.mp3',
  chime_1: 'assets/audio/chime_1.wav',
  chime_2: 'assets/audio/chime_2.wav',
  chime_3: 'assets/audio/chime_3.wav',
  chime_4: 'assets/audio/chime_4.wav',
  chime_5: 'assets/audio/chime_5.wav',
  whoosh: 'assets/audio/whoosh.wav',
  drag: 'assets/audio/drag.wav',
  popup: 'assets/audio/popup.wav',
  victory: 'assets/audio/victory.wav',
};

export class CosmicAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'photon_horizon_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load(TRACKS);
    } catch {
      // Ignore preload failures in headless/offline environments
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.loaded) {
      void this.preload().then(() => this.startBgmIfNeeded());
    } else {
      this.startBgmIfNeeded();
    }
  }

  private startBgmIfNeeded(): void {
    if (this.bgmStarted) return;
    this.bgmStarted = true;
    this.mgr.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 900 });
  }

  public playBoostChime(streak: number): void {
    const idx = Math.min(5, Math.max(1, ((streak - 1) % 5) + 1));
    const rate = streak > 5 ? 1.06 : 1.0;
    this.mgr.playSfx(`chime_${idx}`, { volume: 0.78, rate, jitter: 0.015 });
    this.mgr.playSfx('whoosh', { volume: 0.42, rate: 1.08 });
  }

  public playWhoosh(): void {
    this.mgr.playSfx('whoosh', { volume: 0.4, rate: 0.96, jitter: 0.04 });
  }

  public playDrag(): void {
    this.mgr.playSfx('drag', { volume: 0.52, rate: 0.98 });
  }

  public playPopup(): void {
    this.mgr.playSfx('popup', { volume: 0.55 });
  }

  public playVictory(): void {
    this.mgr.playSfx('victory', { volume: 0.75 });
  }

  public toggleMute(): boolean {
    this.mgr.unlock();
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public dispose(): void {
    this.mgr.dispose();
  }
}
