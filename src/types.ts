export interface CountryBallConfig {
  id: string;
  name: string;
  shortName: string;
  code: string;
  flagEmoji: string;
  population: string;
  rankPop: number;
  trait: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  personality: {
    speedMultiplier: number;
    accelMultiplier: number;
    bounceFactor: number;
    weightMultiplier: number;
    agility: number;
    stability: number;
  };
}

export interface Marble3DState {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  progress: number;
  rank: number;
  isEliminated: boolean;
  isFinished: boolean;
  finishTime: number | null;
  finishRank: number | null;
  eliminatedTime: number | null;
  speed: number;
  grounded: boolean;
  stuckTime: number;
  isFavored?: boolean;
  rescuesCount?: number;
}

export type GamePhase =
  | 'INTRO'
  | 'COUNTDOWN'
  | 'RACING'
  | 'WINNER'
  | 'ALL_ELIMINATED'
  | 'TRANSITION';

export interface ThemeDef {
  id: string;
  name: string;
  subtitle: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  grassColor: number;
  dirtColor: number;
  platformSideColor: number;
  accentColor: number;
  pipeColor: number;
  hazardColor: number;
  bounceColor: number;
  ambientLight: number;
  dirLight: number;
  musicMood: 'arcade' | 'desert' | 'ice' | 'volcano' | 'space' | 'funk' | 'electro';
  sceneryType: 'clouds' | 'cacti' | 'icebergs' | 'crystals' | 'torches' | 'planets';
}

export interface ObstacleDef {
  id: string;
  type:
    | 'ROTATING_BAR'
    | 'MOVING_PLATFORM'
    | 'BOUNCE_PAD'
    | 'PENDULUM'
    | 'SPINNING_CAROUSEL'
    | 'CRUSHER'
    | 'CONVEYOR'
    | 'SLOPE_RAMP'
    | 'PIPE_LAUNCHER'
    | 'FALLING_TILE'
    | 'CHECKERED_FINISH';
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  speed?: number;
  range?: number;
  axis?: 'x' | 'y' | 'z';
  offset?: number;
  tiltAngle?: number;
}

export interface TrackSegment {
  id: string;
  type: string;
  startX: number;
  endX: number;
  startY: number;
  endY: number;
  width: number;
  hasGap: boolean;
  obstacles: ObstacleDef[];
}

export interface LevelInfo {
  levelNumber: number;
  seed: number;
  theme: ThemeDef;
  name: string;
  totalLength: number;
  difficulty: number;
  segments: TrackSegment[];
  favoredCountryId?: string;
  favoredCountryName?: string;
}

export type CameraMode = 'BROADCAST' | 'CHASE_LEAD' | 'TOP_DOWN' | 'ORBIT';
