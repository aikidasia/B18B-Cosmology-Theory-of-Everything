import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'cascade'
  | 'chime'
  | 'energy_spike'
  | 'calibrate'
  | 'filter'
  | 'success'
  | 'error'
  | 'ui_click';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_observatory.mp3',
  cascade: 'assets/audio/sfx_cascade.wav',
  chime: 'assets/audio/sfx_chime.wav',
  energy_spike: 'assets/audio/sfx_energy_spike.wav',
  calibrate: 'assets/audio/sfx_calibrate.wav',
  filter: 'assets/audio/sfx_filter.wav',
  success: 'assets/audio/sfx_success.wav',
  error: 'assets/audio/sfx_error.wav',
  ui_click: 'assets/audio/sfx_ui_click.wav'
};

class ObservatoryAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'cosmic_shower_tracer_muted',
      defaultSfxMinGapMs: 45
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load(TRACKS);
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 900 });
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, opts);
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  dispose(): void {
    this.mgr.dispose();
  }
}

export const gameAudio = new ObservatoryAudio();
