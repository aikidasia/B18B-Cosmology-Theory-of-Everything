import Phaser from 'phaser';
import { OBSERVATORIES, OBSERVATORY_MAP } from '../data/scienceData';
import type {
  ChainCompletePayload,
  FeedbackCalloutPayload,
  GameEngine,
  RouteEventPayload,
} from '../gameEngine';
import type { ObservatoryId } from '../types';

interface ObservatoryNodeVisual {
  id: ObservatoryId;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  ringGfx: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  subText: Phaser.GameObjects.Text;
  statusBadge: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
  baseX: number;
  baseY: number;
  baseScale: number;
  pulsePhase: number;
}

interface BeamEffect {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: number;
  life: number;
  maxLife: number;
  isChain: boolean;
}

interface FlareWave {
  radius: number;
  maxRadius: number;
  alpha: number;
}

export class HubScene extends Phaser.Scene {
  private engine!: GameEngine;
  private bgImage!: Phaser.GameObjects.Image;
  private hubGridGfx!: Phaser.GameObjects.Graphics;
  private beamGfx!: Phaser.GameObjects.Graphics;
  private coreContainer!: Phaser.GameObjects.Container;
  private coreTitleText!: Phaser.GameObjects.Text;
  private coreSubText!: Phaser.GameObjects.Text;
  private nodes: Map<ObservatoryId, ObservatoryNodeVisual> = new Map();
  private beams: BeamEffect[] = [];
  private flareWaves: FlareWave[] = [];
  private hubCenterX = 640;
  private hubCenterY = 360;
  private hubRadius = 210;
  private elapsed = 0;
  private boundResize?: (gameSize: Phaser.Structs.Size) => void;
  private boundRouted?: (payload: RouteEventPayload) => void;
  private boundMysterySolved?: (payload: ChainCompletePayload) => void;
  private boundSolarFlare?: (blindedIds: ObservatoryId[]) => void;
  private boundFeedback?: (payload: FeedbackCalloutPayload) => void;
  private boundSymposium?: () => void;

  constructor() {
    super({ key: 'HubScene' });
  }

  public bindEngine(engine: GameEngine): void {
    this.engine = engine;
  }

  preload(): void {
    this.load.image('starfield_hub', 'assets/backgrounds/starfield_hub.png');
    for (const obs of OBSERVATORIES) {
      this.load.image(obs.spriteKey, `assets/sprites/${obs.spriteKey}.png`);
    }
  }

  create(): void {
    this.nodes.clear();
    this.beams = [];
    this.flareWaves = [];
    this.elapsed = 0;

    // 1. Starfield Backdrop
    this.bgImage = this.add.image(0, 0, 'starfield_hub').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Hub orbital rings & telemetry graphics layer
    this.hubGridGfx = this.add.graphics().setDepth(2);
    this.beamGfx = this.add.graphics().setDepth(6);

    // 3. Central Cosmic Mystery Core
    this.coreContainer = this.add.container(0, 0).setDepth(5);
    this.coreTitleText = this.add
      .text(0, -10, 'CONSORTIUM HUB', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#e0f2fe',
        align: 'center',
      })
      .setOrigin(0.5);
    this.coreSubText = this.add
      .text(0, 12, '6 OBSERVATORIES', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '12px',
        color: '#7dd3fc',
        align: 'center',
      })
      .setOrigin(0.5);
    this.coreContainer.add([this.coreTitleText, this.coreSubText]);

    // 4. Create the 6 Flagship Observatory Nodes
    for (let i = 0; i < OBSERVATORIES.length; i++) {
      const cfg = OBSERVATORIES[i];
      const container = this.add.container(0, 0).setDepth(10);
      const ringGfx = this.add.graphics();
      const sprite = this.add.image(0, 0, cfg.spriteKey).setOrigin(0.5);

      const nameText = this.add
        .text(0, 56, cfg.name.toUpperCase(), {
          fontFamily: 'Chakra Petch, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: 'rgba(7, 15, 34, 0.85)',
          padding: { x: 7, y: 2 },
        })
        .setOrigin(0.5);

      const subText = this.add
        .text(0, 75, cfg.signalShort, {
          fontFamily: 'Chakra Petch, sans-serif',
          fontSize: '11px',
          color: cfg.colorHex,
          stroke: '#040915',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      const statusBadge = this.add
        .text(0, -54, '', {
          fontFamily: 'Chakra Petch, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#06101f',
          backgroundColor: '#fbbf24',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setVisible(false);

      const hitZone = this.add
        .zone(0, 0, 120, 120)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerdown', () => {
        if (this.engine) {
          this.engine.routeSelectedTo(cfg.id);
        }
      });

      hitZone.on('pointerover', () => {
        this.tweens.add({
          targets: sprite,
          scaleX: (this.nodes.get(cfg.id)?.baseScale ?? 0.34) * 1.1,
          scaleY: (this.nodes.get(cfg.id)?.baseScale ?? 0.34) * 1.1,
          duration: 120,
          ease: 'Sine.easeOut',
        });
      });

      hitZone.on('pointerout', () => {
        const node = this.nodes.get(cfg.id);
        if (!node) return;
        this.tweens.add({
          targets: sprite,
          scaleX: node.baseScale,
          scaleY: node.baseScale,
          duration: 140,
          ease: 'Sine.easeOut',
        });
      });

      container.add([ringGfx, sprite, nameText, subText, statusBadge, hitZone]);

      this.nodes.set(cfg.id, {
        id: cfg.id,
        container,
        sprite,
        ringGfx,
        nameText,
        subText,
        statusBadge,
        hitZone,
        baseX: 0,
        baseY: 0,
        baseScale: 0.34,
        pulsePhase: i * 1.05,
      });
    }

    // 5. Initial responsive layout & resize listener
    this.layoutHub(this.scale.width, this.scale.height);
    this.boundResize = (size: Phaser.Structs.Size) => {
      this.layoutHub(size.width, size.height);
    };
    this.scale.on('resize', this.boundResize);

    // 6. Bind Engine VFX events
    this.bindEngineEvents();

    this.events.once('shutdown', () => {
      if (this.boundResize) this.scale.off('resize', this.boundResize);
      this.unbindEngineEvents();
    });

    // Notify main that Phaser scene is ready
    this.game.events.emit('hub-ready');
  }

  private bindEngineEvents(): void {
    if (!this.engine) return;

    this.boundRouted = (payload: RouteEventPayload) => {
      const targetNode = this.nodes.get(payload.observatoryId);
      if (!targetNode) return;
      const color = OBSERVATORY_MAP[payload.observatoryId].colorInt;

      // Energy beam from core to observatory
      this.beams.push({
        fromX: this.hubCenterX,
        fromY: this.hubCenterY,
        toX: targetNode.baseX,
        toY: targetNode.baseY,
        color,
        life: 0.9,
        maxLife: 0.9,
        isChain: false,
      });

      // If this continues a Multi-Messenger Chain, also draw a golden chain arc from previous observatory!
      if (payload.previousObservatory) {
        const prevNode = this.nodes.get(payload.previousObservatory);
        if (prevNode) {
          this.beams.push({
            fromX: prevNode.baseX,
            fromY: prevNode.baseY,
            toX: targetNode.baseX,
            toY: targetNode.baseY,
            color: 0x34d399,
            life: 1.4,
            maxLife: 1.4,
            isChain: true,
          });
        }
      }

      this.spawnBurst(targetNode.baseX, targetNode.baseY, color, 10);
    };

    this.boundMysterySolved = (payload: ChainCompletePayload) => {
      const ids = payload.linkedObservatories;
      for (let i = 0; i < ids.length - 1; i++) {
        const a = this.nodes.get(ids[i]);
        const b = this.nodes.get(ids[i + 1]);
        if (a && b) {
          this.beams.push({
            fromX: a.baseX,
            fromY: a.baseY,
            toX: b.baseX,
            toY: b.baseY,
            color: 0xfbbf24,
            life: 1.8,
            maxLife: 1.8,
            isChain: true,
          });
        }
      }
      this.spawnBurst(this.hubCenterX, this.hubCenterY, 0xfbbf24, 18);
    };

    this.boundSolarFlare = (blindedIds: ObservatoryId[]) => {
      this.flareWaves.push({
        radius: 20,
        maxRadius: Math.max(this.scale.width, this.scale.height) * 0.85,
        alpha: 0.9,
      });
      this.cameras.main.shake(220, 0.005);
      for (const id of blindedIds) {
        const node = this.nodes.get(id);
        if (node) {
          this.spawnBurst(node.baseX, node.baseY, 0xf87171, 12);
        }
      }
    };

    this.boundSymposium = () => {
      this.spawnBurst(this.hubCenterX, this.hubCenterY, 0xfbbf24, 24);
      for (const node of this.nodes.values()) {
        this.spawnBurst(node.baseX, node.baseY, 0x38bdf8, 8);
      }
    };

    this.boundFeedback = (payload: FeedbackCalloutPayload) => {
      const node = payload.observatoryId ? this.nodes.get(payload.observatoryId) : null;
      const x = node ? node.baseX : this.hubCenterX;
      const y = node ? node.baseY - 46 : this.hubCenterY - 40;
      this.spawnFloatingText(x, y, payload.text, payload.color);
    };

    this.engine.on('routed', this.boundRouted);
    this.engine.on('mysterySolved', this.boundMysterySolved);
    this.engine.on('solarFlare', this.boundSolarFlare);
    this.engine.on('symposiumStart', this.boundSymposium);
    this.engine.on('feedback', this.boundFeedback);
  }

  private unbindEngineEvents(): void {
    if (!this.engine) return;
    if (this.boundRouted) this.engine.off('routed', this.boundRouted);
    if (this.boundMysterySolved) this.engine.off('mysterySolved', this.boundMysterySolved);
    if (this.boundSolarFlare) this.engine.off('solarFlare', this.boundSolarFlare);
    if (this.boundSymposium) this.engine.off('symposiumStart', this.boundSymposium);
    if (this.boundFeedback) this.engine.off('feedback', this.boundFeedback);
  }

  private layoutHub(width: number, height: number): void {
    if (!this.bgImage) return;

    // Cover starfield background cleanly
    const bgScale = Math.max(width / this.bgImage.width, height / this.bgImage.height);
    this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);

    const isPortrait = height > width && width < 700;
    const isShortLandscape = height < 440;

    if (isPortrait) {
      // Top HUD (~104px) + Bottom Alert Drawer (~32% height) -> place hub cleanly in upper-middle open canvas
      const topSafe = 110;
      const bottomSafe = height * 0.37;
      const availH = Math.max(210, height - topSafe - bottomSafe);
      this.hubCenterX = width * 0.5;
      this.hubCenterY = topSafe + availH * 0.46;
      this.hubRadius = Math.min(width * 0.32, availH * 0.33, 136);
    } else if (isShortLandscape) {
      // Compact landscape phone (844x390)
      const leftPanelW = 236;
      const availW = Math.max(260, width - leftPanelW - 24);
      this.hubCenterX = leftPanelW + availW * 0.52;
      this.hubCenterY = height * 0.45;
      this.hubRadius = Math.min(availW * 0.28, height * 0.25, 96);
    } else {
      // Desktop & editor pane (offset slightly right to balance left Alert Feed panel, clear of bottom tutorial banner)
      const leftPanelW = width < 860 ? 248 : 296;
      const availW = Math.max(360, width - leftPanelW - 36);
      const topSafe = 82;
      const bottomSafe = 124;
      const availH = Math.max(280, height - topSafe - bottomSafe);
      this.hubCenterX = leftPanelW + availW * 0.5;
      this.hubCenterY = topSafe + availH * 0.48;
      this.hubRadius = Math.min(availW * 0.33, availH * 0.36, 188);
    }

    this.coreContainer.setPosition(this.hubCenterX, this.hubCenterY);

    const spriteSize = Phaser.Math.Clamp(this.hubRadius * 0.44, 54, 96);
    const baseScale = spriteSize / 256;
    const labelOffset = spriteSize * 0.54 + 14;
    const compact = this.hubRadius < 155;

    for (const cfg of OBSERVATORIES) {
      const node = this.nodes.get(cfg.id);
      if (!node) continue;
      const rad = Phaser.Math.DegToRad(cfg.hubAngleDeg);
      const nx = this.hubCenterX + Math.cos(rad) * this.hubRadius;
      const ny = this.hubCenterY + Math.sin(rad) * this.hubRadius;

      node.baseX = nx;
      node.baseY = ny;
      node.baseScale = baseScale;
      node.container.setPosition(nx, ny);
      node.sprite.setScale(baseScale);
      node.nameText.setPosition(0, labelOffset).setFontSize(compact ? '12px' : '14px');
      node.subText
        .setPosition(0, labelOffset + (compact ? 15 : 18))
        .setFontSize(compact ? '10px' : '11px');
      node.statusBadge.setPosition(0, -(spriteSize * 0.52 + 12));
      const hitDim = Math.max(88, spriteSize + 32);
      node.hitZone.setSize(hitDim, hitDim);
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#040915',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.tweens.add({
      targets: label,
      y: y - 44,
      alpha: 0,
      duration: 1250,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const dist = 26 + Math.random() * 44;
      const dot = this.add.circle(x, y, 2.5 + Math.random() * 2.5, color, 0.95).setDepth(25);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 450 + Math.random() * 300,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.elapsed += dt;

    if (this.engine) {
      this.engine.sim(dt);
    }

    this.drawHubBackgroundRings();
    this.updateObservatoryVisuals();
    this.drawBeamsAndFlares(dt);
  }

  private drawHubBackgroundRings(): void {
    const g = this.hubGridGfx;
    g.clear();

    const sympActive = this.engine?.symposiumActive ?? false;
    const ringColor = sympActive ? 0xfbbf24 : 0x38bdf8;
    const outerAlpha = sympActive ? 0.36 : 0.18;

    // Main hexagonal orbit ring connecting the 6 observatories
    g.lineStyle(sympActive ? 2.5 : 1.5, ringColor, outerAlpha);
    g.strokeCircle(this.hubCenterX, this.hubCenterY, this.hubRadius);

    // Inner radar ring around central core
    const coreRadius = Math.max(44, this.hubRadius * 0.32);
    g.lineStyle(1.5, ringColor, sympActive ? 0.55 : 0.3);
    g.strokeCircle(this.hubCenterX, this.hubCenterY, coreRadius);

    // Subtle pulsing core fill
    const pulse = 0.08 + 0.04 * Math.sin(this.elapsed * 2.4);
    g.fillStyle(sympActive ? 0xfbbf24 : 0x0ea5e9, sympActive ? pulse + 0.07 : pulse);
    g.fillCircle(this.hubCenterX, this.hubCenterY, coreRadius - 4);

    // Subtle radial spokes from core to each observatory
    for (const node of this.nodes.values()) {
      const cfg = OBSERVATORY_MAP[node.id];
      const runtime = this.engine?.observatories[node.id];
      const isActive = runtime?.status === 'observing';
      g.lineStyle(
        isActive ? 2.2 : 1,
        isActive ? cfg.colorInt : ringColor,
        isActive ? 0.55 : 0.11,
      );
      g.lineBetween(this.hubCenterX, this.hubCenterY, node.baseX, node.baseY);
    }

    // Update central core status text
    if (this.engine) {
      if (this.engine.symposiumActive) {
        this.coreTitleText.setText('SYMPOSIUM 2×');
        this.coreTitleText.setColor('#fde047');
        this.coreSubText.setText(`${Math.ceil(this.engine.symposiumTimeLeft)}s BOOST`);
      } else if (this.engine.flareWarningTime > 0) {
        this.coreTitleText.setText('FLARE ALERT!');
        this.coreTitleText.setColor('#f87171');
        this.coreSubText.setText(`IMPACT ${Math.ceil(this.engine.flareWarningTime)}s`);
      } else {
        this.coreTitleText.setText('CONSORTIUM HUB');
        this.coreTitleText.setColor('#e0f2fe');
        const activeCount = this.engine.activeMysteries.size;
        this.coreSubText.setText(
          activeCount === 1 ? '1 MYSTERY LIVE' : `${activeCount} MYSTERIES LIVE`,
        );
      }
    }
  }

  private updateObservatoryVisuals(): void {
    if (!this.engine) return;

    const selectedAlert = this.engine.alerts.find(
      (a) => a.id === this.engine.selectedAlertId && !a.assigned,
    );

    for (const node of this.nodes.values()) {
      const cfg = OBSERVATORY_MAP[node.id];
      const runtime = this.engine.observatories[node.id];
      const isTargetMatch =
        selectedAlert &&
        selectedAlert.targetObservatory === node.id &&
        runtime.status === 'idle';

      // Gentle orbital bob
      const bobY = Math.sin(this.elapsed * 1.9 + node.pulsePhase) * 2.5;
      node.container.setPosition(node.baseX, node.baseY + bobY);

      const g = node.ringGfx;
      g.clear();
      const ringR = Math.max(36, node.baseScale * 256 * 0.56 + 6);

      // Dark contrast backing disc behind sprite
      g.fillStyle(0x061024, 0.72);
      g.fillCircle(0, 0, ringR);

      if (runtime.status === 'blinded') {
        // Blinding solar-flare hazard halo
        const flash = 0.55 + 0.45 * Math.sin(this.elapsed * 9);
        g.lineStyle(3, 0xf87171, flash);
        g.strokeCircle(0, 0, ringR + 2);
        node.sprite.setTint(0xff7755);
        node.statusBadge
          .setText('BLINDED · TAP TO REPAIR')
          .setStyle({ backgroundColor: '#ef4444', color: '#ffffff' })
          .setVisible(true);
      } else if (runtime.status === 'repairing') {
        g.lineStyle(2.5, 0xfb923c, 0.4);
        g.strokeCircle(0, 0, ringR);
        // Repair progress arc
        g.lineStyle(4, 0xfb923c, 0.95);
        g.beginPath();
        g.arc(
          0,
          0,
          ringR + 2,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * Math.min(1, runtime.repairProgress),
          false,
        );
        g.strokePath();
        node.sprite.setTint(0xfdba74);
        node.statusBadge
          .setText(`REPAIR ${Math.round(runtime.repairProgress * 100)}%`)
          .setStyle({ backgroundColor: '#f59e0b', color: '#06101f' })
          .setVisible(true);
      } else if (runtime.status === 'observing') {
        g.lineStyle(2, cfg.colorInt, 0.35);
        g.strokeCircle(0, 0, ringR);
        // Active data-collection arc
        g.lineStyle(4.5, cfg.colorInt, 1);
        g.beginPath();
        g.arc(
          0,
          0,
          ringR + 2,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * Math.min(1, runtime.progress),
          false,
        );
        g.strokePath();
        node.sprite.clearTint();
        node.statusBadge
          .setText(`SCANNING ${Math.round(runtime.progress * 100)}%`)
          .setStyle({ backgroundColor: cfg.colorHex, color: '#06101f' })
          .setVisible(true);
      } else {
        // Idle — pulse brightly when matching the currently selected alert!
        node.sprite.clearTint();
        if (isTargetMatch) {
          const pulseR = ringR + 4 + Math.sin(this.elapsed * 6.5) * 4;
          g.lineStyle(3.5, 0xfbbf24, 0.92);
          g.strokeCircle(0, 0, pulseR);
          g.lineStyle(2, cfg.colorInt, 0.9);
          g.strokeCircle(0, 0, ringR);
          node.statusBadge
            .setText('MATCH · ROUTE HERE')
            .setStyle({ backgroundColor: '#fbbf24', color: '#06101f' })
            .setVisible(true);
        } else {
          g.lineStyle(2, cfg.colorInt, 0.45);
          g.strokeCircle(0, 0, ringR);
          node.statusBadge.setVisible(false);
        }
      }
    }
  }

  private drawBeamsAndFlares(dt: number): void {
    const g = this.beamGfx;
    g.clear();

    // Update & render telemetry beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.beams.splice(i, 1);
        continue;
      }
      const alpha = Math.min(1, b.life / b.maxLife);
      g.lineStyle(b.isChain ? 5 : 3.5, b.color, alpha * 0.85);
      g.lineBetween(b.fromX, b.fromY, b.toX, b.toY);

      // Moving energy packet dot along beam
      const t = 1 - b.life / b.maxLife;
      const px = Phaser.Math.Linear(b.fromX, b.toX, t);
      const py = Phaser.Math.Linear(b.fromY, b.toY, t);
      g.fillStyle(0xffffff, alpha);
      g.fillCircle(px, py, b.isChain ? 5.5 : 4);
    }

    // Update & render expanding Solar Flare waves
    for (let i = this.flareWaves.length - 1; i >= 0; i--) {
      const w = this.flareWaves[i];
      w.radius += dt * 760;
      w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
      if (w.alpha <= 0) {
        this.flareWaves.splice(i, 1);
        continue;
      }
      g.lineStyle(8, 0xf97316, w.alpha * 0.75);
      g.strokeCircle(this.hubCenterX, this.hubCenterY, w.radius);
      g.lineStyle(3, 0xfef08a, w.alpha * 0.9);
      g.strokeCircle(this.hubCenterX, this.hubCenterY, Math.max(10, w.radius - 10));
    }
  }
}
