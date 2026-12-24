import EventEmitter from 'eventemitter3';
import type { GameMode, GameScreen, RemnantId } from './types';

export interface GameEventMap {
  'ui:start': (mode: GameMode) => void;
  'ui:mass-change': (mass: number) => void;
  'ui:ignite': () => void;
  'ui:mode-change': (mode: GameMode) => void;
  'ui:select-mission': (missionIndex: number) => void;
  'ui:retry-mission': () => void;
  'ui:next-mission': () => void;
  'sim:started': (mass: number, remnantId: RemnantId) => void;
  'sim:peak': (mass: number, remnantId: RemnantId) => void;
  'sim:complete': (mass: number, remnantId: RemnantId) => void;
  'state:changed': (screen: GameScreen) => void;
}

export const gameEvents = new EventEmitter<GameEventMap>();
