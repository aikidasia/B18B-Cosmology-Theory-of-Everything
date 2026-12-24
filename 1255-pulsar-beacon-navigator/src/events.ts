import EventEmitter from 'eventemitter3';
import type { GameMode, GameStateSnapshot, PtaMission, PulsarBeaconData } from './types';

export interface HudTelemetry {
  snapshot: GameStateSnapshot;
  mode: GameMode;
  waypointName: string;
  waypointSector: string;
  waypointDistance: string;
  objective: string;
  beacons: PulsarBeaconData[];
  selectedBeaconIndex: number;
  estimatedX: number;
  estimatedY: number;
  estimatedZ: number;
  fixErrorKm: number;
  fixAccuracyPct: number;
  fixReady: boolean;
  warping: boolean;
  tutorialHint: string | null;
  // PTA telemetry
  ptaMission: PtaMission;
  ptaFilterFreq: number;
  ptaSnrPct: number;
  ptaAlignmentPct: number;
  ptaCanLock: boolean;
  ptaSelectedPulsarName: string;
  ptaSelectedResidualSeries: number[];
  ptaGwDetected: boolean;
}

export interface GameEvents {
  'telemetry:update': (telemetry: HudTelemetry) => void;
  'concept:show': (conceptId: string) => void;
  'discovery:show': (payload: {
    badge: string;
    title: string;
    body: string;
    stats: Array<{ label: string; value: string }>;
    ctaLabel: string;
    onContinue: () => void;
  }) => void;
  'toast:show': (message: string, kind?: 'gold' | 'info' | 'warn') => void;
  'audio:muteChanged': (muted: boolean) => void;
}

export const gameBus = new EventEmitter<GameEvents>();
