import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_quantum_lab.mp3',
  launch: 'assets/audio/sfx_launch.wav',
  tunnel: 'assets/audio/sfx_tunnel.wav',
  fusion: 'assets/audio/sfx_fusion.wav',
  alarm: 'assets/audio/sfx_alarm.wav',
  collect: 'assets/audio/sfx_collect.wav',
  click: 'assets/audio/sfx_click.wav',
  unlock: 'assets/audio/sfx_unlock.wav',
};

export class LabAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.55,
      muteStorageKey: 'quantum_barrier_lab_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load(TRACKS);
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.3, fadeMs: 600 });
    }
  }

  public playSfx(
    key: 'launch' | 'tunnel' | 'fusion' | 'alarm' | 'collect' | 'click' | 'unlock',
    opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }
  ): void {
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
