import {
  LyricLine,
  SongThemeConfig,
  computeLineMotion,
  pickEntryDir,
} from '../engine/syncEngine';
import { KineticWord } from './KineticWord';
import { TornPaperSheet } from './TornPaperSheet';

interface ScrollLyricRowProps {
  line: LyricLine;
  index: number;
  isFirstInSection: boolean;
  isFinale: boolean;
  songTitle: string;
  songArtist: string;
  theme: SongThemeConfig;
  sectionLabel: string;
  sectionMood: string;
  rel: number;
  audioTime: number;
  isSkyDark: boolean;
  isPlaying: boolean;
  isCompact: boolean;
  onJump: (time: number) => void;
  onTogglePlay: () => void;
  registerEl: (el: HTMLElement | null) => void;
}

const ROW_TILTS = [-2.1, 1.8, -1.2, 2.3, -1.7, 1.1, -2.5, 1.5];

export function ScrollLyricRow({
  line,
  index,
  isFirstInSection,
  isFinale,
  songTitle,
  songArtist,
  theme,
  sectionLabel,
  sectionMood,
  rel,
  audioTime,
  isSkyDark,
  isPlaying,
  isCompact,
  onJump,
  onTogglePlay,
  registerEl,
}: ScrollLyricRowProps) {
  const dir = pickEntryDir(index);
  const baseTilt =
    line.paper === 'none'
      ? 0
      : ROW_TILTS[index % ROW_TILTS.length] * theme.tiltScale;
  const rawPose = computeLineMotion(rel, dir, baseTilt);
  const tx = rawPose.tx * theme.motionScale * (isCompact ? 0.3 : 1);
  const ty = rawPose.ty * theme.motionScale * (isCompact ? 0.65 : 1);
  const rot = rawPose.rot * theme.tiltScale * (isCompact ? 0.55 : 1);
  const pose = { ...rawPose, tx, ty, rot };
  const isNear = Math.abs(rel) < 2.2;
  const isActive = audioTime >= line.start && audioTime < line.end;
  const isIntro = index === 0;
  const isInterlude = line.section === 'interlude1' || line.section === 'interlude2';
  const isIndic = theme.script !== 'latin';

  // Physical horizontal placement across the flowing vertical ribbon
  const alignWrapper =
    theme.cardStyle === 'ghazal'
      ? 'justify-center'
      : line.align === 'left'
        ? 'justify-start sm:pl-[4vw]'
        : line.align === 'right'
          ? 'justify-end sm:pr-[4vw]'
          : 'justify-center';

  const textAlign =
    theme.cardStyle === 'ghazal'
      ? 'justify-center text-center'
      : line.align === 'left'
        ? 'justify-start text-left'
        : line.align === 'right'
          ? 'justify-end text-right'
          : 'justify-center text-center';

  const minHeightCls = isIntro
    ? 'min-h-[82vh]'
    : isInterlude
      ? 'min-h-[54vh]'
      : isFinale
        ? 'min-h-[76vh]'
        : 'min-h-[38vh] sm:min-h-[42vh]';

  const onPaper = line.paper;
  const showCustomCard = onPaper !== 'none' && theme.cardStyle !== 'torn';

  const darkSurface =
    theme.cardStyle === 'torn'
      ? onPaper === 'ink' || onPaper === 'verm' || (onPaper === 'none' && isSkyDark)
      : theme.cardStyle === 'parchment'
        ? onPaper === 'ink' || onPaper === 'verm' || (onPaper === 'none' && isSkyDark)
        : theme.cardStyle === 'ghazal' || theme.cardStyle === 'kasavu'
          ? isSkyDark
          : theme.cardStyle === 'glass-rain' || theme.cardStyle === 'minimal'
            ? true
            : isSkyDark;

  const metaColor = darkSurface ? 'rgba(246,241,228,0.72)' : 'rgba(22,22,29,0.62)';
  const fgNoteColor = darkSurface ? '#f6f1e4' : '#16161d';
  const sectionInk = isSkyDark ? 'rgba(246,241,228,0.78)' : 'rgba(22,22,29,0.68)';

  // Unique per-song card styling (6 distinct reference-inspired visual treatments)
  const cardCls =
    theme.cardStyle === 'glass-rain'
      ? `rounded-2xl border ${isNear ? 'backdrop-blur-md' : ''} shadow-[0_20px_52px_-16px_rgba(0,18,36,0.72)]`
      : theme.cardStyle === 'parchment'
        ? 'rounded-3xl border-2 shadow-[6px_8px_0_rgba(18,12,16,0.22)]'
        : theme.cardStyle === 'ghazal'
          ? `rounded-none border-y ${isNear ? 'backdrop-blur-sm' : ''}`
          : theme.cardStyle === 'kasavu'
            ? `rounded-xl border ${isNear ? 'backdrop-blur-md' : ''} shadow-[0_18px_46px_-18px_rgba(0,0,0,0.28)]`
            : theme.cardStyle === 'minimal'
              ? `rounded-2xl border ${isNear ? 'backdrop-blur-sm' : ''} shadow-[0_18px_46px_-18px_rgba(0,8,20,0.62)]`
              : '';

  const cardStyleObj = (() => {
    if (!showCustomCard) return undefined;
    switch (theme.cardStyle) {
      case 'glass-rain':
        return {
          background:
            onPaper === 'verm'
              ? 'linear-gradient(135deg, rgba(22,76,104,0.62), rgba(20,24,62,0.72))'
              : 'rgba(8, 22, 42, 0.56)',
          borderColor: isActive ? '#6ce6ff' : 'rgba(116,226,255,0.24)',
        };
      case 'parchment':
        return {
          background:
            onPaper === 'verm'
              ? '#141016'
              : onPaper === 'ink'
                ? '#18121a'
                : '#fff5e4',
          borderColor: isActive ? (isSkyDark ? '#fff5e4' : '#18121a') : 'rgba(24,18,20,0.2)',
        };
      case 'ghazal':
        return {
          background: isSkyDark ? 'rgba(16, 22, 40, 0.54)' : 'rgba(255, 255, 255, 0.72)',
          borderColor: isActive
            ? isSkyDark
              ? '#b8d4ff'
              : '#1b52d2'
            : isSkyDark
              ? 'rgba(240,246,255,0.28)'
              : 'rgba(17,17,22,0.18)',
        };
      case 'kasavu':
        return {
          background: isSkyDark ? 'rgba(12, 22, 20, 0.68)' : 'rgba(255, 255, 255, 0.78)',
          borderColor: isActive
            ? isSkyDark
              ? '#f0be4a'
              : '#121216'
            : isSkyDark
              ? 'rgba(240,190,74,0.34)'
              : 'rgba(18,18,22,0.16)',
        };
      case 'minimal':
        return {
          background: 'rgba(8, 12, 20, 0.42)',
          borderColor: isActive ? '#70ddff' : 'rgba(130,214,244,0.22)',
        };
      default:
        return undefined;
    }
  })();

  const btnBg = isSkyDark ? '#f6f1e4' : '#16161d';
  const btnFg = isSkyDark ? '#16161d' : '#f7f4ee';

  return (
    <section
      ref={registerEl}
      data-testid={isActive ? 'active-lyric' : `lyric-row-${line.id}`}
      data-line-id={line.id}
      data-dir={dir}
      data-card-style={theme.cardStyle}
      className={`relative w-full flex flex-col justify-center ${minHeightCls} px-5 sm:px-10 py-8 sm:py-10`}
    >
      {/* Editorial chapter divider printed quietly above each new section */}
      {isFirstInSection && !isIntro && (
        <div
          className="mx-auto mb-8 sm:mb-10 flex items-center gap-3 text-xs tracking-[0.14em]"
          style={{
            color: sectionInk,
            opacity: Math.min(1, Math.max(0.25, pose.opacity)),
            transform: `translate3d(0, ${(rel * -14).toFixed(1)}px, 0)`,
          }}
        >
          <span className="block w-8 h-px" style={{ backgroundColor: sectionInk }} />
          <span>{sectionLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="opacity-80">{sectionMood}</span>
          <span className="block w-8 h-px" style={{ backgroundColor: sectionInk }} />
        </div>
      )}

      <div className={`w-full max-w-6xl mx-auto flex ${alignWrapper}`}>
        <div
          className={`relative w-full ${
            isCompact ? 'max-w-[92vw]' : 'max-w-[min(92vw,780px)]'
          } will-change-transform`}
          style={{
            transform: `translate3d(${pose.tx.toFixed(1)}px, ${pose.ty.toFixed(1)}px, 0) rotate(${pose.rot.toFixed(2)}deg) scale(${pose.scale.toFixed(3)})`,
            opacity: isIntro && Math.abs(rel) < 0.35 ? 1 : pose.opacity,
          }}
        >
          {/* Decorative deckle-edge torn paper backing (Bairan signature) */}
          {isNear && onPaper !== 'none' && theme.cardStyle === 'torn' && (
            <TornPaperSheet
              variant={onPaper}
              seed={17 + index * 13}
              className="absolute inset-0 -mx-2 sm:-mx-4 -my-2 sm:-my-4"
            />
          )}

          {/* Subtle anchor pin dot on active/paper cards (Bairan / Torn style) */}
          {isNear && onPaper !== 'none' && theme.cardStyle === 'torn' && (
            <span
              aria-hidden="true"
              className="absolute left-1/2 -top-1.5 -translate-x-1/2 w-3 h-3 rounded-full z-20 transition-transform duration-300"
              style={{
                backgroundColor:
                  onPaper === 'verm' ? '#fff7ed' : onPaper === 'ink' ? '#f6f1e4' : '#16161d',
                boxShadow: '0 0 0 2px rgba(255,255,255,0.65), 0 3px 8px rgba(10,12,40,0.32)',
                transform: `translateX(-50%) scale(${isActive ? 1.25 : 0.9})`,
              }}
            />
          )}

          {/* Delicate Kasavu gold double border accent */}
          {showCustomCard && theme.cardStyle === 'kasavu' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-1.5 rounded-xl border z-0 opacity-45"
              style={{ borderColor: theme.accentOnDark }}
            />
          )}

          <div
            className={`relative z-10 transition-colors duration-300 ${
              showCustomCard ? cardCls : ''
            } ${
              onPaper === 'none'
                ? 'px-3 py-6 sm:px-6 sm:py-8'
                : theme.cardStyle === 'minimal'
                  ? 'px-6 py-7 sm:px-10 sm:py-9'
                  : 'px-6 py-8 sm:px-11 sm:py-10'
            }`}
            style={cardStyleObj}
          >
            {/* Quiet line index & editorial label */}
            <div
              className={`flex items-center gap-2 text-[11px] sm:text-xs tracking-[0.12em] mb-3 sm:mb-4 ${textAlign}`}
              style={{ color: metaColor }}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
              <span aria-hidden="true">·</span>
              <span>{sectionLabel}</span>
              {isIntro && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{songArtist}</span>
                </>
              )}
            </div>

            {/* Word-by-word kinetic typography honoring each song's font & script */}
            <div
              className={`flex flex-wrap items-baseline ${
                isIndic
                  ? 'gap-x-3 sm:gap-x-5 gap-y-4 leading-[1.52]'
                  : 'gap-x-3.5 sm:gap-x-6 gap-y-3.5 sm:gap-y-4 leading-[1.24]'
              } ${
                isIntro || isFinale
                  ? isIndic
                    ? 'text-[clamp(2.2rem,5.5vw,4.1rem)]'
                    : 'text-[clamp(2.4rem,6vw,4.5rem)]'
                  : isIndic
                    ? 'text-[clamp(1.38rem,3.1vw,2.45rem)]'
                    : 'text-[clamp(1.5rem,3.6vw,2.85rem)]'
              } ${textAlign}`}
              style={{ fontFamily: theme.fontFamily }}
            >
              {line.words.map((word, wIdx) => (
                <KineticWord
                  key={`${line.id}-${wIdx}`}
                  word={word}
                  audioTime={audioTime}
                  lineStart={line.start}
                  onPaper={onPaper}
                  isSkyDark={isSkyDark}
                  accentColor={theme.accent}
                  accentOnDark={theme.accentOnDark}
                  script={theme.script}
                  cardStyle={theme.cardStyle}
                  onJump={onJump}
                />
              ))}
            </div>

            {/* Subtle ornamental hairline under active ghazal couplets */}
            {theme.cardStyle === 'ghazal' && onPaper !== 'none' && (
              <div className="mt-5 flex items-center justify-center gap-2 opacity-60">
                <span className="w-10 h-px" style={{ backgroundColor: theme.accentOnDark }} />
                <span
                  className="w-1.5 h-1.5 rotate-45"
                  style={{ backgroundColor: theme.accentOnDark }}
                />
                <span className="w-10 h-px" style={{ backgroundColor: theme.accentOnDark }} />
              </div>
            )}

            {/* Optional quiet subtitle on intro / interludes / finale */}
            {line.note && (
              <p
                className={`mt-4 sm:mt-5 text-sm sm:text-base tracking-wide opacity-75 ${textAlign}`}
                style={{ color: fgNoteColor }}
              >
                {line.note}
              </p>
            )}

            {/* Intro Play trigger & gentle scroll cue */}
            {isIntro && (
              <div className="mt-7 flex flex-col items-center gap-5">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="px-7 py-3 rounded-full text-sm tracking-wide transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor: isPlaying ? theme.accent : btnBg,
                    color: isPlaying ? '#fff' : btnFg,
                    outlineColor: theme.accent,
                  }}
                >
                  {isPlaying ? `Pause ${songTitle}` : `Play ${songTitle}`}
                </button>
                <div className="flex flex-col items-center gap-2 text-[11px] tracking-[0.18em] opacity-70">
                  <span>SCROLL</span>
                  <span
                    aria-hidden="true"
                    className="block w-px h-8 animate-pulse"
                    style={{ backgroundColor: fgNoteColor }}
                  />
                </div>
              </div>
            )}

            {/* Finale Replay CTA */}
            {isFinale && (
              <div className="mt-7 flex justify-center">
                <button
                  type="button"
                  onClick={() => onJump(0)}
                  className="px-6 py-2.5 rounded-full text-sm tracking-wide transition-opacity hover:opacity-85 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor: theme.accent,
                    color: '#ffffff',
                    outlineColor: theme.accent,
                  }}
                >
                  Back to Beginning
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
