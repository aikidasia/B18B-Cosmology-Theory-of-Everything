import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

class LabAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'starlight_equation_lab_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load({
        bgm: 'assets/audio/observatory_bgm.mp3',
        pickup: 'assets/audio/sfx_pickup.wav',
        snap: 'assets/audio/sfx_snap.wav',
        error: 'assets/audio/sfx_error.wav',
        compute: 'assets/audio/sfx_compute.wav',
        stamp: 'assets/audio/sfx_stamp.wav',
        click: 'assets/audio/sfx_click.wav',
      });
    } catch {
      // Non-fatal in headless environments without audio codecs
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 900 });
    }
  }

  public playSfx(
    key: 'pickup' | 'snap' | 'error' | 'compute' | 'stamp' | 'click',
    rate = 1,
  ): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, { rate, jitter: 0.03 });
  }

  public toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const labAudio = new LabAudio();
