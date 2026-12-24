import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'allocate'
  | 'deallocate'
  | 'cycle'
  | 'synergy'
  | 'breakthrough'
  | 'shortfall'
  | 'victory'
  | 'gameover';

const SFX_TRACKS: Record<SfxKey | 'bgm', string> = {
  bgm: 'assets/audio/cosmic_theme.mp3',
  click: 'assets/audio/sfx_click.wav',
  allocate: 'assets/audio/sfx_allocate.wav',
  deallocate: 'assets/audio/sfx_deallocate.wav',
  cycle: 'assets/audio/sfx_cycle.wav',
  synergy: 'assets/audio/sfx_synergy.wav',
  breakthrough: 'assets/audio/sfx_breakthrough.wav',
  shortfall: 'assets/audio/sfx_shortfall.wav',
  victory: 'assets/audio/sfx_victory.wav',
  gameover: 'assets/audio/sfx_gameover.wav',
};

export class CouncilAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.68,
      muteStorageKey: 'cosmic_council_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async unlockAndStart(): Promise<void> {
    this.mgr.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.mgr.load(SFX_TRACKS);
    }
    if (!this.bgmStarted && !this.mgr.isMuted()) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 800 });
    }
  }

  play(key: SfxKey): void {
    if (this.mgr.isMuted()) return;
    this.mgr.unlock();
    this.mgr.playSfx(key);
  }

  toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted && this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 500 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
