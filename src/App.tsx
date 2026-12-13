import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameStatus } from './types';
import { LEVELS } from './game/levels';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GameEngine, Jerry, Tom, TILE_SIZE } from './game/engine';
import { renderGameScene } from './components/GameCanvas';
import { GameHeader } from './components/GameHeader';
import { MobileControls } from './components/MobileControls';
import { Modals } from './components/Modals';
import { LevelSelector } from './components/LevelSelector';
import { sounds } from './utils/audio';

export default function App() {
  const [status, setStatus] = useState<GameStatus>('START');
  const [levelIndex, setLevelIndex] = useState<number>(0);
  const [highestLevelUnlocked, setHighestLevelUnlocked] = useState<number>(() => {
    const saved = localStorage.getItem('tj_highest_unlocked');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [lives, setLives] = useState<number>(3);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    const saved = localStorage.getItem('tj_high_score');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [cheeseRemaining, setCheeseRemaining] = useState<number>(0);
  const [totalCheese, setTotalCheese] = useState<number>(0);
  const [timeSeconds, setTimeSeconds] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(() => sounds.getMuted());
  const [showHelp, setShowHelp] = useState<boolean>(false);

  // References
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine>(new GameEngine());
  const stateTimerRef = useRef<number>(0);
  const tickRef = useRef<number>(0);
  const timerIntervalRef = useRef<number | null>(null);

  // Swipe gesture tracking
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const currentLevelConfig = LEVELS[levelIndex] || LEVELS[0];

  // Initialize or Reset a level in the engine
  const loadLevel = useCallback((lvlIdx: number, resetScore = false) => {
    const cfg = LEVELS[lvlIdx];
    if (!cfg) return;

    const eng = engineRef.current;
    eng.currentLevel = lvlIdx;
    eng.map = JSON.parse(JSON.stringify(cfg.map));
    eng.particles = [];
    eng.floatingTexts = [];

    // Count cheeses & locate exit hole
    let cheeses = 0;
    for (let r = 0; r < eng.map.length; r++) {
      for (let c = 0; c < eng.map[r].length; c++) {
        if (eng.map[r][c] === 2) cheeses++;
        if (eng.map[r][c] === 3) {
          eng.exitHolePos = { x: c, y: r };
        }
      }
    }
    eng.cheeseCount = cheeses;
    eng.totalCheese = cheeses;
    setCheeseRemaining(cheeses);
    setTotalCheese(cheeses);

    if (resetScore) {
      eng.score = 0;
      setScore(0);
      eng.lives = 3;
      setLives(3);
      setTimeSeconds(0);
    }

    // Initialize hamster & robot vacuums
    eng.jerry = new Jerry(cfg.jerrySpawn.x, cfg.jerrySpawn.y);
    eng.toms = cfg.toms.map((t) => new Tom(t));
  }, []);

  // Set direction helper
  const handleSetDirection = useCallback((dx: number, dy: number) => {
    setStatus((prev) => {
      if (prev === 'START' || prev === 'GAME_OVER' || prev === 'VICTORY') {
        startGame();
        return 'PLAYING';
      }
      if (prev === 'PLAYING') {
        const jerry = engineRef.current.jerry;
        jerry.nextDirX = dx;
        jerry.nextDirY = dy;
      }
      return prev;
    });
  }, []);

  const startGame = useCallback(() => {
    loadLevel(0, true);
    setStatus('PLAYING');
  }, [loadLevel]);

  const resumeGame = useCallback(() => {
    setStatus('PLAYING');
  }, []);

  const pauseGame = useCallback(() => {
    setStatus((prev) => (prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev));
  }, []);

  const restartLevel = useCallback(() => {
    loadLevel(levelIndex, false);
    setStatus('PLAYING');
  }, [levelIndex, loadLevel]);

  const restartGame = useCallback(() => {
    setLevelIndex(0);
    loadLevel(0, true);
    setStatus('PLAYING');
  }, [loadLevel]);

  const proceedToNextLevel = useCallback(() => {
    const nextIdx = levelIndex + 1;
    if (nextIdx >= LEVELS.length) {
      setStatus('VICTORY');
      sounds.play('win');
    } else {
      setLevelIndex(nextIdx);
      if (nextIdx > highestLevelUnlocked) {
        setHighestLevelUnlocked(nextIdx);
        localStorage.setItem('tj_highest_unlocked', String(nextIdx));
      }
      loadLevel(nextIdx, false);
      setStatus('PLAYING');
    }
  }, [levelIndex, highestLevelUnlocked, loadLevel]);

  const handleSelectLevel = useCallback(
    (idx: number) => {
      setLevelIndex(idx);
      loadLevel(idx, false);
      setStatus('PLAYING');
    },
    [loadLevel]
  );

  // Time ticker
  useEffect(() => {
    if (status === 'PLAYING') {
      timerIntervalRef.current = window.setInterval(() => {
        setTimeSeconds((s) => s + 1);
      }, 1000);
    } else if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [status]);

  // Sync high score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('tj_high_score', String(score));
    }
  }, [score, highScore]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling on arrow keys and space
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          handleSetDirection(0, -1);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          handleSetDirection(0, 1);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          handleSetDirection(-1, 0);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          handleSetDirection(1, 0);
          break;
        case 'p':
        case 'P':
        case 'Escape':
          pauseGame();
          break;
        case ' ':
        case 'Enter':
          if (status === 'START' || status === 'GAME_OVER' || status === 'VICTORY') {
            startGame();
          } else if (status === 'LEVEL_CLEARED') {
            proceedToNextLevel();
          } else if (status === 'PAUSED') {
            resumeGame();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSetDirection, pauseGame, proceedToNextLevel, resumeGame, startGame, status]);

  // Initial load
  useEffect(() => {
    loadLevel(0, true);
  }, [loadLevel]);

  // Main game animation loop
  useEffect(() => {
    let animId: number;

    const gameLoop = () => {
      tickRef.current++;
      const eng = engineRef.current;
      const canvas = canvasRef.current;

      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          // Retina DPR compensation
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

          // Render game scene
          renderGameScene(
            ctx,
            eng,
            tickRef.current,
            status === 'PAUSED',
            status === 'SPOTTED'
          );
          ctx.restore();
        }
      }

      // Update particle physics
      eng.updateParticles();

      // State-specific frame updates
      if (status === 'PLAYING') {
        const isWallFn = (gx: number, gy: number) => eng.isWall(gx, gy);
        const checkWallCollFn = (x: number, y: number, r: number) => eng.checkWallCollision(x, y, r);
        const raycastWallFn = (x1: number, y1: number, x2: number, y2: number) =>
          eng.raycastWall(x1, y1, x2, y2);
        const raycastDistFn = (x: number, y: number, angle: number, dist: number) =>
          eng.raycastDistance(x, y, angle, dist);

        // Update hamster
        eng.jerry.update(isWallFn, checkWallCollFn);

        // Update vacuums
        eng.toms.forEach((tom) => {
          tom.update(eng.jerry, isWallFn, raycastWallFn, raycastDistFn);
        });

        // 1. Check Cheese Pickup
        const curTileX = Math.floor(eng.jerry.x / TILE_SIZE);
        const curTileY = Math.floor(eng.jerry.y / TILE_SIZE);

        if (eng.map[curTileY] && eng.map[curTileY][curTileX] === 2) {
          eng.map[curTileY][curTileX] = 0;
          eng.cheeseCount--;
          setCheeseRemaining(eng.cheeseCount);

          const pts = 100;
          eng.score += pts;
          setScore(eng.score);

          eng.spawnCheeseParticles(
            curTileX * TILE_SIZE + TILE_SIZE / 2,
            curTileY * TILE_SIZE + TILE_SIZE / 2
          );
          eng.addFloatingText(eng.jerry.x, eng.jerry.y - 12, `+${pts}`);

          sounds.play('eat');
        }

        // 2. Check Escape Hole Trigger (All cheeses collected!)
        if (eng.cheeseCount === 0) {
          eng.spawnExitSparkles(
            eng.exitHolePos.x * TILE_SIZE + TILE_SIZE / 2,
            eng.exitHolePos.y * TILE_SIZE + TILE_SIZE / 2
          );

          if (eng.map[curTileY] && eng.map[curTileY][curTileX] === 3) {
            // Player reached exit!
            const bonusPts = 500 + Math.max(0, (currentLevelConfig.targetTimeSeconds || 40) - timeSeconds) * 20;
            eng.score += bonusPts;
            setScore(eng.score);

            sounds.play('win');
            setStatus('LEVEL_CLEARED');
            stateTimerRef.current = 60;
          }
        }

        // 3. Check caught by a vacuum
        for (const tom of eng.toms) {
          const dist = Math.hypot(tom.x - eng.jerry.x, tom.y - eng.jerry.y);
          if (dist < tom.radius + eng.jerry.radius) {
            // Hamster is caught!
            sounds.play('caught');
            setStatus('SPOTTED');
            stateTimerRef.current = 45;
            break;
          }
        }
      } else if (status === 'SPOTTED') {
        stateTimerRef.current--;
        if (stateTimerRef.current <= 0) {
          setLives((l) => {
            const nextLives = l - 1;
            if (nextLives <= 0) {
              setStatus('GAME_OVER');
            } else {
              // Respawn at level start
              const cfg = currentLevelConfig;
              engineRef.current.jerry.reset(cfg.jerrySpawn.x, cfg.jerrySpawn.y);
              engineRef.current.toms = cfg.toms.map((t) => new Tom(t));
              setStatus('PLAYING');
            }
            return nextLives;
          });
        }
      }

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [currentLevelConfig, status, timeSeconds]);

  // Touch Swipe on Canvas
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;
    const threshold = 18;

    if (Math.abs(dx) > threshold || Math.abs(dy) > threshold) {
      if (Math.abs(dx) > Math.abs(dy)) {
        handleSetDirection(dx > 0 ? 1 : -1, 0);
      } else {
        handleSetDirection(0, dy > 0 ? 1 : -1);
      }
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
  };

  const handleTouchEnd = () => {
    touchStartRef.current = null;
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col items-center justify-between p-3 sm:p-5 select-none font-sans">
      {/* Game Container Card */}
      <main className="w-full max-w-[680px] bg-stone-900/90 border-2 border-amber-800/60 rounded-3xl p-3 sm:p-5 shadow-2xl backdrop-blur-md relative my-auto">
        {/* Game HUD Header */}
        <GameHeader
          levelNumber={levelIndex + 1}
          totalLevels={LEVELS.length}
          levelTitle={currentLevelConfig.title}
          cheeseRemaining={cheeseRemaining}
          totalCheese={totalCheese}
          lives={lives}
          score={score}
          timeSeconds={timeSeconds}
          isPaused={status === 'PAUSED'}
          isMuted={isMuted}
          onTogglePause={pauseGame}
          onToggleMute={() => {
            const nextMuted = sounds.toggleMute();
            setIsMuted(nextMuted);
          }}
          onRestartLevel={restartLevel}
          onOpenHelp={() => setShowHelp(true)}
        />

        {/* Canvas & Overlay Box */}
        <div
          data-lf="frame" className="relative w-full max-w-[640px] mx-auto rounded-2xl overflow-hidden shadow-2xl border-2 sm:border-4 border-amber-950/80 bg-stone-950 group"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH * (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1)}
            height={CANVAS_HEIGHT * (typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1)}
            onClick={() => {
              if (status === 'START') startGame();
            }}
            className="w-full h-auto block aspect-[16/11] cursor-pointer touch-none"
          />

          {/* Overlays / Modals */}
          <Modals
            status={status}
            currentLevelIndex={levelIndex}
            totalLevels={LEVELS.length}
            levelTitle={currentLevelConfig.title}
            score={score}
            timeSeconds={timeSeconds}
            lives={lives}
            showHelp={showHelp}
            onCloseHelp={() => setShowHelp(false)}
            onStartGame={startGame}
            onResumeGame={resumeGame}
            onNextLevel={proceedToNextLevel}
            onRestartGame={restartGame}
            onRetryLevel={restartLevel}
          />
        </div>

        {/* Mobile Virtual Controls */}
        <MobileControls onDirection={handleSetDirection} />

        {/* Level Progression Selector */}
        <LevelSelector
          currentLevelIndex={levelIndex}
          highestLevelUnlocked={highestLevelUnlocked}
          onSelectLevel={handleSelectLevel}
        />
      </main>

      {/* Footer Info */}
      <footer className="mt-3 text-center text-xs text-stone-500 flex flex-wrap items-center justify-center gap-2">
        <span>Mochi's Cheese Maze · 倉鼠麻糬：起司迷宮</span>
        <span aria-hidden="true">·</span>
        <span>最高紀錄: <strong className="text-amber-400 font-cartoon">{highScore}</strong> 分</span>
      </footer>
    </div>
  );
}
