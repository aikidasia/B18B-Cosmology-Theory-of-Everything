import Phaser from 'phaser';
import { VerdictType } from '../types';
import { VERDICT_META } from '../data/scenes';

interface DustMote {
  sprite: Phaser.GameObjects.Arc;
  baseX: number;
  baseY: number;
  speed: number;
  phase: number;
  driftX: number;
}

export class DeskScene extends Phaser.Scene {
  private deskBg?: Phaser.GameObjects.Image;
  private lampGlow?: Phaser.GameObjects.Arc;
  private reelLeft?: Phaser.GameObjects.Container;
  private reelRight?: Phaser.GameObjects.Container;
  private dustMotes: DustMote[] = [];
  private simTime = 0;

  constructor() {
    super('DeskScene');
  }

  public preload(): void {
    this.load.image('desk_bg', 'assets/backgrounds/desk_bg.png');
    this.load.image('stamp_spot_on', 'assets/sprites/stamp_spot_on.png');
    this.load.image('stamp_creative', 'assets/sprites/stamp_creative.png');
    this.load.image('stamp_broken', 'assets/sprites/stamp_broken.png');
    this.load.image('dr_vega', 'assets/sprites/dr_vega.png');
    this.load.image('prof_nova', 'assets/sprites/prof_nova.png');
  }

  public create(): void {
    this.dustMotes = [];
    this.simTime = 0;

    // Warm courtroom evidence desk backdrop
    this.deskBg = this.add.image(0, 0, 'desk_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Subtle brass lamp warm glow pulse in upper-right
    this.lampGlow = this.add
      .circle(0, 0, 260, 0xfde68a, 0.11)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(2);

    // Subtle decorative cinema film reels in the outer desk corners
    this.reelLeft = this.createFilmReelGraphic(64, 0x263554, 0xe0b354).setAlpha(0.32).setDepth(3);
    this.reelRight = this.createFilmReelGraphic(52, 0x263554, 0xe0b354).setAlpha(0.28).setDepth(3);

    // Ambient floating dust motes in the warm studio lamp beam
    for (let i = 0; i < 24; i++) {
      const r = Phaser.Math.FloatBetween(1.4, 3.2);
      const col = i % 3 === 0 ? 0xfde68a : 0xbae6fd;
      const mote = this.add.circle(0, 0, r, col, Phaser.Math.FloatBetween(0.18, 0.48)).setDepth(4);
      this.dustMotes.push({
        sprite: mote,
        baseX: Phaser.Math.FloatBetween(0.06, 0.94),
        baseY: Phaser.Math.FloatBetween(0.08, 0.92),
        speed: Phaser.Math.FloatBetween(0.35, 0.9),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
        driftX: Phaser.Math.FloatBetween(10, 28),
      });
    }

    this.layout(this.scale.width, this.scale.height);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);

    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      this.dustMotes = [];
    });

    this.game.events.emit('desk-ready');
  }

  private createFilmReelGraphic(radius: number, fillCol: number, strokeCol: number): Phaser.GameObjects.Container {
    const g = this.add.graphics();
    g.fillStyle(fillCol, 0.85);
    g.lineStyle(3, strokeCol, 0.9);
    g.fillCircle(0, 0, radius);
    g.strokeCircle(0, 0, radius);
    g.strokeCircle(0, 0, radius * 0.25);

    const holes = 6;
    for (let i = 0; i < holes; i++) {
      const a = (i / holes) * Math.PI * 2;
      const hx = Math.cos(a) * radius * 0.6;
      const hy = Math.sin(a) * radius * 0.6;
      g.fillStyle(0x0b1222, 0.95);
      g.fillCircle(hx, hy, radius * 0.16);
      g.strokeCircle(hx, hy, radius * 0.16);
    }

    return this.add.container(0, 0, [g]);
  }

  private layout(w: number, h: number): void {
    if (this.deskBg && this.deskBg.texture) {
      const texW = this.deskBg.width || 2048;
      const texH = this.deskBg.height || 1024;
      const scale = Math.max(w / texW, h / texH) * 1.03;
      this.deskBg.setPosition(w * 0.5, h * 0.5).setScale(scale);
    }

    if (this.lampGlow) {
      this.lampGlow.setPosition(w * 0.86, h * 0.14);
      this.lampGlow.setRadius(Math.max(180, Math.min(w, h) * 0.38));
    }

    if (this.reelLeft) {
      this.reelLeft.setPosition(w * 0.06, h * 0.88);
    }
    if (this.reelRight) {
      this.reelRight.setPosition(w * 0.94, h * 0.86);
    }
  }

  public triggerStampImpact(verdict: VerdictType): void {
    // Tactile desk camera punch + subtle tint flash on the desk mat
    this.cameras.main.shake(150, 0.0055);
    const meta = VERDICT_META[verdict];
    const pulse = this.add
      .circle(this.scale.width * 0.62, this.scale.height * 0.48, 40, meta.colorInt, 0.28)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(6);
    this.tweens.add({
      targets: pulse,
      scale: 5.5,
      alpha: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
      onComplete: () => pulse.destroy(),
    });
  }

  public stepSimulation(dtSeconds: number): void {
    this.simTime += dtSeconds;
    const w = this.scale.width;
    const h = this.scale.height;

    if (this.reelLeft) {
      this.reelLeft.rotation += dtSeconds * 0.35;
    }
    if (this.reelRight) {
      this.reelRight.rotation -= dtSeconds * 0.45;
    }
    if (this.lampGlow) {
      this.lampGlow.setAlpha(0.09 + Math.sin(this.simTime * 1.8) * 0.025);
    }

    for (const m of this.dustMotes) {
      const t = this.simTime * m.speed + m.phase;
      m.sprite.setPosition(
        m.baseX * w + Math.sin(t) * m.driftX,
        m.baseY * h + Math.cos(t * 0.8) * 14
      );
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.stepSimulation(dt);
  }
}
