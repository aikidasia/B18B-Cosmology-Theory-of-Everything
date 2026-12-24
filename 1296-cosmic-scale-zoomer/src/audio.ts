import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class CosmicAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private lastTickExp = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.65,
      muteStorageKey: 'cosmic_scale_zoomer_mute',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/cosmic_ambient.mp3',
      tick: 'assets/audio/tick.wav',
      click: 'assets/audio/ui_click.wav',
      match: 'assets/audio/match_chime.wav',
      retry: 'assets/audio/retry_chime.wav',
      unlock: 'assets/audio/tool_unlock.wav',
    });
  }

  unlockAndStartBgm(): void {
    void this.audio.unlock().then(() => {
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 900 });
      }
    });
  }

  playTick(exp: number): void {
    const integerStep = Math.floor(exp);
    if (integerStep !== this.lastTickExp) {
      this.lastTickExp = integerStep;
      // Pitch gently rises from microscopic (-35) to cosmic (+26)
      const norm = (exp + 35) / 61;
      const rate = 0.8 + norm * 0.5;
      this.audio.playSfx('tick', { volume: 0.25, rate, minGapMs: 55 });
    }
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.45, jitter: 0.04, minGapMs: 50 });
  }

  playMatch(): void {
    this.audio.playSfx('match', { volume: 0.75, minGapMs: 120 });
  }

  playRetry(): void {
    this.audio.playSfx('retry', { volume: 0.55, minGapMs: 120 });
  }

  playToolUnlock(): void {
    this.audio.playSfx('unlock', { volume: 0.72, minGapMs: 150 });
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
