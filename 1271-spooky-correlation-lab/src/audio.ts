import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'emit' | 'pass' | 'block' | 'batch' | 'bell' | 'click' | 'dial';

export class LabAudio {
  private audio: AudioManager;
  private loaded = false;
  private unlocked = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.62,
      muteStorageKey: 'spooky_correlation_lab_muted',
      defaultSfxMinGapMs: 35
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/lab_ambient.mp3',
      emit: 'assets/audio/sfx_emit.wav',
      pass: 'assets/audio/sfx_pass.wav',
      block: 'assets/audio/sfx_block.wav',
      batch: 'assets/audio/sfx_batch.wav',
      bell: 'assets/audio/sfx_bell.wav',
      click: 'assets/audio/sfx_click.wav',
      dial: 'assets/audio/sfx_dial.wav'
    });
  }

  public unlockAndStartBgm(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      void this.audio.unlock();
      void this.preload().then(() => {
        if (!this.audio.isMuted()) {
          this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 900 });
        }
      });
    }
  }

  public playSfx(key: SfxKey, opts?: { rate?: number; volume?: number }): void {
    if (!this.unlocked) {
      this.unlockAndStartBgm();
    }
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.65,
      rate: opts?.rate ?? 1,
      jitter: key === 'dial' || key === 'emit' ? 0.05 : 0.02
    });
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted && this.unlocked) {
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 400 });
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
