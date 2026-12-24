import EventEmitter from 'eventemitter3';
import { ConceptId, LabMode, LabTelemetry, QuantumParams } from '../types';

export interface GameEvents {
  'ui:start': () => void;
  'ui:params': (partial: Partial<QuantumParams>) => void;
  'ui:launch': () => void;
  'ui:toggle-auto': () => void;
  'ui:switch-mode': (mode: LabMode) => void;
  'ui:replay': () => void;
  'ui:pause-modal': (paused: boolean) => void;
  'ui:skip-tutorial': () => void;
  'ui:toggle-mute': () => void;
  'sim:telemetry': (telemetry: LabTelemetry) => void;
  'sim:concept': (conceptId: ConceptId) => void;
  'sim:victory': (telemetry: LabTelemetry) => void;
  'sim:gameover': (telemetry: LabTelemetry) => void;
  'sim:mute-changed': (muted: boolean) => void;
}

export const gameEvents = new EventEmitter<GameEvents>();
