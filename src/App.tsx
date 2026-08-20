import { useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/GameEngine';
import { CameraMode, CountryBallConfig, GamePhase, LevelInfo, Marble3DState } from './types';
import { HUD } from './components/HUD';
import { WinnerModal } from './components/WinnerModal';
import { ControlsOverlay } from './components/ControlsOverlay';
import { sound } from './audio/soundEngine';
import { Trophy, Play, Sparkles } from 'lucide-react';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('INTRO');
  const [levelInfo, setLevelInfo] = useState<LevelInfo | null>(null);
  const [marbles, setMarbles] = useState<Marble3DState[]>([]);
  const [raceTime, setRaceTime] = useState<number>(0);
  const [countdownText, setCountdownText] = useState<string>('');
  const [winnerInfo, setWinnerInfo] = useState<{
    winner: CountryBallConfig;
    finishTime: number;
    level: number;
  } | null>(null);

  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1.0);
  const [cameraMode, setCameraMode] = useState<CameraMode>('BROADCAST');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [hasStartedAudio, setHasStartedAudio] = useState<boolean>(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const engine = new GameEngine(containerRef.current, {
      onPhaseChange: (newPhase) => {
        setPhase(newPhase);
        if (newPhase !== 'WINNER') {
          setWinnerInfo(null);
        }
      },
      onCountdownTick: (count) => {
        setCountdownText(count);
      },
      onLeaderboardUpdate: (updatedMarbles) => {
        setMarbles(updatedMarbles);
      },
      onWinnerDeclared: (winner, finishTime, level) => {
        setWinnerInfo({ winner, finishTime, level });
      },
      onLevelChange: (info) => {
        setLevelInfo(info);
      },
      onTimerTick: (time) => {
        setRaceTime(time);
      },
    });

    engineRef.current = engine;

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      engine.destroy();
    };
  }, []);

  const handleToggleMute = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
    setHasStartedAudio(true);
  };

  const handleTogglePause = () => {
    if (!engineRef.current) return;
    const nextPaused = !isPaused;
    engineRef.current.setPaused(nextPaused);
    setIsPaused(nextPaused);
  };

  const handleSetSpeed = (newSpeed: number) => {
    if (!engineRef.current) return;
    engineRef.current.setSpeed(newSpeed);
    setSpeed(newSpeed);
  };

  const handleSetCameraMode = (mode: CameraMode) => {
    if (!engineRef.current) return;
    engineRef.current.setCameraMode(mode);
    setCameraMode(mode);
  };

  const handleRestartLevel = () => {
    if (!engineRef.current) return;
    engineRef.current.restartCurrentLevel();
  };

  const handleSkipLevel = () => {
    if (!engineRef.current) return;
    engineRef.current.skipToNextLevel();
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // User click to enable Web Audio context if browser blocked autoplay
  const handleUserInteract = () => {
    if (!hasStartedAudio) {
      sound.init();
      setHasStartedAudio(true);
    }
  };

  return (
    <div
      id="game-viewport"
      onClick={handleUserInteract}
      className="relative w-screen h-screen bg-[#F2F0E9] flex items-center justify-center overflow-hidden select-none font-sans"
    >
      {/* 16:9 Aspect Ratio Frame Container */}
      <div className="relative w-full h-full max-w-[1920px] max-h-[1080px] aspect-video bg-[#FAF8F5] shadow-2xl border border-[#D9D6CC] overflow-hidden flex items-center justify-center">
        {/* Three.js Canvas Container */}
        <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Live Broadcast HUD Overlay */}
        <HUD
          levelInfo={levelInfo}
          marbles={marbles}
          raceTime={raceTime}
          countdownText={countdownText}
          isPaused={isPaused}
        />

        {/* Interactive Controls Overlay */}
        <ControlsOverlay
          isMuted={isMuted}
          isPaused={isPaused}
          speed={speed}
          cameraMode={cameraMode}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onSetSpeed={handleSetSpeed}
          onSetCameraMode={handleSetCameraMode}
          onRestartLevel={handleRestartLevel}
          onSkipLevel={handleSkipLevel}
          onToggleFullscreen={handleToggleFullscreen}
          isFullscreen={isFullscreen}
        />

        {/* Winner Celebration Modal */}
        {phase === 'WINNER' && winnerInfo && (
          <WinnerModal
            winner={winnerInfo.winner}
            finishTime={winnerInfo.finishTime}
            levelNumber={winnerInfo.level}
            onNextLevel={handleSkipLevel}
          />
        )}

        {/* All Eliminated Banner */}
        {phase === 'ALL_ELIMINATED' && (
          <div className="absolute inset-0 bg-[#4A4A40]/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in">
            <div className="bg-[#FAF8F5] border border-[#D9D6CC] rounded-[32px] p-8 max-w-md w-full text-center shadow-2xl flex flex-col items-center gap-3">
              <span className="text-4xl animate-bounce">🍂</span>
              <h2 className="text-2xl font-serif italic font-bold text-[#CB997E]">
                All Competitors Out
              </h2>
              <p className="text-[#A5A58D] text-xs font-semibold">
                The course was too steep! Regenerating and starting fresh...
              </p>
              <div className="w-full h-1.5 bg-[#E9E6DC] rounded-full overflow-hidden mt-2">
                <div className="h-full bg-[#CB997E] animate-pulse w-full rounded-full" />
              </div>
            </div>
          </div>
        )}

        {/* Intro Broadcast Title Graphic */}
        {phase === 'INTRO' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-40 pointer-events-none animate-in fade-in zoom-in-95 duration-500">
            <div className="bg-[#FAF8F5]/95 border border-[#D9D6CC] p-8 md:p-10 rounded-[36px] shadow-2xl shadow-[#4A4A40]/10 text-center flex flex-col items-center gap-3.5 backdrop-blur-md max-w-xl">
              <div className="flex items-center gap-2 bg-[#E9E6DC] border border-[#D9D6CC] px-4 py-1.5 rounded-full text-[#6B705C] font-bold text-xs tracking-widest uppercase">
                <Sparkles className="w-3.5 h-3.5 text-[#CB997E]" />
                PHYSICS 3D MARBLE TOURNAMENT
              </div>
              <h1 className="text-4xl md:text-5xl font-serif italic font-bold text-[#6B705C] tracking-tight leading-tight">
                Countryballs Marble Race
              </h1>
              <p className="text-[#CB997E] font-serif font-bold text-sm tracking-widest uppercase">
                ★ Infinite Championship ★
              </p>
              <div className="flex items-center gap-2 text-xs font-medium text-[#4A4A40] mt-1 bg-white px-5 py-2 rounded-full border border-[#E9E6DC] shadow-xs">
                <Play className="w-3.5 h-3.5 text-[#6B705C] fill-[#6B705C]" />
                STAGE {levelInfo?.levelNumber || 1} • AUTOMATIC BROADCAST
              </div>
            </div>
          </div>
        )}

        {/* Bottom Click-To-Unmute Hint if not started */}
        {!hasStartedAudio && (
          <div
            onClick={handleToggleMute}
            className="absolute bottom-16 right-4 z-40 bg-[#6B705C] hover:bg-[#5A5A40] text-white font-serif italic font-bold text-xs px-4 py-2 rounded-full shadow-xl flex items-center gap-2 cursor-pointer animate-pulse"
          >
            <Trophy className="w-3.5 h-3.5 text-white" /> Click for Sound & Commentary
          </div>
        )}
      </div>
    </div>
  );
}
