import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { SKY_STATES } from '../cosmology';
import type { SkyStateId, SkyVisualParams } from '../types';

interface StarData {
  nx: number; // normalized 0..1
  ny: number; // normalized 0..0.84 (above horizon)
  size: number;
  baseAlpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  tempTint: number; // 0 = blue-white, 0.5 = white-gold, 1 = warm orange
  tier: number; // 0 = primary bright, 1 = mid, 2 = deep dense shell
}

interface GoldenRipple {
  age: number;
  duration: number;
  delay: number;
  maxRadius: number;
  originX: number;
  originY: number;
}

interface MidnightSparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  duration: number;
  size: number;
  color: number;
  rotation: number;
  spin: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  duration: number;
  length: number;
}

interface SightlinePulse {
  x: number;
  y: number;
  age: number;
  duration: number;
  color: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(c1: number, c2: number, t: number): number {
  const r1 = (c1 >> 16) & 0xff;
  const g1 = (c1 >> 8) & 0xff;
  const b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff;
  const g2 = (c2 >> 8) & 0xff;
  const b2 = c2 & 0xff;
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return (r << 16) | (g << 8) | b;
}

export class SkyDomeScene extends Phaser.Scene {
  private bus!: EventEmitter;
  private skyGraphics!: Phaser.GameObjects.Graphics;
  private effectsGraphics!: Phaser.GameObjects.Graphics;
  private milkyWayImage!: Phaser.GameObjects.Image;
  private horizonImage!: Phaser.GameObjects.Image;
  private horizonRimGraphics!: Phaser.GameObjects.Graphics;

  private stars: StarData[] = [];
  private blindingDiscs: Array<{ nx: number; ny: number; r: number; phase: number; speed: number }> = [];
  private ripples: GoldenRipple[] = [];
  private sparkles: MidnightSparkle[] = [];
  private shootingStars: ShootingStar[] = [];
  private sightlinePulses: SightlinePulse[] = [];

  private currentVisual!: SkyVisualParams;
  private targetVisual!: SkyVisualParams;
  private currentStateId: SkyStateId = 'infinite_static';

  private elapsed = 0;
  private nextMeteorTime = 3.2;
  private titleDemoMode = true;
  private paused = false;

  constructor() {
    super({ key: 'SkyDomeScene' });
  }

  public init(data?: { bus?: EventEmitter; initialState?: SkyStateId }): void {
    this.bus = data?.bus ?? new EventEmitter();
    this.currentStateId = data?.initialState ?? 'infinite_static';
    this.currentVisual = { ...SKY_STATES[this.currentStateId].visual };
    this.targetVisual = { ...SKY_STATES[this.currentStateId].visual };
    this.elapsed = 0;
    this.nextMeteorTime = 3.0;
    this.titleDemoMode = true;
    this.paused = false;
    this.ripples = [];
    this.sparkles = [];
    this.shootingStars = [];
    this.sightlinePulses = [];
  }

  public preload(): void {
    if (!this.textures.exists('sky_midnight_nebula')) {
      this.load.image('sky_midnight_nebula', 'assets/backgrounds/sky_midnight_nebula.png');
    }
    if (!this.textures.exists('horizon_silhouette')) {
      this.load.image('horizon_silhouette', 'assets/backgrounds/horizon_silhouette.png');
    }
  }

  public create(): void {
    this.initStarfield();

    // 1. Dynamic sky-dome gradient & blazing star-shells
    this.skyGraphics = this.add.graphics().setDepth(0);

    // 2. Luminous Milky Way backdrop (faded in during real midnight / twilight skies)
    this.milkyWayImage = this.add
      .image(this.scale.width * 0.5, this.scale.height * 0.45, 'sky_midnight_nebula')
      .setDepth(1)
      .setAlpha(this.currentVisual.milkyWayAlpha);

    // 3. Stars, golden expansion ripples, starry sparkles, shooting stars, sightline reticles
    this.effectsGraphics = this.add.graphics().setDepth(2);

    // 4. Backlit horizon rim glow
    this.horizonRimGraphics = this.add.graphics().setDepth(3);

    // 5. Observatory & pine hills foreground silhouette
    this.horizonImage = this.add
      .image(this.scale.width * 0.5, this.scale.height, 'horizon_silhouette')
      .setOrigin(0.5, 1)
      .setDepth(4);

    this.handleResize(this.scale.gameSize);
    this.scale.on('resize', this.handleResize, this);

    // Interactive sky tap for sightline probe
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.titleDemoMode) return;
      const h = this.scale.height;
      // Only probe the sky area above the horizon silhouette
      if (pointer.y > h * 0.80) return;
      this.spawnSightlinePulse(pointer.x, pointer.y);
      this.bus.emit('sky-tap', { x: pointer.x, y: pointer.y });
    });

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.renderSkyFrame();
    this.bus.emit('scene-ready', this);
  }

  public setTitleDemoMode(active: boolean): void {
    this.titleDemoMode = active;
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public applySkyState(stateId: SkyStateId, immediate = false): void {
    this.currentStateId = stateId;
    this.targetVisual = { ...SKY_STATES[stateId].visual };
    if (immediate) {
      this.currentVisual = { ...this.targetVisual };
    }
  }

  public triggerGoldenExpansionRipple(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const originX = w * 0.5;
    const originY = h * 0.42;
    const maxRadius = Math.hypot(w, h) * 0.78;

    for (let i = 0; i < 3; i++) {
      this.ripples.push({
        age: 0,
        duration: 1.55 + i * 0.22,
        delay: i * 0.17,
        maxRadius,
        originX,
        originY,
      });
    }
  }

  public triggerParadoxSolvedSparkles(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const palette = [0xfff6cc, 0xffe082, 0xa8e0ff, 0x7ef0b5, 0xffffff];
    for (let i = 0; i < 52; i++) {
      const angle = (i / 52) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 0.08 + Math.random() * 0.44;
      const x = w * (0.5 + Math.cos(angle) * dist * 1.15);
      const y = h * (0.36 + Math.sin(angle) * dist * 0.65);
      this.sparkles.push({
        x: Phaser.Math.Clamp(x, 24, w - 24),
        y: Phaser.Math.Clamp(y, 32, h * 0.76),
        vx: (Math.random() - 0.5) * 18,
        vy: -10 - Math.random() * 24,
        age: -Math.random() * 0.45,
        duration: 1.5 + Math.random() * 1.1,
        size: 5 + Math.random() * 9,
        color: palette[i % palette.length],
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 2.4,
      });
    }
    // Also send a graceful shooting star across the newly revealed midnight sky
    this.spawnShootingStar();
  }

  public spawnSightlinePulse(x: number, y: number): void {
    const color =
      this.currentStateId === 'infinite_static'
        ? 0xfff3b0
        : this.currentStateId === 'infinite_expanding'
          ? 0xff944d
          : this.currentStateId === 'finite_expanding'
            ? 0x7ef0b5
            : 0x99c4ff;
    this.sightlinePulses.push({
      x,
      y,
      age: 0,
      duration: 0.95,
      color,
    });
  }

  public update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.elapsed += dt;

    // On the title screen, gently breathe between warm blazing gold and starry midnight preview
    if (this.titleDemoMode) {
      const wave = 0.5 - 0.5 * Math.cos(this.elapsed * 0.45);
      const vA = SKY_STATES.infinite_static.visual;
      const vB = SKY_STATES.finite_expanding.visual;
      this.currentVisual = {
        zenithColor: lerpColor(vA.zenithColor, vB.zenithColor, wave),
        midColor: lerpColor(vA.midColor, vB.midColor, wave),
        horizonColor: lerpColor(vA.horizonColor, vB.horizonColor, wave),
        blindingShellAlpha: lerp(vA.blindingShellAlpha, vB.blindingShellAlpha, wave),
        milkyWayAlpha: lerp(vA.milkyWayAlpha, vB.milkyWayAlpha, wave),
        afterglowAlpha: lerp(vA.afterglowAlpha, vB.afterglowAlpha, wave),
        afterglowColor: lerpColor(vA.afterglowColor, vB.afterglowColor, wave),
        starBrightness: lerp(vA.starBrightness, vB.starBrightness, wave),
        starWarmth: lerp(vA.starWarmth, vB.starWarmth, wave),
        starCountFactor: lerp(vA.starCountFactor, vB.starCountFactor, wave),
        horizonRimAlpha: lerp(vA.horizonRimAlpha, vB.horizonRimAlpha, wave),
        horizonRimColor: lerpColor(vA.horizonRimColor, vB.horizonRimColor, wave),
        windowGlowAlpha: lerp(vA.windowGlowAlpha, vB.windowGlowAlpha, wave),
        shootingStarsActive: wave > 0.72,
      };
    } else {
      const smooth = 1 - Math.exp(-dt * 4.8);
      const cur = this.currentVisual;
      const tgt = this.targetVisual;
      cur.zenithColor = lerpColor(cur.zenithColor, tgt.zenithColor, smooth);
      cur.midColor = lerpColor(cur.midColor, tgt.midColor, smooth);
      cur.horizonColor = lerpColor(cur.horizonColor, tgt.horizonColor, smooth);
      cur.blindingShellAlpha = lerp(cur.blindingShellAlpha, tgt.blindingShellAlpha, smooth);
      cur.milkyWayAlpha = lerp(cur.milkyWayAlpha, tgt.milkyWayAlpha, smooth);
      cur.afterglowAlpha = lerp(cur.afterglowAlpha, tgt.afterglowAlpha, smooth);
      cur.afterglowColor = lerpColor(cur.afterglowColor, tgt.afterglowColor, smooth);
      cur.starBrightness = lerp(cur.starBrightness, tgt.starBrightness, smooth);
      cur.starWarmth = lerp(cur.starWarmth, tgt.starWarmth, smooth);
      cur.starCountFactor = lerp(cur.starCountFactor, tgt.starCountFactor, smooth);
      cur.horizonRimAlpha = lerp(cur.horizonRimAlpha, tgt.horizonRimAlpha, smooth);
      cur.horizonRimColor = lerpColor(cur.horizonRimColor, tgt.horizonRimColor, smooth);
      cur.windowGlowAlpha = lerp(cur.windowGlowAlpha, tgt.windowGlowAlpha, smooth);
      cur.shootingStarsActive = tgt.shootingStarsActive;
    }

    // Update golden ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      if (r.delay > 0) {
        r.delay -= dt;
      } else {
        r.age += dt;
        if (r.age >= r.duration) {
          this.ripples.splice(i, 1);
        }
      }
    }

    // Update celebratory midnight sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.age += dt;
      if (s.age > 0) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rotation += s.spin * dt;
      }
      if (s.age >= s.duration) {
        this.sparkles.splice(i, 1);
      }
    }

    // Update sightline pulses
    for (let i = this.sightlinePulses.length - 1; i >= 0; i--) {
      const p = this.sightlinePulses[i];
      p.age += dt;
      if (p.age >= p.duration) {
        this.sightlinePulses.splice(i, 1);
      }
    }

    // Occasional shooting stars in real midnight sky
    if (this.currentVisual.shootingStarsActive) {
      this.nextMeteorTime -= dt;
      if (this.nextMeteorTime <= 0) {
        this.spawnShootingStar();
        this.nextMeteorTime = 4.2 + Math.random() * 4.5;
      }
    }
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const m = this.shootingStars[i];
      m.age += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.age >= m.duration) {
        this.shootingStars.splice(i, 1);
      }
    }

    this.renderSkyFrame();
  }

  private spawnShootingStar(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const fromLeft = Math.random() > 0.35;
    const startX = fromLeft ? w * (0.1 + Math.random() * 0.45) : w * (0.45 + Math.random() * 0.45);
    const startY = h * (0.08 + Math.random() * 0.24);
    const speed = Math.max(w, h) * 0.55;
    const dirX = fromLeft ? 0.88 : -0.88;
    const dirY = 0.44;
    this.shootingStars.push({
      x: startX,
      y: startY,
      vx: dirX * speed,
      vy: dirY * speed,
      age: 0,
      duration: 0.72,
      length: Math.min(130, w * 0.14),
    });
  }

  private initStarfield(): void {
    if (this.stars.length > 0) return;

    // Deterministic LCG for consistent poetic star constellations
    let seed = 13801;
    const rand = (): number => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };

    const totalStars = 420;
    for (let i = 0; i < totalStars; i++) {
      const tier = i < 70 ? 0 : i < 210 ? 1 : 2;
      this.stars.push({
        nx: rand(),
        ny: Math.pow(rand(), 0.92) * 0.82,
        size: tier === 0 ? 1.9 + rand() * 1.6 : tier === 1 ? 1.1 + rand() * 1.1 : 0.7 + rand() * 0.8,
        baseAlpha: tier === 0 ? 0.82 + rand() * 0.18 : tier === 1 ? 0.52 + rand() * 0.36 : 0.28 + rand() * 0.35,
        twinkleSpeed: 1.4 + rand() * 2.8,
        twinklePhase: rand() * Math.PI * 2,
        tempTint: rand(),
        tier,
      });
    }

    // Blinding infinite star-shell overlapping discs
    for (let i = 0; i < 64; i++) {
      this.blindingDiscs.push({
        nx: rand(),
        ny: rand() * 0.82,
        r: 0.055 + rand() * 0.11,
        phase: rand() * Math.PI * 2,
        speed: 0.8 + rand() * 1.4,
      });
    }
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    const w = Math.max(1, gameSize.width);
    const h = Math.max(1, gameSize.height);

    if (this.milkyWayImage) {
      const tex = this.milkyWayImage.texture.getSourceImage();
      const tw = tex ? tex.width : 2048;
      const th = tex ? tex.height : 1024;
      const scale = Math.max(w / tw, h / th) * 1.06;
      this.milkyWayImage.setPosition(w * 0.5, h * 0.46).setScale(scale);
    }

    if (this.horizonImage) {
      const tex = this.horizonImage.texture.getSourceImage();
      const tw = tex ? tex.width : 2048;
      const th = tex ? tex.height : 1024;
      // Cover full width and keep hills+observatory nicely framed near bottom
      const scaleW = w / tw;
      const minScaleH = (h * 0.46) / th;
      const scale = Math.max(scaleW, minScaleH);
      this.horizonImage.setPosition(w * 0.5, h + 4).setScale(scale);
    }

    this.renderSkyFrame();
  }

  private renderSkyFrame(): void {
    if (!this.skyGraphics || !this.effectsGraphics || !this.horizonRimGraphics) return;

    const w = this.scale.width;
    const h = this.scale.height;
    const v = this.currentVisual;

    // 1. Sky Dome Vertical Gradient (split into two smooth quads)
    this.skyGraphics.clear();
    const midY = h * 0.54;
    this.skyGraphics.fillGradientStyle(v.zenithColor, v.zenithColor, v.midColor, v.midColor, 1, 1, 1, 1);
    this.skyGraphics.fillRect(0, 0, w, midY + 2);
    this.skyGraphics.fillGradientStyle(v.midColor, v.midColor, v.horizonColor, v.horizonColor, 1, 1, 1, 1);
    this.skyGraphics.fillRect(0, midY, w, h - midY + 2);

    // Subtle cosmic afterglow dome haze
    if (v.afterglowAlpha > 0.01) {
      this.skyGraphics.fillStyle(v.afterglowColor, v.afterglowAlpha * 0.28);
      this.skyGraphics.fillEllipse(w * 0.5, h * 0.42, w * 1.15, h * 0.85);
    }

    // Blinding infinite star-shell layer (packed white-gold solar radiance!)
    if (v.blindingShellAlpha > 0.01) {
      const a = v.blindingShellAlpha;
      const baseDim = Math.max(w, h);
      // Radiant blinding core bloom
      this.skyGraphics.fillStyle(0xfffbe6, a * 0.65);
      this.skyGraphics.fillEllipse(w * 0.5, h * 0.38, w * 1.12, h * 0.92);

      // Overlapping packed blazing star-shells filling every line of sight
      for (let i = 0; i < this.blindingDiscs.length; i++) {
        const d = this.blindingDiscs[i];
        const pulse = 0.72 + 0.28 * Math.sin(this.elapsed * d.speed + d.phase);
        const radius = d.r * baseDim * (0.9 + 0.1 * pulse);
        const discColor = i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xfff2ba : 0xffe08a;
        this.skyGraphics.fillStyle(discColor, a * 0.22 * pulse);
        this.skyGraphics.fillCircle(d.nx * w, d.ny * h, radius);
      }

      // Subtle solar shimmer rays
      const rayCount = 12;
      const cx = w * 0.5;
      const cy = h * 0.36;
      const rayLen = baseDim * 0.85;
      for (let i = 0; i < rayCount; i++) {
        const ang = (i / rayCount) * Math.PI * 2 + this.elapsed * 0.05;
        const spread = 0.065;
        this.skyGraphics.fillStyle(0xffffff, a * 0.09);
        this.skyGraphics.fillTriangle(
          cx,
          cy,
          cx + Math.cos(ang - spread) * rayLen,
          cy + Math.sin(ang - spread) * rayLen,
          cx + Math.cos(ang + spread) * rayLen,
          cy + Math.sin(ang + spread) * rayLen
        );
      }
    }

    // 2. Milky Way Nebula layer (gentle slow drift)
    if (this.milkyWayImage) {
      this.milkyWayImage.setAlpha(v.milkyWayAlpha);
      this.milkyWayImage.x = w * 0.5 + Math.sin(this.elapsed * 0.06) * 14;
    }

    // 3. Multi-depth twinkling starfield + dynamic VFX
    this.effectsGraphics.clear();

    // Check active ripple wave for subtle starlight pulse
    let activeRipple: GoldenRipple | null = null;
    for (let i = 0; i < this.ripples.length; i++) {
      if (this.ripples[i].delay <= 0) {
        activeRipple = this.ripples[i];
        break;
      }
    }

    const visibleStars = Math.floor(this.stars.length * v.starCountFactor);
    for (let i = 0; i < visibleStars; i++) {
      const s = this.stars[i];
      let sx = s.nx * w;
      let sy = s.ny * h;
      const twinkle = 0.58 + 0.42 * Math.sin(this.elapsed * s.twinkleSpeed + s.twinklePhase);

      // Subtle ripple shimmer when Cosmic Expansion wave passes over a star
      let rippleBoost = 0;
      if (activeRipple) {
        const prog = activeRipple.age / activeRipple.duration;
        const ringR = prog * activeRipple.maxRadius;
        const dx = sx - activeRipple.originX;
        const dy = sy - activeRipple.originY;
        const dist = Math.hypot(dx, dy);
        const band = Math.abs(dist - ringR);
        if (band < 48) {
          const factor = 1 - band / 48;
          rippleBoost = factor * (1 - prog);
          if (dist > 1) {
            sx += (dx / dist) * rippleBoost * 8;
            sy += (dy / dist) * rippleBoost * 8;
          }
        }
      }

      // Compute star color from starWarmth (crisp midnight sapphire/white -> blazing gold -> redshifted amber-red)
      let starColor = 0xffffff;
      if (v.starWarmth < 0.35) {
        // Real midnight / twilight crisp star palette
        starColor = s.tempTint < 0.35 ? 0xcce6ff : s.tempTint < 0.72 ? 0xffffff : 0xffe6b3;
      } else if (v.starWarmth < 0.7) {
        // Blazing infinite solar gold-white
        starColor = s.tempTint < 0.5 ? 0xffffff : 0xfff0a6;
      } else {
        // Redshifted warm amber / crimson-orange
        starColor = lerpColor(0xffb470, 0xff5e3a, s.tempTint);
      }

      if (rippleBoost > 0.15) {
        starColor = lerpColor(starColor, 0xffe694, rippleBoost * 0.85);
      }

      const alpha = Math.min(1, s.baseAlpha * twinkle * v.starBrightness + rippleBoost * 0.45);
      const radius = s.size * (1 + v.blindingShellAlpha * 0.75 + rippleBoost * 0.6);

      // Soft halo for brighter stars
      if (s.tier === 0 || v.blindingShellAlpha > 0.5) {
        this.effectsGraphics.fillStyle(starColor, alpha * 0.22);
        this.effectsGraphics.fillCircle(sx, sy, radius * 2.5);
      }
      this.effectsGraphics.fillStyle(starColor, alpha);
      this.effectsGraphics.fillCircle(sx, sy, radius);
    }

    // Shooting stars
    for (let i = 0; i < this.shootingStars.length; i++) {
      const m = this.shootingStars[i];
      const prog = m.age / m.duration;
      const alpha = Math.sin(prog * Math.PI);
      const norm = Math.hypot(m.vx, m.vy) || 1;
      const tailX = m.x - (m.vx / norm) * m.length;
      const tailY = m.y - (m.vy / norm) * m.length;

      this.effectsGraphics.lineStyle(2.4, 0xffffff, alpha * 0.9);
      this.effectsGraphics.beginPath();
      this.effectsGraphics.moveTo(m.x, m.y);
      this.effectsGraphics.lineTo(tailX, tailY);
      this.effectsGraphics.strokePath();

      this.effectsGraphics.fillStyle(0xfff4cc, alpha);
      this.effectsGraphics.fillCircle(m.x, m.y, 2.8);
    }

    // Warm Golden Expansion Ripples
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      if (r.delay > 0) continue;
      const prog = r.age / r.duration;
      const eased = 1 - Math.pow(1 - prog, 2.2);
      const radius = eased * r.maxRadius;
      const alpha = (1 - prog) * (1 - prog);

      // Outer warm golden shimmer band
      this.effectsGraphics.lineStyle(18 * (1 - prog * 0.5), 0xffc857, alpha * 0.16);
      this.effectsGraphics.strokeCircle(r.originX, r.originY, radius);

      // Crisp golden wave ring
      this.effectsGraphics.lineStyle(3.2, 0xffe999, alpha * 0.85);
      this.effectsGraphics.strokeCircle(r.originX, r.originY, radius);

      // Inner warm amber echo ring
      if (radius > 20) {
        this.effectsGraphics.lineStyle(1.6, 0xff9e44, alpha * 0.5);
        this.effectsGraphics.strokeCircle(r.originX, r.originY, radius - 14);
      }
    }

    // Starry Midnight Sparkle Congratulatory Cue
    for (let i = 0; i < this.sparkles.length; i++) {
      const sp = this.sparkles[i];
      if (sp.age < 0) continue;
      const prog = sp.age / sp.duration;
      const alpha = Math.sin(prog * Math.PI);
      const sz = sp.size * (0.45 + 0.65 * alpha);

      this.effectsGraphics.fillStyle(sp.color, alpha * 0.24);
      this.effectsGraphics.fillCircle(sp.x, sp.y, sz * 1.45);

      // 4-point celestial star sparkle
      this.drawFourPointStar(this.effectsGraphics, sp.x, sp.y, sz, sp.rotation, sp.color, alpha * 0.95);
    }

    // Sightline Telescope Reticle Pulses
    for (let i = 0; i < this.sightlinePulses.length; i++) {
      const p = this.sightlinePulses[i];
      const prog = p.age / p.duration;
      const alpha = 1 - prog;
      const r = 10 + prog * 42;
      this.effectsGraphics.lineStyle(2.2, p.color, alpha * 0.9);
      this.effectsGraphics.strokeCircle(p.x, p.y, r);
      this.effectsGraphics.lineStyle(1.2, 0xffffff, alpha * 0.65);
      this.effectsGraphics.beginPath();
      this.effectsGraphics.moveTo(p.x - 10, p.y);
      this.effectsGraphics.lineTo(p.x + 10, p.y);
      this.effectsGraphics.moveTo(p.x, p.y - 10);
      this.effectsGraphics.lineTo(p.x, p.y + 10);
      this.effectsGraphics.strokePath();
    }

    // 4. Backlit horizon rim glow behind the observatory & hills
    this.horizonRimGraphics.clear();
    if (v.horizonRimAlpha > 0.02) {
      this.horizonRimGraphics.fillStyle(v.horizonRimColor, v.horizonRimAlpha * 0.24);
      this.horizonRimGraphics.fillEllipse(w * 0.5, h * 0.88, w * 1.2, h * 0.32);
    }
  }

  private drawFourPointStar(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    outerR: number,
    rot: number,
    color: number,
    alpha: number
  ): void {
    const innerR = outerR * 0.26;
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 8; i++) {
      const ang = rot + (i * Math.PI) / 4;
      const r = i % 2 === 0 ? outerR : innerR;
      pts.push(new Phaser.Math.Vector2(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r));
    }
    g.fillStyle(color, alpha);
    g.fillPoints(pts, true);
  }
}
