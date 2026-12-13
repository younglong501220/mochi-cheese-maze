import React from 'react';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';

interface MobileControlsProps {
  onDirection: (dx: number, dy: number) => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({ onDirection }) => {
  const handleTouch = (dx: number, dy: number) => (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    onDirection(dx, dy);
  };

  return (
    <div data-lf="controls" className="w-full max-w-[340px] mx-auto mt-2 select-none md:hidden">
      <div className="grid grid-cols-3 grid-rows-2 gap-2 w-[200px] max-w-full mx-auto">
        <div />
        <button
          type="button"
          onTouchStart={handleTouch(0, -1)}
          onMouseDown={handleTouch(0, -1)}
          aria-label="向上移動"
          className="h-12 bg-amber-600 active:bg-amber-500 active:scale-95 text-white font-bold rounded-xl flex items-center justify-center shadow-lg shadow-amber-950/40 border-t border-amber-400/40 transition-transform touch-none"
        >
          <ArrowUp className="w-6 h-6 stroke-[3]" />
        </button>
        <div />

        <button
          type="button"
          onTouchStart={handleTouch(-1, 0)}
          onMouseDown={handleTouch(-1, 0)}
          aria-label="向左移動"
          className="h-12 bg-amber-600 active:bg-amber-500 active:scale-95 text-white font-bold rounded-xl flex items-center justify-center shadow-lg shadow-amber-950/40 border-t border-amber-400/40 transition-transform touch-none"
        >
          <ArrowLeft className="w-6 h-6 stroke-[3]" />
        </button>

        <button
          type="button"
          onTouchStart={handleTouch(0, 1)}
          onMouseDown={handleTouch(0, 1)}
          aria-label="向下移動"
          className="h-12 bg-amber-600 active:bg-amber-500 active:scale-95 text-white font-bold rounded-xl flex items-center justify-center shadow-lg shadow-amber-950/40 border-t border-amber-400/40 transition-transform touch-none"
        >
          <ArrowDown className="w-6 h-6 stroke-[3]" />
        </button>

        <button
          type="button"
          onTouchStart={handleTouch(1, 0)}
          onMouseDown={handleTouch(1, 0)}
          aria-label="向右移動"
          className="h-12 bg-amber-600 active:bg-amber-500 active:scale-95 text-white font-bold rounded-xl flex items-center justify-center shadow-lg shadow-amber-950/40 border-t border-amber-400/40 transition-transform touch-none"
        >
          <ArrowRight className="w-6 h-6 stroke-[3]" />
        </button>
      </div>

      <div data-lf="hide" className="text-center text-[11px] text-stone-400 mt-2">
        觸控上方虛擬按鍵，或滑動畫面控制倉鼠麻糬
      </div>
    </div>
  );
};
