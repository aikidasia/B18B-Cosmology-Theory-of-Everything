import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class AtlasAudio {
  private audio: AudioManager;
  private startedBgm = false;
  private bgmNodes: AudioNode[] = [];
  private chimeTimer: number | null = null;

  // Radio tuner continuous synth nodes
  private tunerActive = false;
  private noiseSource: AudioBufferSourceNode | null = null;
  private staticGain: GainNode | null = null;
  private staticFilter: BiquadFilterNode | null = null;
  private crackleLfo: OscillatorNode | null = null;
  private crackleGain: GainNode | null = null;

  private humOscs: OscillatorNode[] = [];
  private humGain: GainNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private tunerMaster: GainNode | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'milkyway_atlas_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    const next = this.audio.toggleMute();
    return next;
  }

  public unlockAndStart(): void {
    this.audio.unlock();
    if (!this.startedBgm && this.audio.context && this.audio.bgmGain) {
      this.startAmbientSpaceBgm();
    }
  }

  private startAmbientSpaceBgm(): void {
    const ctx = this.audio.context;
    const bgmGain = this.audio.bgmGain;
    if (!ctx || !bgmGain || this.startedBgm) return;
    this.startedBgm = true;

    const now = ctx.currentTime;
    const masterPad = ctx.createGain();
    masterPad.gain.setValueAtTime(0.0001, now);
    masterPad.gain.exponentialRampToValueAtTime(0.42, now + 2.5);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(420, now);
    lowpass.Q.setValueAtTime(1.4, now);

    // Slow breathing filter LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.08, now);
    lfoGain.gain.setValueAtTime(160, now);
    lfo.connect(lfoGain);
    lfoGain.connect(lowpass.frequency);
    lfo.start(now);

    lowpass.connect(masterPad);
    masterPad.connect(bgmGain);

    // Lush warm space chord (D2, A2, E3, F#3)
    const freqs = [73.42, 110.0, 164.81, 185.0];
    const types: OscillatorType[] = ['sine', 'triangle', 'sine', 'sine'];
    const gains = [0.35, 0.2, 0.16, 0.11];

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = types[i];
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((i - 1.5) * 4, now);
      g.gain.setValueAtTime(gains[i], now);
      osc.connect(g);
      g.connect(lowpass);
      osc.start(now);
      this.bgmNodes.push(osc, g);
    });

    this.bgmNodes.push(masterPad, lowpass, lfo, lfoGain);

    // Occasional soft stellar chime harmonics
    const chimeNotes = [587.33, 659.25, 739.99, 880.0, 1108.73];
    this.chimeTimer = window.setInterval(() => {
      if (!this.audio.context || !this.audio.bgmGain || this.audio.isMuted()) return;
      if (this.audio.context.state !== 'running') return;
      const t = this.audio.context.currentTime;
      const note = chimeNotes[Math.floor(Math.random() * chimeNotes.length)];
      const osc = this.audio.context.createOscillator();
      const g = this.audio.context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.045, t + 0.18);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      osc.connect(g);
      g.connect(this.audio.bgmGain);
      osc.start(t);
      osc.stop(t + 3.3);
    }, 4600);
  }

  public setTunerAudio(active: boolean, lockQuality: number, freqRatio: number): void {
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain) return;

    if (active && !this.tunerActive) {
      this.startTunerNodes(ctx, sfxGain);
    } else if (!active && this.tunerActive) {
      this.stopTunerNodes(ctx);
      return;
    }

    if (!active || !this.tunerActive) return;

    const now = ctx.currentTime;
    const q = Math.max(0, Math.min(1, lockQuality));

    // Static fades smoothly from 0.24 down to near-zero as lock approaches 1.0
    const staticVol = Math.pow(1 - q, 1.55) * 0.26;
    if (this.staticGain) {
      this.staticGain.gain.setTargetAtTime(staticVol, now, 0.05);
    }
    if (this.staticFilter) {
      // Sweep bandpass filter with radio dial for authentic analog tuner feel
      const centerFreq = 600 + freqRatio * 2200;
      this.staticFilter.frequency.setTargetAtTime(centerFreq, now, 0.04);
      this.staticFilter.Q.setTargetAtTime(0.9 + q * 3.5, now, 0.05);
    }

    // Clear harmonic hum swells cleanly as lockQuality rises
    const humVol = Math.pow(q, 1.8) * 0.24;
    if (this.humGain) {
      this.humGain.gain.setTargetAtTime(humVol, now, 0.06);
    }
    if (this.humFilter) {
      this.humFilter.frequency.setTargetAtTime(320 + q * 1600, now, 0.06);
    }
    // Slight pitch pull-in as you approach exact 1420.4 MHz
    const detuneCents = (freqRatio - 0.5) * (1 - q) * 45;
    this.humOscs.forEach((osc) => {
      osc.detune.setTargetAtTime(detuneCents, now, 0.04);
    });
  }

  private startTunerNodes(ctx: AudioContext, sfxGain: GainNode): void {
    this.tunerActive = true;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(1.0, now + 0.15);
    master.connect(sfxGain);
    this.tunerMaster = master;

    // 3-second noise buffer with subtle crackle spikes
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      const crackle = Math.random() > 0.996 ? (Math.random() * 2 - 1) * 0.85 : 0;
      data[i] = Math.max(-1, Math.min(1, last * 2.6 + white * 0.22 + crackle));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(1.2, now);

    const staticG = ctx.createGain();
    staticG.gain.setValueAtTime(0.22, now);

    // Subtle amplitude flutter on static
    const crackleLfo = ctx.createOscillator();
    const crackleG = ctx.createGain();
    crackleLfo.type = 'sawtooth';
    crackleLfo.frequency.setValueAtTime(11, now);
    crackleG.gain.setValueAtTime(0.04, now);
    crackleLfo.connect(crackleG);
    crackleG.connect(staticG.gain);

    noise.connect(filter);
    filter.connect(staticG);
    staticG.connect(master);

    noise.start(now);
    crackleLfo.start(now);

    this.noiseSource = noise;
    this.staticFilter = filter;
    this.staticGain = staticG;
    this.crackleLfo = crackleLfo;
    this.crackleGain = crackleG;

    // Clear resonant harmonic hum (A3, E4, A4, C#5)
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(600, now);

    const humG = ctx.createGain();
    humG.gain.setValueAtTime(0.001, now);

    humFilter.connect(humG);
    humG.connect(master);

    const humFreqs = [220, 329.63, 440, 659.25];
    const humAmps = [0.45, 0.28, 0.22, 0.12];
    this.humOscs = humFreqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(humAmps[idx], now);
      osc.connect(g);
      g.connect(humFilter);
      osc.start(now);
      return osc;
    });

    this.humFilter = humFilter;
    this.humGain = humG;
  }

  private stopTunerNodes(ctx: AudioContext): void {
    this.tunerActive = false;
    const now = ctx.currentTime;
    if (this.tunerMaster) {
      this.tunerMaster.gain.setTargetAtTime(0.0001, now, 0.05);
    }
    const noise = this.noiseSource;
    const lfo = this.crackleLfo;
    const oscs = [...this.humOscs];
    const master = this.tunerMaster;

    this.noiseSource = null;
    this.staticGain = null;
    this.staticFilter = null;
    this.crackleLfo = null;
    this.crackleGain = null;
    this.humOscs = [];
    this.humGain = null;
    this.humFilter = null;
    this.tunerMaster = null;

    window.setTimeout(() => {
      try {
        noise?.stop();
        lfo?.stop();
        oscs.forEach((o) => o.stop());
        master?.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }, 220);
  }

  public playClick(): void {
    this.playTone(680, 920, 0.06, 'sine', 0.14);
  }

  public playRadarPing(): void {
    this.playTone(980, 1280, 0.18, 'sine', 0.16);
  }

  public playTargetLock(): void {
    const ctx = this.audio.context;
    const sfx = this.audio.sfxGain;
    if (!ctx || !sfx || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      osc.connect(g);
      g.connect(sfx);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  public playDustCleared(): void {
    const ctx = this.audio.context;
    const sfx = this.audio.sfxGain;
    if (!ctx || !sfx || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(g);
      g.connect(sfx);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  public playMissionComplete(): void {
    const ctx = this.audio.context;
    const sfx = this.audio.sfxGain;
    if (!ctx || !sfx || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77, 1318.51];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      osc.connect(g);
      g.connect(sfx);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  public playMiss(): void {
    this.playTone(260, 175, 0.14, 'sawtooth', 0.11);
  }

  private playTone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
  ): void {
    const ctx = this.audio.context;
    const sfx = this.audio.sfxGain;
    if (!ctx || !sfx || this.audio.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(sfx);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public dispose(): void {
    if (this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (this.audio.context && this.tunerActive) {
      this.stopTunerNodes(this.audio.context);
    }
    this.audio.dispose();
  }
}
