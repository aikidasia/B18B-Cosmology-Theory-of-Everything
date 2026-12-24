import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/tribunal_bgm.mp3',
  click: 'assets/audio/click.wav',
  toggle: 'assets/audio/toggle.wav',
  scan: 'assets/audio/scan.wav',
  score_up: 'assets/audio/score_up.wav',
  alarm: 'assets/audio/alarm.wav',
  debunk: 'assets/audio/debunk.wav',
  penalty: 'assets/audio/penalty.wav',
  gavel: 'assets/audio/gavel.wav',
};

export type SfxKey = Exclude<keyof typeof SFX_TRACKS, 'bgm'>;

export class TribunalAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'dmt_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async unlockAndStart(): Promise<void> {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load(SFX_TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { rate?: number; volume?: number }): void {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      void this.manager.load(SFX_TRACKS).then(() => {
        this.manager.playSfx(key, opts);
      });
      return;
    }
    this.manager.playSfx(key, opts);
  }

  toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
