import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class AudioController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'holographic_horizon_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    await this.audio.load({
      bgm: 'assets/audio/cosmic_bgm.mp3',
      link: 'assets/audio/sfx_link.wav',
      imprint: 'assets/audio/sfx_imprint.wav',
      photon: 'assets/audio/sfx_photon.wav',
      shrink: 'assets/audio/sfx_shrink.wav',
      error: 'assets/audio/sfx_error.wav',
      phase: 'assets/audio/sfx_phase.wav',
      victory: 'assets/audio/sfx_victory.wav',
      click: 'assets/audio/sfx_click.wav',
    });
    this.loaded = true;
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 900 });
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  playLink(streak = 1): void {
    const rate = Math.min(1.28, 1.0 + (streak - 1) * 0.05);
    this.audio.playSfx('link', { volume: 0.78, rate });
  }

  playImprint(): void {
    this.audio.playSfx('imprint', { volume: 0.42, jitter: 0.08 });
  }

  playPhoton(): void {
    this.audio.playSfx('photon', { volume: 0.56, jitter: 0.06 });
  }

  playShrink(): void {
    this.audio.playSfx('shrink', { volume: 0.55 });
  }

  playError(): void {
    this.audio.playSfx('error', { volume: 0.6 });
  }

  playPhase(): void {
    this.audio.playSfx('phase', { volume: 0.72 });
  }

  playVictory(): void {
    this.audio.playSfx('victory', { volume: 0.8 });
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.45 });
  }

  dispose(): void {
    this.audio.dispose();
  }
}
