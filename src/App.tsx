/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Music2 } from 'lucide-react';
import { PlaybackDock } from './components/PlaybackDock';
import { ScrollLyricRow } from './components/ScrollLyricRow';
import { SongBackdrop } from './components/SongBackdrop';
import { SongSelector } from './components/SongSelector';
import { SONGS_CATALOG, findSongById } from './data/songsCatalog';
import {
  AnchorPoint,
  clamp,
  findActiveSection,
  interpolateSky,
  mapScrollYToTime,
  mapTimeToScrollY,
  timeToProgress,
} from './engine/syncEngine';

const STORAGE_KEY = 'lyric-scroll-active-song-v1';
const SPEED_OPTIONS = [0.75, 1, 1.25];

export default function App() {
  const [activeSongId, setActiveSongId] = useState<string>(() => {
    try {
      return findSongById(window.localStorage.getItem(STORAGE_KEY)).id;
    } catch {
      return SONGS_CATALOG[0].id;
    }
  });
  const [customAudioUrls, setCustomAudioUrls] = useState<
    Record<string, { url: string; fileName: string }>
  >({});
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [dockHidden, setDockHidden] = useState(false);

  const song = useMemo(() => findSongById(activeSongId), [activeSongId]);
  const songIndex = useMemo(
    () => SONGS_CATALOG.findIndex((s) => s.id === song.id),
    [song.id]
  );
  const effectiveAudioSrc = song.audioSrc ?? customAudioUrls[song.id]?.url ?? null;
  const hasRealAudio = Boolean(effectiveAudioSrc);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rowElsRef = useRef<Array<HTMLElement | null>>([]);
  const anchorsRef = useRef<AnchorPoint[]>([]);
  const rowCentersRef = useRef<number[]>([]);
  const ignoreScrollUntilRef = useRef(0);
  const userScrollingRef = useRef(false);
  const resumeTimerRef = useRef<number | null>(null);
  const lastAudioSeekRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);

  const isPlayingRef = useRef(false);
  const currentTimeRef = useRef(0);
  const durationRef = useRef(song.duration);
  const hasRealAudioRef = useRef(hasRealAudio);
  const playbackRateRef = useRef(1);
  const isLoopingRef = useRef(false);
  const songRef = useRef(song);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(song.duration);
  const [scrollY, setScrollY] = useState(0);
  const [viewportH, setViewportH] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 900
  );
  const [viewportW, setViewportW] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );
  const [, setMeasuredTick] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isLooping, setIsLooping] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  isPlayingRef.current = isPlaying;
  currentTimeRef.current = currentTime;
  durationRef.current = duration;
  hasRealAudioRef.current = hasRealAudio;
  playbackRateRef.current = playbackRate;
  isLoopingRef.current = isLooping;
  songRef.current = song;

  // Cleanup object URLs on unmount
  const customUrlsRef = useRef(customAudioUrls);
  customUrlsRef.current = customAudioUrls;
  useEffect(() => {
    return () => {
      Object.values(customUrlsRef.current).forEach((entry) => {
        try {
          URL.revokeObjectURL(entry.url);
        } catch {
          // ignore
        }
      });
    };
  }, []);

  // Measure every physical lyric row center for 1:1 scrollY <-> timeline sync
  const measureAnchors = useCallback(() => {
    const activeLines = songRef.current.lines;
    const vh = window.innerHeight || 900;
    const vw = window.innerWidth || 1440;
    setViewportH(vh);
    setViewportW(vw);
    const focusOffset = vh * 0.46;
    const centers: number[] = [];
    const pts: AnchorPoint[] = [];

    for (let i = 0; i < activeLines.length; i++) {
      const el = rowElsRef.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const centerY = rect.top + window.scrollY + rect.height / 2;
      centers[i] = centerY;
      const targetScrollY = Math.max(0, centerY - focusOffset);
      pts.push({ time: activeLines[i].start, y: targetScrollY });
    }

    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    if (pts.length > 0) {
      pts[0].y = 0;
      const lastLine = activeLines[activeLines.length - 1];
      pts.push({ time: Math.max(lastLine.end, durationRef.current), y: maxScroll });
    }

    const prevFirst = rowCentersRef.current[1];
    const nextFirst = centers[1];
    rowCentersRef.current = centers;
    anchorsRef.current = pts;
    if (prevFirst !== nextFirst) {
      setMeasuredTick((n) => n + 1);
    }
  }, []);

  useEffect(() => {
    measureAnchors();
    const ro = new ResizeObserver(() => measureAnchors());
    ro.observe(document.body);
    window.addEventListener('resize', measureAnchors);
    const t = window.setTimeout(measureAnchors, 220);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureAnchors);
      window.clearTimeout(t);
    };
  }, [measureAnchors, song.id]);

  // Reset timeline & scroll cleanly when switching songs
  const handleSelectSong = useCallback((nextId: string) => {
    const nextSong = findSongById(nextId);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    rowElsRef.current = [];
    rowCentersRef.current = [];
    anchorsRef.current = [];
    userScrollingRef.current = false;
    setIsUserScrolling(false);
    setIsPlaying(false);
    setAudioError(null);
    setActiveSongId(nextSong.id);
    setCurrentTime(0);
    currentTimeRef.current = 0;
    setDuration(nextSong.duration);
    durationRef.current = nextSong.duration;
    ignoreScrollUntilRef.current = performance.now() + 260;
    window.scrollTo({ top: 0, behavior: 'instant' });
    setScrollY(0);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextSong.id);
    } catch {
      // ignore storage restrictions
    }
  }, []);

  const handlePrevSong = useCallback(() => {
    const prevIdx = (songIndex - 1 + SONGS_CATALOG.length) % SONGS_CATALOG.length;
    handleSelectSong(SONGS_CATALOG[prevIdx].id);
  }, [handleSelectSong, songIndex]);

  const handleNextSong = useCallback(() => {
    const nextIdx = (songIndex + 1) % SONGS_CATALOG.length;
    handleSelectSong(SONGS_CATALOG[nextIdx].id);
  }, [handleSelectSong, songIndex]);

  const handleAttachAudio = useCallback(
    (targetSongId: string, file: File) => {
      const nextUrl = URL.createObjectURL(file);
      setCustomAudioUrls((prev) => {
        const old = prev[targetSongId];
        if (old) {
          try {
            URL.revokeObjectURL(old.url);
          } catch {
            // ignore
          }
        }
        return { ...prev, [targetSongId]: { url: nextUrl, fileName: file.name } };
      });
      setAudioError(null);
      if (targetSongId !== activeSongId) {
        handleSelectSong(targetSongId);
      }
    },
    [activeSongId, handleSelectSong]
  );

  // Sync page metadata background to match the active song smoothly
  useEffect(() => {
    document.title = `${song.title} — ${song.artist} | Synchronized Lyrics`;
  }, [song.artist, song.title]);

  const scrollToTime = useCallback((time: number, instant = true) => {
    const targetY = mapTimeToScrollY(anchorsRef.current, time);
    ignoreScrollUntilRef.current = performance.now() + 140;
    window.scrollTo({ top: targetY, behavior: instant ? 'instant' : 'smooth' });
    setScrollY(targetY);
  }, []);

  const seekTo = useCallback(
    (targetTime: number) => {
      const clamped = clamp(targetTime, 0, durationRef.current);
      if (hasRealAudioRef.current && audioRef.current) {
        audioRef.current.currentTime = clamped;
      }
      currentTimeRef.current = clamped;
      setCurrentTime(clamped);
      scrollToTime(clamped, true);
    },
    [scrollToTime]
  );

  const togglePlay = useCallback(async () => {
    setAudioError(null);
    if (hasRealAudioRef.current && audioRef.current) {
      const audio = audioRef.current;
      if (audio.paused || audio.ended) {
        if (audio.ended || currentTimeRef.current >= durationRef.current - 0.1) {
          audio.currentTime = 0;
          currentTimeRef.current = 0;
          setCurrentTime(0);
          scrollToTime(0, true);
        }
        try {
          audio.playbackRate = playbackRateRef.current;
          audio.loop = isLoopingRef.current;
          await audio.play();
          setIsPlaying(true);
        } catch {
          setAudioError('Tap Play again to enable audio playback.');
        }
      } else {
        audio.pause();
        setIsPlaying(false);
      }
      return;
    }

    // Virtual SRT-synced timeline clock when no MP3 is attached
    if (isPlayingRef.current) {
      setIsPlaying(false);
    } else {
      if (currentTimeRef.current >= durationRef.current - 0.1) {
        currentTimeRef.current = 0;
        setCurrentTime(0);
        scrollToTime(0, true);
      }
      lastTickRef.current = null;
      setIsPlaying(true);
    }
  }, [scrollToTime]);

  const handleReplay = useCallback(async () => {
    userScrollingRef.current = false;
    setIsUserScrolling(false);
    currentTimeRef.current = 0;
    setCurrentTime(0);
    scrollToTime(0, true);

    if (hasRealAudioRef.current && audioRef.current) {
      const audio = audioRef.current;
      audio.currentTime = 0;
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
      return;
    }
    lastTickRef.current = null;
    setIsPlaying(true);
  }, [scrollToTime]);

  const handleVolumeChange = useCallback((val: number) => {
    const next = clamp(val, 0, 1);
    setVolume(next);
    setIsMuted(next === 0);
    if (audioRef.current) {
      audioRef.current.volume = next;
      audioRef.current.muted = next === 0;
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.muted = next;
      }
      return next;
    });
  }, []);

  const handleCycleSpeed = useCallback(() => {
    setPlaybackRate((prev) => {
      const nextIdx = (SPEED_OPTIONS.indexOf(prev) + 1) % SPEED_OPTIONS.length;
      const next = SPEED_OPTIONS[nextIdx];
      if (audioRef.current) audioRef.current.playbackRate = next;
      return next;
    });
  }, []);

  const handleToggleLoop = useCallback(() => {
    setIsLooping((prev) => {
      const next = !prev;
      if (audioRef.current) audioRef.current.loop = next;
      return next;
    });
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted iframes
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Wire <audio> metadata & lifecycle events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !effectiveAudioSrc) return;
    audio.volume = volume;
    audio.muted = isMuted;
    audio.playbackRate = playbackRate;
    audio.loop = isLooping;

    const onLoaded = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 1) {
        // Use the loaded MP3 duration as master clock; guard custom uploads against short files
        if (!songRef.current.audioSrc) {
          setDuration(Math.max(songRef.current.duration, audio.duration));
        } else {
          setDuration(audio.duration);
        }
        measureAnchors();
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      if (!isLoopingRef.current) {
        setIsPlaying(false);
        setCurrentTime(durationRef.current);
      }
    };

    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
    };
  }, [effectiveAudioSrc, isLooping, isMuted, measureAnchors, playbackRate, volume]);

  // Master clock loop (runs only while playing to keep idle CPU at zero)
  useEffect(() => {
    if (!isPlaying) {
      lastTickRef.current = null;
      return;
    }
    const loop = (now: number) => {
      if (!isPlayingRef.current) return;
      let t = currentTimeRef.current;
      if (hasRealAudioRef.current && audioRef.current) {
        t = audioRef.current.currentTime;
        lastTickRef.current = now;
      } else {
        const prev = lastTickRef.current ?? now;
        const dt = Math.min(0.1, Math.max(0, (now - prev) / 1000));
        lastTickRef.current = now;
        if (!userScrollingRef.current) {
          t += dt * playbackRateRef.current;
          if (t >= durationRef.current) {
            if (isLoopingRef.current) {
              t = 0;
            } else {
              t = durationRef.current;
              setIsPlaying(false);
            }
          }
        }
      }

      if (!userScrollingRef.current) {
        currentTimeRef.current = t;
        setCurrentTime(t);
        const targetY = mapTimeToScrollY(anchorsRef.current, t);
        if (Math.abs(window.scrollY - targetY) > 1.2) {
          ignoreScrollUntilRef.current = performance.now() + 100;
          window.scrollTo({ top: targetY, behavior: 'instant' });
          setScrollY(targetY);
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      lastTickRef.current = null;
    };
  }, [isPlaying]);

  // Two-way scroll listener: manual scrolling jumps the song / SRT timeline smoothly
  useEffect(() => {
    const markUserScroll = () => {
      userScrollingRef.current = true;
      setIsUserScrolling(true);
      if (resumeTimerRef.current != null) window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = window.setTimeout(() => {
        userScrollingRef.current = false;
        setIsUserScrolling(false);
        lastTickRef.current = null;
      }, 820);
    };

    const onScroll = () => {
      const y = window.scrollY;
      setScrollY(y);
      if (performance.now() < ignoreScrollUntilRef.current) return;
      markUserScroll();
      const t = mapScrollYToTime(anchorsRef.current, y);
      currentTimeRef.current = t;
      setCurrentTime(t);
      const audio = audioRef.current;
      const now = performance.now();
      if (
        hasRealAudioRef.current &&
        audio &&
        now - lastAudioSeekRef.current > 45 &&
        Math.abs(audio.currentTime - t) > 0.08
      ) {
        audio.currentTime = t;
        lastAudioSeekRef.current = now;
      }
    };

    const onIntent = () => {
      if (performance.now() >= ignoreScrollUntilRef.current) {
        markUserScroll();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onIntent, { passive: true });
    window.addEventListener('touchmove', onIntent, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onIntent);
      window.removeEventListener('touchmove', onIntent);
      if (resumeTimerRef.current != null) window.clearTimeout(resumeTimerRef.current);
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Escape' && selectorOpen) {
        setSelectorOpen(false);
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        void togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekTo(currentTime + 5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekTo(currentTime - 5);
      } else if (e.key === '[') {
        handlePrevSong();
      } else if (e.key === ']') {
        handleNextSong();
      } else if (e.key.toLowerCase() === 'r') {
        void handleReplay();
      } else if (e.key.toLowerCase() === 'm' && hasRealAudio) {
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        void toggleFullscreen();
      } else if (e.key.toLowerCase() === 'h') {
        setDockHidden((prev) => !prev);
      } else if (e.key.toLowerCase() === 's') {
        setSelectorOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    currentTime,
    handleNextSong,
    handlePrevSong,
    handleReplay,
    hasRealAudio,
    seekTo,
    selectorOpen,
    toggleFullscreen,
    toggleMute,
    togglePlay,
  ]);

  const progress = timeToProgress(currentTime, duration);
  const sky = useMemo(() => interpolateSky(song.skyKeyframes, progress), [progress, song.skyKeyframes]);
  const activeSection = useMemo(
    () => findActiveSection(song.sections, currentTime),
    [currentTime, song.sections]
  );

  const sectionLookup = useMemo(() => {
    const map = new Map<string, { label: string; mood: string }>();
    for (const s of song.sections) map.set(s.id, { label: s.label, mood: s.mood });
    return map;
  }, [song.sections]);

  const focusY = scrollY + viewportH * 0.46;
  const fgColor = sky.ink;
  const isCompact = viewportW < 640;
  const [tr, tg, tb] = sky.topRgb;
  const headerScrim = `linear-gradient(180deg, rgba(${tr},${tg},${tb},0.96) 0%, rgba(${tr},${tg},${tb},0.84) 52%, rgba(${tr},${tg},${tb},0) 100%)`;

  return (
    <div
      className="relative min-h-screen overflow-x-clip"
      style={{ color: fgColor, fontFamily: song.theme.fontFamily }}
    >
      {/* Single Master Audio Element (synced to active song MP3 or optional override) */}
      {effectiveAudioSrc && (
        <audio
          key={effectiveAudioSrc}
          ref={audioRef}
          src={effectiveAudioSrc}
          preload="auto"
        />
      )}

      {/* Bespoke Per-Song Animated Background Atmosphere */}
      <SongBackdrop
        theme={song.theme}
        progress={progress}
        sky={sky}
        isPlaying={isPlaying}
        audioTime={currentTime}
      />

      {/* Seamless sky-matched feathered scrim so scrolling lyric cards never collide through the nav */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 right-0 top-0 z-30 h-24 sm:h-28"
        style={{ background: headerScrim }}
      />

      {/* Floating Top Navigation Bar */}
      <header
        className="fixed left-0 right-0 top-0 z-40 flex items-center justify-between gap-4 px-5 py-4 sm:px-10 sm:py-5"
        style={{ color: fgColor }}
      >
        <div
          aria-hidden="true"
          className="absolute left-0 right-0 top-0 z-50 h-[2px] origin-left"
          style={{
            backgroundColor: sky.isDark ? song.theme.accentOnDark : song.theme.accent,
            opacity: 0.85,
            transform: `scaleX(${progress.toFixed(4)})`,
          }}
        />

        {/* Left: Song selector trigger */}
        <button
          type="button"
          onClick={() => setSelectorOpen(true)}
          data-testid="header-song-selector"
          className="inline-flex items-center gap-2 text-base sm:text-lg tracking-tight whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-2 focus-visible:outline-offset-4 rounded-md hover:opacity-80 transition-opacity"
          style={{ color: fgColor, outlineColor: song.theme.accent }}
        >
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{
              background: `linear-gradient(135deg, ${song.theme.swatch[0]}, ${song.theme.swatch[2]})`,
            }}
          />
          <span>{song.title}</span>
          <ChevronDown className="w-3.5 h-3.5 opacity-65" />
        </button>

        {/* Center: Active Song Chapter Nav */}
        <nav aria-label="Song chapters" className="hidden lg:flex items-center gap-6 text-sm">
          {song.navChapters.map((ch) => {
            const isCurrent =
              activeSection?.id === ch.id ||
              (ch.id === 'chorus1' && activeSection?.id === 'chorus2') ||
              (ch.id === 'intro' && activeSection?.id === 'interlude1') ||
              (ch.id === 'bridge' && activeSection?.id === 'interlude2');
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => seekTo(ch.start)}
                className="relative whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 opacity-82 hover:opacity-100 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{ color: fgColor, outlineColor: song.theme.accent }}
              >
                {ch.label}
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="block absolute left-1/2 -bottom-2.5 w-1.5 h-1.5 -translate-x-1/2 rounded-full"
                    style={{
                      backgroundColor: sky.isDark ? song.theme.accentOnDark : song.theme.accent,
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Songs counter + Play/Pause */}
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setSelectorOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs tracking-wide whitespace-nowrap cursor-pointer px-3 py-1.5 rounded-full border transition-colors hover:opacity-90"
            style={{
              color: fgColor,
              borderColor: sky.isDark ? 'rgba(246,241,228,0.22)' : 'rgba(22,22,29,0.2)',
              backgroundColor: sky.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.45)',
            }}
          >
            <Music2 className="w-3.5 h-3.5" />
            <span>Songs ({SONGS_CATALOG.length})</span>
          </button>

          <button
            type="button"
            onClick={() => void togglePlay()}
            className="text-sm underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4"
            style={{ color: fgColor, outlineColor: song.theme.accent }}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
        </div>
      </header>

      {/* Vertical Scrollable Lyric Journey tailored to the active song */}
      <main
        key={song.id}
        aria-label={`${song.title} scrolling lyrics journey`}
        className="relative z-10 w-full pt-10 pb-36"
      >
        {song.lines.map((line, idx) => {
          const secMeta = sectionLookup.get(line.section) ?? {
            label: song.title,
            mood: '',
          };
          const isFirstInSection = idx === 0 || song.lines[idx - 1].section !== line.section;
          const isFinale = idx === song.lines.length - 1;
          const centerY = rowCentersRef.current[idx] ?? idx * viewportH * 0.42;
          const rel = (focusY - centerY) / Math.max(280, viewportH * 0.56);

          return (
            <ScrollLyricRow
              key={line.id}
              line={line}
              index={idx}
              isFirstInSection={isFirstInSection}
              isFinale={isFinale}
              songTitle={song.title}
              songArtist={song.artist}
              theme={song.theme}
              sectionLabel={secMeta.label}
              sectionMood={secMeta.mood}
              rel={rel}
              audioTime={currentTime}
              isSkyDark={sky.isDark}
              isPlaying={isPlaying}
              isCompact={isCompact}
              onJump={seekTo}
              onTogglePlay={() => void togglePlay()}
              registerEl={(el) => {
                rowElsRef.current[idx] = el;
              }}
            />
          );
        })}

        {audioError && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 text-xs text-white bg-[#16161d]/90 px-4 py-2 rounded-full shadow-md">
            {audioError}
          </div>
        )}
      </main>

      {/* Compact, Hideable Frosted-Glass Playback Controls Dock */}
      <PlaybackDock
        song={song}
        songIndex={songIndex}
        songCount={SONGS_CATALOG.length}
        hasRealAudio={hasRealAudio}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        playbackRate={playbackRate}
        isLooping={isLooping}
        isFullscreen={isFullscreen}
        isHidden={dockHidden}
        isDark={sky.isDark}
        isUserScrolling={isUserScrolling}
        activeSection={activeSection}
        sections={song.sections}
        onTogglePlay={() => void togglePlay()}
        onReplay={() => void handleReplay()}
        onPrevSong={handlePrevSong}
        onNextSong={handleNextSong}
        onOpenSelector={() => setSelectorOpen(true)}
        onAttachAudio={(file) => handleAttachAudio(song.id, file)}
        onSeek={seekTo}
        onVolumeChange={handleVolumeChange}
        onToggleMute={toggleMute}
        onCycleSpeed={handleCycleSpeed}
        onToggleLoop={handleToggleLoop}
        onToggleFullscreen={() => void toggleFullscreen()}
        onToggleHidden={() => setDockHidden((prev) => !prev)}
      />

      {/* Frosted-Glass 6-Song Selector Drawer */}
      <SongSelector
        isOpen={selectorOpen}
        songs={SONGS_CATALOG}
        activeSongId={song.id}
        customAudioUrls={customAudioUrls}
        isPlaying={isPlaying}
        onSelectSong={handleSelectSong}
        onAttachAudio={handleAttachAudio}
        onClose={() => setSelectorOpen(false)}
      />
    </div>
  );
}
