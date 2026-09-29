import React, { useEffect, useRef } from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GameEngine, Jerry, TILE_SIZE, Tom } from '../game/engine';

interface GameCanvasProps {
  engine: GameEngine;
  onCanvasClick?: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ engine, onCanvasClick }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Retina DPR scaling for sharp rendering
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;
  }, []);

  return (
    <div className="relative w-full max-w-[640px] mx-auto rounded-2xl overflow-hidden shadow-2xl border-4 border-amber-800/80 bg-stone-900 group">
      <canvas
        ref={canvasRef}
        onClick={onCanvasClick}
        className="w-full h-auto block aspect-[16/11] cursor-pointer touch-none"
        style={{
          imageRendering: 'auto',
        }}
      />
    </div>
  );
};

// Canvas drawing functions exported for game loop
export function renderGameScene(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  tick: number,
  isPaused: boolean,
  isSpotted: boolean
) {
  const { map, jerry, toms, cheeseCount, particles, floatingTexts, exitHolePos } = engine;

  // 1. Draw Floor & Walls
  drawTiles(ctx, map, cheeseCount, tick, exitHolePos);

  // 2. Draw Exit Hole Glow & Particles if unlocked
  if (cheeseCount === 0) {
    drawUnlockedHoleEffects(ctx, exitHolePos, tick);
  }

  // 3. Draw Tom Vision Cones (Stealth cones with wall raycasting)
  toms.forEach((tom) => {
    drawVisionCone(ctx, tom, tick);
  });

  // 4. Draw Jerry
  drawJerry(ctx, jerry, tick);

  // 5. Draw Toms
  toms.forEach((tom) => {
    drawTom(ctx, tom, tick);
  });

  // 6. Draw Particles & Floating Texts
  drawParticles(ctx, particles);
  drawFloatingTexts(ctx, floatingTexts);

  // 7. Danger pulse if Tom is in chase mode
  const anyChase = toms.some((t) => t.state === 'CHASE');
  if (anyChase) {
    ctx.save();
    const pulseAlpha = 0.08 + Math.sin(tick * 0.15) * 0.05;
    ctx.fillStyle = `rgba(239, 68, 68, ${pulseAlpha})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Vignette warning edges
    const grad = ctx.createRadialGradient(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      150,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      350
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, `rgba(220, 38, 38, ${pulseAlpha * 1.5})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
  }
}

function drawTiles(
  ctx: CanvasRenderingContext2D,
  map: number[][],
  cheeseCount: number,
  tick: number,
  exitHolePos: { x: number; y: number }
) {
  for (let r = 0; r < map.length; r++) {
    for (let c = 0; c < map[r].length; c++) {
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;
      const tile = map[r][c];

      if (tile === 1) {
        // Wall (warm cartoon wood parquet baseboard with beveled top edge)
        ctx.fillStyle = '#4a2810';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

        // Top highlight
        ctx.fillStyle = '#6d3c19';
        ctx.fillRect(x, y, TILE_SIZE, 6);

        // Subtle brick/wood grain texture
        ctx.strokeStyle = '#321808';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

        // Inner bevel line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.beginPath();
        ctx.moveTo(x + 1, y + 6);
        ctx.lineTo(x + TILE_SIZE - 1, y + 6);
        ctx.stroke();
      } else {
        // Floor tile (Warm checkered vintage room flooring)
        const isAlt = (r + c) % 2 === 0;
        ctx.fillStyle = isAlt ? '#d8b99c' : '#ceae90';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

        // Subtle seam lines
        ctx.strokeStyle = 'rgba(100, 60, 30, 0.12)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);

        // Wall drop shadow onto adjacent floor
        if (r > 0 && map[r - 1][c] === 1) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
          ctx.fillRect(x, y, TILE_SIZE, 8);
        }

        // Cheese 🧀
        if (tile === 2) {
          drawCheese(ctx, x + TILE_SIZE / 2, y + TILE_SIZE / 2, tick, c, r);
        }

        // Escape Hole 🕳️
        if (tile === 3) {
          drawEscapeHole(ctx, x + TILE_SIZE / 2, y + TILE_SIZE / 2, cheeseCount === 0, tick);
        }
      }
    }
  }
}

function drawCheese(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  tick: number,
  col: number,
  row: number
) {
  // Gentle floating bob
  const floatOffset = Math.sin(tick * 0.08 + (col + row)) * 2.5;
  const drawY = cy + floatOffset;

  ctx.save();
  ctx.translate(cx, drawY);

  // Soft glow under cheese
  const glow = ctx.createRadialGradient(0, 4, 2, 0, 4, 18);
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.4)');
  glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 4, 18, 0, Math.PI * 2);
  ctx.fill();

  // Wedge shape (Swiss Cheese)
  ctx.beginPath();
  ctx.moveTo(-11, 7);
  ctx.lineTo(12, 7);
  ctx.lineTo(7, -8);
  ctx.lineTo(-7, -8);
  ctx.closePath();

  // Golden cheese gradient
  const grad = ctx.createLinearGradient(-10, -8, 10, 8);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(0.6, '#eab308');
  grad.addColorStop(1, '#ca8a04');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Cheese holes (dimples)
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(-3, 1, 2.2, 0, Math.PI * 2);
  ctx.arc(4, 3, 1.6, 0, Math.PI * 2);
  ctx.arc(0, -4, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Cheese shine highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-6, -7);
  ctx.lineTo(5, -7);
  ctx.stroke();

  ctx.restore();
}

function drawEscapeHole(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  isUnlocked: boolean,
  tick: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  if (isUnlocked) {
    // Unlocked: Green neon beacon & welcoming warm burrow
    const pulse = 16 + Math.sin(tick * 0.15) * 3;
    const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, pulse + 8);
    glow.addColorStop(0, 'rgba(34, 197, 94, 0.7)');
    glow.addColorStop(0.7, 'rgba(34, 197, 94, 0.2)');
    glow.addColorStop(1, 'rgba(34, 197, 94, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, pulse + 8, 0, Math.PI * 2);
    ctx.fill();

    // Arch hole outer rim
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    // Dark cozy hole center
    ctx.fillStyle = '#052e16';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    // EXIT label with pulse
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px var(--font-fredoka, sans-serif)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT!', 0, 0);
  } else {
    // Locked: dark wooden barred hole
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    // Lock bars
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(6, 6);
    ctx.moveTo(6, -6);
    ctx.lineTo(-6, 6);
    ctx.stroke();
  }

  ctx.restore();
}

function drawUnlockedHoleEffects(
  ctx: CanvasRenderingContext2D,
  exitHolePos: { x: number; y: number },
  tick: number
) {
  const cx = exitHolePos.x * TILE_SIZE + TILE_SIZE / 2;
  const cy = exitHolePos.y * TILE_SIZE + TILE_SIZE / 2;

  // Gentle rotating beacon rays
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tick * 0.03);

  const numRays = 4;
  for (let i = 0; i < numRays; i++) {
    ctx.rotate((Math.PI * 2) / numRays);
    ctx.fillStyle = 'rgba(74, 222, 128, 0.12)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-8, 30);
    ctx.lineTo(8, 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawVisionCone(ctx: CanvasRenderingContext2D, tom: Tom, tick: number) {
  if (tom.visionPolygon.length < 3) return;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tom.visionPolygon[0].x, tom.visionPolygon[0].y);
  for (let i = 1; i < tom.visionPolygon.length; i++) {
    ctx.lineTo(tom.visionPolygon[i].x, tom.visionPolygon[i].y);
  }
  ctx.closePath();

  const isChase = tom.state === 'CHASE';

  if (isChase) {
    // Crimson alert cone with pulsing strobe
    const pulse = 0.35 + Math.sin(tick * 0.25) * 0.12;
    const grad = ctx.createRadialGradient(tom.x, tom.y, 10, tom.x, tom.y, tom.viewDist);
    grad.addColorStop(0, `rgba(239, 68, 68, ${pulse + 0.1})`);
    grad.addColorStop(0.8, `rgba(220, 38, 38, ${pulse})`);
    grad.addColorStop(1, 'rgba(185, 28, 28, 0.05)');

    ctx.fillStyle = grad;
    ctx.fill();

    // Alert outer outline
    ctx.strokeStyle = `rgba(248, 113, 113, ${pulse * 1.2})`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    // Warm flashlight patrol cone
    const grad = ctx.createRadialGradient(tom.x, tom.y, 8, tom.x, tom.y, tom.viewDist);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
    grad.addColorStop(0.7, 'rgba(234, 179, 8, 0.16)');
    grad.addColorStop(1, 'rgba(202, 138, 4, 0.01)');

    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.restore();
}

function drawJerry(ctx: CanvasRenderingContext2D, jerry: Jerry, tick: number) {
  ctx.save();
  ctx.translate(jerry.x, jerry.y);
  ctx.rotate(jerry.angle);

  const scamper = jerry.isMoving ? Math.sin(jerry.walkAnim) * 2.5 : 0;
  const earWobble = jerry.isMoving ? Math.sin(jerry.walkAnim * 1.5) * 1.2 : 0;

  // 1. Mouse Tail (thin pink tail curling behind)
  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  const tailSway = Math.sin(tick * 0.2) * 5;
  ctx.quadraticCurveTo(-18, tailSway, -24, tailSway * 0.5);
  ctx.stroke();

  // 2. Mouse Scampering Feet
  ctx.fillStyle = '#fb7185';
  // Front paws
  ctx.beginPath();
  ctx.ellipse(3, -9 + scamper, 3, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(3, 9 - scamper, 3, 2, 0, 0, Math.PI * 2);
  // Hind paws
  ctx.ellipse(-7, -9 - scamper, 3.5, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-7, 9 + scamper, 3.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Mouse Body (warm brown fur)
  ctx.fillStyle = '#9a3412'; // Jerry's brown fur
  ctx.beginPath();
  ctx.ellipse(0, 0, jerry.radius, jerry.radius * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belly patch (lighter beige)
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.ellipse(0, 0, jerry.radius * 0.65, jerry.radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Jerry's Famous Big Ears
  // Top ear
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.arc(-4, -11 + earWobble, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f472b6'; // Pink inside
  ctx.beginPath();
  ctx.arc(-4, -11 + earWobble, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Bottom ear
  ctx.fillStyle = '#9a3412';
  ctx.beginPath();
  ctx.arc(-4, 11 - earWobble, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f472b6'; // Pink inside
  ctx.beginPath();
  ctx.arc(-4, 11 - earWobble, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // 5. Whiskers
  ctx.strokeStyle = '#431407';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(8, -2);
  ctx.lineTo(16, -7);
  ctx.moveTo(8, 2);
  ctx.lineTo(16, 7);
  ctx.moveTo(8, 0);
  ctx.lineTo(17, 0);
  ctx.stroke();

  // 6. Eyes with shine
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(5, -4, 2.5, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(5, 4, 2.5, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(6, -4.5, 0.9, 0, Math.PI * 2);
  ctx.arc(6, 3.5, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // 7. Cute Black Button Nose
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(11, 0, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawTom(ctx: CanvasRenderingContext2D, tom: Tom, tick: number) {
  ctx.save();
  ctx.translate(tom.x, tom.y);
  ctx.rotate(tom.angle);

  const isChase = tom.state === 'CHASE';
  const walkSway = Math.sin(tom.walkAnim) * 2;

  // 1. Tail (Blue-grey cat tail with white tip)
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  const tailWag = Math.sin(tick * 0.15) * (isChase ? 9 : 4);
  ctx.quadraticCurveTo(-22, tailWag, -28, tailWag * 0.7);
  ctx.stroke();

  // Tail white tip
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-25, tailWag * 0.6);
  ctx.lineTo(-28, tailWag * 0.7);
  ctx.stroke();

  // 2. White Paws
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(5, -12 + walkSway, 4, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(5, 12 - walkSway, 4, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(-8, -13 - walkSway, 4.5, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(-8, 13 + walkSway, 4.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Tom Body (Grey-blue slate coat)
  ctx.fillStyle = isChase ? '#334155' : '#475569';
  ctx.beginPath();
  ctx.ellipse(0, 0, tom.radius, tom.radius * 0.88, 0, 0, Math.PI * 2);
  ctx.fill();

  // White chest patch
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.ellipse(2, 0, tom.radius * 0.55, tom.radius * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Pointy Cat Ears
  // Left ear
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(-7, -13);
  ctx.lineTo(-1, -22);
  ctx.lineTo(6, -13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fda4af'; // Pink inner ear
  ctx.beginPath();
  ctx.moveTo(-5, -13);
  ctx.lineTo(-1, -19);
  ctx.lineTo(4, -13);
  ctx.closePath();
  ctx.fill();

  // Right ear
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(-7, 13);
  ctx.lineTo(-1, 22);
  ctx.lineTo(6, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fda4af'; // Pink inner ear
  ctx.beginPath();
  ctx.moveTo(-5, 13);
  ctx.lineTo(-1, 19);
  ctx.lineTo(4, 13);
  ctx.closePath();
  ctx.fill();

  // 5. White Muzzle
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(8, -4, 4.5, 0, Math.PI * 2);
  ctx.arc(8, 4, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // 6. Whiskers
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(8, -4);
  ctx.lineTo(19, -10);
  ctx.moveTo(8, -2);
  ctx.lineTo(20, -5);
  ctx.moveTo(8, 2);
  ctx.lineTo(20, 5);
  ctx.moveTo(8, 4);
  ctx.lineTo(19, 10);
  ctx.stroke();

  // 7. Eyes
  // In chase mode: wide predatory yellow eyes
  ctx.fillStyle = isChase ? '#eab308' : '#fef08a';
  ctx.beginPath();
  ctx.ellipse(6, -5, 4.2, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(6, 5, 4.2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pupils (narrow slit in chase mode)
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  if (isChase) {
    ctx.ellipse(7.5, -5, 1.3, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(7.5, 5, 1.3, 3, 0, 0, Math.PI * 2);
  } else {
    ctx.arc(7, -5, 2, 0, Math.PI * 2);
    ctx.arc(7, 5, 2, 0, Math.PI * 2);
  }
  ctx.fill();

  // Eye highlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(7.5, -6, 1, 0, Math.PI * 2);
  ctx.arc(7.5, 4, 1, 0, Math.PI * 2);
  ctx.fill();

  // 8. Nose
  ctx.fillStyle = '#e11d48'; // Red/pink cat nose
  ctx.beginPath();
  ctx.arc(13, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // 9. Alert "!" Exclamation popup
  if (isChase) {
    ctx.rotate(-tom.angle); // Keep upright
    const bounce = Math.sin(tick * 0.3) * 3;
    const popScale = 1 + (tom.alertAnim > 0 ? tom.alertAnim * 0.5 : 0);

    ctx.save();
    ctx.translate(0, -28 + bounce);
    ctx.scale(popScale, popScale);

    // Comic speech balloon bubble
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 0);

    ctx.restore();
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: any[]) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);

    if (p.type === 'cheese') {
      ctx.rotate(p.rotation || 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(-p.size, -p.size);
      ctx.lineTo(p.size, -p.size * 0.5);
      ctx.lineTo(0, p.size);
      ctx.closePath();
      ctx.fill();
    } else if (p.type === 'sparkle') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, floatingTexts: any[]) {
  for (const ft of floatingTexts) {
    ctx.save();
    ctx.globalAlpha = ft.alpha;
    ctx.fillStyle = ft.color;
    ctx.font = 'bold 14px var(--font-fredoka, sans-serif)';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}
