import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.52,
      muteStorageKey: 'arrow_of_entropy_muted',
      defaultSfxMinGapMs: 65,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/ambient_entropy.mp3',
      bounce: 'assets/audio/bounce.wav',
      click: 'assets/audio/click.wav',
      bloom: 'assets/audio/bloom.wav',
      mentor: 'assets/audio/mentor.wav',
      rewind: 'assets/audio/rewind.wav',
      clear: 'assets/audio/stage_clear.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  playBounce(speedNorm: number): void {
    const rate = 0.85 + Math.min(1, speedNorm) * 0.45;
    this.manager.playSfx('bounce', { volume: 0.22, rate, jitter: 0.08, minGapMs: 110 });
  }

  playClick(): void {
    this.manager.playSfx('click', { volume: 0.38, jitter: 0.05, minGapMs: 55 });
  }

  playBloom(): void {
    this.manager.playSfx('bloom', { volume: 0.55, minGapMs: 500 });
  }

  playMentor(): void {
    this.manager.playSfx('mentor', { volume: 0.44, minGapMs: 200 });
  }

  playRewind(): void {
    this.manager.playSfx('rewind', { volume: 0.45, minGapMs: 150 });
  }

  playClear(): void {
    this.manager.playSfx('clear', { volume: 0.58, minGapMs: 400 });
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
