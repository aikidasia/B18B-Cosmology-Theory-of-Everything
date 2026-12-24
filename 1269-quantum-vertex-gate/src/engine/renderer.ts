import { COLOR_CHARGE_HEX, FAMILY_COLORS, PARTICLES, formatChargeThirds } from '../data/particles';
import {
  ColorCharge,
  ConservationCheck,
  ConveyorTile,
  ParticleId,
  VertexRecipe,
  VertexSlotState,
} from '../types';

export interface FloatingBurst {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
}

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  age: number;
  maxAge: number;
}

export interface LayoutMetrics {
  width: number;
  height: number;
  isPortrait: boolean;
  isCompact: boolean;
  tileSize: number;
  conveyorY: number;
  conveyorLeft: number;
  conveyorRight: number;
  gateX: number;
  gateY: number;
  gateRadius: number;
  chamberX: number;
  chamberY: number;
  chamberW: number;
  chamberH: number;
  slotPositions: { x: number; y: number; size: number }[];
}

export interface RenderState {
  time: number;
  conveyorOffset: number;
  paused: boolean;
  conservationPause: boolean;
  gateDivert: boolean;
  recipe: VertexRecipe;
  tiles: ConveyorTile[];
  slots: VertexSlotState[];
  check: ConservationCheck;
  gridFlash: number; // 0..1 cyan/gold glow on successful match
  gridFlashColor: string;
  dragTile: {
    tile: ConveyorTile;
    x: number;
    y: number;
    hoverSlotIdx: number;
  } | null;
  bursts: FloatingBurst[];
  sparks: SparkParticle[];
  showHints: boolean;
  isCoarsePointer: boolean;
}

export class QuantumRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public layout: LayoutMetrics;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.layout = this.computeLayout(window.innerWidth, window.innerHeight, 4);
  }

  resize(width: number, height: number, slotCount: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(width * dpr));
    this.canvas.height = Math.max(1, Math.floor(height * dpr));
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.layout = this.computeLayout(width, height, slotCount);
  }

  computeLayout(width: number, height: number, slotCount: number): LayoutMetrics {
    const isPortrait = height > width * 1.08;
    const isCompact = width < 680 || height < 460;

    // Top HUD takes ~74px on desktop, ~126px on 2-row portrait phones; bottom tutorial strip takes ~60px
    const topSafe = isPortrait ? 132 : isCompact ? 64 : 74;
    const bottomSafe = isCompact ? 62 : 64;
    const sideSafe = isCompact ? 14 : 36;

    const usableH = Math.max(240, height - topSafe - bottomSafe);
    const tileSize = Math.round(
      Math.max(46, Math.min(isPortrait ? 56 : 64, Math.min(width * 0.105, usableH * 0.135))),
    );

    const conveyorY = Math.round(topSafe + tileSize * 0.8 + (isPortrait ? 16 : 12));
    const conveyorLeft = sideSafe + 10;
    const conveyorRight = width - sideSafe - 10;

    // Diverter gate sits at 74% along the conveyor track
    const gateX = Math.round(conveyorLeft + (conveyorRight - conveyorLeft) * 0.74);
    const gateY = conveyorY;
    const gateRadius = Math.max(22, Math.round(tileSize * 0.43));

    // Central Feynman Vertex Gate Chamber below conveyor
    const chamberTop = conveyorY + tileSize * 0.8 + (isCompact ? 18 : 26);
    const chamberBottom = height - bottomSafe - (isCompact ? 6 : 10);
    const chamberH = Math.max(220, Math.min(isPortrait ? 420 : 395, chamberBottom - chamberTop));
    const chamberW = Math.max(
      280,
      Math.min(isPortrait ? width - sideSafe * 2 : 760, width - sideSafe * 2),
    );
    const chamberX = Math.round((width - chamberW) * 0.5);
    const chamberY = Math.round(chamberTop + Math.max(0, (chamberBottom - chamberTop - chamberH) * 0.4));

    const slotPositions: { x: number; y: number; size: number }[] = [];
    for (let i = 0; i < slotCount; i++) {
      slotPositions.push({ x: chamberX + chamberW * 0.5, y: chamberY + chamberH * 0.5, size: tileSize });
    }

    return {
      width,
      height,
      isPortrait,
      isCompact,
      tileSize,
      conveyorY,
      conveyorLeft,
      conveyorRight,
      gateX,
      gateY,
      gateRadius,
      chamberX,
      chamberY,
      chamberW,
      chamberH,
      slotPositions,
    };
  }

  updateSlotPositions(recipe: VertexRecipe): void {
    const { chamberX, chamberY, chamberW, chamberH, tileSize, isPortrait } = this.layout;
    // Leave room at top of chamber for recipe title bar (~46px) and bottom for conservation bar (~40px)
    const innerTop = chamberY + (isPortrait ? 52 : 54);
    const innerBottom = chamberY + chamberH - (isPortrait ? 44 : 46);
    const innerH = Math.max(130, innerBottom - innerTop);
    const cx = chamberX + chamberW * 0.5;
    const cy = innerTop + innerH * 0.5;

    // Count max stacked slots on one side (3 for baryons & beta decay, 2 for atoms/Higgs)
    const hasThreeStacked = recipe.slots.length >= 4;
    const maxSlotByHeight = hasThreeStacked ? Math.floor((innerH - 46) / 3.15) : Math.floor((innerH - 36) / 2.25);
    const slotSize = Math.round(Math.min(tileSize + 2, maxSlotByHeight, chamberW * 0.16));
    const clampedSlot = Math.max(40, slotSize);

    this.layout.slotPositions = recipe.slots.map((s) => {
      const spanX = chamberW * (isPortrait ? 0.37 : 0.36);
      const spanY = hasThreeStacked ? innerH * 0.72 : innerH * 0.62;
      return {
        x: Math.round(cx + s.rx * spanX),
        y: Math.round(cy + s.ry * spanY),
        size: clampedSlot,
      };
    });
  }

  render(state: RenderState): void {
    this.updateSlotPositions(state.recipe);
    const ctx = this.ctx;
    const { width, height } = this.layout;

    // 1. Dark slate/charcoal grid background
    ctx.fillStyle = '#0b0f17';
    ctx.fillRect(0, 0, width, height);

    this.drawBlueprintGrid(ctx, state);
    this.drawConveyorTrack(ctx, state);
    this.drawVertexChamber(ctx, state);
    this.drawConveyorTiles(ctx, state);

    // Dragging ghost tile on top of everything
    if (state.dragTile) {
      const { tile, x, y } = state.dragTile;
      ctx.save();
      ctx.globalAlpha = 0.94;
      this.drawParticleTile(
        ctx,
        x,
        y,
        this.layout.tileSize * 1.1,
        tile.particleId,
        tile.colorCharge,
        true,
        false,
      );
      ctx.restore();
    }

    // Sparks & floating bursts
    this.drawEffects(ctx, state);
  }

  private drawBlueprintGrid(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { width, height } = this.layout;
    const step = 36;

    // Subtle radial ambient vignette
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.52,
      40,
      width * 0.5,
      height * 0.52,
      Math.max(width, height) * 0.72,
    );
    grad.addColorStop(0, 'rgba(22, 34, 56, 0.38)');
    grad.addColorStop(1, 'rgba(8, 11, 18, 0.1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Grid lines
    ctx.lineWidth = 1;
    const flashBoost = state.gridFlash * 0.35;
    ctx.strokeStyle =
      state.gridFlash > 0.01
        ? `rgba(56, 189, 248, ${0.12 + flashBoost})`
        : 'rgba(148, 163, 184, 0.075)';
    ctx.beginPath();
    for (let x = (width % step) * 0.5; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = (height % step) * 0.5; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Glowing grid flash overlay on successful particle match
    if (state.gridFlash > 0.01) {
      ctx.save();
      const fg = ctx.createRadialGradient(
        this.layout.chamberX + this.layout.chamberW * 0.5,
        this.layout.chamberY + this.layout.chamberH * 0.5,
        20,
        this.layout.chamberX + this.layout.chamberW * 0.5,
        this.layout.chamberY + this.layout.chamberH * 0.5,
        Math.max(width, height) * 0.6,
      );
      fg.addColorStop(0, `rgba(56, 189, 248, ${state.gridFlash * 0.28})`);
      fg.addColorStop(0.55, `rgba(250, 204, 21, ${state.gridFlash * 0.14})`);
      fg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  private drawConveyorTrack(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { conveyorLeft, conveyorRight, conveyorY, tileSize, gateX, gateY, gateRadius } =
      this.layout;
    const trackH = tileSize + 20;
    const trackY = conveyorY - trackH * 0.5;
    const trackW = conveyorRight - conveyorLeft;

    ctx.save();
    // Outer track housing
    this.roundRect(ctx, conveyorLeft, trackY, trackW, trackH, 14);
    ctx.fillStyle = 'rgba(15, 23, 38, 0.92)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = state.conservationPause
      ? 'rgba(251, 146, 60, 0.7)'
      : state.paused
        ? 'rgba(148, 163, 184, 0.35)'
        : 'rgba(56, 189, 248, 0.38)';
    ctx.stroke();

    // Glowing inner guide rail
    ctx.strokeStyle = state.paused
      ? 'rgba(148, 163, 184, 0.14)'
      : 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(conveyorLeft + 20, conveyorY);
    ctx.lineTo(conveyorRight - 20, conveyorY);
    ctx.stroke();

    // Animated chevron belt markers
    ctx.save();
    this.roundRect(ctx, conveyorLeft + 4, trackY + 4, trackW - 8, trackH - 8, 10);
    ctx.clip();
    const chevSpacing = 38;
    const shift = (state.conveyorOffset * 180) % chevSpacing;
    ctx.strokeStyle = state.conservationPause
      ? 'rgba(251, 146, 60, 0.22)'
      : 'rgba(56, 189, 248, 0.2)';
    ctx.lineWidth = 2;
    for (let x = conveyorLeft - chevSpacing + shift; x < conveyorRight + chevSpacing; x += chevSpacing) {
      ctx.beginPath();
      ctx.moveTo(x - 7, conveyorY - 11);
      ctx.lineTo(x + 4, conveyorY);
      ctx.lineTo(x - 7, conveyorY + 11);
      ctx.stroke();
    }
    ctx.restore();

    // Left Emitter Label & Right Recycle Vent Label
    ctx.font = '700 10px "ChakraPetch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.fillText('QUANTUM BEAM EMITTER', conveyorLeft + 10, trackY - 6);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.fillText('RECYCLE VENT →', conveyorRight - 10, trackY - 6);

    // Diverter Gate connection conduit down to Vertex Chamber
    const conduitColor = state.gateDivert
      ? 'rgba(52, 211, 153, 0.65)'
      : 'rgba(148, 163, 184, 0.25)';
    ctx.strokeStyle = conduitColor;
    ctx.lineWidth = state.gateDivert ? 3 : 2;
    ctx.setLineDash(state.gateDivert ? [6, 5] : [4, 6]);
    ctx.lineDashOffset = -state.time * 36;
    ctx.beginPath();
    ctx.moveTo(gateX, gateY + gateRadius);
    ctx.lineTo(gateX, this.layout.chamberY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Interactive Diverter Gate Switch Node on Conveyor
    const gateGlow = state.gateDivert ? '#34d399' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(gateX, gateY, gateRadius, 0, Math.PI * 2);
    ctx.fillStyle = state.gateDivert ? 'rgba(16, 185, 129, 0.22)' : 'rgba(30, 41, 59, 0.9)';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = gateGlow;
    ctx.stroke();

    // Gate arrow icon (down for Divert, right for Bypass)
    ctx.strokeStyle = state.gateDivert ? '#6ee7b7' : '#cbd5e1';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (state.gateDivert) {
      ctx.moveTo(gateX, gateY - 8);
      ctx.lineTo(gateX, gateY + 8);
      ctx.moveTo(gateX - 6, gateY + 2);
      ctx.lineTo(gateX, gateY + 8);
      ctx.lineTo(gateX + 6, gateY + 2);
    } else {
      ctx.moveTo(gateX - 8, gateY);
      ctx.lineTo(gateX + 8, gateY);
      ctx.moveTo(gateX + 2, gateY - 6);
      ctx.lineTo(gateX + 8, gateY);
      ctx.lineTo(gateX + 2, gateY + 6);
    }
    ctx.stroke();

    // Small label below/beside Gate Switch
    ctx.font = '700 10px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = state.gateDivert ? '#6ee7b7' : '#94a3b8';
    ctx.fillText(
      state.gateDivert ? 'GATE: AUTO-IN [G]' : 'GATE: MANUAL [G]',
      gateX,
      trackY - 6,
    );

    ctx.restore();
  }

  private drawVertexChamber(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { chamberX, chamberY, chamberW, chamberH, slotPositions, isCompact } = this.layout;
    const { recipe, slots, check, time } = state;

    ctx.save();
    // Chamber container card
    this.roundRect(ctx, chamberX, chamberY, chamberW, chamberH, 16);
    ctx.fillStyle = 'rgba(13, 19, 32, 0.94)';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = state.gridFlash > 0.05
      ? `rgba(56, 189, 248, ${0.5 + state.gridFlash * 0.5})`
      : state.conservationPause
        ? 'rgba(251, 146, 60, 0.85)'
        : 'rgba(99, 102, 241, 0.32)';
    ctx.stroke();

    // Chamber Header Bar (Recipe Title & Subtitle)
    ctx.fillStyle = 'rgba(22, 31, 50, 0.9)';
    this.roundRectTop(ctx, chamberX, chamberY, chamberW, isCompact ? 42 : 46, 16);
    ctx.fill();

    ctx.font = `700 ${isCompact ? 13 : 15}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(recipe.title, chamberX + 14, chamberY + (isCompact ? 18 : 21));

    ctx.font = `400 ${isCompact ? 10 : 12}px "ChakraPetch", sans-serif`;
    ctx.fillStyle = '#94a3b8';
    const maxSubW = chamberW - 28;
    let subText = recipe.subtitle;
    while (subText.length > 16 && ctx.measureText(subText).width > maxSubW) {
      subText = subText.slice(0, -2) + '…';
    }
    ctx.fillText(subText, chamberX + 14, chamberY + (isCompact ? 34 : 37));

    // Result badge preview on right of title line
    ctx.font = `700 ${isCompact ? 12 : 13}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`TARGET: ${recipe.resultSymbol}`, chamberX + chamberW - 14, chamberY + (isCompact ? 18 : 21));

    // Draw authentic Feynman diagram connecting lines behind slots!
    this.drawFeynmanLines(ctx, state);

    // Optional incoming fixed particle (for Beta-Decay n0 -> p+ + e- + ve_bar)
    if (recipe.incomingFixed) {
      const fx = Math.round(chamberX + chamberW * 0.14);
      const fy = Math.round(chamberY + chamberH * 0.5);
      const sz = Math.max(44, Math.round(slotPositions[0].size * 0.96));
      this.drawParticleTile(ctx, fx, fy, sz, recipe.incomingFixed.particleId, 'none', false, false);
      ctx.font = '700 10px "ChakraPetch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(recipe.incomingFixed.label, fx, fy + sz * 0.5 + 14);
    }

    // Draw Interactive Vertex Slots
    slots.forEach((slot, idx) => {
      const pos = slotPositions[idx];
      if (!pos) return;
      const isHover = state.dragTile?.hoverSlotIdx === idx;
      const half = pos.size * 0.5;

      // Slot frame
      this.roundRect(ctx, pos.x - half - 4, pos.y - half - 4, pos.size + 8, pos.size + 8, 12);
      ctx.fillStyle = isHover
        ? 'rgba(56, 189, 248, 0.18)'
        : slot.errorFlash > 0.05
          ? `rgba(251, 146, 60, ${0.22 * slot.errorFlash})`
          : 'rgba(15, 23, 42, 0.85)';
      ctx.fill();

      ctx.lineWidth = isHover ? 2.4 : 1.6;
      ctx.strokeStyle = isHover
        ? '#38bdf8'
        : slot.errorFlash > 0.05
          ? '#fb923c'
          : slot.def.role === 'boson'
            ? 'rgba(168, 85, 247, 0.65)'
            : 'rgba(148, 163, 184, 0.4)';
      if (!slot.tile) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Key shortcut number badge (top-left of empty slot)
      if (!state.isCoarsePointer) {
        ctx.font = '700 10px "ChakraPetch", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
        ctx.fillText(`${idx + 1}`, pos.x - half - 1, pos.y - half - 8);
      }

      if (slot.tile) {
        this.drawParticleTile(
          ctx,
          pos.x,
          pos.y,
          pos.size,
          slot.tile.particleId,
          slot.tile.colorCharge,
          false,
          slot.errorFlash > 0.05,
        );
      } else {
        // Hint symbol for empty slot
        const hint = state.showHints && slot.def.hintSymbol ? slot.def.hintSymbol : '?';
        ctx.font = `700 ${Math.round(pos.size * 0.38)}px "ChakraPetch", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle =
          slot.def.role === 'boson'
            ? 'rgba(192, 132, 252, 0.45)'
            : 'rgba(148, 163, 184, 0.36)';
        ctx.fillText(hint, pos.x, pos.y);
        ctx.textBaseline = 'alphabetic';
      }

      // Slot role label: place to the left of stacked left-column slots, right of stacked right-column slots, or below boson
      ctx.font = '700 10px "ChakraPetch", sans-serif';
      ctx.fillStyle = slot.errorFlash > 0.05 ? '#fdba74' : '#94a3b8';
      if (slot.def.rx < -0.3) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(slot.def.label.toUpperCase(), pos.x - half - 10, pos.y);
        ctx.textBaseline = 'alphabetic';
      } else if (slot.def.rx > 0.35 && recipe.slots.length >= 4) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(slot.def.label.toUpperCase(), pos.x + half + 10, pos.y);
        ctx.textBaseline = 'alphabetic';
      } else {
        ctx.textAlign = 'center';
        ctx.fillText(slot.def.label.toUpperCase(), pos.x, pos.y + half + 16);
      }
    });

    // Draw Live Conservation Readout Bar at bottom of chamber
    this.drawConservationBar(ctx, check, recipe, time);

    ctx.restore();
  }

  private drawFeynmanLines(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { chamberX, chamberY, chamberW, chamberH, slotPositions } = this.layout;
    const { recipe, time } = state;
    const vertexX = Math.round(chamberX + chamberW * 0.5);
    const vertexY = Math.round(chamberY + chamberH * 0.5);

    ctx.save();
    // Central glowing vertex junction dot
    const pulse = 0.7 + 0.3 * Math.sin(time * 4.2);

    if (recipe.diagramKind === 'beta_decay' && slotPositions.length >= 4) {
      // Incoming n0 -> W- boson slot -> 3 outgoing decay slots
      const fx = Math.round(chamberX + chamberW * 0.14);
      const fy = vertexY;
      const bosonPos = slotPositions[0];
      const outHubX = Math.round((bosonPos.x + slotPositions[1].x) * 0.5);

      // Fermion line n0 -> boson
      this.drawFermionLine(ctx, fx + 24, fy, bosonPos.x - 24, bosonPos.y, '#34d399');
      // Wavy weak W- line from boson to decay hub
      this.drawWavyLine(ctx, bosonPos.x + 24, bosonPos.y, outHubX, bosonPos.y, '#c084fc', time);
      // Outgoing fermion lines to p+, e-, ve_bar
      for (let i = 1; i < slotPositions.length; i++) {
        this.drawFermionLine(
          ctx,
          outHubX,
          bosonPos.y,
          slotPositions[i].x - 24,
          slotPositions[i].y,
          i === 1 ? '#34d399' : '#22d3ee',
        );
      }
      this.drawVertexNode(ctx, outHubX, bosonPos.y, '#c084fc', pulse);
    } else {
      // Standard interaction: matter slots on left -> central hub -> boson slot on right
      const bosonIdx = recipe.slots.findIndex((s) => s.role === 'boson');
      const bosonPos = bosonIdx >= 0 ? slotPositions[bosonIdx] : { x: vertexX + 80, y: vertexY };
      const hubX = Math.round(chamberX + chamberW * 0.44);
      const hubY = bosonPos.y;

      slotPositions.forEach((pos, idx) => {
        if (idx === bosonIdx) return;
        const lineColor =
          recipe.diagramKind === 'baryon_3q'
            ? '#fb923c'
            : recipe.diagramKind === 'higgs_coupling'
              ? '#facc15'
              : '#38bdf8';
        this.drawFermionLine(ctx, pos.x + 24, pos.y, hubX, hubY, lineColor);
      });

      // Mediator line from hub to boson slot
      if (recipe.requiredBoson === 'g') {
        this.drawGluonSpring(ctx, hubX, hubY, bosonPos.x - 24, bosonPos.y, '#c084fc', time);
      } else if (recipe.requiredBoson === 'H0') {
        this.drawDashedHiggsLine(ctx, hubX, hubY, bosonPos.x - 24, bosonPos.y, '#fde047', time);
      } else {
        this.drawWavyLine(ctx, hubX, hubY, bosonPos.x - 24, bosonPos.y, '#a855f7', time);
      }

      // Output arrow right of boson to result indicator
      const outX = Math.min(chamberX + chamberW - 28, bosonPos.x + 74);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bosonPos.x + 26, bosonPos.y);
      ctx.lineTo(outX, bosonPos.y);
      ctx.stroke();

      this.drawVertexNode(ctx, hubX, hubY, '#38bdf8', pulse);
    }
    ctx.restore();
  }

  private drawVertexNode(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    pulse: number,
  ): void {
    ctx.beginPath();
    ctx.arc(x, y, 7 + pulse * 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  private drawFermionLine(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
  ): void {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Midpoint Feynman arrow
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(mx + Math.cos(angle) * 6, my + Math.sin(angle) * 6);
    ctx.lineTo(mx + Math.cos(angle + 2.5) * 6, my + Math.sin(angle + 2.5) * 6);
    ctx.lineTo(mx + Math.cos(angle - 2.5) * 6, my + Math.sin(angle - 2.5) * 6);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private drawWavyLine(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    time: number,
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;
    const ux = dx / dist;
    const uy = dy / dist;
    const nx = -uy;
    const ny = ux;
    const steps = Math.max(12, Math.floor(dist / 3));

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const amp = Math.sin(t * Math.PI * 6 - time * 6) * 5.5;
      const px = x1 + dx * t + nx * amp;
      const py = y1 + dy * t + ny * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  private drawGluonSpring(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    time: number,
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return;
    const ux = dx / dist;
    const uy = dy / dist;
    const nx = -uy;
    const ny = ux;
    const steps = Math.max(24, Math.floor(dist / 2));

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const theta = t * Math.PI * 10 - time * 5;
      const loopX = Math.cos(theta) * 4.5;
      const loopY = Math.sin(theta) * 6.5;
      const px = x1 + dx * t + ux * loopX + nx * loopY;
      const py = y1 + dy * t + uy * loopX + ny * loopY;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  private drawDashedHiggsLine(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    time: number,
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -time * 28;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  private drawConservationBar(
    ctx: CanvasRenderingContext2D,
    check: ConservationCheck,
    recipe: VertexRecipe,
    _time: number,
  ): void {
    const { chamberX, chamberY, chamberW, chamberH, isCompact } = this.layout;
    const barH = isCompact ? 34 : 38;
    const barY = chamberY + chamberH - barH;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    this.roundRectBottom(ctx, chamberX, barY, chamberW, barH, 16);
    ctx.fill();

    // Subtle top divider
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(chamberX + 12, barY);
    ctx.lineTo(chamberX + chamberW - 12, barY);
    ctx.stroke();

    const pills = [
      {
        label: `CHARGE Q: ${formatChargeThirds(check.chargeThirds)} / ${recipe.targetChargeLabel}`,
        ok: check.chargeOk,
      },
      {
        label:
          recipe.requireColorNeutral === 'rgb'
            ? 'COLOR: R+G+B'
            : recipe.requireColorNeutral === 'pair'
              ? 'COLOR: PAIR'
              : 'COLOR: N/A',
        ok: recipe.requireColorNeutral === 'none' ? true : check.colorOk,
      },
      {
        label: `LEPTON L: ${check.leptonNumber >= 0 ? '+' + check.leptonNumber : check.leptonNumber} / ${recipe.targetLeptonNumber >= 0 ? '+' + recipe.targetLeptonNumber : recipe.targetLeptonNumber}`,
        ok: check.leptonOk,
      },
    ];

    const colW = chamberW / pills.length;
    ctx.font = `700 ${isCompact ? 10 : 12}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    pills.forEach((p, idx) => {
      const cx = chamberX + colW * (idx + 0.5);
      const cy = barY + barH * 0.5;
      ctx.fillStyle = p.ok ? '#34d399' : '#fbbf24';
      ctx.fillText(`${p.ok ? '✓ ' : '• '}${p.label}`, cx, cy);
    });
    ctx.textBaseline = 'alphabetic';
  }

  private drawConveyorTiles(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { conveyorLeft, conveyorRight, conveyorY, tileSize } = this.layout;
    const span = conveyorRight - conveyorLeft - tileSize;

    for (const tile of state.tiles) {
      if (tile.dragging) continue;
      tile.x = conveyorLeft + tileSize * 0.5 + tile.progress * span;
      tile.y = conveyorY;
      this.drawParticleTile(
        ctx,
        tile.x,
        tile.y,
        tileSize * tile.scale,
        tile.particleId,
        tile.colorCharge,
        false,
        false,
      );
    }
  }

  drawParticleTile(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    particleId: ParticleId,
    colorCharge: ColorCharge,
    elevated: boolean,
    errorHighlight: boolean,
  ): void {
    const def = PARTICLES[particleId];
    const pal = FAMILY_COLORS[def.family];
    const half = size * 0.5;

    ctx.save();
    if (elevated) {
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = 18;
    }

    // Periodic-table crisp geometric tile background
    this.roundRect(ctx, cx - half, cy - half, size, size, 10);
    ctx.fillStyle = pal.fill;
    ctx.fill();

    // Higgs luminous inner shimmer
    if (def.family === 'higgs') {
      const hg = ctx.createRadialGradient(cx, cy, 4, cx, cy, half);
      hg.addColorStop(0, 'rgba(254, 249, 195, 0.35)');
      hg.addColorStop(1, 'rgba(245, 158, 11, 0.05)');
      ctx.fillStyle = hg;
      ctx.fill();
    }

    ctx.lineWidth = errorHighlight ? 2.8 : 2;
    ctx.strokeStyle = errorHighlight ? '#fb923c' : pal.border;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Top-right Electric Charge badge
    ctx.font = `700 ${Math.max(9, Math.round(size * 0.19))}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillStyle = pal.badge;
    ctx.fillText(def.chargeLabel, cx + half - 5, cy - half + Math.max(11, size * 0.23));

    // Top-left Color Charge dot (Quarks) or Lepton Number badge (Leptons)
    if (def.hasColor && colorCharge !== 'none') {
      const dotR = Math.max(4.5, size * 0.095);
      const dx = cx - half + dotR + 5;
      const dy = cy - half + dotR + 5;
      ctx.beginPath();
      ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
      ctx.fillStyle = COLOR_CHARGE_HEX[colorCharge] || '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    } else if (def.leptonNumber !== 0) {
      ctx.font = `700 ${Math.max(8, Math.round(size * 0.16))}px "ChakraPetch", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#67e8f9';
      ctx.fillText(
        `L${def.leptonNumber > 0 ? '+1' : '-1'}`,
        cx - half + 5,
        cy - half + Math.max(11, size * 0.22),
      );
    }

    // Center bold geometric particle symbol
    ctx.font = `700 ${Math.round(size * 0.4)}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.text;
    ctx.fillText(def.symbol, cx, cy + 2);
    ctx.textBaseline = 'alphabetic';

    // Bottom miniature name
    ctx.font = `400 ${Math.max(8, Math.round(size * 0.155))}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    const shortName = def.name.length > 10 ? def.name.split(' ')[0] : def.name;
    ctx.fillText(shortName, cx, cy + half - 5);

    ctx.restore();
  }

  private drawEffects(ctx: CanvasRenderingContext2D, state: RenderState): void {
    for (const s of state.sparks) {
      const alpha = Math.max(0, 1 - s.age / s.maxAge);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const b of state.bursts) {
      const p = b.age / b.maxAge;
      const alpha = p < 0.2 ? p / 0.2 : Math.max(0, 1 - (p - 0.2) / 0.8);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 18px "ChakraPetch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0b0f17';
      ctx.fillText(b.text, b.x + 1, b.y - p * 44 + 1);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, b.x, b.y - p * 44);
      ctx.restore();
    }
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  private roundRectTop(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  private roundRectBottom(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.closePath();
  }
}
