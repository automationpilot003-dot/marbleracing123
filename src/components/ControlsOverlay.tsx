import React, { useState } from 'react';
import { CameraMode } from '../types';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  Maximize,
  Minimize,
  RotateCcw,
  FastForward,
  Camera,
  Info,
  X,
} from 'lucide-react';
import { COUNTRIES } from '../constants/countries';

interface ControlsOverlayProps {
  isMuted: boolean;
  isPaused: boolean;
  speed: number;
  cameraMode: CameraMode;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onSetSpeed: (speed: number) => void;
  onSetCameraMode: (mode: CameraMode) => void;
  onRestartLevel: () => void;
  onSkipLevel: () => void;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
}

export const ControlsOverlay: React.FC<ControlsOverlayProps> = ({
  isMuted,
  isPaused,
  speed,
  cameraMode,
  onToggleMute,
  onTogglePause,
  onSetSpeed,
  onSetCameraMode,
  onRestartLevel,
  onSkipLevel,
  onToggleFullscreen,
  isFullscreen,
}) => {
  const [showRoster, setShowRoster] = useState(false);
  const [showCameraMenu, setShowCameraMenu] = useState(false);

  return (
    <>
      {/* Top Floating Control Bar */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 bg-[#FAF8F5]/95 backdrop-blur-md border border-[#D9D6CC] rounded-[24px] p-1.5 shadow-lg shadow-[#4A4A40]/5">
        {/* Speed Multipliers */}
        <div className="flex items-center bg-[#E9E6DC] rounded-2xl p-0.5 border border-[#D9D6CC]">
          {[1.0, 1.5, 2.0].map((s) => (
            <button
              key={s}
              onClick={() => onSetSpeed(s)}
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                speed === s
                  ? 'bg-[#6B705C] text-white shadow-xs'
                  : 'text-[#A5A58D] hover:text-[#6B705C]'
              }`}
              title={`Simulation Speed ${s}x`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Camera Selector */}
        <div className="relative">
          <button
            onClick={() => setShowCameraMenu(!showCameraMenu)}
            className={`p-2 rounded-2xl border transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold ${
              showCameraMenu
                ? 'bg-[#6B705C] text-white border-[#5A5A40]'
                : 'bg-white text-[#4A4A40] border-[#D9D6CC] hover:bg-[#E9E6DC] hover:text-[#6B705C]'
            }`}
            title="Switch Camera View"
          >
            <Camera className="w-4 h-4" />
            <span className="hidden sm:inline font-serif italic text-xs">
              {cameraMode === 'BROADCAST' ? 'TV Cam' : cameraMode}
            </span>
          </button>

          {showCameraMenu && (
            <div className="absolute right-0 top-full mt-2 w-44 bg-[#FAF8F5] border border-[#D9D6CC] rounded-[24px] p-2 shadow-2xl flex flex-col gap-1 z-50 animate-in fade-in slide-in-from-top-2">
              <span className="text-[10px] uppercase font-bold text-[#A5A58D] tracking-widest px-2.5 py-1">
                Camera Angle
              </span>
              {[
                { id: 'BROADCAST', label: 'TV Broadcast' },
                { id: 'CHASE_LEAD', label: 'Leader Chase' },
                { id: 'TOP_DOWN', label: 'Bird\'s Eye' },
                { id: 'ORBIT', label: 'Orbit Cam' },
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    onSetCameraMode(c.id as CameraMode);
                    setShowCameraMenu(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    cameraMode === c.id
                      ? 'bg-[#6B705C] text-white font-bold'
                      : 'text-[#4A4A40] hover:bg-[#E9E6DC]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Pause / Resume */}
        <button
          onClick={onTogglePause}
          className={`p-2 rounded-2xl border transition-all cursor-pointer ${
            isPaused
              ? 'bg-[#CB997E] text-white border-[#B58263] animate-pulse'
              : 'bg-white text-[#4A4A40] border-[#D9D6CC] hover:bg-[#E9E6DC] hover:text-[#6B705C]'
          }`}
          title={isPaused ? 'Resume Race' : 'Pause Race'}
        >
          {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </button>

        {/* Mute / Unmute */}
        <button
          onClick={onToggleMute}
          className={`p-2 rounded-2xl border transition-all cursor-pointer ${
            isMuted
              ? 'bg-[#DDBEA9] text-[#4A4A40] border-[#CB997E]'
              : 'bg-white text-[#4A4A40] border-[#D9D6CC] hover:bg-[#E9E6DC] hover:text-[#6B705C]'
          }`}
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {/* Restart Course */}
        <button
          onClick={onRestartLevel}
          className="p-2 rounded-2xl bg-white text-[#4A4A40] border border-[#D9D6CC] hover:bg-[#E9E6DC] hover:text-[#6B705C] transition-all cursor-pointer"
          title="Restart Current Course"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Skip Level */}
        <button
          onClick={onSkipLevel}
          className="p-2 rounded-2xl bg-white text-[#4A4A40] border border-[#D9D6CC] hover:bg-[#E9E6DC] hover:text-[#6B705C] transition-all cursor-pointer"
          title="Generate Next Course"
        >
          <FastForward className="w-4 h-4" />
        </button>

        {/* Competitor Roster Drawer Button */}
        <button
          onClick={() => setShowRoster(true)}
          className="p-2 rounded-2xl bg-white text-[#4A4A40] border border-[#D9D6CC] hover:bg-[#E9E6DC] hover:text-[#6B705C] transition-all cursor-pointer"
          title="View 15 Countryball Competitors Roster"
        >
          <Info className="w-4 h-4" />
        </button>

        {/* Fullscreen */}
        <button
          onClick={onToggleFullscreen}
          className="p-2 rounded-2xl bg-white text-[#4A4A40] border border-[#D9D6CC] hover:bg-[#E9E6DC] hover:text-[#6B705C] transition-all cursor-pointer"
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
        >
          {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
        </button>
      </div>

      {/* Paused Banner Overlay */}
      {isPaused && (
        <div className="absolute inset-0 bg-[#4A4A40]/40 backdrop-blur-sm flex items-center justify-center z-40 pointer-events-none">
          <div className="bg-[#FAF8F5] border border-[#D9D6CC] px-8 py-6 rounded-[32px] shadow-2xl flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#CB997E] flex items-center justify-center text-white">
              <Pause className="w-6 h-6" />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-serif italic font-bold text-[#6B705C]">
                Race Paused
              </span>
              <span className="text-xs font-semibold text-[#A5A58D]">Press play to continue the championship</span>
            </div>
          </div>
        </div>
      )}

      {/* 15 Countryball Competitor Roster Modal */}
      {showRoster && (
        <div className="absolute inset-0 bg-[#4A4A40]/50 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in">
          <div className="bg-[#FAF8F5] border border-[#D9D6CC] rounded-[32px] p-6 md:p-8 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-[#E9E6DC]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#6B705C] flex items-center justify-center text-xl text-white">
                  🌍
                </div>
                <div>
                  <h3 className="text-xl font-serif italic font-bold text-[#6B705C]">
                    15 World Competitor Countryballs
                  </h3>
                  <p className="text-xs text-[#A5A58D] font-medium">
                    World's 15 Most Populous Nations in Infinite Championship
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowRoster(false)}
                className="p-2.5 rounded-2xl bg-[#E9E6DC] hover:bg-[#D9D6CC] text-[#4A4A40] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mt-4 overflow-y-auto pr-1 custom-scrollbar">
              {COUNTRIES.map((c) => (
                <div
                  key={c.id}
                  className="bg-white border border-[#E9E6DC] rounded-[20px] p-3 flex items-center gap-3 hover:border-[#6B705C]/50 transition-all shadow-xs"
                >
                  <div className="text-3xl filter drop-shadow-xs">{c.flagEmoji}</div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-xs text-[#4A4A40] truncate">
                      {c.name}
                    </span>
                    <span className="text-[11px] font-serif italic font-semibold text-[#6B705C] truncate">
                      {c.trait}
                    </span>
                    <span className="text-[10px] text-[#A5A58D]">
                      Pop: {c.population}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
