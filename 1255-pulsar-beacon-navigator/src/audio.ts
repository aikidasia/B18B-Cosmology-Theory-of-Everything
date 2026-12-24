import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { gameBus } from './events';

export type SfxKey =
  | 'chime_lock'
  | 'ui_click'
  | 'pulsar_tick'
  | 'warp_jump'
  | 'gw_detect'
  | 'tutorial_chime';

const TRACKS: Record<string, string> = {
  bgm_cosmic: 'assets/audio/cosmic_ambient.mp3',
  chime_lock: 'assets/audio/chime_lock.wav',
  ui_click: 'assets/audio/ui_click.wav',
  pulsar_tick: 'assets/audio/pulsar_tick.wav',
  warp_jump: 'assets/audio/warp_jump.wav',
  gw_detect: 'assets/audio/gw_detect.wav',
  tutorial_chime: 'assets/audio/tutorial_chime.wav',
};

export class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.72,
      muteStorageKey: 'pulsar_nav_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(TRACKS);
    } catch {
      // Gracefully ignore audio load issues in headless environments
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm_cosmic', { loop: true, volume: 0.42, fadeMs: 1200 });
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.manager.playSfx(key, opts);
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    gameBus.emit('audio:muteChanged', muted);
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}

export const gameAudio = new GameAudio();
