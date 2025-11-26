export enum TempoState {
  SLOW = 'SLOW',
  MEDIUM = 'MEDIUM',
  FAST = 'FAST'
}

export interface AudioState {
  isPlaying: boolean;
  currentPace: number;
  tempoState: TempoState;
}

export interface SimulationLog {
  timestamp: string;
  message: string;
  type: 'info' | 'transition' | 'alert';
}

export interface TrackInfo {
  name: string;
  duration: number;
  isLoaded: boolean;
}