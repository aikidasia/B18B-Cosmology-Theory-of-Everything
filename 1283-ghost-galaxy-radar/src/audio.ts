import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/space_ambient.mp3',
  ping: 'assets/audio/radar_ping.wav',
  sample: 'assets/audio/cluster_sample.wav',
  anomaly: 'assets/audio/anomaly_detect.wav',
  collision: 'assets/audio/collision_impact.wav',
  exposure: 'assets/audio/exposure_boost.wav',
  click: 'assets/audio/ui_click.wav',
};

export class ObservatoryAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'ghost_galaxy_radar_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async unlockAndStart(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load(AUDIO_TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 1200 });
    }
  }

  public playPing(): void {
    this.audio.playSfx('ping', { volume: 0.45, rate: 1.0, jitter: 0.04 });
  }

  public playClusterSample(radialVelocityKmS: number): void {
    // Pitch-map radial velocity (-80 to +80 km/s) to a pleasing harmonic chime range (0.78 - 1.32)
    const clamped = Math.max(-80, Math.min(80, radialVelocityKmS));
    const rate = 1.0 + (clamped / 80) * 0.28;
    this.audio.playSfx('sample', { volume: 0.62, rate, minGapMs: 50 });
  }

  public playAnomalyDetect(): void {
    this.audio.playSfx('anomaly', { volume: 0.78, rate: 1.0, minGapMs: 250 });
  }

  public playCollisionImpact(): void {
    this.audio.playSfx('collision', { volume: 0.82, rate: 1.0, minGapMs: 300 });
  }

  public playExposureBoost(): void {
    this.audio.playSfx('exposure', { volume: 0.58, rate: 1.0, minGapMs: 200 });
  }

  public playUiClick(): void {
    this.audio.playSfx('click', { volume: 0.38, rate: 1.0, minGapMs: 35 });
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted && this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
