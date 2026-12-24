import Phaser from 'phaser';
import { PairResult } from '../types';

interface PhotonPulse {
  progress: number;
  speed: number;
  result: PairResult;
  completed: boolean;
  isBatch: boolean;
  onArrive?: () => void;
}

interface ImpactSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface FloatingTag {
  text: Phaser.GameObjects.Text;
  age: number;
  duration: number;
  startY: number;
}

export class LabScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private emitterSprite!: Phaser.GameObjects.Image;
  private detASprite!: Phaser.GameObjects.Image;
  private detBSprite!: Phaser.GameObjects.Image;
  private polASprite!: Phaser.GameObjects.Image;
  private polBSprite!: Phaser.GameObjects.Image;

  private beamGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private particleGfx!: Phaser.GameObjects.Graphics;

  private labelDistance!: Phaser.GameObjects.Text;
  private labelA!: Phaser.GameObjects.Text;
  private labelB!: Phaser.GameObjects.Text;
  private labelEmitter!: Phaser.GameObjects.Text;

  private thetaA = 0;
  private thetaB = 22.5;
  private targetThetaA = 0;
  private targetThetaB = 22.5;
  private bellGlow = false;
  private elapsed = 0;

  private pulses: PhotonPulse[] = [];
  private sparks: ImpactSpark[] = [];
  private tags: FloatingTag[] = [];

  // Layout anchors updated by layoutScene()
  private benchY = 300;
  private centerX = 640;
  private detAX = 180;
  private detBX = 1100;
  private polAX = 310;
  private polBX = 970;
  private unitScale = 0.5;

  private detAFlash = 0;
  private detAFlashColor = 0x22d3ee;
  private detBFlash = 0;
  private detBFlashColor = 0xa855f7;
  private emitterFlash = 0;

  private onReadyCb?: () => void;

  constructor() {
    super({ key: 'LabScene' });
  }

  public setOnReady(cb: () => void): void {
    this.onReadyCb = cb;
  }

  public preload(): void {
    this.load.image('lab_bench', 'assets/backgrounds/lab_bench.png');
    this.load.image('photon_emitter', 'assets/sprites/photon_emitter.png');
    this.load.image('detector_prism', 'assets/sprites/detector_prism.png');
    this.load.image('polarizer_ring', 'assets/sprites/polarizer_ring.png');
  }

  public create(): void {
    this.pulses = [];
    this.sparks = [];
    this.tags = [];
    this.elapsed = 0;
    this.detAFlash = 0;
    this.detAFlashColor = 0x22d3ee;
    this.detBFlash = 0;
    this.detBFlashColor = 0xa855f7;
    this.emitterFlash = 0;
    this.bellGlow = false;

    // Background image
    this.bg = this.add.image(0, 0, 'lab_bench').setOrigin(0.5, 0.5).setDepth(0);

    // Beam rails & ambient glow layer (behind instruments)
    this.beamGfx = this.add.graphics().setDepth(2);

    // Instruments
    this.emitterSprite = this.add.image(0, 0, 'photon_emitter').setOrigin(0.5, 0.56).setDepth(5);
    this.detASprite = this.add.image(0, 0, 'detector_prism').setOrigin(0.5, 0.56).setFlipX(true).setDepth(5);
    this.detBSprite = this.add.image(0, 0, 'detector_prism').setOrigin(0.5, 0.56).setDepth(5);

    this.polASprite = this.add.image(0, 0, 'polarizer_ring').setOrigin(0.5, 0.5).setDepth(6);
    this.polBSprite = this.add.image(0, 0, 'polarizer_ring').setOrigin(0.5, 0.5).setDepth(6);

    // Dynamic polarization axis lines, pulses, and flashes
    this.overlayGfx = this.add.graphics().setDepth(7);
    this.particleGfx = this.add.graphics().setDepth(8);

    // Diegetic in-world labels
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Space Mono", monospace',
      fontSize: '12px',
      color: '#bae6fd',
      backgroundColor: 'rgba(8, 15, 30, 0.78)',
      padding: { x: 8, y: 3 }
    };

    this.labelDistance = this.add
      .text(0, 0, '◄  4.2 LIGHT-YEARS SEPARATION  ►', {
        ...labelStyle,
        color: '#e0f2fe',
        fontSize: '12px'
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);

    this.labelEmitter = this.add
      .text(0, 0, 'ENTANGLED SOURCE', {
        ...labelStyle,
        color: '#67e8f9',
        fontSize: '11px'
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);

    this.labelA = this.add
      .text(0, 0, 'θA = 0.0°', {
        ...labelStyle,
        color: '#22d3ee',
        fontSize: '12px'
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);

    this.labelB = this.add
      .text(0, 0, 'θB = 22.5°', {
        ...labelStyle,
        color: '#d8b4fe',
        fontSize: '12px'
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);

    this.layoutScene(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    if (this.onReadyCb) {
      this.onReadyCb();
    }
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layoutScene(gameSize.width, gameSize.height);
  }

  private layoutScene(w: number, h: number): void {
    const safeW = Math.max(320, w);
    const safeH = Math.max(300, h);

    // Cover background cleanly
    const bgScale = Math.max(safeW / 2048, safeH / 1024);
    this.bg.setPosition(safeW * 0.5, safeH * 0.5).setScale(bgScale);

    // Position the optical bench above the bottom console and below the top HUD
    const isPortrait = safeH > safeW * 1.05;
    const isCompactLandscape = safeH < 460;
    this.benchY = isPortrait ? safeH * 0.44 : isCompactLandscape ? safeH * 0.40 : safeH * 0.47;
    this.centerX = safeW * 0.5;

    const span = Math.min(safeW * 0.42, 500);
    this.detAX = this.centerX - span;
    this.detBX = this.centerX + span;
    this.polAX = this.centerX - span * 0.56;
    this.polBX = this.centerX + span * 0.56;

    // Responsive uniform scale so sprites never clip or crowd
    const scaleByW = span / 560;
    const scaleByH = safeH / 1150;
    this.unitScale = Phaser.Math.Clamp(Math.min(scaleByW, scaleByH), 0.25, 0.62);

    this.emitterSprite.setPosition(this.centerX, this.benchY).setScale(this.unitScale * 1.12);
    this.detASprite.setPosition(this.detAX, this.benchY).setScale(this.unitScale * 0.96);
    this.detBSprite.setPosition(this.detBX, this.benchY).setScale(this.unitScale * 0.96);

    const polScale = this.unitScale * 0.68;
    this.polASprite.setPosition(this.polAX, this.benchY - 8 * this.unitScale).setScale(polScale);
    this.polBSprite.setPosition(this.polBX, this.benchY - 8 * this.unitScale).setScale(polScale);

    const fontSize = safeW < 520 ? '10px' : '12px';
    this.labelDistance.setFontSize(fontSize).setPosition(this.centerX, this.benchY - 118 * this.unitScale - 18);
    this.labelEmitter
      .setVisible(safeW >= 480)
      .setFontSize('11px')
      .setPosition(this.centerX, this.benchY + 86 * this.unitScale + 12);
    this.labelA.setFontSize(fontSize).setPosition(this.polAX, this.benchY + 76 * this.unitScale + 10);
    this.labelB.setFontSize(fontSize).setPosition(this.polBX, this.benchY + 76 * this.unitScale + 10);
  }

  public setAngles(thetaA: number, thetaB: number): void {
    this.targetThetaA = thetaA;
    this.targetThetaB = thetaB;
    if (this.labelA) this.labelA.setText(`θA = ${thetaA.toFixed(1)}°`);
    if (this.labelB) this.labelB.setText(`θB = ${thetaB.toFixed(1)}°`);
  }

  public setBellGlow(active: boolean): void {
    this.bellGlow = active;
  }

  public fireVisualPair(result: PairResult, onArrive?: () => void): void {
    this.emitterFlash = 1.0;
    this.pulses.push({
      progress: 0,
      speed: 1.55,
      result,
      completed: false,
      isBatch: false,
      onArrive
    });
  }

  public fireVisualBatch(samples: PairResult[], onBatchDone?: () => void): void {
    this.emitterFlash = 1.0;
    const count = Math.min(samples.length, 10);
    for (let i = 0; i < count; i++) {
      const sample = samples[i];
      const delayOffset = -i * 0.14;
      this.pulses.push({
        progress: delayOffset,
        speed: 2.6,
        result: sample,
        completed: false,
        isBatch: true,
        onArrive: i === count - 1 ? onBatchDone : undefined
      });
    }
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 115;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.24,
        color,
        size: 2 + Math.random() * 2.5
      });
    }
  }

  private spawnFloatingTag(x: number, y: number, label: string, color: string): void {
    if (this.tags.length > 10) {
      const old = this.tags.shift();
      old?.text.destroy();
    }
    const text = this.add
      .text(x, y, label, {
        fontFamily: '"Space Mono", monospace',
        fontSize: '13px',
        color,
        backgroundColor: 'rgba(6, 12, 26, 0.85)',
        padding: { x: 6, y: 2 }
      })
      .setOrigin(0.5, 0.5)
      .setDepth(12);
    this.tags.push({ text, age: 0, duration: 1.15, startY: y });
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Smoothly rotate polarizer dials
    this.thetaA += (this.targetThetaA - this.thetaA) * Math.min(1, dt * 14);
    this.thetaB += (this.targetThetaB - this.thetaB) * Math.min(1, dt * 14);

    if (this.polASprite) {
      this.polASprite.setRotation(Phaser.Math.DegToRad(this.thetaA));
    }
    if (this.polBSprite) {
      this.polBSprite.setRotation(Phaser.Math.DegToRad(this.thetaB));
    }

    this.emitterFlash = Math.max(0, this.emitterFlash - dt * 2.8);
    this.detAFlash = Math.max(0, this.detAFlash - dt * 2.4);
    this.detBFlash = Math.max(0, this.detBFlash - dt * 2.4);

    // Update photon pulses
    const beamY = this.benchY - 8 * this.unitScale;
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.progress += dt * p.speed;
      if (p.progress >= 1 && !p.completed) {
        p.completed = true;
        const colA = p.result.a === 1 ? 0x22d3ee : 0xfb7185;
        const colB = p.result.b === 1 ? 0x22d3ee : 0xfb7185;
        this.detAFlash = 1.0;
        this.detAFlashColor = colA;
        this.detBFlash = 1.0;
        this.detBFlashColor = colB;

        this.spawnSparks(this.detAX, beamY, colA, p.isBatch ? 5 : 12);
        this.spawnSparks(this.detBX, beamY, colB, p.isBatch ? 5 : 12);

        if (!p.isBatch) {
          this.spawnFloatingTag(
            this.detAX,
            beamY - 56 * this.unitScale,
            p.result.a === 1 ? '+1 PASS' : '-1 BLOCK',
            p.result.a === 1 ? '#67e8f9' : '#fda4af'
          );
          this.spawnFloatingTag(
            this.detBX,
            beamY - 56 * this.unitScale,
            p.result.b === 1 ? '+1 PASS' : '-1 BLOCK',
            p.result.b === 1 ? '#67e8f9' : '#fda4af'
          );
          this.spawnFloatingTag(
            this.centerX,
            beamY - 76 * this.unitScale,
            p.result.matched ? '★ MATCH!' : '× MISMATCH',
            p.result.matched ? '#34d399' : '#fbbf24'
          );
        }

        if (p.onArrive) {
          p.onArrive();
        }
        this.pulses.splice(i, 1);
      }
    }

    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
      }
    }

    // Update floating tags
    for (let i = this.tags.length - 1; i >= 0; i--) {
      const tag = this.tags[i];
      tag.age += dt;
      const t = tag.age / tag.duration;
      if (t >= 1) {
        tag.text.destroy();
        this.tags.splice(i, 1);
      } else {
        tag.text.setY(tag.startY - t * 28);
        tag.text.setAlpha(1 - t * t);
      }
    }

    this.drawOpticalBench(beamY);
  }

  private drawOpticalBench(beamY: number): void {
    if (!this.beamGfx || !this.overlayGfx || !this.particleGfx) return;

    this.beamGfx.clear();
    this.overlayGfx.clear();
    this.particleGfx.clear();

    // 1. Ambient emitter halo (shifts brighter emerald-cyan when Bell Violation is active!)
    const pulseWave = 0.5 + 0.5 * Math.sin(this.elapsed * 3.1);
    const haloColor = this.bellGlow ? 0x34d399 : 0x22d3ee;
    const haloAlpha = (this.bellGlow ? 0.16 : 0.1) + pulseWave * 0.06 + this.emitterFlash * 0.18;
    const haloR = (88 + pulseWave * 14 + this.emitterFlash * 22) * this.unitScale;
    this.beamGfx.fillStyle(haloColor, haloAlpha);
    this.beamGfx.fillCircle(this.centerX, beamY, haloR);
    this.beamGfx.fillStyle(0xa855f7, 0.08 + pulseWave * 0.04);
    this.beamGfx.fillCircle(this.centerX, beamY, haloR * 1.45);

    // 2. Optical vacuum beam tracks left & right
    this.beamGfx.lineStyle(4, 0x22d3ee, 0.14);
    this.beamGfx.beginPath();
    this.beamGfx.moveTo(this.detAX, beamY);
    this.beamGfx.lineTo(this.detBX, beamY);
    this.beamGfx.strokePath();

    this.beamGfx.lineStyle(1.5, 0x67e8f9, 0.42);
    this.beamGfx.beginPath();
    this.beamGfx.moveTo(this.detAX, beamY);
    this.beamGfx.lineTo(this.detBX, beamY);
    this.beamGfx.strokePath();

    // Subtle animated quantum entanglement wave ripples along the beam
    this.beamGfx.lineStyle(1.2, 0xa855f7, 0.3);
    this.beamGfx.beginPath();
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const x = Phaser.Math.Linear(this.detAX, this.detBX, frac);
      const distFromCenter = Math.abs(frac - 0.5) * 2;
      const amp = Math.sin(distFromCenter * Math.PI) * 7 * this.unitScale;
      const y = beamY + Math.sin(frac * 22 - this.elapsed * 5) * amp;
      if (i === 0) this.beamGfx.moveTo(x, y);
      else this.beamGfx.lineTo(x, y);
    }
    this.beamGfx.strokePath();

    // 3. Polarizer orientation indicator bars on both rings
    this.drawPolarizerAxis(this.polAX, beamY, this.thetaA, 0x22d3ee);
    this.drawPolarizerAxis(this.polBX, beamY, this.thetaB, 0xc084fc);

    // 4. Detector hit flash rings
    if (this.detAFlash > 0.01) {
      this.overlayGfx.lineStyle(3, this.detAFlashColor, this.detAFlash * 0.9);
      this.overlayGfx.strokeCircle(this.detAX, beamY, (52 + (1 - this.detAFlash) * 28) * this.unitScale);
      this.overlayGfx.fillStyle(this.detAFlashColor, this.detAFlash * 0.25);
      this.overlayGfx.fillCircle(this.detAX, beamY, 44 * this.unitScale);
    }
    if (this.detBFlash > 0.01) {
      this.overlayGfx.lineStyle(3, this.detBFlashColor, this.detBFlash * 0.9);
      this.overlayGfx.strokeCircle(this.detBX, beamY, (52 + (1 - this.detBFlash) * 28) * this.unitScale);
      this.overlayGfx.fillStyle(this.detBFlashColor, this.detBFlash * 0.25);
      this.overlayGfx.fillCircle(this.detBX, beamY, 44 * this.unitScale);
    }

    // 5. Flying entangled twin photon pulses
    for (const p of this.pulses) {
      if (p.progress < 0) continue;
      const t = Phaser.Math.Clamp(p.progress, 0, 1);
      const xLeft = Phaser.Math.Linear(this.centerX, this.detAX, t);
      const xRight = Phaser.Math.Linear(this.centerX, this.detBX, t);
      const waveY = Math.sin(t * 18) * 3.5;

      // Glowing photon core + trail (left)
      this.overlayGfx.fillStyle(0x22d3ee, 0.32);
      this.overlayGfx.fillCircle(xLeft, beamY + waveY, 13 * this.unitScale + 4);
      this.overlayGfx.fillStyle(0xffffff, 0.95);
      this.overlayGfx.fillCircle(xLeft, beamY + waveY, 5.5 * this.unitScale + 2);

      // Glowing photon core + trail (right)
      this.overlayGfx.fillStyle(0xa855f7, 0.34);
      this.overlayGfx.fillCircle(xRight, beamY - waveY, 13 * this.unitScale + 4);
      this.overlayGfx.fillStyle(0xffffff, 0.95);
      this.overlayGfx.fillCircle(xRight, beamY - waveY, 5.5 * this.unitScale + 2);
    }

    // 6. Impact sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      this.particleGfx.fillStyle(s.color, alpha);
      this.particleGfx.fillCircle(s.x, s.y, s.size * alpha);
    }
  }

  private drawPolarizerAxis(x: number, y: number, angleDeg: number, color: number): void {
    const rad = Phaser.Math.DegToRad(angleDeg - 90);
    const len = 54 * this.unitScale;
    const dx = Math.cos(rad) * len;
    const dy = Math.sin(rad) * len;

    this.overlayGfx.lineStyle(4, color, 0.3);
    this.overlayGfx.beginPath();
    this.overlayGfx.moveTo(x - dx, y - dy);
    this.overlayGfx.lineTo(x + dx, y + dy);
    this.overlayGfx.strokePath();

    this.overlayGfx.lineStyle(2, 0xffffff, 0.92);
    this.overlayGfx.beginPath();
    this.overlayGfx.moveTo(x - dx * 0.85, y - dy * 0.85);
    this.overlayGfx.lineTo(x + dx * 0.85, y + dy * 0.85);
    this.overlayGfx.strokePath();
  }
}
