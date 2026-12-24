import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: 'quantum_slit_lab_muted',
      defaultSfxMinGapMs: 28,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/lab_ambient.mp3',
      fire: 'assets/audio/sfx_fire.wav',
      hit: 'assets/audio/sfx_hit.wav',
      burst: 'assets/audio/sfx_burst.wav',
      detectorOn: 'assets/audio/sfx_detector_on.wav',
      detectorOff: 'assets/audio/sfx_detector_off.wav',
      unlock: 'assets/audio/sfx_unlock.wav',
      ui: 'assets/audio/sfx_ui.wav',
      clear: 'assets/audio/sfx_clear.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  public playFire(): void {
    this.manager.playSfx('fire', { volume: 0.45, jitter: 0.08, minGapMs: 45 });
  }

  public playHit(collapsed: boolean): void {
    this.manager.playSfx('hit', {
      volume: 0.35,
      rate: collapsed ? 0.84 : 1.05,
      jitter: 0.12,
      minGapMs: 36,
    });
  }

  public playBurst(): void {
    this.manager.playSfx('burst', { volume: 0.55, minGapMs: 120 });
  }

  public playDetector(on: boolean): void {
    this.manager.playSfx(on ? 'detectorOn' : 'detectorOff', { volume: 0.65, minGapMs: 80 });
  }

  public playUnlock(): void {
    this.manager.playSfx('unlock', { volume: 0.7, minGapMs: 200 });
  }

  public playUi(): void {
    this.manager.playSfx('ui', { volume: 0.4, jitter: 0.05, minGapMs: 30 });
  }

  public playClear(): void {
    this.manager.playSfx('clear', { volume: 0.5, minGapMs: 100 });
  }

  public toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
