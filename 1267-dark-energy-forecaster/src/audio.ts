import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private initialized = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'dark_energy_forecaster_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async unlockAndStartBgm(): Promise<void> {
    this.audio.unlock();
    if (!this.initialized) {
      this.initialized = true;
      await this.audio.load({
        bgm: 'assets/audio/ambient_cosmos.mp3',
        click: 'assets/audio/click.wav',
        ping: 'assets/audio/plot_ping.wav',
        tick: 'assets/audio/slider_tick.wav',
        calibrate: 'assets/audio/calibrate.wav',
        discovery: 'assets/audio/discovery.wav',
        alert: 'assets/audio/alert.wav',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  public playClick(): void {
    this.audio.playSfx('click', { volume: 0.55, jitter: 0.04 });
  }

  public playPing(pitchRate = 1.0): void {
    this.audio.playSfx('ping', { volume: 0.6, rate: pitchRate, jitter: 0.03 });
  }

  public playSliderTick(): void {
    this.audio.playSfx('tick', { volume: 0.35, minGapMs: 75, jitter: 0.05 });
  }

  public playCalibrate(): void {
    this.audio.playSfx('calibrate', { volume: 0.72 });
  }

  public playDiscovery(): void {
    this.audio.playSfx('discovery', { volume: 0.8 });
  }

  public playAlert(): void {
    this.audio.playSfx('alert', { volume: 0.6 });
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
