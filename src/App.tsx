/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PlaybackDock } from './components/PlaybackDock';
import { ScrollLyricRow } from './components/ScrollLyricRow';
import { SkyBackdrop } from './components/SkyBackdrop';
import { LYRIC_LINES, SKY_KEYFRAMES, SONG_META, SONG_SECTIONS } from './data/bairanLyrics';
import {
  AnchorPoint,
  clamp,
  findActiveSection,
  interpolateSky,
  mapScrollYToTime,
  mapTimeToScrollY,
  timeToProgress,
} from './engine/syncEngine';

const NAV_CHAPTERS = [
  { id: 'intro', label: 'Intro', start: 0 },
  { id: 'verse1', label: 'Verse 1', start: 6.49 },
  { id: 'chorus1', label: 'Chorus', start: 20.63 },
  { id: 'verse2', label: 'Verse 2', start: 47.4 },
  { id: 'bridge', label: 'Bridge', start: 95.79 },
  { id: 'outro', label: 'Finale', start: 116.65 },
];

export default function App() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rowElsRef = useRef<Array<HTMLElement | null>>([]);
  const anchorsRef = useRef<AnchorPoint[]>([]);
  const rowCentersRef = useRef<number[]>([]);
  const ignoreScrollUntilRef = useRef(0);
  const userScrollingRef = useRef(false);
  const resumeTimerRef = useRef<number | null>(null);
  const lastAudioSeekRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);
  const durationRef = useRef(SONG_META.duration);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(SONG_META.duration);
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  isPlayingRef.current = isPlaying;
  durationRef.current = duration;

  // Measure every physical lyric row center so scrollY <-> audio.currentTime sync is 1:1
  const measureAnchors = useCallback(() => {
    const vh = window.innerHeight || 900;
    const vw = window.innerWidth || 1440;
    setViewportH(vh);
    setViewportW(vw);
    const focusOffset = vh * 0.46;
    const centers: number[] = [];
    const pts: AnchorPoint[] = [];

    for (let i = 0; i < LYRIC_LINES.length; i++) {
      const el = rowElsRef.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const centerY = rect.top + window.scrollY + rect.height / 2;
      centers[i] = centerY;
      const targetScrollY = Math.max(0, centerY - focusOffset);
      pts.push({ time: LYRIC_LINES[i].start, y: targetScrollY });
    }

    // Add exact finale anchor at song end so the last second maps smoothly to bottom
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    if (pts.length > 0) {
      pts[0].y = 0; // Intro starts cleanly at top of page
      const lastLine = LYRIC_LINES[LYRIC_LINES.length - 1];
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
    const t = window.setTimeout(measureAnchors, 250);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureAnchors);
      window.clearTimeout(t);
    };
  }, [measureAnchors]);

  const scrollToTime = useCallback((time: number, instant = true) => {
    const targetY = mapTimeToScrollY(anchorsRef.current, time);
    ignoreScrollUntilRef.current = performance.now() + 140;
    window.scrollTo({ top: targetY, behavior: instant ? 'instant' : 'smooth' });
    setScrollY(targetY);
  }, []);

  const seekTo = useCallback(
    (targetTime: number) => {
      const clamped = clamp(targetTime, 0, durationRef.current);
      if (audioRef.current) {
        audioRef.current.currentTime = clamped;
      }
      setCurrentTime(clamped);
      scrollToTime(clamped, true);
    },
    [scrollToTime]
  );

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(null);
    if (audio.paused || audio.ended) {
      if (audio.ended) {
        audio.currentTime = 0;
        setCurrentTime(0);
        scrollToTime(0, true);
      }
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setAudioError('Tap Play again to enable audio playback.');
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [scrollToTime]);

  const handleReplay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    userScrollingRef.current = false;
    setIsUserScrolling(false);
    audio.currentTime = 0;
    setCurrentTime(0);
    scrollToTime(0, true);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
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

  // Wire audio metadata & events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = isMuted;

    const onLoaded = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 1) {
        setDuration(audio.duration);
        measureAnchors();
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(durationRef.current);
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
  }, [isMuted, measureAnchors, volume]);

  // Master clock loop: audio.currentTime smoothly scrolls the vertical lyric journey
  useEffect(() => {
    const loop = () => {
      const audio = audioRef.current;
      if (audio && isPlayingRef.current && !userScrollingRef.current) {
        const t = audio.currentTime;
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
    };
  }, []);

  // Two-way scroll listener: manual scrolling up/down jumps the song to the matching lyric & timestamp
  useEffect(() => {
    const markUserScroll = () => {
      userScrollingRef.current = true;
      setIsUserScrolling(true);
      if (resumeTimerRef.current != null) window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = window.setTimeout(() => {
        userScrollingRef.current = false;
        setIsUserScrolling(false);
      }, 820);
    };

    const onScroll = () => {
      const y = window.scrollY;
      setScrollY(y);
      if (performance.now() < ignoreScrollUntilRef.current) return;
      markUserScroll();
      const t = mapScrollYToTime(anchorsRef.current, y);
      setCurrentTime(t);
      const audio = audioRef.current;
      const now = performance.now();
      if (audio && now - lastAudioSeekRef.current > 45 && Math.abs(audio.currentTime - t) > 0.08) {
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

  // Keyboard controls: Space, ArrowLeft/Right, R, M, F
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        void togglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekTo(currentTime + 5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekTo(currentTime - 5);
      } else if (e.key.toLowerCase() === 'r') {
        void handleReplay();
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        void toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentTime, handleReplay, seekTo, toggleFullscreen, toggleMute, togglePlay]);

  const progress = timeToProgress(currentTime, duration);
  const sky = useMemo(() => interpolateSky(SKY_KEYFRAMES, progress), [progress]);
  const activeSection = useMemo(
    () => findActiveSection(SONG_SECTIONS, currentTime),
    [currentTime]
  );

  const sectionLookup = useMemo(() => {
    const map = new Map<string, { label: string; mood: string }>();
    for (const s of SONG_SECTIONS) map.set(s.id, { label: s.label, mood: s.mood });
    return map;
  }, []);

  const focusY = scrollY + viewportH * 0.46;
  const fgColor = sky.ink;
  const isCompact = viewportW < 640;
  const [tr, tg, tb] = sky.topRgb;
  const headerScrim = `linear-gradient(180deg, rgba(${tr},${tg},${tb},0.99) 0%, rgba(${tr},${tg},${tb},0.95) 50%, rgba(${tr},${tg},${tb},0) 100%)`;

  return (
    <div className="relative min-h-screen overflow-x-clip" style={{ color: fgColor }}>
      {/* Single Master Audio Clock */}
      <audio ref={audioRef} src={SONG_META.audioSrc} preload="auto" />

      {/* Fixed Dawn-to-Night Halftone Sky, Clouds, Stars & Six Drifting Dots */}
      <SkyBackdrop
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

      {/* Floating 3-zone Top Navigation Bar */}
      <header
        className="fixed left-0 right-0 top-0 z-40 flex items-center justify-between gap-6 px-5 py-4 sm:px-10 sm:py-5"
        style={{ color: fgColor }}
      >
        <div
          aria-hidden="true"
          className="absolute left-0 right-0 top-0 z-50 h-[2px] origin-left"
          style={{
            backgroundColor: fgColor,
            opacity: 0.5,
            transform: `scaleX(${progress.toFixed(4)})`,
          }}
        />

        <button
          type="button"
          onClick={() => seekTo(0)}
          className="text-base sm:text-lg tracking-tight whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ee5a2c]"
          style={{ color: fgColor }}
        >
          {SONG_META.title}
        </button>

        <nav aria-label="Song chapters" className="hidden md:flex items-center gap-6 text-sm">
          {NAV_CHAPTERS.map((ch) => {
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
                className="relative whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 opacity-85 hover:opacity-100 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ee5a2c]"
                style={{ color: fgColor }}
              >
                {ch.label}
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="block absolute left-1/2 -bottom-2.5 w-1.5 h-1.5 -translate-x-1/2 rounded-full"
                    style={{ backgroundColor: fgColor }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => void togglePlay()}
          className="text-sm underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ee5a2c]"
          style={{ color: fgColor }}
        >
          {isPlaying ? 'Pause' : 'Play'}
        </button>
      </header>

      {/* Real Vertical Scrollable Lyric Journey (every line flies in from a different direction!) */}
      <main
        aria-label="Scrolling Hinglish lyrics journey"
        className="relative z-10 w-full pt-10 pb-44"
      >
        {LYRIC_LINES.map((line, idx) => {
          const secMeta = sectionLookup.get(line.section) ?? {
            label: 'Bairan',
            mood: '',
          };
          const isFirstInSection = idx === 0 || LYRIC_LINES[idx - 1].section !== line.section;
          const centerY = rowCentersRef.current[idx] ?? idx * viewportH * 0.42;
          const rel = (focusY - centerY) / Math.max(280, viewportH * 0.56);

          return (
            <ScrollLyricRow
              key={line.id}
              line={line}
              index={idx}
              isFirstInSection={isFirstInSection}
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
          <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-50 text-xs text-[#ee5a2c] bg-[#f7f4ee]/95 px-4 py-2 rounded-full shadow-md">
            {audioError}
          </div>
        )}
      </main>

      {/* Tactile Bottom Playback Controls Dock */}
      <PlaybackDock
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        isMuted={isMuted}
        isFullscreen={isFullscreen}
        isDark={sky.isDark}
        isUserScrolling={isUserScrolling}
        activeSection={activeSection}
        sections={SONG_SECTIONS}
        onTogglePlay={() => void togglePlay()}
        onReplay={() => void handleReplay()}
        onSeek={seekTo}
        onVolumeChange={handleVolumeChange}
        onToggleMute={toggleMute}
        onToggleFullscreen={() => void toggleFullscreen()}
      />
    </div>
  );
}
