import { useRef } from 'react';
import { Check, Music2, Upload, X } from 'lucide-react';
import { SongConfig, formatTime } from '../engine/syncEngine';

interface SongSelectorProps {
  isOpen: boolean;
  songs: SongConfig[];
  activeSongId: string;
  customAudioUrls: Record<string, { url: string; fileName: string }>;
  isPlaying: boolean;
  onSelectSong: (songId: string) => void;
  onAttachAudio: (songId: string, file: File) => void;
  onClose: () => void;
}

export function SongSelector({
  isOpen,
  songs,
  activeSongId,
  customAudioUrls,
  isPlaying,
  onSelectSong,
  onAttachAudio,
  onClose,
}: SongSelectorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetIdRef = useRef<string | null>(null);

  if (!isOpen) return null;

  const triggerUpload = (songId: string) => {
    uploadTargetIdRef.current = songId;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Choose a song experience"
    >
      {/* Hidden audio file picker for SRT-only songs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          const targetId = uploadTargetIdRef.current;
          if (file && targetId) {
            onAttachAudio(targetId, file);
          }
        }}
      />

      {/* Backdrop scrim */}
      <button
        type="button"
        aria-label="Close song selector"
        onClick={onClose}
        className="absolute inset-0 bg-[#0b0c18]/68 border-0 cursor-pointer"
      />

      {/* Frosted glass editorial drawer */}
      <div className="relative z-10 w-full max-w-3xl max-h-[86vh] overflow-hidden rounded-3xl border border-white/15 bg-[#121420]/90 backdrop-blur-xl text-[#f7f3eb] shadow-[0_28px_80px_-16px_rgba(0,0,0,0.65)] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-5 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-white/60">
              <Music2 className="w-3.5 h-3.5" />
              <span>6 Lyric Worlds</span>
            </div>
            <h2 className="mt-1 text-xl sm:text-2xl font-normal tracking-tight">
              Choose a Song
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close song menu"
            className="h-9 w-9 rounded-full flex items-center justify-center bg-white/8 hover:bg-white/16 transition-colors cursor-pointer border-0 text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Song Cards Grid */}
        <div className="overflow-y-auto p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 auto-rows-max gap-3.5">
          {songs.map((song, idx) => {
            const isActive = song.id === activeSongId;
            const customAudio = customAudioUrls[song.id];
            const hasRealAudio = Boolean(song.audioSrc || customAudio);
            const [s0, s1, s2] = song.theme.swatch;

            return (
              <div
                key={song.id}
                data-testid={`song-option-${song.id}`}
                className="group relative flex flex-col justify-between rounded-2xl border overflow-hidden transition-all duration-200"
                style={{
                  borderColor: isActive ? song.theme.accent : 'rgba(255,255,255,0.12)',
                  background: isActive
                    ? `linear-gradient(135deg, ${song.theme.accentSoft}, rgba(255,255,255,0.06))`
                    : 'rgba(255,255,255,0.04)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectSong(song.id);
                    onClose();
                  }}
                  className="w-full text-left p-4 pb-3 bg-transparent border-0 text-inherit cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
                  style={{ outlineColor: song.theme.accent }}
                >
                  <div className="flex items-start justify-between gap-3">
                    {/* Color swatch disc */}
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className="relative w-11 h-11 rounded-xl shrink-0 shadow-inner border border-white/15 flex items-center justify-center"
                        style={{
                          background: `linear-gradient(145deg, ${s0} 0%, ${s1} 58%, ${s2} 100%)`,
                        }}
                      >
                        {isActive && isPlaying ? (
                          <span className="flex items-end gap-[2px] h-3.5">
                            <span
                              className="w-[2.5px] h-full bg-white rounded-full origin-bottom"
                              style={{ animation: 'eqBounce 0.7s ease-in-out infinite' }}
                            />
                            <span
                              className="w-[2.5px] h-full bg-white rounded-full origin-bottom"
                              style={{ animation: 'eqBounce 0.7s ease-in-out 0.2s infinite' }}
                            />
                            <span
                              className="w-[2.5px] h-full bg-white rounded-full origin-bottom"
                              style={{ animation: 'eqBounce 0.7s ease-in-out 0.4s infinite' }}
                            />
                          </span>
                        ) : isActive ? (
                          <Check className="w-4 h-4 text-white drop-shadow" />
                        ) : (
                          <span className="text-[11px] font-mono text-white/85">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                        )}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="text-base sm:text-lg leading-tight truncate"
                            style={{ fontFamily: song.theme.fontFamily }}
                          >
                            {song.title}
                          </span>
                        </div>
                        <p className="text-xs text-white/65 truncate mt-0.5">{song.artist}</p>
                      </div>
                    </div>

                    <span className="font-mono text-[11px] tabular-nums text-white/55 shrink-0 pt-0.5">
                      {formatTime(song.duration)}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs text-white/70 leading-relaxed line-clamp-2">
                    {song.theme.tagline}
                  </p>
                </button>

                {/* Compact footer strip: script label & optional MP3 upload */}
                <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-1 border-t border-white/8 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0 text-[11px]">
                    <span
                      className="font-medium tracking-wide shrink-0"
                      style={{ color: song.theme.accentOnDark }}
                    >
                      {song.theme.scriptLabel}
                    </span>
                    <span aria-hidden="true" className="text-white/35">·</span>
                    <span className="text-white/55 truncate">
                      {customAudio
                        ? customAudio.fileName
                        : song.audioSrc
                          ? 'MP3 synced'
                          : 'SRT timeline'}
                    </span>
                  </div>

                  {!song.audioSrc && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerUpload(song.id);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] text-white/80 hover:text-white transition-colors bg-white/8 hover:bg-white/16 px-2.5 py-1 rounded-full cursor-pointer border-0 shrink-0"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{hasRealAudio ? 'Change MP3' : 'Add MP3'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3 border-t border-white/10 text-[11px] text-white/50 flex items-center justify-between gap-3">
          <span>Every song swaps background, typography, card style &amp; motion.</span>
          <span className="hidden sm:inline font-mono">[ / ] prev · next</span>
        </div>
      </div>
    </div>
  );
}
