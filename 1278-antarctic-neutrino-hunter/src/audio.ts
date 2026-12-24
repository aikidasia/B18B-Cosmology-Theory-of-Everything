import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'cherenkov_up'
  | 'cherenkov_down'
  | 'select'
  | 'filter_ok'
  | 'neutrino_lock'
  | 'error'
  | 'storm'
  | 'unlock'
  | 'ui_click';

export class ObservatoryAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.72,
      muteStorageKey: 'antarctic_neutrino_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    await this.mgr.load({
      bgm: 'assets/audio/deep_ice_ambience.mp3',
      cherenkov_up: 'assets/audio/sfx_cherenkov_up.wav',
      cherenkov_down: 'assets/audio/sfx_cherenkov_down.wav',
      select: 'assets/audio/sfx_select.wav',
      filter_ok: 'assets/audio/sfx_filter_ok.wav',
      neutrino_lock: 'assets/audio/sfx_neutrino_lock.wav',
      error: 'assets/audio/sfx_error.wav',
      storm: 'assets/audio/sfx_storm.wav',
      unlock: 'assets/audio/sfx_unlock.wav',
      ui_click: 'assets/audio/sfx_ui_click.wav',
    });
    this.loaded = true;
  }

  unlockAndStartBgm(): void {
    void this.mgr.unlock().then(() => {
      if (!this.bgmStarted && this.loaded) {
        this.bgmStarted = true;
        this.mgr.playBgm('bgm', { loop: true, volume: 0.42, fadeMs: 1200 });
      }
    });
  }

  play(key: SfxKey, rate = 1.0): void {
    if (!this.loaded) return;
    this.mgr.playSfx(key, {
      volume: key === 'ui_click' ? 0.55 : 0.78,
      rate,
      jitter: 0.04,
    });
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  suspend(): void {
    if (this.mgr.context && this.mgr.context.state === 'running') {
      void this.mgr.context.suspend();
    }
  }

  resume(): void {
    if (this.mgr.context && this.mgr.context.state === 'suspended' && !this.mgr.isMuted()) {
      void this.mgr.context.resume();
    }
  }

  dispose(): void {
    this.mgr.dispose();
  }
}
