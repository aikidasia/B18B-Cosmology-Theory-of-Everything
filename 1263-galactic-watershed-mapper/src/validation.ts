import { SectorFieldData } from './simulation';
import { Stroke, ValidationResult, Vec2 } from './types';

/** Distance from point P to line segment AB. */
function pointToSegmentDistSq(p: Vec2, a: Vec2, b: Vec2): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const apx = p.x - a.x;
  const apy = p.y - a.y;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq < 1e-8) {
    return apx * apx + apy * apy;
  }
  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby) / abLenSq));
  const cx = a.x + abx * t;
  const cy = a.y + aby * t;
  const dx = p.x - cx;
  const dy = p.y - cy;
  return dx * dx + dy * dy;
}

/** Resample a polyline to roughly uniform spacing so coverage & precision are fair regardless of drawing speed. */
function sampleStrokes(strokes: Stroke[], spacing = 0.022): Vec2[] {
  const out: Vec2[] = [];
  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    out.push(stroke.points[0]);
    for (let i = 1; i < stroke.points.length; i++) {
      const prev = stroke.points[i - 1];
      const curr = stroke.points[i];
      const segLen = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      const steps = Math.max(1, Math.ceil(segLen / spacing));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        out.push({
          x: prev.x + (curr.x - prev.x) * t,
          y: prev.y + (curr.y - prev.y) * t,
        });
      }
    }
  }
  return out;
}

export function evaluateBoundary(
  field: SectorFieldData,
  strokes: Stroke[],
  hubbleSubtracted: boolean
): ValidationResult {
  const divide = field.dividePoints;
  const target = field.level.targetAccuracy;

  if (strokes.length === 0 || divide.length === 0) {
    return {
      accuracy: 0,
      coverage: 0,
      precision: 0,
      passed: false,
      strokeLength: 0,
      missedPoints: divide.filter((_, idx) => idx % 3 === 0),
      matchedStrokeMask: [],
      hintMessage: !hubbleSubtracted && field.level.hubbleUnlocked
        ? 'Toggle "Subtract Hubble Flow" first to reveal the hidden watershed divide, then sketch the boundary!'
        : 'Draw a dividing line between the golden Laniakea streams and cyan Perseus-Pisces streams.',
    };
  }

  let totalLength = 0;
  for (const s of strokes) {
    for (let i = 1; i < s.points.length; i++) {
      totalLength += Math.hypot(
        s.points[i].x - s.points[i - 1].x,
        s.points[i].y - s.points[i - 1].y
      );
    }
  }

  // Generous tolerance corridor in world units (~5% of screen width)
  const coverTol = 0.095;
  const coverTolSq = coverTol * coverTol;
  const precisionTol = 0.115;
  const precisionTolSq = precisionTol * precisionTol;

  // 1. Coverage: what fraction of true watershed divide points are near any drawn segment?
  let coveredWeight = 0;
  const missedPoints: Vec2[] = [];

  for (let i = 0; i < divide.length; i++) {
    const dp = divide[i];
    let minDistSq = Infinity;
    for (let s = 0; s < strokes.length; s++) {
      const pts = strokes[s].points;
      if (pts.length === 1) {
        const dx = dp.x - pts[0].x;
        const dy = dp.y - pts[0].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < minDistSq) minDistSq = d2;
      } else {
        for (let k = 1; k < pts.length; k++) {
          const d2 = pointToSegmentDistSq(dp, pts[k - 1], pts[k]);
          if (d2 < minDistSq) minDistSq = d2;
        }
      }
    }

    if (minDistSq <= coverTolSq) {
      // Smooth falloff so close lines score near 1.0
      const dist = Math.sqrt(minDistSq);
      const w = dist < coverTol * 0.55 ? 1.0 : 1.0 - ((dist - coverTol * 0.55) / (coverTol * 0.45)) * 0.35;
      coveredWeight += w;
    } else if (i % 2 === 0) {
      missedPoints.push(dp);
    }
  }

  const coverage = Math.min(1, coveredWeight / divide.length);

  // 2. Precision: what fraction of the player's drawn length lies near the true divide?
  const sampled = sampleStrokes(strokes, 0.024);
  let preciseCount = 0;
  for (let i = 0; i < sampled.length; i++) {
    const sp = sampled[i];
    let minDistSq = Infinity;
    for (let j = 0; j < divide.length; j++) {
      const dx = sp.x - divide[j].x;
      const dy = sp.y - divide[j].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < minDistSq) minDistSq = d2;
    }
    if (minDistSq <= precisionTolSq) {
      preciseCount++;
    }
  }
  const precision = sampled.length > 0 ? preciseCount / sampled.length : 0;

  // Build per-stroke-point match mask for visual highlighting
  const matchedStrokeMask: boolean[][] = strokes.map((stroke) =>
    stroke.points.map((pt) => {
      for (let j = 0; j < divide.length; j++) {
        const dx = pt.x - divide[j].x;
        const dy = pt.y - divide[j].y;
        if (dx * dx + dy * dy <= precisionTolSq) return true;
      }
      return false;
    })
  );

  // Combine into an encouraging, fair accuracy score
  const rawScore = 0.64 * coverage + 0.36 * precision;
  const accuracy = Math.min(100, Math.round(rawScore * 100));
  const passed = accuracy >= target;

  let hintMessage = '';
  if (passed) {
    hintMessage = `Watershed verified at ${accuracy}% accuracy! Laniakea basin isolated.`;
  } else if (!hubbleSubtracted && field.level.hubbleUnlocked) {
    hintMessage =
      'Hubble expansion is still active! Toggle "Subtract Hubble Flow" to reveal the true peculiar velocity divide.';
  } else if (coverage < 0.62) {
    hintMessage =
      'Good start! Extend your boundary along the glowing dotted guide segments where gold and cyan streams split.';
  } else if (precision < 0.65) {
    hintMessage =
      'Some segments drift into a basin. Use Erase to trim off-ridge lines and trace right down the divide!';
  } else {
    hintMessage = `Close! You reached ${accuracy}% — aim for ${target}% by refining the highlighted ridge segments.`;
  }

  return {
    accuracy,
    coverage,
    precision,
    passed,
    strokeLength: totalLength,
    missedPoints,
    matchedStrokeMask,
    hintMessage,
  };
}
