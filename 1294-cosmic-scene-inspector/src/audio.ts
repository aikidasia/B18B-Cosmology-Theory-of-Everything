import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class InspectorAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'cosmic_inspector_muted_v1',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_inspector.mp3',
      stamp: 'assets/audio/sfx_stamp_thud.wav',
      paper: 'assets/audio/sfx_paper_slide.wav',
      correct: 'assets/audio/sfx_correct.wav',
      nudge: 'assets/audio/sfx_gentle_nudge.wav',
      popup: 'assets/audio/sfx_popup.wav',
      click: 'assets/audio/sfx_click.wav',
      fanfare: 'assets/audio/sfx_fanfare.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  public playStamp(): void {
    this.audio.unlock();
    this.audio.playSfx('stamp', { volume: 0.9, jitter: 0.05 });
  }

  public playPaper(): void {
    this.audio.unlock();
    this.audio.playSfx('paper', { volume: 0.55, jitter: 0.06 });
  }

  public playCorrect(): void {
    this.audio.unlock();
    this.audio.playSfx('correct', { volume: 0.7 });
  }

  public playNudge(): void {
    this.audio.unlock();
    this.audio.playSfx('nudge', { volume: 0.65 });
  }

  public playPopup(): void {
    this.audio.unlock();
    this.audio.playSfx('popup', { volume: 0.55 });
  }

  public playClick(): void {
    this.audio.unlock();
    this.audio.playSfx('click', { volume: 0.5, jitter: 0.04 });
  }

  public playFanfare(): void {
    this.audio.unlock();
    this.audio.playSfx('fanfare', { volume: 0.78 });
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
