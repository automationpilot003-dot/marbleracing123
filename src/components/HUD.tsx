import React from 'react';
import { COUNTRIES } from '../constants/countries';
import { CountryBallConfig, LevelInfo, Marble3DState } from '../types';
import { Trophy, Clock, Flag, Zap, Skull, CheckCircle2 } from 'lucide-react';

interface HUDProps {
  levelInfo: LevelInfo | null;
  marbles: Marble3DState[];
  raceTime: number;
  countdownText: string;
  isPaused: boolean;
}

export const HUD: React.FC<HUDProps> = ({
  levelInfo,
  marbles,
  raceTime,
  countdownText,
}) => {
  const countriesMap = React.useMemo(() => {
    const map = new Map<string, CountryBallConfig>();
    COUNTRIES.forEach((c) => map.set(c.id, c));
    return map;
  }, []);

  const sortedMarbles = React.useMemo(() => {
    return [...marbles].sort((a, b) => a.rank - b.rank);
  }, [marbles]);

  const activeCount = React.useMemo(() => {
    return marbles.filter((m) => !m.isEliminated).length;
  }, [marbles]);

  const qualifiedMarbles = React.useMemo(() => {
    return marbles.filter((m) => m.isFinished).sort((a, b) => (a.finishTime || 0) - (b.finishTime || 0));
  }, [marbles]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds * 100) % 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 select-none overflow-hidden font-sans">
      {/* 1. TOP HEADER & BROADCAST TITLE */}
      <div className="w-full flex items-start justify-between gap-3">
        {/* Left: Broadcast Logo & Level Badge */}
        <div className="flex flex-col gap-1">
          <div className="bg-[#FAF8F5]/95 backdrop-blur-md border border-[#D9D6CC] rounded-[24px] px-4 py-2.5 shadow-md shadow-[#4A4A40]/5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#6B705C] flex items-center justify-center shadow-md shadow-[#6B705C]/20">
              <Trophy className="w-5 h-5 text-white stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif italic font-bold tracking-normal text-sm text-[#6B705C]">
                  Countryballs Marble Race
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#CB997E] text-white font-bold tracking-wider uppercase">
                  LIVE
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4A4A40] tracking-wide mt-0.5">
                <span className="font-serif font-bold text-[#6B705C]">STAGE {levelInfo?.levelNumber.toString().padStart(3, '0')}</span>
                <span className="text-[#A5A58D]">•</span>
                <span className="text-[#A5A58D] font-medium italic">
                  {levelInfo?.name || 'Rolling Track'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Center: Live Timer & Theme */}
        <div className="bg-[#FAF8F5]/95 backdrop-blur-md border border-[#D9D6CC] rounded-[24px] px-5 py-2.5 shadow-md shadow-[#4A4A40]/5 flex items-center gap-4">
          <div className="flex items-center gap-2 text-[#6B705C]">
            <Clock className="w-4 h-4 text-[#6B705C]" />
            <span className="font-serif font-bold text-base tracking-wide text-[#6B705C]">
              {formatTime(raceTime)}
            </span>
          </div>
          <div className="h-4 w-px bg-[#D9D6CC]" />
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-[#CB997E]" />
            <span className="text-xs font-bold text-[#4A4A40]">
              {activeCount} / 15 ACTIVE
            </span>
          </div>
        </div>

        {/* Right: Theme Subtitle Badge */}
        <div className="bg-[#FAF8F5]/95 backdrop-blur-md border border-[#D9D6CC] rounded-[24px] px-4 py-2.5 shadow-md shadow-[#4A4A40]/5 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-xl bg-[#D9D6CC] flex items-center justify-center text-[#6B705C]">
            <Flag className="w-3.5 h-3.5" />
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase font-bold text-[#A5A58D] tracking-wider">Atmosphere</div>
            <div className="text-xs font-serif font-bold text-[#6B705C] italic">{levelInfo?.theme.name}</div>
          </div>
        </div>
      </div>

      {/* 2. MIDDLE AREA: LEFT TV LEADERBOARD & COUNTDOWN OVERLAY */}
      <div className="flex-1 flex items-center justify-between my-2 relative">
        {/* Left Side TV Leaderboard */}
        <div className="w-64 bg-[#FAF8F5]/95 backdrop-blur-md border border-[#D9D6CC] rounded-[28px] p-3 shadow-xl shadow-[#4A4A40]/5 flex flex-col gap-1.5 max-h-[72vh] overflow-hidden">
          <div className="flex items-center justify-between px-2 py-1 border-b border-[#E9E6DC] mb-1">
            <span className="text-xs font-serif font-bold italic text-[#6B705C]">
              Race Standings
            </span>
            <span className="text-[10px] text-[#A5A58D] font-bold uppercase tracking-widest">15 Contenders</span>
          </div>

          <div className="flex flex-col gap-1 overflow-y-auto pr-0.5 custom-scrollbar">
            {sortedMarbles.map((m) => {
              const country = countriesMap.get(m.id);
              if (!country) return null;

              const isLeader = m.rank === 1 && !m.isEliminated;
              const isTop3 = m.rank <= 3 && !m.isEliminated;

              return (
                <div
                  key={m.id}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl transition-all duration-300 ${
                    m.isEliminated
                      ? 'bg-[#E9E6DC]/40 opacity-40 border border-transparent'
                      : isLeader
                      ? 'bg-[#DDBEA9]/40 border border-[#CB997E]/70 shadow-sm'
                      : isTop3
                      ? 'bg-white border border-[#E9E6DC] shadow-xs'
                      : 'bg-white/70 border border-[#E9E6DC]/60'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-serif font-bold w-4 text-center ${
                        m.rank === 1
                          ? 'text-[#6B705C]'
                          : m.rank === 2
                          ? 'text-[#A5A58D]'
                          : m.rank === 3
                          ? 'text-[#CB997E]'
                          : 'text-[#B7B7A4]'
                      }`}
                    >
                      {m.rank}
                    </span>
                    <span className="text-base leading-none filter drop-shadow-xs">
                      {country.flagEmoji}
                    </span>
                    <span
                      className={`text-xs truncate max-w-[90px] ${
                        m.isEliminated
                          ? 'line-through text-[#A5A58D]'
                          : isLeader
                          ? 'font-bold text-[#6B705C]'
                          : 'font-semibold text-[#4A4A40]'
                      }`}
                    >
                      {country.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {m.isFinished ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#6B705C] text-white">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        FIN
                      </span>
                    ) : m.isEliminated ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#DDBEA9] text-[#4A4A40]">
                        <Skull className="w-2.5 h-2.5" />
                        OUT
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-[#A5A58D]">
                        {Math.round(m.progress * 100)}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center Countdown Alert Display */}
        {countdownText && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="animate-bounce flex flex-col items-center">
              <span
                className={`font-serif italic font-black text-8xl md:text-9xl drop-shadow-[0_4px_24px_rgba(107,112,92,0.35)] tracking-normal ${
                  countdownText === 'GO!'
                    ? 'text-[#6B705C]'
                    : 'text-[#CB997E]'
                }`}
              >
                {countdownText}
              </span>
              <span className="text-base font-serif italic text-[#4A4A40] tracking-wider uppercase bg-[#FAF8F5]/95 px-8 py-2 rounded-full border border-[#D9D6CC] shadow-xl mt-2">
                {countdownText === 'GO!' ? 'Race Underway' : 'Prepare for Start'}
              </span>
            </div>
          </div>
        )}

        {/* Right Side Qualified Finishers Panel */}
        {qualifiedMarbles.length > 0 && (
          <div className="w-52 bg-[#FAF8F5]/95 backdrop-blur-md border border-[#D9D6CC] rounded-[28px] p-3.5 shadow-xl shadow-[#4A4A40]/5 flex flex-col gap-2">
            <div className="flex items-center gap-2 px-1 py-0.5 border-b border-[#E9E6DC]">
              <Trophy className="w-4 h-4 text-[#6B705C]" />
              <span className="text-xs font-serif font-bold italic text-[#6B705C]">
                Qualified Podium
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              {qualifiedMarbles.map((m, idx) => {
                const country = countriesMap.get(m.id);
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white border border-[#E9E6DC] text-xs shadow-xs"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-serif font-bold text-[#6B705C]">#{idx + 1}</span>
                      <span>{country?.flagEmoji}</span>
                      <span className="font-semibold text-[#4A4A40] truncate max-w-[75px]">
                        {country?.shortName}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-bold text-[#6B705C]">
                      {m.finishTime ? `${m.finishTime.toFixed(1)}s` : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. BOTTOM TRACK PROGRESS BAR */}
      <div className="w-full bg-[#FAF8F5]/95 backdrop-blur-md border border-[#D9D6CC] rounded-[28px] p-3 shadow-xl shadow-[#4A4A40]/5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[10px] font-bold text-[#A5A58D] px-2 uppercase tracking-widest">
          <span className="flex items-center gap-1.5 text-[#6B705C]">
            <Flag className="w-3.5 h-3.5 text-[#6B705C]" /> START
          </span>
          <span className="text-[#A5A58D] font-serif italic text-xs capitalize">Course Navigation</span>
          <span className="flex items-center gap-1.5 text-[#CB997E]">
            <Trophy className="w-3.5 h-3.5 text-[#CB997E]" /> FINISH LINE
          </span>
        </div>

        {/* Progress Track Bar */}
        <div className="w-full h-8 bg-[#E9E6DC] rounded-2xl border border-[#D9D6CC] relative overflow-hidden flex items-center px-1 shadow-inner">
          {/* Subtle checkered finish zone marker at 95%-100% */}
          <div className="absolute right-0 top-0 bottom-0 w-10 bg-[#DDBEA9]/60 border-l border-[#CB997E]/70" />

          {/* Marbles dots */}
          {marbles.map((m) => {
            if (m.isEliminated) return null;
            const country = countriesMap.get(m.id);
            if (!country) return null;

            const isLeader = m.rank === 1;
            const leftPercent = Math.min(Math.max(m.progress * 96, 1), 96);

            return (
              <div
                key={m.id}
                style={{ left: `${leftPercent}%` }}
                className={`absolute transition-all duration-150 transform -translate-x-1/2 flex flex-col items-center z-10 ${
                  isLeader ? 'z-20 scale-125' : ''
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs shadow-md ${
                    isLeader
                      ? 'border-2 border-[#6B705C] ring-2 ring-[#CB997E] bg-white'
                      : 'border border-[#D9D6CC] bg-white'
                  }`}
                  title={`${country.name} (${Math.round(m.progress * 100)}%)`}
                >
                  <span className="leading-none text-[11px]">{country.flagEmoji}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
