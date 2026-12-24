import type { ElementSymbol, MoleculeDef } from '../types';

export const ELEMENT_STYLE: Record<
  ElementSymbol,
  { fill: string; glow: string; radius: number; textColor: string }
> = {
  H: { fill: '#e8f6ff', glow: '#7dd3fc', radius: 6.5, textColor: '#120824' },
  C: { fill: '#5ce1e6', glow: '#22d3ee', radius: 9.5, textColor: '#0c1624' },
  O: { fill: '#ff6b9d', glow: '#f43f5e', radius: 9.2, textColor: '#1a0614' },
  N: { fill: '#9b8cff', glow: '#818cf8', radius: 9.2, textColor: '#120824' },
};

export interface MoleculeRenderOpts {
  showLabels?: boolean;
  scale?: number;
  highlight?: boolean;
  accentColor?: string;
}

export function drawMoleculeToCanvas(
  canvas: HTMLCanvasElement,
  mol: MoleculeDef,
  opts: MoleculeRenderOpts = {},
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = canvas.clientWidth || canvas.width || 120;
  const cssH = canvas.clientHeight || canvas.height || 84;
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);

  const cx = cssW * 0.5;
  const cy = cssH * 0.5;
  const radius = Math.min(cssW, cssH) * 0.39 * (opts.scale ?? 1);
  const showLabels = opts.showLabels ?? true;
  const accent = opts.accentColor ?? mol.diskColor;

  // Soft nebula halo behind molecule
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.35);
  grad.addColorStop(0, `${accent}36`);
  grad.addColorStop(1, 'rgba(18, 8, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cssW, cssH);

  const pts = mol.atoms.map((a) => ({
    x: cx + a.x * radius,
    y: cy + a.y * radius,
    el: a.el,
  }));

  // Draw bonds
  for (const bond of mol.bonds) {
    const p1 = pts[bond.a];
    const p2 = pts[bond.b];
    if (!p1 || !p2) continue;

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.shadowColor = accent;
    ctx.shadowBlur = opts.highlight ? 10 : 6;
    ctx.strokeStyle = bond.aromatic ? `${accent}dd` : 'rgba(224, 212, 255, 0.82)';

    const order = bond.order ?? 1;
    if (order === 1) {
      ctx.lineWidth = bond.aromatic ? 2.1 : 2.3;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else if (order === 2) {
      ctx.lineWidth = 1.9;
      for (const off of [-2.6, 2.6]) {
        ctx.beginPath();
        ctx.moveTo(p1.x + nx * off, p1.y + ny * off);
        ctx.lineTo(p2.x + nx * off, p2.y + ny * off);
        ctx.stroke();
      }
    } else if (order === 3) {
      ctx.lineWidth = 1.6;
      for (const off of [-3.4, 0, 3.4]) {
        ctx.beginPath();
        ctx.moveTo(p1.x + nx * off, p1.y + ny * off);
        ctx.lineTo(p2.x + nx * off, p2.y + ny * off);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Subtle aromatic inner glow circle for C60 / benzene
  if (mol.isBuckyball) {
    ctx.save();
    ctx.strokeStyle = `${accent}66`;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draw atoms
  const atomScale = Math.max(0.65, Math.min(1.05, Math.min(cssW, cssH) / 96));
  const compact = mol.atoms.length > 9;

  for (const p of pts) {
    const st = ELEMENT_STYLE[p.el];
    const r = st.radius * atomScale * (compact ? 0.68 : 1);

    ctx.save();
    ctx.shadowColor = st.glow;
    ctx.shadowBlur = opts.highlight ? 12 : 8;
    ctx.fillStyle = st.fill;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner specular highlight
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(p.x - r * 0.28, p.y - r * 0.28, r * 0.28, 0, Math.PI * 2);
    ctx.fill();

    if (showLabels && !compact && r >= 6) {
      ctx.fillStyle = st.textColor;
      ctx.font = `700 ${Math.max(8, Math.round(r * 1.15))}px "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.el, p.x, p.y + 0.5);
    }
    ctx.restore();
  }

  ctx.restore();
}
