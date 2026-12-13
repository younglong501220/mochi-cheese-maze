import React from 'react';
import { Volume2, VolumeX, Pause, Play, RotateCcw, HelpCircle, Trophy } from 'lucide-react';
import { sounds } from '../utils/audio';

interface GameHeaderProps {
  levelNumber: number;
  totalLevels: number;
  levelTitle: string;
  cheeseRemaining: number;
  totalCheese: number;
  lives: number;
  maxLives?: number;
  score: number;
  timeSeconds: number;
  isPaused: boolean;
  isMuted: boolean;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onRestartLevel: () => void;
  onOpenHelp: () => void;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  levelNumber,
  totalLevels,
  levelTitle,
  cheeseRemaining,
  totalCheese,
  lives,
  maxLives = 3,
  score,
  timeSeconds,
  isPaused,
  isMuted,
  onTogglePause,
  onToggleMute,
  onRestartLevel,
  onOpenHelp,
}) => {
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <header data-lf="keep" className="w-full max-w-[640px] mx-auto mb-3 px-2 flex flex-col gap-2">
      {/* Top row: Brand & Action Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl" role="img" aria-label="cheese">
            🧀
          </span>
          <div>
            <h1 className="text-lg md:text-xl font-bold tracking-tight text-amber-400 font-cartoon leading-tight">
              倉鼠麻糬：起司迷宮 (Mochi's Cheese Maze)
            </h1>
            <div className="flex items-center gap-2 text-xs text-stone-400">
              <span>{levelTitle}</span>
              <span aria-hidden="true">·</span>
              <span>第 {levelNumber} / {totalLevels} 關</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              sounds.play('click');
              onToggleMute();
            }}
            aria-label={isMuted ? '開啟音效' : '靜音'}
            title={isMuted ? '開啟音效' : '靜音'}
            className="p-2 rounded-lg bg-stone-800/90 hover:bg-stone-700 text-stone-300 hover:text-white border border-stone-700/60 transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => {
              sounds.play('click');
              onTogglePause();
            }}
            aria-label={isPaused ? '繼續遊戲' : '暫停遊戲'}
            title={isPaused ? '繼續 (P / Esc)' : '暫停 (P / Esc)'}
            className="p-2 rounded-lg bg-stone-800/90 hover:bg-stone-700 text-stone-300 hover:text-white border border-stone-700/60 transition-colors"
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            onClick={() => {
              sounds.play('click');
              onRestartLevel();
            }}
            aria-label="重試本關"
            title="重新開始此關卡"
            className="p-2 rounded-lg bg-stone-800/90 hover:bg-stone-700 text-stone-300 hover:text-white border border-stone-700/60 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              sounds.play('click');
              onOpenHelp();
            }}
            aria-label="遊戲說明"
            title="玩法說明"
            className="p-2 rounded-lg bg-stone-800/90 hover:bg-stone-700 text-stone-300 hover:text-white border border-stone-700/60 transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Second row: Clean HUD Stat Bar */}
      <div className="flex items-center justify-between py-2 px-3.5 bg-stone-900/95 rounded-xl border border-amber-900/40 text-xs md:text-sm">
        {/* Cheese progress */}
        <div className="flex items-center gap-1.5 font-medium text-amber-400">
          <span className="text-base">🧀</span>
          <span className="text-stone-300">剩餘起司:</span>
          <span className="font-bold tabular-nums text-amber-300 font-cartoon text-sm md:text-base">
            {cheeseRemaining}
          </span>
          <span className="text-stone-500 text-xs">/ {totalCheese}</span>
        </div>

        {/* Lives */}
        <div className="flex items-center gap-1.5">
          <span className="text-stone-400 font-medium">生命:</span>
          <div className="flex items-center gap-0.5">
            {Array.from({ length: maxLives }).map((_, i) => (
              <span
                key={i}
                className={`text-base transition-transform duration-200 ${
                  i < lives ? 'scale-100 opacity-100' : 'scale-75 opacity-25 grayscale'
                }`}
              >
                ❤️
              </span>
            ))}
          </div>
        </div>

        {/* Score & Time */}
        <div className="flex items-center gap-3 text-stone-300 font-medium tabular-nums">
          <div className="flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-bold text-amber-300 font-cartoon">{score}</span>
          </div>
          <span className="text-stone-600">|</span>
          <div className="text-stone-400">{formatTime(timeSeconds)}</div>
        </div>
      </div>
    </header>
  );
};
