import { FloatingText, Particle, Point, TomConfig, TomState } from '../types';
import { sounds } from '../utils/audio';

export const TILE_SIZE = 40;
export const COLS = 16;
export const ROWS = 11;
export const CANVAS_WIDTH = COLS * TILE_SIZE; // 640
export const CANVAS_HEIGHT = ROWS * TILE_SIZE; // 440

export class Jerry {
  public x: number;
  public y: number;
  public radius = 13;
  public baseSpeed = 2.7;
  public speed = 2.7;
  public dirX = 0;
  public dirY = 0;
  public nextDirX = 0;
  public nextDirY = 0;
  public angle = 0;
  public walkAnim = 0;
  public isMoving = false;
  public speedBoostTimer = 0;

  constructor(gridX: number, gridY: number) {
    this.x = gridX * TILE_SIZE + TILE_SIZE / 2;
    this.y = gridY * TILE_SIZE + TILE_SIZE / 2;
  }

  public reset(gridX: number, gridY: number) {
    this.x = gridX * TILE_SIZE + TILE_SIZE / 2;
    this.y = gridY * TILE_SIZE + TILE_SIZE / 2;
    this.dirX = 0;
    this.dirY = 0;
    this.nextDirX = 0;
    this.nextDirY = 0;
    this.angle = 0;
    this.walkAnim = 0;
    this.isMoving = false;
    this.speed = this.baseSpeed;
    this.speedBoostTimer = 0;
  }

  public update(isWallFn: (x: number, y: number) => boolean, checkCollisionFn: (x: number, y: number, r: number) => boolean) {
    if (this.speedBoostTimer > 0) {
      this.speedBoostTimer--;
      if (this.speedBoostTimer === 0) {
        this.speed = this.baseSpeed;
      }
    }

    // Corner Buffer Assist
    if (this.nextDirX !== 0 || this.nextDirY !== 0) {
      const centerX = Math.floor(this.x / TILE_SIZE) * TILE_SIZE + TILE_SIZE / 2;
      const centerY = Math.floor(this.y / TILE_SIZE) * TILE_SIZE + TILE_SIZE / 2;
      const distToCenter = Math.hypot(this.x - centerX, this.y - centerY);

      // If close to grid center or can move immediately without colliding
      const nextTileX = Math.floor(this.x / TILE_SIZE) + this.nextDirX;
      const nextTileY = Math.floor(this.y / TILE_SIZE) + this.nextDirY;

      if (!isWallFn(nextTileX, nextTileY)) {
        if (distToCenter < 9 || (this.dirX === 0 && this.dirY === 0) || (this.dirX === -this.nextDirX && this.dirY === -this.nextDirY)) {
          // Snap coordinate perpendicular to new direction for smooth turn
          if (this.nextDirX !== 0) {
            this.y = centerY;
          } else if (this.nextDirY !== 0) {
            this.x = centerX;
          }
          this.dirX = this.nextDirX;
          this.dirY = this.nextDirY;
          this.nextDirX = 0;
          this.nextDirY = 0;
        }
      }
    }

    // Try Moving
    let moved = false;
    if (this.dirX !== 0 || this.dirY !== 0) {
      const newX = this.x + this.dirX * this.speed;
      const newY = this.y + this.dirY * this.speed;

      if (!checkCollisionFn(newX, newY, this.radius)) {
        this.x = newX;
        this.y = newY;
        this.angle = Math.atan2(this.dirY, this.dirX);
        moved = true;
      } else {
        // Hit a wall, stop movement
        this.dirX = 0;
        this.dirY = 0;
      }
    }

    this.isMoving = moved;
    if (moved) {
      this.walkAnim += 0.25;
    }
  }
}

export class Tom {
  public x: number;
  public y: number;
  public radius = 17;
  public baseSpeed: number;
  public speed: number;
  public viewDist: number;
  public fov: number;
  public path: Point[];
  public targetIdx = 0;
  public angle = 0;
  public state: TomState = 'PATROL';
  public lastKnownJerryPos: Point | null = null;
  public searchTimer = 0;
  public alertAnim = 0;
  public walkAnim = 0;
  public visionPolygon: Point[] = [];

  constructor(config: TomConfig) {
    this.x = config.x * TILE_SIZE + TILE_SIZE / 2;
    this.y = config.y * TILE_SIZE + TILE_SIZE / 2;
    this.baseSpeed = config.speed;
    this.speed = config.speed;
    this.viewDist = config.viewDist;
    this.fov = config.fov || Math.PI / 3; // 60 deg default
    this.path = config.path.map((p) => ({
      x: p.x * TILE_SIZE + TILE_SIZE / 2,
      y: p.y * TILE_SIZE + TILE_SIZE / 2,
    }));
  }

  public update(
    jerry: Jerry,
    isWallFn: (x: number, y: number) => boolean,
    raycastWallFn: (x1: number, y1: number, x2: number, y2: number) => boolean,
    raycastDistanceFn: (x: number, y: number, angle: number, maxDist: number) => Point
  ) {
    this.walkAnim += 0.18;
    if (this.alertAnim > 0) {
      this.alertAnim -= 0.05;
    }

    const canSee = this.checkCanSeeJerry(jerry, raycastWallFn);

    if (canSee) {
      if (this.state !== 'CHASE') {
        this.state = 'CHASE';
        this.alertAnim = 1.0;
        this.speed = this.baseSpeed + 0.75;
        sounds.play('spotted');
      }
      this.lastKnownJerryPos = { x: jerry.x, y: jerry.y };
      this.searchTimer = 160; // search duration frames
    } else if (this.state === 'CHASE') {
      this.searchTimer--;
      if (this.searchTimer <= 0) {
        // Lost Jerry! Return to closest waypoint patrol
        this.state = 'PATROL';
        this.speed = this.baseSpeed;
        this.lastKnownJerryPos = null;
      }
    }

    // Determine navigation target
    let target = this.path[this.targetIdx];
    if (this.state === 'CHASE') {
      if (canSee) {
        target = { x: jerry.x, y: jerry.y };
      } else if (this.lastKnownJerryPos) {
        target = this.lastKnownJerryPos;
      }
    }

    if (target) {
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 3) {
        const targetAngle = Math.atan2(dy, dx);
        // Smoothly rotate toward movement direction
        let diff = targetAngle - this.angle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        this.angle += diff * 0.18;

        this.x += (dx / dist) * this.speed;
        this.y += (dy / dist) * this.speed;
      } else if (this.state === 'PATROL') {
        this.targetIdx = (this.targetIdx + 1) % this.path.length;
      }
    }

    // Calculate dynamic vision cone polygon using raycasting
    this.computeVisionPolygon(raycastDistanceFn);
  }

  private checkCanSeeJerry(jerry: Jerry, raycastWallFn: (x1: number, y1: number, x2: number, y2: number) => boolean): boolean {
    const dx = jerry.x - this.x;
    const dy = jerry.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist > this.viewDist) return false;

    let angleToJerry = Math.atan2(dy, dx);
    let diff = angleToJerry - this.angle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;

    if (Math.abs(diff) <= this.fov / 2) {
      return !raycastWallFn(this.x, this.y, jerry.x, jerry.y);
    }
    return false;
  }

  private computeVisionPolygon(raycastDistanceFn: (x: number, y: number, angle: number, maxDist: number) => Point) {
    const rays = 28;
    const startAngle = this.angle - this.fov / 2;
    const endAngle = this.angle + this.fov / 2;
    const step = (endAngle - startAngle) / rays;

    const poly: Point[] = [{ x: this.x, y: this.y }];
    for (let i = 0; i <= rays; i++) {
      const rayAngle = startAngle + i * step;
      const hit = raycastDistanceFn(this.x, this.y, rayAngle, this.viewDist);
      poly.push(hit);
    }
    this.visionPolygon = poly;
  }
}

export class GameEngine {
  public map: number[][] = [];
  public jerry: Jerry;
  public toms: Tom[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public cheeseCount = 0;
  public totalCheese = 0;
  public score = 0;
  public timeSpent = 0;
  public currentLevel = 0;
  public lives = 3;
  public exitHolePos: Point = { x: 1, y: 1 };
  public exitPulse = 0;

  constructor() {
    this.jerry = new Jerry(1, 9);
  }

  public isWall(gridX: number, gridY: number): boolean {
    if (gridX < 0 || gridX >= COLS || gridY < 0 || gridY >= ROWS) return true;
    if (!this.map[gridY]) return true;
    return this.map[gridY][gridX] === 1;
  }

  public checkWallCollision(x: number, y: number, r: number): boolean {
    const minX = Math.floor((x - r) / TILE_SIZE);
    const maxX = Math.floor((x + r) / TILE_SIZE);
    const minY = Math.floor((y - r) / TILE_SIZE);
    const maxY = Math.floor((y + r) / TILE_SIZE);

    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        if (this.isWall(gx, gy)) {
          const boxLeft = gx * TILE_SIZE;
          const boxRight = boxLeft + TILE_SIZE;
          const boxTop = gy * TILE_SIZE;
          const boxBottom = boxTop + TILE_SIZE;

          const closeX = Math.max(boxLeft, Math.min(x, boxRight));
          const closeY = Math.max(boxTop, Math.min(y, boxBottom));

          if (Math.hypot(x - closeX, y - closeY) < r) {
            return true;
          }
        }
      }
    }
    return false;
  }

  public raycastWall(x1: number, y1: number, x2: number, y2: number): boolean {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.floor(dist / 8));
    for (let i = 1; i <= steps; i++) {
      const cx = x1 + (x2 - x1) * (i / steps);
      const cy = y1 + (y2 - y1) * (i / steps);
      const gx = Math.floor(cx / TILE_SIZE);
      const gy = Math.floor(cy / TILE_SIZE);
      if (this.isWall(gx, gy)) return true;
    }
    return false;
  }

  public raycastDistance(startX: number, startY: number, angle: number, maxDist: number): Point {
    const stepSize = 6;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let curDist = stepSize;

    while (curDist <= maxDist) {
      const cx = startX + cos * curDist;
      const cy = startY + sin * curDist;
      const gx = Math.floor(cx / TILE_SIZE);
      const gy = Math.floor(cy / TILE_SIZE);

      if (this.isWall(gx, gy) || cx < 0 || cx >= CANVAS_WIDTH || cy < 0 || cy >= CANVAS_HEIGHT) {
        return { x: cx, y: cy };
      }
      curDist += stepSize;
    }

    return {
      x: startX + cos * maxDist,
      y: startY + sin * maxDist,
    };
  }

  public spawnCheeseParticles(x: number, y: number) {
    const colors = ['#f1c40f', '#f39c12', '#f9e79f', '#ffffff'];
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.5 + Math.random() * 3.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1.0,
        life: 0,
        maxLife: 25 + Math.random() * 20,
        type: 'cheese',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
      });
    }
  }

  public spawnExitSparkles(x: number, y: number) {
    if (Math.random() < 0.3) {
      const colors = ['#2ecc71', '#a8e6cf', '#ffffff', '#ffd166'];
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 24,
        vx: (Math.random() - 0.5) * 1.2,
        vy: -0.8 - Math.random() * 1.2,
        size: 2 + Math.random() * 2.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1.0,
        life: 0,
        maxLife: 30,
        type: 'sparkle',
      });
    }
  }

  public addFloatingText(x: number, y: number, text: string, color = '#f1c40f') {
    this.floatingTexts.push({
      id: Math.random().toString(36).substring(2, 9),
      x,
      y,
      text,
      color,
      alpha: 1.0,
      life: 0,
    });
  }

  public updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.95;
      p.vy *= 0.95;
      if (p.vRot) p.rotation = (p.rotation || 0) + p.vRot;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);

      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life++;
      ft.y -= 0.7;
      ft.alpha = Math.max(0, 1 - ft.life / 40);

      if (ft.life >= 40) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }
}
