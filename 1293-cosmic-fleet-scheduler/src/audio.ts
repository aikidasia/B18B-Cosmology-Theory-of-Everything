import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_mission_hub.mp3',
  click: 'assets/audio/sfx_click.wav',
  alert: 'assets/audio/sfx_alert.wav',
  route: 'assets/audio/sfx_route.wav',
  chain: 'assets/audio/sfx_chain.wav',
  mystery: 'assets/audio/sfx_mystery.wav',
  flare: 'assets/audio/sfx_flare.wav',
  repair: 'assets/audio/sfx_repair.wav',
  symposium: 'assets/audio/sfx_symposium.wav',
  error: 'assets/audio/sfx_error.wav',
};

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.62,
      muteStorageKey: 'cosmic_fleet_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load(SFX_TRACKS);
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const nextMuted = !this.audio.isMuted();
    this.audio.setMuted(nextMuted);
    return nextMuted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.45, jitter: 0.04 });
  }

  playAlert(): void {
    this.audio.playSfx('alert', { volume: 0.48, jitter: 0.05 });
  }

  playRoute(): void {
    this.audio.playSfx('route', { volume: 0.58, jitter: 0.04 });
  }

  playChain(): void {
    this.audio.playSfx('chain', { volume: 0.65 });
  }

  playMystery(): void {
    this.audio.playSfx('mystery', { volume: 0.72 });
  }

  playFlare(): void {
    this.audio.playSfx('flare', { volume: 0.7 });
  }

  playRepair(): void {
    this.audio.playSfx('repair', { volume: 0.6 });
  }

  playSymposium(): void {
    this.audio.playSfx('symposium', { volume: 0.75 });
  }

  playError(): void {
    this.audio.playSfx('error', { volume: 0.52 });
  }
}
