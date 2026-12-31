import { useRef } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ListMusic,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SongConfig, SongSection, formatTime } from '../engine/syncEngine';

interface PlaybackDockProps {
  song: SongConfig;
  songIndex: number;
  songCount: number;
  hasRealAudio: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  isLooping: boolean;
  isFullscreen: boolean;
  isHidden: boolean;
  isDark: boolean;
  isUserScrolling: boolean;
  activeSection: SongSection | null;
  sections: SongSection[];
  onTogglePlay: () => void;
  onReplay: () => void;
  onPrevSong: () => void;
  onNextSong: () => void;
  onOpenSelector: () => void;
  onAttachAudio: (file: File) => void;
  onSeek: (time: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onCycleSpeed: () => void;
  onToggleLoop: () => void;
  onToggleFullscreen: () => void;
  onToggleHidden: () => void;
}

export function PlaybackDock({
  song,
  songIndex,
  songCount,
  hasRealAudio,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  playbackRate,
  isLooping,
  isFullscreen,
  isHidden,
  isDark,
  isUserScrolling,
  activeSection,
  sections,
  onTogglePlay,
  onReplay,
  onPrevSong,
  onNextSong,
  onOpenSelector,
  onAttachAudio,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onCycleSpeed,
  onToggleLoop,
  onToggleFullscreen,
  onToggleHidden,
}: PlaybackDockProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const pct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const accent = isDark ? song.theme.accentOnDark : song.theme.accent;
  const [s0, s1, s2] = song.theme.swatch;

  const surfaceCls = isDark
    ? 'bg-[#0f111c]/68 border-white/15 text-[#f6f1e4]'
    : 'bg-[#faf7f2]/76 border-[rgba(22,22,29,0.14)] text-[#16161d]';
  const mutedCls = isDark ? 'text-white/62' : 'text-[rgba(22,22,29,0.62)]';
  const trackBg = isDark ? 'bg-white/20' : 'bg-[rgba(22,22,29,0.16)]';
  const btnHover = isDark ? 'hover:bg-white/12' : 'hover:bg-black/8';

  if (isHidden) {
    return (
      <div className="fixed right-4 bottom-4 z-50 flex items-center gap-1.5">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className={`h-9 w-9 rounded-full border backdrop-blur-xl shadow-lg flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${surfaceCls}`}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
        </button>
        <button
          type="button"
          onClick={onToggleHidden}
          aria-label="Show player bar"
          title="Show player (H)"
          className={`h-9 px-3 rounded-full border backdrop-blur-xl shadow-lg flex items-center gap-1.5 text-xs cursor-pointer transition-colors ${surfaceCls}`}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: `linear-gradient(135deg, ${s0}, ${s2})` }}
          />
          <span className="max-w-[92px] truncate">{song.title}</span>
          <ChevronUp className="w-3.5 h-3.5 opacity-75" />
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed left-0 right-0 bottom-0 z-50 px-3 pb-3 pt-1 sm:px-5 sm:pb-4 pointer-events-none"
      role="region"
      aria-label="Playback and song controls"
    >
      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onAttachAudio(file);
          if (fileRef.current) fileRef.current.value = '';
        }}
      />

      <div
        className={`pointer-events-auto mx-auto max-w-3xl rounded-2xl border backdrop-blur-xl shadow-[0_18px_46px_-14px_rgba(4,6,18,0.42)] px-3.5 py-2 sm:px-4 sm:py-2.5 transition-all duration-300 ${surfaceCls}`}
      >
        {/* Ultra-slim scrub bar with chapter ticks */}
        <div className="flex items-center gap-2.5 mb-1.5">
          <span className={`font-mono text-[10px] tabular-nums w-9 shrink-0 ${mutedCls}`}>
            {formatTime(currentTime)}
          </span>
          <div className="relative flex-1 h-4 flex items-center group">
            <div className={`w-full h-[3px] rounded-full overflow-hidden relative ${trackBg}`}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${pct.toFixed(3)}%`,
                  backgroundColor: accent,
                }}
              />
            </div>
            {sections.map((s) => {
              if (s.start <= 0 || duration <= 0) return null;
              const left = (s.start / duration) * 100;
              return (
                <span
                  key={s.id}
                  aria-hidden="true"
                  className={`absolute top-1/2 -translate-y-1/2 w-[1.5px] h-2 rounded-full pointer-events-none ${
                    isDark ? 'bg-white/32' : 'bg-black/22'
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
              aria-label="Seek timeline"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
          <span className={`font-mono text-[10px] tabular-nums w-9 text-right shrink-0 ${mutedCls}`}>
            {formatTime(duration)}
          </span>
        </div>

        {/* Compact single-row controls */}
        <div className="flex items-center justify-between gap-2">
          {/* Left: Song selector trigger + compact title */}
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={onOpenSelector}
              data-testid="dock-song-selector"
              title="Switch song (S)"
              className={`flex items-center gap-2 rounded-xl px-2 py-1 min-w-0 transition-colors cursor-pointer bg-transparent border-0 text-inherit ${btnHover}`}
            >
              <span
                aria-hidden="true"
                className="w-7 h-7 rounded-lg shrink-0 border border-white/15 flex items-center justify-center shadow-sm"
                style={{
                  background: `linear-gradient(145deg, ${s0} 0%, ${s1} 55%, ${s2} 100%)`,
                }}
              >
                <ListMusic className="w-3.5 h-3.5 text-white drop-shadow" />
              </span>
              <div className="hidden sm:flex flex-col items-start min-w-0 text-left">
                <span className="text-xs font-medium leading-tight truncate max-w-[138px]">
                  {song.title}
                </span>
                <span className={`text-[10px] leading-tight truncate max-w-[138px] ${mutedCls}`}>
                  {isUserScrolling
                    ? 'Synced to scroll'
                    : activeSection?.label ?? `${songIndex + 1}/${songCount}`}
                </span>
              </div>
            </button>
          </div>

          {/* Center: Prev / Play-Pause / Next / Replay */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={onPrevSong}
              aria-label="Previous song"
              title="Previous song ([)"
              className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors cursor-pointer bg-transparent border-0 text-inherit ${btnHover}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause song' : 'Play song'}
              className="h-9 w-9 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer border-0 text-white shadow-sm"
              style={{ backgroundColor: song.theme.accent }}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={onNextSong}
              aria-label="Next song"
              title="Next song (])"
              className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors cursor-pointer bg-transparent border-0 text-inherit ${btnHover}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onReplay}
              aria-label="Replay song from start"
              title="Replay (R)"
              className={`hidden sm:flex h-8 w-8 rounded-full items-center justify-center transition-colors cursor-pointer bg-transparent border-0 text-inherit ${btnHover}`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Right: Speed, Loop, Volume / Attach MP3, Fullscreen, Hide */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            {!song.audioSrc && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label={hasRealAudio ? 'Change attached MP3' : 'Attach MP3 audio'}
                title={
                  hasRealAudio
                    ? 'Change attached MP3 file'
                    : 'Attach your local MP3 to hear live audio'
                }
                className={`h-8 px-2 rounded-full flex items-center gap-1 text-[10px] tracking-wide transition-colors cursor-pointer bg-transparent border border-current/18 text-inherit ${btnHover}`}
              >
                <Upload className="w-3 h-3" />
                <span className="hidden md:inline">{hasRealAudio ? 'MP3' : 'Audio'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onCycleSpeed}
              aria-label={`Playback speed ${playbackRate}x`}
              title="Playback speed"
              className={`hidden md:flex h-8 px-2 rounded-full items-center justify-center text-[11px] font-mono transition-colors cursor-pointer bg-transparent border-0 text-inherit ${btnHover}`}
            >
              {playbackRate}×
            </button>

            <button
              type="button"
              onClick={onToggleLoop}
              aria-label={isLooping ? 'Disable loop' : 'Enable loop'}
              title="Loop song"
              className={`hidden sm:flex h-8 w-8 rounded-full items-center justify-center transition-colors cursor-pointer bg-transparent border-0 ${btnHover}`}
              style={{ color: isLooping ? accent : 'inherit' }}
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>

            {hasRealAudio && (
              <>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={isMuted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
                  className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors cursor-pointer bg-transparent border-0 text-inherit ${btnHover}`}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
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
                  className="hidden lg:block w-14 cursor-pointer"
                  style={{ accentColor: song.theme.accent }}
                />
              </>
            )}

            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title="Fullscreen (F)"
              className={`hidden sm:flex h-8 w-8 rounded-full items-center justify-center transition-colors cursor-pointer bg-transparent border-0 text-inherit ${btnHover}`}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleHidden}
              aria-label="Hide player bar"
              title="Minimize player (H)"
              className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors cursor-pointer bg-transparent border-0 text-inherit ${btnHover}`}
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
