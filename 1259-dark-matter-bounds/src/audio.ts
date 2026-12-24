import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'toggleOn'
  | 'toggleOff'
  | 'stepComplete'
  | 'probeValid'
  | 'probeRuledOut'
  | 'reportWin';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/ambient_observatory.mp3',
  click: 'assets/audio/sfx_ui_click.wav',
  toggleOn: 'assets/audio/sfx_toggle_on.wav',
  toggleOff: 'assets/audio/sfx_toggle_off.wav',
  stepComplete: 'assets/audio/sfx_step_complete.wav',
  probeValid: 'assets/audio/sfx_probe_valid.wav',
  probeRuledOut: 'assets/audio/sfx_probe_ruled_out.wav',
  reportWin: 'assets/audio/sfx_report_win.wav',
};

export class ObservatoryAudio {
  private readonly mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'dmb_audio_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async unlockAndStart(): Promise<void> {
    try {
      await this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.mgr.load(TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 900 });
      }
    } catch {
      // Ignore audio autoplay errors gracefully
    }
  }

  public play(key: SfxKey, volume = 0.7): void {
    if (!this.loaded) return;
    this.mgr.playSfx(key, { volume, jitter: 0.03 });
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }
}
