import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SongSection, formatTime } from '../engine/syncEngine';

interface PlaybackDockProps {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isFullscreen: boolean;
  isDark: boolean;
  isUserScrolling: boolean;
  activeSection: SongSection | null;
  sections: SongSection[];
  onTogglePlay: () => void;
  onReplay: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

export function PlaybackDock({
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isFullscreen,
  isDark,
  isUserScrolling,
  activeSection,
  sections,
  onTogglePlay,
  onReplay,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleFullscreen,
}: PlaybackDockProps) {
  const pct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  const surfaceCls = isDark
    ? 'bg-[#11142b]/82 border-[rgba(246,241,228,0.18)] text-[#f6f1e4]'
    : 'bg-[#f7f4ee]/88 border-[rgba(22,22,29,0.14)] text-[#16161d]';
  const mutedCls = isDark ? 'text-[rgba(246,241,228,0.68)]' : 'text-[rgba(22,22,29,0.64)]';
  const trackBg = isDark ? 'bg-[rgba(246,241,228,0.2)]' : 'bg-[rgba(22,22,29,0.16)]';
  const btnHover = isDark ? 'hover:bg-[rgba(246,241,228,0.12)]' : 'hover:bg-[rgba(22,22,29,0.08)]';
  const playBtnCls = isDark
    ? 'bg-[#f6f1e4] text-[#16161d] hover:bg-white'
    : 'bg-[#16161d] text-[#f7f4ee] hover:bg-[#2b2b38]';

  return (
    <div
      className="fixed left-0 right-0 bottom-0 z-50 px-4 pb-4 pt-2 sm:px-6 pointer-events-none"
      role="region"
      aria-label="Audio playback controls"
    >
      <div
        className={`pointer-events-auto mx-auto max-w-4xl rounded-2xl border backdrop-blur-md shadow-[0_14px_40px_-10px_rgba(10,12,34,0.28)] px-4 py-3 sm:px-5 transition-colors duration-300 ${surfaceCls}`}
      >
        {/* Top row: scrub bar with section markers */}
        <div className="flex items-center gap-3 mb-2.5">
          <span className={`font-mono text-xs tabular-nums w-11 shrink-0 ${mutedCls}`}>
            {formatTime(currentTime)}
          </span>
          <div className="relative flex-1 h-5 flex items-center group">
            <div className={`w-full h-[3px] rounded-full overflow-hidden relative ${trackBg}`}>
              <div
                className="h-full bg-[#ee5a2c] rounded-full"
                style={{ width: `${pct.toFixed(3)}%` }}
              />
            </div>
            {/* Section ticks */}
            {sections.map((s) => {
              if (s.start <= 0 || duration <= 0) return null;
              const left = (s.start / duration) * 100;
              return (
                <span
                  key={s.id}
                  aria-hidden="true"
                  className={`absolute top-1/2 -translate-y-1/2 w-[2px] h-2 rounded-full pointer-events-none ${
                    isDark ? 'bg-[rgba(246,241,228,0.34)]' : 'bg-[rgba(22,22,29,0.24)]'
                  }`}
                  style={{ left: `${left.toFixed(2)}%` }}
                />
              );
            })}
            <input
              type="range"
              min={0}
              max={duration}
              step={0.05}
              value={Math.min(duration, Math.max(0, currentTime))}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek audio timeline"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
          <span className={`font-mono text-xs tabular-nums w-11 text-right shrink-0 ${mutedCls}`}>
            {formatTime(duration)}
          </span>
        </div>

        {/* Bottom row: Play/Pause, Replay, Section label, Volume, Fullscreen */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause song' : 'Play song'}
              className={`h-10 w-10 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ee5a2c] ${playBtnCls}`}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={onReplay}
              aria-label="Replay song from start"
              className={`h-9 w-9 rounded-full flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ee5a2c] ${btnHover}`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2 pl-2 text-xs">
              <span className="font-normal tracking-wide">{activeSection?.label ?? 'Intro'}</span>
              <span aria-hidden="true" className={mutedCls}>
                ·
              </span>
              <span className={mutedCls}>
                {isUserScrolling
                  ? 'Scrolling · Audio synced'
                  : activeSection?.mood ?? 'Bairan · Banjaare'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
              className={`h-9 w-9 rounded-full flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ee5a2c] ${btnHover}`}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Audio volume"
              className="hidden sm:block w-20 accent-[#ee5a2c] cursor-pointer"
            />
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className={`h-9 w-9 rounded-full flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ee5a2c] ${btnHover}`}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
