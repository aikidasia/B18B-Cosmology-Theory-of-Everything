import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'jump'
  | 'switch'
  | 'node_link'
  | 'string_tune'
  | 'equation'
  | 'wave_hit'
  | 'surge_clear'
  | 'ui_click';

const AUDIO_TRACKS: Record<string, string> = {
  bgm_quantum: 'assets/audio/bgm_quantum.mp3',
  jump: 'assets/audio/sfx_jump.wav',
  switch: 'assets/audio/sfx_switch.wav',
  node_link: 'assets/audio/sfx_node_link.wav',
  string_tune: 'assets/audio/sfx_string_tune.wav',
  equation: 'assets/audio/sfx_equation.wav',
  wave_hit: 'assets/audio/sfx_wave_hit.wav',
  surge_clear: 'assets/audio/sfx_surge_clear.wav',
  ui_click: 'assets/audio/sfx_ui_click.wav',
};

export class GameAudio {
  private mgr: AudioManager;
  private loadPromise: Promise<void> | null = null;
  private isLoaded = false;
  private bgmWanted = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.72,
      muteStorageKey: 'qgc_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public preload(): Promise<void> {
    if (this.loadPromise) return this.loadPromise;
    this.loadPromise = this.mgr
      .load(AUDIO_TRACKS)
      .then(() => {
        this.isLoaded = true;
        if (this.bgmWanted && !this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm('bgm_quantum', { loop: true, fadeMs: 600 });
        }
      })
      .catch(() => {
        // Ignore decode errors in headless environments
      });
    return this.loadPromise;
  }

  public unlockAndStartBgm(): void {
    try {
      this.mgr.unlock();
      this.bgmWanted = true;
      if (this.isLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm('bgm_quantum', { loop: true, fadeMs: 600 });
      } else if (!this.loadPromise) {
        void this.preload();
      }
    } catch {
      // Ignore audio unlock issues
    }
  }

  public playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.isLoaded) return;
    try {
      this.mgr.unlock();
      this.mgr.playSfx(key, opts);
    } catch {
      // Safe no-op
    }
  }

  public toggleMute(): boolean {
    try {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    } catch {
      return false;
    }
  }

  public isMuted(): boolean {
    try {
      return this.mgr.isMuted();
    } catch {
      return false;
    }
  }
}

export const gameAudio = new GameAudio();
