import React from 'react';
import { LEVELS } from '../game/levels';
import { Check, Lock } from 'lucide-react';
import { sounds } from '../utils/audio';

interface LevelSelectorProps {
  currentLevelIndex: number;
  highestLevelUnlocked: number;
  onSelectLevel: (index: number) => void;
}

export const LevelSelector: React.FC<LevelSelectorProps> = ({
  currentLevelIndex,
  highestLevelUnlocked,
  onSelectLevel,
}) => {
  return (
    <div className="w-full max-w-[640px] mx-auto mt-4 px-2">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs uppercase tracking-wider font-semibold text-stone-400">
          關卡選擇
        </h2>
        <span className="text-xs text-stone-500">
          已解鎖 {Math.min(highestLevelUnlocked + 1, LEVELS.length)} / {LEVELS.length} 關
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {LEVELS.map((lvl, idx) => {
          const isUnlocked = idx <= highestLevelUnlocked;
          const isCurrent = idx === currentLevelIndex;
          const isCompleted = idx < highestLevelUnlocked;

          return (
            <button
              key={lvl.id}
              disabled={!isUnlocked}
              onClick={() => {
                if (isUnlocked && !isCurrent) {
                  sounds.play('click');
                  onSelectLevel(idx);
                }
              }}
              className={`p-2.5 rounded-xl border text-left transition-all relative overflow-hidden flex flex-col justify-between ${
                isCurrent
                  ? 'bg-amber-950/60 border-amber-500 shadow-md shadow-amber-950/40 text-amber-200'
                  : isUnlocked
                  ? 'bg-stone-900/80 border-stone-800 hover:border-stone-700 text-stone-300 hover:bg-stone-800/80 cursor-pointer'
                  : 'bg-stone-950/50 border-stone-900 text-stone-600 cursor-not-allowed opacity-60'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold font-cartoon">
                  第 {lvl.id} 關
                </span>
                {isCompleted ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : !isUnlocked ? (
                  <Lock className="w-3.5 h-3.5 text-stone-600" />
                ) : (
                  <span className="text-[10px] text-amber-400 font-medium">進行中</span>
                )}
              </div>

              <div className="text-[11px] font-medium truncate text-stone-300">
                {lvl.subtitle}
              </div>

              <div className="mt-1 flex items-center gap-1 text-[10px] text-stone-500">
                <span>{lvl.toms.length} 台掃地機器人 🤖</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
