import React from 'react';
import { GameStatus } from '../types';
import { Play, RotateCcw, Trophy, Award, ShieldAlert, CheckCircle, ChevronRight, X } from 'lucide-react';
import { sounds } from '../utils/audio';

interface ModalsProps {
  status: GameStatus;
  currentLevelIndex: number;
  totalLevels: number;
  levelTitle: string;
  score: number;
  timeSeconds: number;
  lives: number;
  showHelp: boolean;
  onCloseHelp: () => void;
  onStartGame: () => void;
  onResumeGame: () => void;
  onNextLevel: () => void;
  onRestartGame: () => void;
  onRetryLevel: () => void;
}

export const Modals: React.FC<ModalsProps> = ({
  status,
  currentLevelIndex,
  totalLevels,
  levelTitle,
  score,
  timeSeconds,
  lives,
  showHelp,
  onCloseHelp,
  onStartGame,
  onResumeGame,
  onNextLevel,
  onRestartGame,
  onRetryLevel,
}) => {
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins} 分 ${s} 秒`;
  };

  // Help Modal
  if (showHelp) {
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
        <div className="bg-stone-900 border-2 border-amber-600/70 rounded-2xl max-w-md w-full p-6 text-stone-200 shadow-2xl relative">
          <button
            onClick={() => {
              sounds.play('click');
              onCloseHelp();
            }}
            className="absolute top-4 right-4 p-1 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-4 text-amber-400 font-bold font-cartoon text-xl">
            <span>🧀</span>
            <span>遊戲玩法秘笈</span>
          </div>

          <div className="space-y-3.5 text-sm">
            <div className="flex items-start gap-2.5">
              <span className="text-lg">👀</span>
              <div>
                <strong className="text-amber-300">視野偵測系統：</strong>
                <p className="text-stone-400 mt-0.5">
                  掃地機器人前方的黃色光錐是感測範圍。利用迷宮牆壁當掩蔽，機器人感測器無法穿透牆壁！
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="text-lg">⚠️</span>
              <div>
                <strong className="text-amber-300">警報與追逐：</strong>
                <p className="text-stone-400 mt-0.5">
                  一旦被發現，機器人頭頂會冒出「!」並轉為加速追趕模式。迅速轉過轉角或拉開距離可擺脫追捕。
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="text-lg">🧀</span>
              <div>
                <strong className="text-amber-300">起司與逃生洞：</strong>
                <p className="text-stone-400 mt-0.5">
                  收集場上所有美味起司！吃完後倉鼠逃生洞口會點亮綠色「EXIT」信號，跑進去即可通關！
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="text-lg">🎮</span>
              <div>
                <strong className="text-amber-300">靈敏轉彎操控：</strong>
                <p className="text-stone-400 mt-0.5">
                  支援鍵盤 <kbd className="px-1.5 py-0.5 bg-stone-800 rounded text-amber-200 font-mono text-xs">WASD</kbd> / 方向鍵，在路口提前按下轉彎會自動切入通道，不卡牆！
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              sounds.play('click');
              onCloseHelp();
            }}
            className="w-full mt-6 py-2.5 bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-white font-bold rounded-xl transition-all shadow-md font-cartoon"
          >
            知道了，開始挑戰！
          </button>
        </div>
      </div>
    );
  }

  // Title / Start Overlay
  if (status === 'START') {
    return (
      <div className="absolute inset-0 bg-stone-950/85 backdrop-blur-xs flex items-center justify-center p-4 z-40 rounded-xl">
        <div className="text-center max-w-sm w-full bg-stone-900/90 border-2 border-amber-600/80 p-6 rounded-2xl shadow-2xl">
          <div className="text-4xl mb-2 animate-bounce">🧀 🐭 🐱</div>
          <h2 className="text-2xl font-black text-amber-400 font-cartoon tracking-wide mb-1">
            Mochi's Maze
          </h2>
          <p className="text-sm font-semibold text-stone-300 mb-4">
            起司迷宮大逃亡 · Cheese Maze
          </p>

          <div className="text-xs text-stone-300 space-y-1.5 bg-stone-800/80 p-3 rounded-xl border border-stone-700 mb-5 text-left">
            <p>🔹 <b>鍵盤：</b> WASD 或 方向鍵移動</p>
            <p>🔹 <b>手機：</b> 點擊虛擬箭頭或滑動操控</p>
            <p>🔹 <b>任務：</b> 避開掃地機器人視線，吃光起司並鑽入逃生洞</p>
          </div>

          <button
            onClick={() => {
              sounds.play('click');
              onStartGame();
            }}
            className="w-full py-3 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 active:scale-98 text-white font-black text-lg rounded-xl shadow-lg shadow-amber-950/50 transition-all font-cartoon flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            開始遊戲 (Space / 點擊)
          </button>
        </div>
      </div>
    );
  }

  // Paused Overlay
  if (status === 'PAUSED') {
    return (
      <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-40 rounded-xl">
        <div className="text-center max-w-xs w-full bg-stone-900 border border-stone-700 p-6 rounded-2xl shadow-2xl">
          <h3 className="text-xl font-bold text-amber-400 font-cartoon mb-2">遊戲暫停中</h3>
          <p className="text-xs text-stone-400 mb-5">倉鼠麻糬正在木板夾層中喘口氣...</p>

          <div className="space-y-2">
            <button
              onClick={() => {
                sounds.play('click');
                onResumeGame();
              }}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl transition-all font-cartoon flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              繼續遊戲
            </button>

            <button
              onClick={() => {
                sounds.play('click');
                onRetryLevel();
              }}
              className="w-full py-2 bg-stone-800 hover:bg-stone-700 text-stone-300 font-medium rounded-xl transition-all text-xs flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重試此關卡
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Level Cleared Overlay
  if (status === 'LEVEL_CLEARED') {
    const isFinalLevel = currentLevelIndex + 1 >= totalLevels;
    return (
      <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-40 rounded-xl animate-in zoom-in-95">
        <div className="text-center max-w-sm w-full bg-stone-900 border-2 border-green-500/80 p-6 rounded-2xl shadow-2xl">
          <div className="text-4xl mb-2">🎉 🧀 ✨</div>
          <h3 className="text-2xl font-black text-green-400 font-cartoon mb-1">
            {levelTitle} 通關成功！
          </h3>
          <p className="text-xs text-stone-400 mb-4">
            倉鼠麻糬帶著滿滿的起司順利溜回倉鼠窩！
          </p>

          <div className="bg-stone-800/80 p-3 rounded-xl border border-stone-700 mb-5 text-sm space-y-1">
            <div className="flex justify-between text-stone-300">
              <span>累積得分</span>
              <span className="font-bold text-amber-400 font-cartoon">{score} 分</span>
            </div>
            <div className="flex justify-between text-stone-300">
              <span>通關耗時</span>
              <span className="font-medium text-stone-200">{formatTime(timeSeconds)}</span>
            </div>
          </div>

          <button
            onClick={() => {
              sounds.play('click');
              if (isFinalLevel) {
                onNextLevel();
              } else {
                onNextLevel();
              }
            }}
            className="w-full py-3 bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-500 hover:to-emerald-400 text-white font-bold rounded-xl shadow-lg transition-all font-cartoon flex items-center justify-center gap-2 cursor-pointer"
          >
            {isFinalLevel ? '領取終極大獎！' : '進入下一關'}
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // Victory Overlay (Game Completed!)
  if (status === 'VICTORY') {
    return (
      <div className="absolute inset-0 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 z-40 rounded-xl animate-in zoom-in-95">
        <div className="text-center max-w-sm w-full bg-stone-900 border-2 border-amber-500 p-6 rounded-2xl shadow-2xl">
          <div className="text-5xl mb-2 animate-bounce">🏆 🧀 👑</div>
          <h2 className="text-2xl font-black text-amber-400 font-cartoon mb-1">
            恭喜！起司大師！
          </h2>
          <p className="text-xs text-stone-300 mb-4">
            你成功突破了掃地機器人的所有巡防防線，盡情享受起司盛宴吧！
          </p>

          <div className="bg-stone-800/90 p-4 rounded-xl border border-stone-700 mb-5 text-sm space-y-2">
            <div className="flex justify-between items-center text-stone-300">
              <span>最終總得分</span>
              <span className="text-xl font-black text-amber-400 font-cartoon">{score}</span>
            </div>
            <div className="flex justify-between items-center text-stone-300">
              <span>總耗時</span>
              <span className="font-semibold text-stone-200">{formatTime(timeSeconds)}</span>
            </div>
            <div className="flex justify-between items-center text-stone-300">
              <span>剩餘愛心</span>
              <span className="text-base">{'❤️'.repeat(lives)}</span>
            </div>
          </div>

          <button
            onClick={() => {
              sounds.play('click');
              onRestartGame();
            }}
            className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl shadow-lg transition-all font-cartoon flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            再玩一次！
          </button>
        </div>
      </div>
    );
  }

  // Game Over Overlay
  if (status === 'GAME_OVER') {
    return (
      <div className="absolute inset-0 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 z-40 rounded-xl animate-in zoom-in-95">
        <div className="text-center max-w-sm w-full bg-stone-900 border-2 border-red-600/80 p-6 rounded-2xl shadow-2xl">
          <div className="text-4xl mb-2">😿 🐾 ❌</div>
          <h3 className="text-2xl font-black text-red-500 font-cartoon mb-1">
            倉鼠麻糬被抓住了！
          </h3>
          <p className="text-xs text-stone-400 mb-4">
            掃地機器人把起司通通吸走了...
          </p>

          <div className="bg-stone-800/90 p-3.5 rounded-xl border border-stone-700 mb-5 text-sm">
            <div className="flex justify-between text-stone-300">
              <span>本輪最終得分</span>
              <span className="font-bold text-amber-400 font-cartoon">{score} 分</span>
            </div>
          </div>

          <button
            onClick={() => {
              sounds.play('click');
              onRestartGame();
            }}
            className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl shadow-lg transition-all font-cartoon flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            重新開始遊戲
          </button>
        </div>
      </div>
    );
  }

  return null;
};
