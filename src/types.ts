export type GameStatus =
  | 'START'
  | 'PLAYING'
  | 'PAUSED'
  | 'SPOTTED'
  | 'LEVEL_CLEARED'
  | 'GAME_OVER'
  | 'VICTORY';

export type TomState = 'PATROL' | 'CHASE' | 'ALERT';

export interface Point {
  x: number;
  y: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  type?: 'cheese' | 'star' | 'smoke' | 'sparkle';
  rotation?: number;
  vRot?: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  life: number;
}

export interface TomConfig {
  x: number;
  y: number;
  path: Point[];
  speed: number;
  viewDist: number;
  fov?: number;
}

export interface LevelConfig {
  id: number;
  title: string;
  subtitle: string;
  map: number[][]; // 0: empty, 1: wall, 2: cheese, 3: hole
  jerrySpawn: Point;
  toms: TomConfig[];
  targetTimeSeconds?: number;
}

export interface LevelStats {
  score: number;
  timeSpent: number;
  stars: number;
  cheesesCollected: number;
}
