import { MPC_TO_MLY } from './data';
import type { MeasurementRecord } from './types';

export class HubbleChart {
  private container: HTMLElement;

  constructor(container: HTMLElement) {
    this.container = container;
    this.render([], 70);
  }

  render(measurements: MeasurementRecord[], hubbleRate: number): void {
    const w = 256;
    const h = 152;
    const padL = 38;
    const padR = 12;
    const padT = 12;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const maxD = Math.max(
      260,
      ...measurements.map((m) => Math.ceil(m.distanceMly / 50) * 50 + 30)
    );
    const maxTheoryV = (maxD / MPC_TO_MLY) * hubbleRate;
    const maxV = Math.max(
      5500,
      Math.ceil(maxTheoryV / 1000) * 1000,
      ...measurements.map((m) => Math.ceil(m.speedKmS / 1000) * 1000 + 500)
    );

    const toX = (d: number) => padL + (d / maxD) * plotW;
    const toY = (v: number) => padT + plotH - (v / maxV) * plotH;

    // Gridlines
    const gridLines: string[] = [];
    for (let i = 1; i <= 3; i++) {
      const gy = padT + (plotH * i) / 4;
      gridLines.push(
        `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${w - padR}" y2="${gy.toFixed(1)}" stroke="rgba(148,179,255,0.14)" stroke-dasharray="3 3" />`
      );
      const gx = padL + (plotW * i) / 4;
      gridLines.push(
        `<line x1="${gx.toFixed(1)}" y1="${padT}" x2="${gx.toFixed(1)}" y2="${padT + plotH}" stroke="rgba(148,179,255,0.14)" stroke-dasharray="3 3" />`
      );
    }

    // Hubble theoretical line v = H * d_Mpc
    const endD = Math.min(maxD, (maxV / hubbleRate) * MPC_TO_MLY);
    const endV = (endD / MPC_TO_MLY) * hubbleRate;
    const lineX2 = toX(endD);
    const lineY2 = toY(endV);

    // Data points
    const points = measurements
      .map((m, idx) => {
        const cx = toX(m.distanceMly);
        const cy = toY(m.speedKmS);
        const isLatest = idx === measurements.length - 1;
        return `
          <g>
            ${
              isLatest
                ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="8" fill="${m.observerColorHex}" opacity="0.28" />`
                : ''
            }
            <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isLatest ? 4.8 : 3.8}" fill="${m.observerColorHex}" stroke="#ffffff" stroke-width="1.2">
              <title>${m.fromName} ↔ ${m.toName}: ${m.distanceMly.toFixed(0)} Mly, ${m.speedKmS.toFixed(0)} km/s</title>
            </circle>
          </g>
        `;
      })
      .join('');

    const midDLabel = Math.round(maxD / 2);
    const midVLabel = Math.round(maxV / 2 / 100) * 100;

    this.container.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Hubble Expansion Chart plotting recession speed against distance">
        ${gridLines.join('')}
        <!-- Axes -->
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#7b96cf" stroke-width="1.4" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#7b96cf" stroke-width="1.4" />

        <!-- Theoretical Hubble Law Line -->
        <line x1="${toX(0).toFixed(1)}" y1="${toY(0).toFixed(1)}" x2="${lineX2.toFixed(1)}" y2="${lineY2.toFixed(1)}"
              stroke="#5ce1ff" stroke-width="2" stroke-dasharray="5 3" opacity="0.82" />
        <text x="${Math.min(lineX2 - 4, w - padR - 4).toFixed(1)}" y="${Math.max(padT + 11, lineY2 - 5).toFixed(1)}"
              text-anchor="end" fill="#5ce1ff" font-size="9" font-family="Space Mono, monospace">v = H·d</text>

        <!-- Plotted Measurements -->
        ${points}

        <!-- Axis Tick Labels -->
        <text x="${padL - 4}" y="${padT + 4}" text-anchor="end" fill="#a6b9dc" font-size="8.5" font-family="Space Mono, monospace">${maxV}</text>
        <text x="${padL - 4}" y="${(padT + plotH / 2 + 3).toFixed(1)}" text-anchor="end" fill="#a6b9dc" font-size="8.5" font-family="Space Mono, monospace">${midVLabel}</text>
        <text x="${padL - 4}" y="${padT + plotH + 3}" text-anchor="end" fill="#a6b9dc" font-size="8.5" font-family="Space Mono, monospace">0</text>

        <text x="${(padL + plotW / 2).toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="#a6b9dc" font-size="8.5" font-family="Space Mono, monospace">${midDLabel}</text>
        <text x="${w - padR}" y="${h - 10}" text-anchor="end" fill="#a6b9dc" font-size="8.5" font-family="Space Mono, monospace">${maxD}</text>

        <!-- Axis Titles -->
        <text x="${padL + plotW / 2}" y="${h - 1}" text-anchor="middle" fill="#eef5ff" font-size="9" font-weight="700" font-family="Chakra Petch, sans-serif">Distance d (Mly)</text>
        <text x="10" y="${padT + plotH / 2}" text-anchor="middle" fill="#eef5ff" font-size="9" font-weight="700" font-family="Chakra Petch, sans-serif" transform="rotate(-90 10 ${padT + plotH / 2})">Speed (km/s)</text>
      </svg>
    `;
  }
}
