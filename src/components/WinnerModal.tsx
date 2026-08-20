import React, { useEffect, useState } from 'react';
import { CountryBallConfig } from '../types';
import { Trophy, FastForward, Award, Sparkles } from 'lucide-react';

interface WinnerModalProps {
  winner: CountryBallConfig | null;
  finishTime: number;
  levelNumber: number;
  onNextLevel: () => void;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
  winner,
  finishTime,
  levelNumber,
  onNextLevel,
}) => {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    setCountdown(3);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [winner]);

  if (!winner) return null;

  return (
    <div className="absolute inset-0 bg-[#4A4A40]/50 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in zoom-in-95 duration-300">
      <div className="bg-[#FAF8F5] border border-[#D9D6CC] rounded-[36px] p-6 md:p-8 max-w-md w-full shadow-2xl text-center flex flex-col items-center gap-4 relative overflow-hidden">
        {/* Soft natural ambient glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-[#DDBEA9]/40 rounded-full blur-3xl pointer-events-none" />

        {/* Level & Trophy Badge */}
        <div className="flex items-center gap-2 bg-[#E9E6DC] border border-[#D9D6CC] px-5 py-2 rounded-full text-[#6B705C] font-serif italic font-bold text-xs tracking-wider uppercase">
          <Trophy className="w-4 h-4 text-[#6B705C]" />
          STAGE {levelNumber.toString().padStart(3, '0')} CHAMPION
        </div>

        {/* Flag Avatar */}
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-white border-4 border-[#6B705C] flex items-center justify-center text-6xl shadow-xl shadow-[#6B705C]/15 animate-bounce">
            {winner.flagEmoji}
          </div>
          <div className="absolute -bottom-2 -right-2 bg-[#CB997E] text-white font-bold text-xs px-3 py-1 rounded-full flex items-center gap-1 shadow-md">
            <Award className="w-3.5 h-3.5 stroke-[2.5]" /> 1ST
          </div>
        </div>

        {/* Winner Country Name */}
        <div className="flex flex-col items-center">
          <h2 className="text-3xl md:text-4xl font-serif italic font-bold text-[#6B705C]">
            {winner.name}
          </h2>
          <span className="text-[#A5A58D] text-xs font-semibold flex items-center gap-1.5 mt-1">
            <Sparkles className="w-3.5 h-3.5 text-[#CB997E]" />
            {winner.trait} • {winner.population}
          </span>
          <span className="mt-2 text-[11px] font-bold text-[#6B705C] bg-white border border-[#E9E6DC] px-3 py-1 rounded-full flex items-center gap-1">
            ⚡ Round Champion Crowned!
          </span>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 w-full bg-white border border-[#E9E6DC] rounded-2xl p-4 text-left shadow-xs">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-[#A5A58D] uppercase tracking-wider">Winning Time</span>
            <span className="text-xl font-serif font-bold text-[#6B705C]">
              {finishTime.toFixed(2)}s
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-[#A5A58D] uppercase tracking-wider">Next Course</span>
            <span className="text-xl font-serif font-bold text-[#CB997E]">
              STAGE {(levelNumber + 1).toString().padStart(3, '0')}
            </span>
          </div>
        </div>

        {/* Automatic Progress Countdown */}
        <div className="w-full flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[#A5A58D]">
            <span>Next Race Starting Automatically...</span>
            <span className="text-[#6B705C] font-serif font-bold text-sm">{countdown}s</span>
          </div>
          <div className="w-full h-2 bg-[#E9E6DC] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#6B705C] transition-all duration-1000 ease-linear rounded-full"
              style={{ width: `${((3 - countdown) / 3) * 100}%` }}
            />
          </div>
        </div>

        {/* Next Stage Button */}
        <button
          onClick={onNextLevel}
          className="w-full mt-1 bg-[#6B705C] hover:bg-[#5A5A40] text-white font-serif italic font-bold py-3.5 px-6 rounded-full flex items-center justify-center gap-2 shadow-lg shadow-[#6B705C]/20 transition-all transform active:scale-98 cursor-pointer text-sm uppercase tracking-wider"
        >
          <FastForward className="w-4 h-4" /> Advance to Next Stage
        </button>
      </div>
    </div>
  );
};
